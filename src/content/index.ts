/**
 * CodeSync Content Script
 * 
 * Intercepts platform network responses (LeetCode, Codeforces, CodeChef)
 * to reliably detect accepted submissions without relying exclusively on brittle DOM class names.
 * 
 * Flow:
 *   1. Inject a page-level script (interceptor.js) that intercepts fetch & XHR requests.
 *   2. When an accepted submission is confirmed by the platform's judging API,
 *      it posts a typed message via window.postMessage.
 *   3. The content script receives the event, normalizes the submission metadata,
 *      deduplicates, and forwards to the background service worker via ENQUEUE_SUBMISSION.
 */

import { htmlToMarkdown } from '../utils/html';
import { logToBackground, warnToBackground } from '../utils/logger';
import { LRUCache } from '../utils/lru';
import { CodeforcesWatcher } from './codeforces';
import { CodeChefAdapter, parseCodeChefPageUrl } from '../platforms/codechef';
import { HackerRankAdapter } from '../platforms/hackerrank';
import { GeeksforGeeksAdapter } from '../platforms/geeksforgeeks';
import { getPlatformForUrl } from '../platforms/registry';
import { LEETCODE_CN_ORIGIN, LEETCODE_ORIGIN, leetCodeContestQuery, leetCodeServerTime } from '../platforms/contests';
import { isOnDomain } from '../utils/host';

const codeChefAdapter = new CodeChefAdapter();
const hackerRankAdapter = new HackerRankAdapter();
const gfgAdapter = new GeeksforGeeksAdapter();

interface QuestionMetadata {
  questionId: string;
  title: string;
  titleSlug: string;
  difficulty: string;
  content: string;
  topicTags?: { name: string }[];
}

// ── In-Memory Question Metadata Cache (Zero-latency lookup) ────────────────
const questionCache = new LRUCache<string, QuestionMetadata>(50);

interface HackerRankChallengeMeta {
  id?: string | number;
  name?: string;
  slug?: string;
  difficulty_name?: string;
  body_html?: string;
  category?: string;
  track?: { name?: string };
}

const hackerRankCache = new LRUCache<string, HackerRankChallengeMeta>(50);
const gfgMetaCache = new LRUCache<string, { problemId: string }>(50);

// ── Processed submissions tracker (Bounded to prevent memory leaks) ──────────
const processedSubmissionIds = new LRUCache<string, boolean>(200);

function trackSubmissionId(id: string): void {
  processedSubmissionIds.set(id, true);
}

function isContextInvalidated(): boolean {
  try {
    return !chrome.runtime || !chrome.runtime.id;
  } catch {
    return true;
  }
}

function extractPageCode(): string {
  try {
    // 1. Monaco Editor (CodeChef / modern online judges)
    const monacoLines = document.querySelectorAll('.monaco-editor .view-line');
    if (monacoLines.length > 0) {
      return Array.from(monacoLines).map(l => l.textContent || '').join('\n');
    }
    // 2. Ace Editor (older CodeChef)
    const aceContent = document.querySelector('.ace_content');
    if (aceContent) {
      const aceLines = aceContent.querySelectorAll('.ace_line');
      if (aceLines.length > 0) {
        return Array.from(aceLines).map(l => l.textContent || '').join('\n');
      }
    }
    // 3. Textarea / SourceCode inputs
    const sourceTextarea = document.querySelector('textarea#sourceCodeText, textarea[name="source"], #source-code') as HTMLTextAreaElement | null;
    if (sourceTextarea && sourceTextarea.value) {
      return sourceTextarea.value;
    }
    // 4. Pre / Code blocks
    const preCode = document.querySelector('pre.program-source, pre#program-source, pre code');
    if (preCode && preCode.textContent) {
      return preCode.textContent;
    }
  } catch {
    // Ignore extraction errors
  }
  return '';
}

function getLeetCodeOrigin(): string {
  return isOnDomain(window.location.hostname, 'leetcode.cn') ? LEETCODE_CN_ORIGIN : LEETCODE_ORIGIN;
}

// ── Fetch full LeetCode submission details when we only have an ID ─────────
async function fetchSubmissionDetails(submissionId: string) {
  const query = `
    query submissionDetails($submissionId: Int!) {
      submissionDetails(submissionId: $submissionId) {
        code
        timestamp
        statusCode
        lang {
          name
        }
        question {
          questionId
          title
          titleSlug
          difficulty
          content
          topicTags {
            name
          }
        }
      }
    }
  `;

  const response = await fetch(`${getLeetCodeOrigin()}/graphql`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      query,
      variables: { submissionId: parseInt(submissionId, 10) },
    }),
  });

  if (!response.ok) return null;
  const json = await response.json();
  if (json.errors || !json.data?.submissionDetails) return null;
  return json.data.submissionDetails;
}

