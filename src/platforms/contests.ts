/**
 * Contest end times for platforms whose submissions are complete when they are captured.
 * Codeforces is handled in `src/content/codeforces.ts`, because there the source itself may only
 * become available after the contest.
 */

import { devWarn } from '../utils/logger';

export const LEETCODE_ORIGIN = 'https://leetcode.com';
export const LEETCODE_CN_ORIGIN = 'https://leetcode.cn';

const DAY_MS = 24 * 60 * 60_000;
/** Courses, skill tests and archives are modelled as contests that last for years */
const MAX_CONTEST_MS = 366 * DAY_MS;
const TIMEOUT_MS = 10_000;

/** Times are in seconds, as sent by the platforms. */
interface ContestTimes {
  start: number;
  end: number;
  /** Server time, so that a wrong local clock does not release a solution early */
  now: number;
}

async function requestJson(url: string, init?: RequestInit): Promise<{ status: number; date: string | null; body: unknown }> {
  // Private contests are only visible to their participants
  const response = await fetch(url, { credentials: 'include', signal: AbortSignal.timeout(TIMEOUT_MS), ...init });
  return { status: response.status, date: response.headers.get('date'), body: response.ok ? await response.json() : null };
}

/** leetcode.cn has no `currentTimestamp`. */
export function leetCodeContestQuery(origin: string): string {
  const clock = origin === LEETCODE_CN_ORIGIN ? '' : ' currentTimestamp';
  return `query contestTimes($slug: String!) { contest(titleSlug: $slug) { startTime duration }${clock} }`;
}

/** Server time in seconds, or `NaN` when the response does not tell. */
export function leetCodeServerTime(currentTimestamp: number | undefined, dateHeader: string | null): number {
  return currentTimestamp ?? Date.parse(dateHeader ?? '') / 1000;
}

/** Resolves with `null` when the code does not belong to a contest. Throws when that is unclear. */
const LOOKUPS: Record<string, (code: string, origin?: string) => Promise<ContestTimes | null>> = {
  async codechef(code) {
    const { body } = await requestJson(`https://www.codechef.com/api/contests/${encodeURIComponent(code)}`);
    const contest = body as { message?: string; time?: { start?: number; end?: number; current?: number } } | null;
    if (/no such contest/i.test(contest?.message ?? '')) return null;
    const { start, end, current } = contest?.time ?? {};
    if (!start || !end || !current) throw new Error('Unexpected CodeChef contest response');
    return { start, end, now: current };
  },

  async hackerrank(code) {
    const { status, body } = await requestJson(`https://www.hackerrank.com/rest/contests/${encodeURIComponent(code)}`);
    if (status === 404) return null;
    const contest = (body as { model?: Record<string, unknown> } | null)?.model;
    if (!contest) throw new Error(`Unexpected HackerRank contest response (${status})`);
    // Contests without an end, such as "master", are practice areas
    if (contest.ended === true || contest.epoch_endtime === 0) return null;
    const [start, end, now] = [contest.epoch_starttime, contest.epoch_endtime, contest.current_server_time].map(Number);
    if (!start || !end || !now) throw new Error('Unexpected HackerRank contest response');
    return { start, end, now };
  },

  async leetcode(code, origin) {
    const site = origin === LEETCODE_CN_ORIGIN ? LEETCODE_CN_ORIGIN : LEETCODE_ORIGIN;
    const { body, date } = await requestJson(`${site}/graphql`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        query: leetCodeContestQuery(site),
        variables: { slug: code },
      }),
    });
    const result = body as {
      errors?: { message?: string }[];
      data?: { contest?: { startTime?: number; duration?: number } | null; currentTimestamp?: number };
    } | null;
    if (result?.errors?.some((error) => /does not exist/i.test(error.message ?? ''))) return null;
    const { startTime, duration } = result?.data?.contest ?? {};
    const now = leetCodeServerTime(result?.data?.currentTimestamp, date);
    if (!startTime || !duration || !now) throw new Error('Unexpected LeetCode contest response');
    return { start: startTime, end: startTime + duration, now };
  },
};

/** Returns `endsAt` while the contest is running, otherwise `0`. All times are local, in ms. */
export function runningContestEnd(startsAt: number, endsAt: number): number {
  return endsAt > Date.now() && endsAt - startsAt <= MAX_CONTEST_MS ? endsAt : 0;
}

/**
 * Returns the local time in ms at which a running contest ends, `0` when nothing has to be held
 * back, or `null` when the platform could not be asked.
 */
export async function fetchContestEnd(platform: string, code: string, origin?: string): Promise<number | null> {
  const lookup = Object.hasOwn(LOOKUPS, platform) ? LOOKUPS[platform] : null;
  if (!lookup) return 0;
  try {
    const times = await lookup(code, origin);
    if (!times) return 0;
    const toLocal = (seconds: number) => Date.now() + (seconds - times.now) * 1000;
    return runningContestEnd(toLocal(times.start), toLocal(times.end));
  } catch (err) {
    devWarn('CodeSync:Contests', 'Could not look up contest:', platform, code, String(err));
    return null;
  }
}
