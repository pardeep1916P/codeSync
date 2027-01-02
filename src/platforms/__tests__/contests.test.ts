import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fetchContestEnd } from '../contests';
import { parseCodeChefPageUrl } from '../codechef';

const NOW = Date.UTC(2027, 0, 6, 15);
const now = NOW / 1000;
const HOUR = 3600;

const respond = (body: unknown, status = 200) =>
  vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify(body), { status })));

beforeEach(() => {
  vi.useFakeTimers({ now: NOW });
  vi.spyOn(console, 'warn').mockImplementation(() => {});
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe('fetchContestEnd', () => {
  it('reads the end of a running CodeChef contest', async () => {
    respond({ status: 'success', time: { start: now - HOUR, end: now + HOUR, current: now } });
    expect(await fetchContestEnd('codechef', 'START272A')).toBe(NOW + HOUR * 1000);
    expect(vi.mocked(fetch).mock.calls[0][0]).toBe('https://www.codechef.com/api/contests/START272A');
  });

  it('reads the end of a running HackerRank contest', async () => {
    respond({ model: { ended: false, epoch_starttime: now - HOUR, epoch_endtime: now + HOUR, current_server_time: now } });
    expect(await fetchContestEnd('hackerrank', 'w39')).toBe(NOW + HOUR * 1000);
  });

  it('reads the end of a running LeetCode contest', async () => {
    respond({ data: { contest: { startTime: now - HOUR, duration: 5400 }, currentTimestamp: now + 0.5 } });
    expect(await fetchContestEnd('leetcode', 'weekly-contest-535')).toBe(NOW + (HOUR / 2 - 0.5) * 1000);
    expect(JSON.parse(String(vi.mocked(fetch).mock.calls[0][1]?.body)).variables).toEqual({ slug: 'weekly-contest-535' });
  });

  it('asks leetcode.cn about its own contests and uses its response time as the clock', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => new Response(
      JSON.stringify({ data: { contest: { startTime: now - HOUR, duration: 5400 } } }),
      { headers: { date: new Date(NOW).toUTCString() } },
    )));
    expect(await fetchContestEnd('leetcode', 'weekly-contest-535', 'https://leetcode.cn')).toBe(NOW + (HOUR / 2) * 1000);
    const [url, init] = vi.mocked(fetch).mock.calls[0];
    expect(url).toBe('https://leetcode.cn/graphql');
    expect(String(init?.body)).not.toContain('currentTimestamp');
  });

  it('uses the time left on the server when the local clock is wrong', async () => {
    respond({ time: { start: now - 10 * HOUR, end: now - 2 * HOUR, current: now - 3 * HOUR } });
    expect(await fetchContestEnd('codechef', 'START272A')).toBe(NOW + HOUR * 1000);
  });

  it.each([
    ['codechef', 'a finished contest', { time: { start: now - 3 * HOUR, end: now - HOUR, current: now } }],
    ['codechef', 'a practice course', { time: { start: now - HOUR, end: now + 10_000 * 24 * HOUR, current: now } }],
    ['codechef', 'an unknown code', { status: 'error', message: 'Please check contest code. No such contest exists.' }],
    ['hackerrank', 'a finished contest', { model: { ended: true, epoch_starttime: 1, epoch_endtime: 2, current_server_time: now } }],
    ['leetcode', 'a finished contest', { data: { contest: { startTime: now - 3 * HOUR, duration: 5400 }, currentTimestamp: now } }],
    ['leetcode', 'an unknown contest', { errors: [{ message: 'Contest matching query does not exist.' }], data: { contest: null } }],
    ['hackerrank', 'an area without an end', { model: { ended: false, epoch_starttime: 0, epoch_endtime: 0, current_server_time: now } }],
  ])('does not hold back %s solutions to %s', async (platform, _, body) => {
    respond(body);
    expect(await fetchContestEnd(platform, 'x')).toBe(0);
  });

  it('treats a missing HackerRank contest as practice', async () => {
    respond({}, 404);
    expect(await fetchContestEnd('hackerrank', 'x')).toBe(0);
  });

  it.each(['codechef', 'hackerrank', 'leetcode'])('reports an unclear answer from %s as unknown', async (platform) => {
    respond({}, 403);
    expect(await fetchContestEnd(platform, 'x')).toBeNull();
    respond({ status: 'error', message: 'Try again later' });
    expect(await fetchContestEnd(platform, 'x')).toBeNull();
    vi.stubGlobal('fetch', vi.fn(async () => { throw new Error('offline'); }));
    expect(await fetchContestEnd(platform, 'x')).toBeNull();
  });

  it('ignores other platforms', async () => {
    respond({});
    expect(await fetchContestEnd('geeksforgeeks', 'x')).toBe(0);
    expect(fetch).not.toHaveBeenCalled();
  });
});

it('recognizes the contest on CodeChef submit pages', () => {
  expect(parseCodeChefPageUrl('https://www.codechef.com/START272A/submit/ABC')).toEqual({ contestCode: 'START272A', problemCode: 'ABC' });
  expect(parseCodeChefPageUrl('https://www.codechef.com/submit/ABC')).toEqual({ contestCode: 'PRACTICE', problemCode: 'ABC' });
  expect(parseCodeChefPageUrl('https://www.codechef.com/practice/submit/ABC')?.contestCode).toBe('PRACTICE');
});