// ── Get question slug from URL ─────────────────────────────────────────────
function getQuestionSlug(): string {
  const pathParts = window.location.pathname.split('/');
  const problemsIndex = pathParts.indexOf('problems');
  if (problemsIndex !== -1 && pathParts[problemsIndex + 1]) {
    return pathParts[problemsIndex + 1];
  }
  return '';
}

// ── Contest times ──────────────────────────────────────────────────────────
interface LocalContestTimes {
  startsAt?: number;
  endsAt?: number;
}

/** Relative to the server's clock (all in seconds), so a wrong local clock does not release a solution early. */
function toLocalContestTimes(start: number, end: number, serverNow: number): LocalContestTimes {
  const toLocal = (seconds: number) => Date.now() + (seconds - serverNow) * 1000;
  const times = { startsAt: toLocal(start), endsAt: toLocal(end) };
  return Number.isFinite(times.startsAt) && Number.isFinite(times.endsAt) ? times : {};
}

function getLeetCodeContest(): string {
  return window.location.pathname.match(/^\/contest\/([^/]+)\//)?.[1] || '';
}

/** An empty result leaves the end open, and the queue keeps the solution back until it is known. */
async function fetchLeetCodeContestTimes(contest: string): Promise<LocalContestTimes> {
  try {
    const response = await fetch(`${getLeetCodeOrigin()}/graphql`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        query: leetCodeContestQuery(getLeetCodeOrigin()),
        variables: { slug: contest },
      }),
    });
    const data = response.ok ? (await response.json()).data : null;
    if (!data?.contest) return {};
    const { startTime, duration } = data.contest;
    return toLocalContestTimes(startTime, startTime + duration, leetCodeServerTime(data.currentTimestamp, response.headers.get('date')));
  } catch (err) {
    warnToBackground('CodeSync:Content', 'Error fetching LeetCode contest times:', String(err));
    return {};
  }
}

// ── Build and send LeetCode submission to background ───────────────────────
interface SubmissionData {
  submissionId: string;
  code: string;
  lang: string;
  timestamp: number;
  question: {
    questionId: string;
    title: string;
    titleSlug: string;
    difficulty: string;
    content: string;
    topicTags?: { name: string }[];
  } | null;
}

