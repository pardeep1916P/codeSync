/**
 * Same-origin Codeforces requests made from the content script.
 *
 * Every function resolves to `null` on failure; callers decide whether to retry.
 */
import { CodeforcesProblemPage, parseCodeforcesProblemPage } from './parser';

export interface CodeforcesApiSubmission {
  id: number;
  contestId?: number;
  creationTimeSeconds: number;
  problem: {
    contestId?: number;
    index: string;
    name: string;
    rating?: number;
    tags?: string[];
  };
  author?: {
    participantType?: string;
  };
  programmingLanguage: string;
  /** Absent or `TESTING` while the submission is still being judged. */
  verdict?: string;
  testset?: string;
}

// The public API allows one request every two seconds
const API_INTERVAL_MS = 2_100;
let lastApiCallAt = 0;

async function callApi<T>(origin: string, method: string, params: Record<string, string>): Promise<T | null> {
  // Capped, so that a system clock change cannot stall the queue
  const wait = Math.min(API_INTERVAL_MS, lastApiCallAt + API_INTERVAL_MS - Date.now());
  if (wait > 0) await new Promise((resolve) => setTimeout(resolve, wait));
  lastApiCallAt = Date.now();

  try {
    const response = await fetch(`${origin}/api/${method}?${new URLSearchParams(params)}`);
    const json = await response.json();
    return json?.status === 'OK' ? (json.result as T) : null;
  } catch {
    return null;
  }
}

export function fetchRecentSubmissions(origin: string, handle: string, count = 15) {
  return callApi<CodeforcesApiSubmission[]>(origin, 'user.status', { handle, from: '1', count: String(count) });
}

export function fetchContestSubmissions(origin: string, contestId: string, handle: string) {
  return callApi<CodeforcesApiSubmission[]>(origin, 'contest.status', { contestId, handle, from: '1', count: '200' });
}

/** `FINISHED` once the contest (including system testing) is over. */
export async function fetchContestPhase(origin: string, contestId: string): Promise<string | null> {
  const result = await callApi<{ contest?: { phase?: string } }>(origin, 'contest.standings', {
    contestId,
    from: '1',
    count: '1',
  });
  return result?.contest?.phase || null;
}

/** The endpoint behind the "view source" popup; only returns sources the user may see. */
export async function fetchSubmissionSource(origin: string, submissionId: string, csrfToken: string): Promise<string | null> {
  try {
    const response = await fetch(`${origin}/data/submitSource`, {
      method: 'POST',
      credentials: 'include',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded; charset=UTF-8',
        'X-Csrf-Token': csrfToken,
        'X-Requested-With': 'XMLHttpRequest',
      },
      body: new URLSearchParams({ submissionId, csrf_token: csrfToken }).toString(),
    });
    if (!response.ok) return null;
    const json = await response.json();
    return typeof json?.source === 'string' && json.source.trim() ? json.source : null;
  } catch {
    return null;
  }
}

/**
 * Always fetched rather than read from the open page: MathJax rewrites the live DOM,
 * which would garble every formula in the generated README.
 */
export async function fetchProblemPage(origin: string, path: string): Promise<CodeforcesProblemPage | null> {
  try {
    const response = await fetch(`${origin}${path}`, { credentials: 'include' });
    if (!response.ok) return null;
    const doc = new DOMParser().parseFromString(await response.text(), 'text/html');
    return parseCodeforcesProblemPage(doc, origin);
  } catch {
    return null;
  }
}
