/**
 * Codeforces live capture.
 *
 * Codeforces is server rendered: submitting posts a form and redirects to a status table that
 * is updated over a WebSocket, so there is no judging response to intercept. Instead:
 *
 *   1. The source is captured from the submit form as it is being sent.
 *   2. While a captured submission is being judged, or when one of the user's own accepted
 *      submissions is visible on the page, the public API supplies verdict, rating and tags.
 *   3. The source is read from the endpoint behind the site's "view source" popup, falling back
 *      to the captured one.
 *
 * Solutions to a contest that is still running are held back until it has finished: pushing
 * them to a public repository earlier would break the Codeforces rules.
 */
import { logToBackground, warnToBackground } from '../utils/logger';
import {
  CodeforcesAdapter,
  CodeforcesApiSubmission,
  CodeforcesProblemPage,
  CodeforcesProblemRef,
  fetchContestPhase,
  fetchContestSubmissions,
  fetchProblemPage,
  fetchRecentSubmissions,
  fetchSubmissionSource,
  getCodeforcesCsrfToken,
  getCodeforcesHandle,
  parseCodeforcesSourceElement,
  parseCodeforcesStatusRows,
  parseCodeforcesSubmissionUrl,
  parseCodeforcesSubmitForm,
} from '../platforms/codeforces';

const LOG = 'CodeSync:Codeforces';
const CAPTURES_KEY = 'codesync_cf_captures';
const DEFERRED_KEY = 'codesync_cf_deferred';
const LEDGER_KEY = 'codesync_cf_ledger';

const MINUTE = 60_000;
const TICK_MS = 4_000;
const LIVE_WINDOW_MS = 5 * MINUTE;
const WATCH_WINDOW_MS = 15 * MINUTE;
const CAPTURE_TTL_MS = 24 * 60 * MINUTE;
const DEFERRED_TTL_MS = 14 * 24 * 60 * MINUTE;
const DEFERRED_RETRY_MS = 10 * MINUTE;
const MAX_ATTEMPTS = 3;

export interface SubmissionCapture {
  submittedAt: number;
  code: string;
  problem: CodeforcesProblemRef | null;
}

interface DeferredSubmission {
  id: string;
  contestId: string;
  code: string;
  addedAt: number;
  checkedAt: number;
  /** Kept because the API will not know the submission later either */
  fallback?: CodeforcesApiSubmission;
  problemPath?: string;
}

/** Where a submission was noticed, with whatever the page already told us about it. */
interface Candidate {
  id: string;
  contestId: string;
  code?: string;
  /** Noticed while it was live, so the historical guard does not apply. */
  live?: boolean;
  /** Used when the API does not know the submission (private groups). */
  fallback?: CodeforcesApiSubmission;
  problemPath?: string;
}

type Outcome = 'done' | 'historical' | 'deferred' | 'retry';

const adapter = new CodeforcesAdapter();

/** Finds the captured form that belongs to a submission reported by the API. */
export function matchCapture(
  captures: SubmissionCapture[],
  submission: Pick<CodeforcesApiSubmission, 'contestId' | 'creationTimeSeconds' | 'problem'>
): SubmissionCapture | null {
  const createdAt = submission.creationTimeSeconds * 1000;
  const distance = (capture: SubmissionCapture) => Math.abs(capture.submittedAt - createdAt);

  return captures
    .filter(({ problem }) => !problem || (
      problem.index === submission.problem.index.toUpperCase()
      && problem.contestId === String(submission.contestId ?? submission.problem.contestId)
    ))
    .filter((capture) => distance(capture) <= LIVE_WINDOW_MS)
    .sort((a, b) => distance(a) - distance(b))[0] || null;
}

/** Contest participants' solutions must stay private until the contest is over. */
export function mayBeInRunningContest(submission: CodeforcesApiSubmission): boolean {
  const type = submission.author?.participantType;
  return submission.testset === 'PRETESTS' || type === 'CONTESTANT' || type === 'OUT_OF_COMPETITION';
}

export function isStillJudging(submission: CodeforcesApiSubmission): boolean {
  return !submission.verdict || submission.verdict === 'TESTING' || submission.verdict === 'SUBMITTED';
}

async function readStorage<T>(key: string, fallback: T): Promise<T> {
  const data = await chrome.storage.local.get(key);
  return (data[key] as T) ?? fallback;
}