async function handleAcceptedSubmission(data: SubmissionData, isHistoricalEvent = false) {
  if (isContextInvalidated()) return;
  const subId = data.submissionId;
  if (!subId) return;

  logToBackground('CodeSync:Content', 'Handling accepted submission. SubId:', subId, 'isHistoricalEvent:', isHistoricalEvent);

  // Deduplicate synchronously in-memory first to prevent race conditions from simultaneous triggers
  if (processedSubmissionIds.has(subId)) {
    logToBackground('CodeSync:Content', 'SubId already in in-memory processed set:', subId);
    return;
  }
  trackSubmissionId(subId);

  // Read before any request, because the page can change meanwhile
  const contest = getLeetCodeContest();
  let question = data.question;
  let code = data.code;
  let lang = data.lang;
  let timestamp = data.timestamp;

  // If question is missing, check in-memory questionCache first
  if (!question) {
    const slug = getQuestionSlug();
    const cachedQ = questionCache.get(slug) || questionCache.get(subId);
    if (cachedQ && cachedQ.content) {
      question = cachedQ;
      logToBackground('CodeSync:Content', 'Retrieved question metadata from in-memory cache for:', slug);
    }
  }

  // If we still don't have full details, fetch them
  if (!question || !code) {
    logToBackground('CodeSync:Content', 'Details incomplete, fetching full details for subId:', subId);
    const details = await fetchSubmissionDetails(subId);
    if (!details) {
      warnToBackground('CodeSync:Content', 'Failed to fetch submission details for subId:', subId);
      processedSubmissionIds.delete(subId); // Release lock on failure
      return;
    }
    if (details.statusCode !== 10) {
      logToBackground('CodeSync:Content', 'Fetched details statusCode is not 10:', details.statusCode);
      processedSubmissionIds.delete(subId); // Release lock on failure
      return;
    }
    question = details.question || question;
    code = details.code || code;
    lang = details.lang?.name || lang;
    timestamp = details.timestamp || timestamp;

    if (question && question.titleSlug) {
      questionCache.set(question.titleSlug, question);
    }
  }

  if (!question) {
    warnToBackground('CodeSync:Content', 'Question is null for subId:', subId);
    processedSubmissionIds.delete(subId); // Release lock on failure
    return;
  }

  // ── Bulletproof Historical Submission Guard ────────────────────────────
  // A submission is strictly historical if its timestamp is older than 5 minutes (300s)
  const hasTimestamp = typeof timestamp === 'number' && timestamp > 0;
  const timestampMs = hasTimestamp ? (timestamp > 1e11 ? timestamp : timestamp * 1000) : Date.now();
  const isOlderThan5Min = hasTimestamp && (Date.now() - timestampMs > 300_000);

  logToBackground('CodeSync:Content', 'Guard check: isHistoricalEvent =', isHistoricalEvent, 'isOlderThan5Min =', isOlderThan5Min, 'timestamp =', timestamp);

  // Only discard if the problem is genuinely older than 5 minutes AND history sync is OFF
  if (isOlderThan5Min) {
    try {
      if (typeof chrome !== 'undefined' && chrome.storage && chrome.storage.local) {
        const settingsData = await chrome.storage.local.get('settings');
        const syncHistoricalOnView = settingsData.settings?.syncHistoricalOnView ?? false;
        logToBackground('CodeSync:Content', 'syncHistoricalOnView setting is:', syncHistoricalOnView);
        if (!syncHistoricalOnView) {
          logToBackground('CodeSync:Content', 'Discarding historical submission (older than 5 min) because syncHistoricalOnView is false');
          processedSubmissionIds.delete(subId); // Allow it to be synced if user later enables History Sync
          return;
        }
      }
    } catch {
      processedSubmissionIds.delete(subId);
      return;
    }
  }

  const difficultyMap: Record<string, 'Easy' | 'Medium' | 'Hard'> = {
    'Easy': 'Easy',
    'Medium': 'Medium',
    'Hard': 'Hard',
  };

  const submission = {
    id: subId,
    platform: 'leetcode' as const,
    ...(contest ? {
      contest: {
        code: contest,
        ...(getLeetCodeOrigin() === LEETCODE_CN_ORIGIN ? { origin: LEETCODE_CN_ORIGIN } : {}),
        ...await fetchLeetCodeContestTimes(contest),
      },
    } : {}),
    problem: {
      id: question.questionId,
      title: question.title,
      slug: question.titleSlug || getQuestionSlug(),
      difficulty: difficultyMap[question.difficulty] || 'Medium',
      description: htmlToMarkdown(question.content),
      tags: (question.topicTags || []).map((t: { name: string }) => t.name),
      url: `https://leetcode.com/problems/${question.titleSlug || getQuestionSlug()}/`,
      platform: 'leetcode' as const,
    },
    language: lang,
    code: code,
    timestamp: timestampMs,
    status: 'ACCEPTED' as const,
  };

  logToBackground('CodeSync:Content', 'Sending ENQUEUE_SUBMISSION to background worker:', submission.id, submission.problem.title, isOlderThan5Min ? '(Historical)' : '(Live)');

  chrome.runtime.sendMessage(
    { action: 'ENQUEUE_SUBMISSION', payload: submission },
    (response) => {
      logToBackground('CodeSync:Content', 'Background responded to ENQUEUE_SUBMISSION:', response);
    }
  );
}

// ── CodeChef Submission Handler ────────────────────────────────────────────
interface CodeChefPayload {
  submissionId: string;
  problemCode: string;
  contestCode?: string;
  code?: string;
  lang?: string;
  difficulty?: number | string;
  timestamp?: number | string;
}

/** Courses have contest codes too, but are practice. */
function isCodeChefPracticePage(): boolean {
  return /^\/(practice|learn)\//i.test(window.location.pathname);
}

/** Asked from the page first, so that one failed request of the background worker holds nothing back. */
async function fetchCodeChefContestTimes(contest: string): Promise<LocalContestTimes> {
  try {
    const res = await fetch(`https://www.codechef.com/api/contests/${encodeURIComponent(contest)}`, { credentials: 'include' });
    const body = res.ok ? await res.json() : null;
    if (/no such contest/i.test(body?.message ?? '')) return { endsAt: 0 };
    if (!body?.time?.start || !body.time.end || !body.time.current) return {};
    return toLocalContestTimes(body.time.start, body.time.end, body.time.current);
  } catch (err) {
    warnToBackground('CodeSync:Content', '[CodeChef] Error fetching contest times:', String(err));
    return {};
  }
}

async function handleCodeChefSubmission(data: CodeChefPayload) {
  if (isContextInvalidated()) return;
  const rawSubId = String(data.submissionId || '').trim();
  if (!/^\d+$/.test(rawSubId)) {
    warnToBackground('CodeSync:Content', '[CodeChef] Ignoring invalid/missing submissionId:', rawSubId);
    return;
  }

  const subId = `cc_${rawSubId}`;
  const pageParts = parseCodeChefPageUrl(window.location.href);
  const problemCode = data.problemCode || pageParts?.problemCode || '';
  // The interceptor reports PRACTICE when the request names no contest, but the page may show one
  const contestCode = (!isCodeChefPracticePage()
    && [data.contestCode, pageParts?.contestCode].find((code) => code && code.toUpperCase() !== 'PRACTICE')) || 'PRACTICE';
  if (!problemCode) {
    warnToBackground('CodeSync:Content', '[CodeChef] Missing problemCode for subId:', subId);
    return;
  }

  logToBackground('CodeSync:Content', '[CodeChef] Handling submission:', {
    subId,
    problemCode,
    contestCode,
    lang: data.lang,
    codeLength: (data.code || '').length,
  });

  if (processedSubmissionIds.has(subId)) {
    logToBackground('CodeSync:Content', '[CodeChef] SubId already processed:', subId);
    return;
  }
  trackSubmissionId(subId);

  const code = (data.code && data.code.trim()) ? data.code : extractPageCode();
  if (!code.trim()) {
    warnToBackground('CodeSync:Content', '[CodeChef] Source code unavailable — releasing dedup lock:', subId);
    processedSubmissionIds.delete(subId);
    return;
  }

  const timestampMs = toTimestampMs(data.timestamp);
  const isOlderThan5Min = Boolean(data.timestamp) && (Date.now() - timestampMs > 300_000);
  if (isOlderThan5Min) {
    try {
      if (typeof chrome !== 'undefined' && chrome.storage?.local) {
        const settingsData = await chrome.storage.local.get('settings');
        const syncHistoricalOnView = settingsData.settings?.syncHistoricalOnView ?? false;
        if (!syncHistoricalOnView) {
          logToBackground('CodeSync:Content', '[CodeChef] Skipping historical submission (syncHistoricalOnView is false):', subId);
          processedSubmissionIds.delete(subId);
          return;
        }
      }
    } catch {
      processedSubmissionIds.delete(subId);
      return;
    }
  }

  const headingEl = document.querySelector('h1, [class*="problem-name"], [class*="ProblemTitle"], .problem-title, .problem-code');
  const domTitle = headingEl?.textContent?.trim() || '';
  const problemTitle = domTitle || problemCode;

  const statementEl = document.querySelector('#problem-statement, .problem-statement, [class*="problem-statement"], .problem-description');
  const problemUrl = window.location.href.split('?')[0] || `https://www.codechef.com/problems/${problemCode}`;
  const description = statementEl
    ? htmlToMarkdown(statementEl.innerHTML, window.location.origin)
    : `# ${problemTitle}\n\n[CodeChef Problem Link](${problemUrl})`;

  // Extract real difficulty rating/label from CodeChef DOM when interceptor didn't supply it
  const diffEl = document.querySelector('[class*="difficulty"], [class*="Difficulty"], span[title*="rating" i]');
  const rawDifficulty = data.difficulty ?? (diffEl?.textContent?.trim() || undefined);
  const difficulty = codeChefAdapter.normalizeDifficulty(rawDifficulty);
  const language = codeChefAdapter.normalizeLanguage(data.lang || '');

  const submission = {
    id: subId,
    platform: 'codechef' as const,
    ...(contestCode !== 'PRACTICE' ? { contest: { code: contestCode, ...await fetchCodeChefContestTimes(contestCode) } } : {}),
    problem: {
      id: problemCode,
      title: problemTitle,
      slug: `codechef-${problemCode.toLowerCase()}`,
      difficulty,
      description,
      tags: ['CodeChef'],
      url: problemUrl,
      platform: 'codechef' as const,
    },
    language,
    code,
    timestamp: timestampMs,
    status: 'ACCEPTED' as const,
  };

  logToBackground('CodeSync:Content', '[CodeChef] Dispatching ENQUEUE_SUBMISSION:', {
    id: submission.id,
    title: submission.problem.title,
    difficulty: submission.problem.difficulty,
    language: submission.language,
    codeLength: submission.code.length,
  });

  chrome.runtime.sendMessage(
    { action: 'ENQUEUE_SUBMISSION', payload: submission },
    (response) => {
      logToBackground('CodeSync:Content', '[CodeChef] Background responded to ENQUEUE_SUBMISSION:', response);
    }
  );
}

// ── HackerRank API helpers & Submission Handler ────────────────────────────
interface HackerRankPayload {
  submissionId: string;
  contest: string;
  slug: string;
  code?: string;
  lang?: string;
  status?: string;
  timestamp?: number | string;
  challengeId?: string | number | null;
}

function toTimestampMs(raw?: number | string): number {
  if (typeof raw === 'number' && raw > 0) {
    return raw > 1e11 ? raw : raw * 1000;
  }
  if (typeof raw === 'string' && raw.trim()) {
    const numeric = Number(raw);
    if (!Number.isNaN(numeric) && numeric > 0) {
      return numeric > 1e11 ? numeric : numeric * 1000;
    }
    const parsed = Date.parse(raw);
    if (!Number.isNaN(parsed)) return parsed;
  }
  return Date.now();
}