/** Submissions already handed to the queue. Pages reload constantly here, so memory is not enough. */
async function readLedger(): Promise<{ repo: string | null; ids: string[] }> {
  const data = await chrome.storage.local.get([LEDGER_KEY, 'settings']);
  const repo = data.settings?.selectedRepo ?? null;
  const ledger = data[LEDGER_KEY];
  // A different target repository starts from scratch
  return ledger && ledger.repo === repo ? ledger : { repo, ids: [] };
}

function enqueue(submission: unknown): Promise<boolean> {
  return new Promise((resolve) => {
    chrome.runtime.sendMessage({ action: 'ENQUEUE_SUBMISSION', payload: submission }, (response) => {
      resolve(!chrome.runtime.lastError && Boolean(response?.success));
    });
  });
}

export class CodeforcesWatcher {
  private readonly origin = window.location.origin;
  private readonly finished = new Set<string>();
  private readonly historical = new Set<string>();
  private readonly attempts = new Map<string, number>();
  private readonly viewedSources = new Map<string, string>();
  private lastPollAt = 0;
  private running = false;
  private timer: ReturnType<typeof setInterval> | undefined;

  constructor(private readonly isContextInvalidated: () => boolean) {}

  start(): void {
    // `formdata` fires for native and scripted submits alike, with exactly what gets sent
    document.addEventListener('formdata', (event) => {
      this.captureForm((event as FormDataEvent).formData).catch(() => {});
    });
    this.timer = setInterval(() => this.tick(), TICK_MS);
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', () => this.tick(), { once: true });
    } else {
      this.tick();
    }
    logToBackground(LOG, 'Watching submit forms and own accepted submissions');
  }

  /** The user opened a submission in the "view source" popup. */
  handleViewedSource(submissionId: string, source: string): void {
    if (!/^\d+$/.test(submissionId) || !source.trim()) return;
    this.viewedSources.set(submissionId, source);
    this.tick();
  }

  private async captureForm(data: FormData): Promise<void> {
    if (this.isContextInvalidated()) return;
    const submittedAt = Date.now();
    const form = parseCodeforcesSubmitForm(data, window.location.href);
    if (!form) return;

    const code = form.file ? await form.file.text() : form.code;
    const captures = await readStorage<SubmissionCapture[]>(CAPTURES_KEY, []);
    await chrome.storage.local.set({
      [CAPTURES_KEY]: [...captures, { submittedAt, code, problem: form.problem }].slice(-10),
    });
    logToBackground(LOG, 'Captured submit form:', form.problem, 'codeLength:', code.length);
  }

  private async tick(): Promise<void> {
    if (this.isContextInvalidated()) {
      clearInterval(this.timer);
      return;
    }
    if (this.running || document.hidden) return;

    this.running = true;
    try {
      // One tab at a time: two visible tabs must not sync the same submission twice
      if (navigator.locks) {
        await navigator.locks.request('codesync-codeforces', { ifAvailable: true }, async (lock) => {
          if (lock) await this.scan();
        });
      } else {
        await this.scan();
      }
    } catch (err) {
      warnToBackground(LOG, 'Scan failed:', String(err));
    } finally {
      this.running = false;
    }
  }

  private async scan(): Promise<void> {
    const handle = getCodeforcesHandle(document);
    if (!handle) return;

    const now = Date.now();
    const stored = await chrome.storage.local.get([CAPTURES_KEY, DEFERRED_KEY, 'settings']);
    const syncHistorical = Boolean(stored.settings?.syncHistoricalOnView);
    let captures = ((stored[CAPTURES_KEY] as SubmissionCapture[]) || [])
      .filter((capture) => now - capture.submittedAt < CAPTURE_TTL_MS);

    const candidates = this.findOnPage(handle, now);
    let recent: CodeforcesApiSubmission[] | null = null;

    // Follow submissions that were just sent, whichever Codeforces page is open
    const newest = Math.max(0, ...captures.map((capture) => capture.submittedAt));
    const pollEvery = now - newest < 2 * MINUTE ? TICK_MS : 30_000;
    if (now - newest < WATCH_WINDOW_MS && now - this.lastPollAt >= pollEvery) {
      this.lastPollAt = now;
      recent = await fetchRecentSubmissions(this.origin, handle);
      for (const submission of recent || []) {
        const capture = matchCapture(captures, submission);
        if (!capture || isStillJudging(submission)) continue;
        if (submission.verdict === 'OK') {
          const id = String(submission.id);
          candidates.set(id, { ...candidates.get(id), id, contestId: String(submission.contestId ?? '') });
        } else {
          captures = captures.filter((item) => item !== capture);
        }
      }
    }

    let deferred = ((stored[DEFERRED_KEY] as DeferredSubmission[]) || [])
      .filter((item) => now - item.addedAt < DEFERRED_TTL_MS)
      .map((item) => ({ ...item }));
    for (const item of deferred) {
      if (now - item.checkedAt >= DEFERRED_RETRY_MS) {
        item.checkedAt = now;
        candidates.set(item.id, {
          id: item.id,
          contestId: item.contestId,
          code: item.code || undefined,
          live: true,
          fallback: item.fallback,
          problemPath: item.problemPath,
        });
      } else {
        candidates.delete(item.id);
      }
    }

    const ledger = await readLedger();
    for (const candidate of candidates.values()) {
      const { id } = candidate;
      if (this.finished.has(id) || ledger.ids.includes(id)) continue;
      if (this.historical.has(id) && !syncHistorical) continue;

      const submission = await this.resolve(candidate, handle, recent);
      if (submission && isStillJudging(submission)) continue;
      if (submission && submission.verdict !== 'OK') {
        this.finished.add(id);
        deferred = deferred.filter((item) => item.id !== id);
        continue;
      }

      const capture = submission && matchCapture(captures, submission);
      const outcome = submission
        ? await this.sync(candidate, submission, capture, syncHistorical)
        : 'retry';

      if (outcome === 'done') {
        this.finished.add(id);
        captures = captures.filter((item) => item !== capture);
        deferred = deferred.filter((item) => item.id !== id);
      } else if (outcome === 'deferred') {
        // Keep the captured source: it is the only copy if the site later refuses to return it
        if (!deferred.some((item) => item.id === id)) {
          deferred.push({
            id,
            contestId: String(submission?.contestId ?? candidate.contestId),
            code: candidate.code || capture?.code || '',
            addedAt: now,
            checkedAt: now,
            ...(candidate.fallback ? { fallback: candidate.fallback, problemPath: candidate.problemPath } : {}),
          });
        }
        captures = captures.filter((item) => item !== capture);
      } else if (outcome === 'historical') {
        this.historical.add(id);
      } else {
        const attempts = (this.attempts.get(id) || 0) + 1;
        this.attempts.set(id, attempts);
        if (attempts >= MAX_ATTEMPTS) {
          this.finished.add(id);
          warnToBackground(LOG, 'Giving up on submission until the page is reloaded:', id);
        }
      }
    }

    await this.saveProgress(stored, captures, deferred);
  }

  /** Persists only what changed, keeping forms that were captured while scanning. */
  private async saveProgress(
    before: Record<string, unknown>,
    captures: SubmissionCapture[],
    deferred: DeferredSubmission[]
  ): Promise<void> {
    const previous = (before[CAPTURES_KEY] as SubmissionCapture[]) || [];
    if (captures.length !== previous.length) {
      const known = new Set(previous.map((capture) => capture.submittedAt));
      const added = (await readStorage<SubmissionCapture[]>(CAPTURES_KEY, []))
        .filter((capture) => !known.has(capture.submittedAt));
      await chrome.storage.local.set({ [CAPTURES_KEY]: [...captures, ...added] });
    }
    if (JSON.stringify(deferred) !== JSON.stringify(before[DEFERRED_KEY] || [])) {
      await chrome.storage.local.set({ [DEFERRED_KEY]: deferred });
    }
  }

  private findOnPage(handle: string, now: number): Map<string, Candidate> {
    const candidates = new Map<string, Candidate>();
    const isOwn = (handles: string[]) => handles.some((h) => h.toLowerCase() === handle.toLowerCase());

    for (const row of parseCodeforcesStatusRows(document)) {
      if (!row.accepted || !isOwn(row.handles)) continue;
      const viewedSource = this.viewedSources.get(row.submissionId);
      // Lists only surface fresh submissions; older ones must be opened individually. Times are
      // printed without seconds, hence the extra minute.
      const isFresh = row.timestampMs !== null && now - row.timestampMs <= LIVE_WINDOW_MS + MINUTE;
      if (!isFresh && !viewedSource) continue;

      candidates.set(row.submissionId, {
        id: row.submissionId,
        contestId: row.contestId,
        code: viewedSource,
        problemPath: row.problemPath,
        fallback: row.timestampMs === null ? undefined : {
          id: Number(row.submissionId),
          contestId: Number(row.contestId),
          creationTimeSeconds: Math.floor(row.timestampMs / 1000),
          problem: { index: row.index, name: row.problemName },
          programmingLanguage: row.language,
          verdict: 'OK',
        },
      });
    }

    const opened = parseCodeforcesSubmissionUrl(window.location.href);
    if (opened) {
      candidates.set(opened.submissionId, {
        ...candidates.get(opened.submissionId),
        id: opened.submissionId,
        contestId: opened.contestId,
        code: parseCodeforcesSourceElement(document) || undefined,
      });
    }

    return candidates;
  }

  /** Looking submissions up by handle also proves that they belong to the user. */
  private async resolve(
    candidate: Candidate,
    handle: string,
    recent: CodeforcesApiSubmission[] | null
  ): Promise<CodeforcesApiSubmission | null> {
    const find = (list: CodeforcesApiSubmission[] | null) =>
      list?.find((submission) => String(submission.id) === candidate.id);

    const known = find(recent);
    if (known) return known;

    const list = candidate.contestId
      ? await fetchContestSubmissions(this.origin, candidate.contestId, handle)
      : await fetchRecentSubmissions(this.origin, handle);
    return find(list) || candidate.fallback || null;
  }

  private async sync(
    candidate: Candidate,
    submission: CodeforcesApiSubmission,
    capture: SubmissionCapture | null,
    syncHistorical: boolean
  ): Promise<Outcome> {
    const { id } = candidate;
    const contestId = String(submission.contestId ?? submission.problem.contestId ?? candidate.contestId);
    const index = submission.problem.index.toUpperCase();
    const timestamp = submission.creationTimeSeconds * 1000;

    const isLive = Boolean(candidate.live || capture) || Date.now() - timestamp <= LIVE_WINDOW_MS;
    if (!isLive && !syncHistorical) {
      logToBackground(LOG, 'Skipping historical submission (History Sync is off):', id);
      return 'historical';
    }

    const isGym = Number(contestId) >= 100_000;
    const path = candidate.problemPath || `/${isGym ? 'gym' : 'contest'}/${contestId}/problem/${index}`;
    let page: CodeforcesProblemPage | null | undefined;

    // Without an author the submission was only seen on the page, e.g. in a private group
    const isUnverified = !submission.author?.participantType;
    if (isUnverified || mayBeInRunningContest(submission)) {
      const phase = await fetchContestPhase(this.origin, contestId);
      let isOver = phase === 'FINISHED';
      if (phase === null && isUnverified) {
        page = await fetchProblemPage(this.origin, path);
        isOver = !page?.isContestRunning;
      }
      if (!isOver || submission.testset === 'PRETESTS') {
        logToBackground(LOG, 'Contest not finished, holding submission back:', id, phase);
        return 'deferred';
      }
    }

    const code = candidate.code
      || await fetchSubmissionSource(this.origin, id, getCodeforcesCsrfToken(document))
      || capture?.code
      || '';
    if (!code.trim()) {
      warnToBackground(LOG, 'Source code unavailable for submission:', id);
      return 'retry';
    }

    page ??= await fetchProblemPage(this.origin, path);
    const title = submission.problem.name || page?.title || `Problem ${contestId}${index}`;
    const url = `https://codeforces.com${path}`;
    const apiTags = submission.problem.tags || [];
    const tags = apiTags.length > 0 ? apiTags : page?.tags || [];

    const payload = {
      id: `cf_${id}`,
      platform: 'codeforces' as const,
      problem: {
        id: `${contestId}${index}`,
        title,
        slug: `codeforces-${contestId}-${index.toLowerCase()}`,
        difficulty: adapter.normalizeDifficulty(submission.problem.rating ?? page?.rating ?? page?.contestName),
        description: page?.description || `[View the problem on Codeforces](${url})`,
        tags: tags.length > 0 ? tags : ['Codeforces'],
        url,
        platform: 'codeforces' as const,
      },
      language: adapter.normalizeLanguage(submission.programmingLanguage),
      code,
      timestamp,
      status: 'ACCEPTED' as const,
    };

    // Recorded before sending: leaving the page while the commit is running must not sync it again
    const ledger = await readLedger();
    await chrome.storage.local.set({ [LEDGER_KEY]: { ...ledger, ids: [...ledger.ids, id].slice(-300) } });

    logToBackground(LOG, 'Dispatching ENQUEUE_SUBMISSION:', payload.id, title, payload.language, 'codeLength:', code.length);
    if (!await enqueue(payload)) {
      await chrome.storage.local.set({ [LEDGER_KEY]: ledger });
      return 'retry';
    }
    return 'done';
  }
}