async function fetchHackerRankSubmission(contest: string, slug: string, submissionId: string) {
  const url = `https://www.hackerrank.com/rest/contests/${encodeURIComponent(contest)}/challenges/${encodeURIComponent(slug)}/submissions/${encodeURIComponent(submissionId)}`;
  try {
    const res = await fetch(url, { credentials: 'include' });
    if (!res.ok) {
      warnToBackground('CodeSync:Content', '[HackerRank] Failed to fetch submission details:', res.status, url);
      return null;
    }
    const json = await res.json();
    return json?.model || null;
  } catch (err) {
    warnToBackground('CodeSync:Content', '[HackerRank] Error fetching submission details:', String(err));
    return null;
  }
}

async function fetchHackerRankChallenge(contest: string, slug: string): Promise<HackerRankChallengeMeta | null> {
  const cacheKey = `${contest}:${slug}`;
  const cached = hackerRankCache.get(cacheKey);
  if (cached && cached.name) return cached;

  const url = `https://www.hackerrank.com/rest/contests/${encodeURIComponent(contest)}/challenges/${encodeURIComponent(slug)}`;
  try {
    const res = await fetch(url, { credentials: 'include' });
    if (!res.ok) {
      warnToBackground('CodeSync:Content', '[HackerRank] Failed to fetch challenge metadata:', res.status, url);
      return null;
    }
    const json = await res.json();
    const model = json?.model as HackerRankChallengeMeta | undefined;
    if (model) {
      hackerRankCache.set(cacheKey, model);
      return model;
    }
    return null;
  } catch (err) {
    warnToBackground('CodeSync:Content', '[HackerRank] Error fetching challenge metadata:', String(err));
    return null;
  }
}

/** Asked from the page, because HackerRank may refuse requests from the background worker. */
async function fetchHackerRankContestTimes(contest: string): Promise<LocalContestTimes> {
  try {
    const res = await fetch(`https://www.hackerrank.com/rest/contests/${encodeURIComponent(contest)}`, { credentials: 'include' });
    if (res.status === 404) return { endsAt: 0 };
    const model = res.ok ? (await res.json())?.model : null;
    if (!model) return {};
    if (model.ended === true || model.epoch_endtime === 0) return { endsAt: 0 };
    return toLocalContestTimes(model.epoch_starttime, model.epoch_endtime, model.current_server_time);
  } catch (err) {
    warnToBackground('CodeSync:Content', '[HackerRank] Error fetching contest times:', String(err));
    return {};
  }
}

async function handleHackerRankSubmission(data: HackerRankPayload, isHistoricalEvent = false) {
  if (isContextInvalidated()) return;
  const rawSubId = String(data.submissionId || '').trim();
  if (!rawSubId) {
    warnToBackground('CodeSync:Content', '[HackerRank] Missing submissionId — skipping');
    return;
  }

  const subId = `hr_${rawSubId}`;
  const contest = data.contest || 'master';
  const slug = data.slug;
  if (!slug) {
    warnToBackground('CodeSync:Content', '[HackerRank] Missing challenge slug for subId:', subId);
    return;
  }

  logToBackground('CodeSync:Content', '[HackerRank] Handling submission:', { subId, contest, slug, isHistoricalEvent });

  if (processedSubmissionIds.has(subId)) {
    logToBackground('CodeSync:Content', '[HackerRank] SubId already processed:', subId);
    return;
  }
  trackSubmissionId(subId);

  let code = data.code || '';
  let rawLang = data.lang || '';
  let statusStr = data.status || '';
  let rawTimestamp: number | string | undefined = data.timestamp;
  let challengeId: string | number | null | undefined = data.challengeId;

  if (!code || !rawLang || !statusStr) {
    logToBackground('CodeSync:Content', '[HackerRank] Details incomplete — fetching submission REST API:', subId);
    const model = await fetchHackerRankSubmission(contest, slug, rawSubId);
    if (!model) {
      processedSubmissionIds.delete(subId);
      return;
    }
    code = model.code || code;
    rawLang = model.language || rawLang;
    statusStr = model.status || statusStr;
    rawTimestamp = model.created_at || model.timestamp || rawTimestamp;
    challengeId = model.challenge_id || challengeId;
  }

  if (String(statusStr).toLowerCase() !== 'accepted') {
    logToBackground('CodeSync:Content', '[HackerRank] Ignoring non-accepted status:', statusStr, subId);
    processedSubmissionIds.delete(subId);
    return;
  }

  if (!code.trim()) {
    warnToBackground('CodeSync:Content', '[HackerRank] Submission code is empty — releasing dedup lock:', subId);
    processedSubmissionIds.delete(subId);
    return;
  }

  const timestampMs = toTimestampMs(rawTimestamp);
  const isOlderThan5Min = Date.now() - timestampMs > 300_000;
  if (isOlderThan5Min) {
    try {
      if (typeof chrome !== 'undefined' && chrome.storage?.local) {
        const settingsData = await chrome.storage.local.get('settings');
        const syncHistoricalOnView = settingsData.settings?.syncHistoricalOnView ?? false;
        logToBackground('CodeSync:Content', '[HackerRank] Historical check:', { isOlderThan5Min, syncHistoricalOnView });
        if (!syncHistoricalOnView) {
          logToBackground('CodeSync:Content', '[HackerRank] Skipping historical submission because syncHistoricalOnView is false:', subId);
          processedSubmissionIds.delete(subId);
          return;
        }
      }
    } catch {
      processedSubmissionIds.delete(subId);
      return;
    }
  }

  const challenge = await fetchHackerRankChallenge(contest, slug);
  const domTitle = document.querySelector('h1.ui-icon-label, h2.hr_tour-challenge-name, h1')?.textContent?.trim() || '';
  const problemTitle = challenge?.name || domTitle || slug.replace(/-/g, ' ');
  const challengeUrl = contest && contest !== 'master'
    ? `https://www.hackerrank.com/contests/${contest}/challenges/${slug}/problem`
    : `https://www.hackerrank.com/challenges/${slug}/problem`;

  const description = challenge?.body_html
    ? htmlToMarkdown(challenge.body_html)
    : `# ${problemTitle}\n\n[HackerRank Problem Link](${challengeUrl})`;

  const tags: string[] = [];
  if (challenge?.track?.name) tags.push(challenge.track.name);
  if (challenge?.category) tags.push(challenge.category);
  if (tags.length === 0) tags.push('HackerRank');

  const difficulty = hackerRankAdapter.normalizeDifficulty(challenge?.difficulty_name);
  const language = hackerRankAdapter.normalizeLanguage(rawLang);

  const submission = {
    id: subId,
    platform: 'hackerrank' as const,
    ...(contest !== 'master' ? { contest: { code: contest, ...await fetchHackerRankContestTimes(contest) } } : {}),
    problem: {
      id: String(challenge?.id || challengeId || slug),
      title: problemTitle,
      slug: `hackerrank-${slug.toLowerCase()}`,
      difficulty,
      description,
      tags,
      url: challengeUrl,
      platform: 'hackerrank' as const,
    },
    language,
    code,
    timestamp: timestampMs,
    status: 'ACCEPTED' as const,
  };

  logToBackground('CodeSync:Content', '[HackerRank] Dispatching ENQUEUE_SUBMISSION:', {
    id: submission.id,
    title: submission.problem.title,
    difficulty: submission.problem.difficulty,
    language: submission.language,
    codeLength: submission.code.length,
    isHistorical: isOlderThan5Min,
  });

  chrome.runtime.sendMessage(
    { action: 'ENQUEUE_SUBMISSION', payload: submission },
    (response) => {
      logToBackground('CodeSync:Content', '[HackerRank] Background responded to ENQUEUE_SUBMISSION:', response);
    }
  );
}

// ── GeeksforGeeks Submission Handler ───────────────────────────────────────
interface GfgPayload {
  submissionId: string;
  slug: string;
  code?: string;
  lang?: string;
  timestamp?: number;
}

function extractGfgDomMetadata(slug: string) {
  const titleEl = document.querySelector('[class*="problems_header_content__title"] h3, [class*="problems_header_content__title"], h3');
  const rawTitle = titleEl?.textContent?.trim() || '';
  const title = (rawTitle && !/problem solved successfully/i.test(rawTitle))
    ? rawTitle
    : slug.replace(/-\d+$/, '').replace(/\d+$/, '').replace(/-/g, ' ').replace(/\b\w/g, c => c.toUpperCase()).trim() || slug;

  const difficultyEl = document.querySelector('[class*="problems_header_description"] strong, [class*="problems_difficulty"], span[class*="difficulty"]');
  const rawDiff = difficultyEl?.textContent?.trim() || '';

  const contentEl = document.querySelector('[class*="problems_problem_content"]');
  const problemUrl = `https://www.geeksforgeeks.org/problems/${slug}/1`;
  const description = contentEl
    ? htmlToMarkdown(contentEl.innerHTML)
    : `# ${title}\n\n[GeeksforGeeks Problem Link](${problemUrl})`;

  const tagEls = document.querySelectorAll('[class*="problems_tag_container"] a, [class*="problems_accordion_tags"] a');
  const tags = tagEls.length > 0
    ? Array.from(new Set(Array.from(tagEls).map(el => el.textContent?.trim() || '').filter(Boolean)))
    : ['GeeksforGeeks'];

  return {
    title,
    difficulty: gfgAdapter.normalizeDifficulty(rawDiff),
    description,
    tags,
    url: problemUrl,
  };
}

async function handleGfgSubmission(data: GfgPayload) {
  if (isContextInvalidated()) return;
  const rawSubId = String(data.submissionId || '').trim();
  if (!rawSubId) {
    warnToBackground('CodeSync:Content', '[GFG] Missing submissionId — skipping');
    return;
  }

  const subId = `gfg_${rawSubId}`;
  const slug = data.slug || (window.location.pathname.match(/\/problems\/([^/?#]+)/i)?.[1] || '');
  if (!slug) {
    warnToBackground('CodeSync:Content', '[GFG] Missing problem slug for subId:', subId);
    return;
  }

  logToBackground('CodeSync:Content', '[GFG] Handling submission:', { subId, slug, lang: data.lang, codeLength: (data.code || '').length });

  if (processedSubmissionIds.has(subId)) {
    logToBackground('CodeSync:Content', '[GFG] SubId already processed:', subId);
    return;
  }
  trackSubmissionId(subId);

  const code = (data.code && data.code.trim()) ? data.code : extractPageCode();
  if (!code.trim()) {
    warnToBackground('CodeSync:Content', '[GFG] Submission code is empty — releasing dedup lock:', subId);
    processedSubmissionIds.delete(subId);
    return;
  }

  const timestampMs = toTimestampMs(data.timestamp);
  const meta = extractGfgDomMetadata(slug);
  const cachedId = gfgMetaCache.get(slug)?.problemId;
  const language = gfgAdapter.normalizeLanguage(data.lang || '');

  const submission = {
    id: subId,
    platform: 'geeksforgeeks' as const,
    problem: {
      id: cachedId || slug,
      title: meta.title,
      slug: `geeksforgeeks-${slug.toLowerCase()}`,
      difficulty: meta.difficulty,
      description: meta.description,
      tags: meta.tags,
      url: meta.url,
      platform: 'geeksforgeeks' as const,
    },
    language,
    code,
    timestamp: timestampMs,
    status: 'ACCEPTED' as const,
  };

  logToBackground('CodeSync:Content', '[GFG] Dispatching ENQUEUE_SUBMISSION:', {
    id: submission.id,
    title: submission.problem.title,
    difficulty: submission.problem.difficulty,
    language: submission.language,
    codeLength: submission.code.length,
  });

  chrome.runtime.sendMessage(
    { action: 'ENQUEUE_SUBMISSION', payload: submission },
    (response) => {
      logToBackground('CodeSync:Content', '[GFG] Background responded to ENQUEUE_SUBMISSION:', response);
    }
  );
}

// ── Main entry point ───────────────────────────────────────────────────────
function initContentScript() {
  const matchedPlatform = getPlatformForUrl(window.location.href);
  logToBackground('CodeSync:Content', '🚀 Content script initialized', {
    url: window.location.href,
    hostname: window.location.hostname,
    matchedPlatform: matchedPlatform ? `${matchedPlatform.name} (${matchedPlatform.id})` : 'none',
    readyState: document.readyState,
  });

  if (matchedPlatform?.id === 'hackerrank') {
    logToBackground(
      'CodeSync:Content',
      '[HackerRank] Adapter active — listening for /rest/contests/.../challenges/.../submissions XHR/fetch responses.'
    );
  } else if (matchedPlatform?.id === 'geeksforgeeks') {
    logToBackground(
      'CodeSync:Content',
      '[GFG] Adapter active — listening for /api/latest/problems/.../submit/compile & submit/result responses.'
    );
  }

  const codeforcesWatcher = matchedPlatform?.id === 'codeforces'
    ? new CodeforcesWatcher(isContextInvalidated)
    : null;
  codeforcesWatcher?.start();

  // Clean up legacy persistent processed IDs so historical sync is never blocked
  try {
    if (typeof chrome !== 'undefined' && chrome.storage && chrome.storage.local) {
      chrome.storage.local.remove('leetcode_processed_ids').catch(() => {});
    }
  } catch {
    // Ignore legacy storage cleanup errors
  }

  // Listen for messages from the injected MAIN world interceptor
  const messageListener = async (event: MessageEvent) => {
    if (isContextInvalidated()) {
      window.removeEventListener('message', messageListener);
      return;
    }
    if (event.source !== window) return;

    // Forward interceptor logs to background service worker
    if (event.data?.type === 'CODESYNC_LOG' && event.data.payload) {
      try {
        chrome.runtime.sendMessage({
          action: 'LOG',
          payload: event.data.payload
        }).catch(() => {});
      } catch {
        // Ignore transient messaging errors
      }
      return;
    }

    if (typeof event.data?.type === 'string' && event.data.type.startsWith('CODESYNC_')) {
      logToBackground('CodeSync:Content', '📩 Received window message:', event.data.type, {
        isHistorical: !!event.data?.isHistorical,
        payloadKeys: event.data?.payload && typeof event.data.payload === 'object' ? Object.keys(event.data.payload) : [],
      });
    }

    // Handle pre-cached question metadata
    if (event.data?.type === 'CODESYNC_QUESTION_METADATA' && event.data.payload?.question) {
      const q = event.data.payload.question;
      if (q.titleSlug) questionCache.set(q.titleSlug, q);
      if (q.questionId) questionCache.set(q.questionId, q);
      const slug = getQuestionSlug();
      if (slug) questionCache.set(slug, q);
      return;
    }

    const isHistorical = !!event.data?.isHistorical;
    if (event.data?.type === 'CODESYNC_SUBMISSION_ACCEPTED') {
      await handleAcceptedSubmission(event.data.payload, isHistorical);
    }

    if (event.data?.type === 'CODESYNC_JUDGING_ACCEPTED') {
      // We only have the ID from the judging progress, need to fetch details
      const subId = event.data.payload.submissionId;
      if (subId) {
        await handleAcceptedSubmission({
          submissionId: subId,
          code: '',
          lang: '',
          timestamp: Math.floor(Date.now() / 1000),
          question: null,
        }, false);
      }
    }

    if (event.data?.type === 'CODESYNC_SUBMISSION_LIST_ACCEPTED') {
      // From submission list polling — also fetch full details
      const subId = event.data.payload.submissionId;
      if (subId) {
        await handleAcceptedSubmission({
          submissionId: subId,
          code: '',
          lang: event.data.payload.lang || '',
          timestamp: event.data.payload.timestamp || Math.floor(Date.now() / 1000),
          question: null,
        }, true);
      }
    }

    if (event.data?.type === 'CODESYNC_CODEFORCES_SOURCE' && event.data.payload) {
      codeforcesWatcher?.handleViewedSource(
        String(event.data.payload.submissionId || ''),
        String(event.data.payload.source || '')
      );
    }

    if (event.data?.type === 'CODESYNC_CODECHEF_ACCEPTED' && event.data.payload) {
      await handleCodeChefSubmission(event.data.payload);
    }

    if (event.data?.type === 'CODESYNC_HACKERRANK_CHALLENGE_METADATA' && event.data.payload?.challenge) {
      const { contest, challenge } = event.data.payload;
      if (challenge.slug) {
        hackerRankCache.set(`${contest || 'master'}:${challenge.slug}`, challenge);
      }
      return;
    }

    if (event.data?.type === 'CODESYNC_HACKERRANK_ACCEPTED' && event.data.payload) {
      await handleHackerRankSubmission(event.data.payload, isHistorical);
    }

    if (event.data?.type === 'CODESYNC_GFG_METADATA' && event.data.payload?.slug) {
      gfgMetaCache.set(event.data.payload.slug, { problemId: String(event.data.payload.problemId || '') });
      return;
    }

    if (event.data?.type === 'CODESYNC_GFG_ACCEPTED' && event.data.payload) {
      await handleGfgSubmission(event.data.payload);
    }
  };

  window.addEventListener('message', messageListener);

  // ── Fallback: DOM-based detection (runs as backup every 5s) ────────────
  const intervalId = setInterval(async () => {
    if (isContextInvalidated()) {
      clearInterval(intervalId);
      return;
    }
    if (typeof document !== 'undefined' && document.hidden) {
      return;
    }
    try {
      const hostname = window.location.hostname;

      // LeetCode DOM check
      if (isOnDomain(hostname, 'leetcode.com', 'leetcode.cn')) {
        const successSelectors = [
          '[data-e2e-locator="submission-result"]',
          '.text-green-s',
          '.text-sd-success-500',
          'span[class*="success"]',
          'div[data-e2e-locator="submission-result"]',
        ];

        let isAccepted = false;
        for (const selector of successSelectors) {
          const el = document.querySelector(selector);
          if (el) {
            const text = el.textContent || '';
            if (text.includes('Accepted') || text.includes('Success')) {
              isAccepted = true;
              break;
            }
          }
        }

        if (isAccepted) {
          const urlMatch = window.location.href.match(/submissions\/(\d+)/);
          if (urlMatch) {
            const subId = urlMatch[1];
            await handleAcceptedSubmission({
              submissionId: subId,
              code: '',
              lang: '',
              timestamp: Math.floor(Date.now() / 1000),
              question: null,
            }, false);
          }
        }
      }

      // HackerRank DOM diagnostic note removed (network interception handles HackerRank accurately without Monaco scraping)
    } catch (e) {
      warnToBackground('CodeSync:Content', 'Fallback DOM poll error:', String(e));
    }
  }, 5000);
}

initContentScript();
