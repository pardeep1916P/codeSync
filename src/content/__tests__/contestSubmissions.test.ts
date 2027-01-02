// @vitest-environment happy-dom
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Submission } from '../../parser/types';

let sent: Submission[];
let nextId = 1;

const visit = (url: string) =>
  (window as unknown as { happyDOM: { setURL(url: string): void } }).happyDOM.setURL(url);

async function capture(type: string, payload: Record<string, unknown>): Promise<Submission | undefined> {
  sent = [];
  window.dispatchEvent(new MessageEvent('message', {
    data: { type, isHistorical: false, payload: { submissionId: String(nextId++), code: 'x = 1', lang: 'python3', ...payload } },
    source: window as unknown as MessageEventSource,
    origin: window.location.origin,
  }));
  await new Promise((resolve) => setTimeout(resolve, 20));
  return sent[0];
}

beforeAll(async () => {
  vi.stubGlobal('chrome', {
    runtime: {
      id: 'x',
      getManifest: () => ({ version: '2.0.0' }),
      onMessage: { addListener: () => {} },
      sendMessage: (message: { action: string; payload: Submission }, done?: (r: unknown) => void) => {
        if (message.action === 'ENQUEUE_SUBMISSION') sent.push(message.payload);
        done?.({ success: true });
        return Promise.resolve();
      },
    },
    storage: { local: { get: async () => ({}), set: async () => {} }, onChanged: { addListener: () => {} } },
  });
  vi.stubGlobal('fetch', vi.fn(async () => new Response('{}', { status: 404 })));
  visit('https://www.codechef.com/');
  await import('../index');
});

beforeEach(() => {
  sent = [];
});

afterAll(() => vi.unstubAllGlobals());

describe('LeetCode', () => {
  const question = { questionId: '1', title: 'Two Sum', titleSlug: 'two-sum', difficulty: 'Easy', content: '<p>x</p>', topicTags: [{ name: 'Array' }] };
  const accepted = (overrides = {}) => capture('CODESYNC_SUBMISSION_ACCEPTED', { question, timestamp: Math.floor(Date.now() / 1000), ...overrides });
  const graphql = (data: unknown) => vi.mocked(fetch).mockClear().mockImplementation(async () => new Response(JSON.stringify({ data })));

  it('sends normal submissions unchanged and without any extra request', async () => {
    visit('https://leetcode.com/problems/two-sum/submissions/123/');
    graphql({});
    const submission = await accepted();
    expect(fetch).not.toHaveBeenCalled();
    expect(Object.keys(submission!)).toEqual(['id', 'platform', 'problem', 'language', 'code', 'timestamp', 'status']);
    expect(submission).toMatchObject({ platform: 'leetcode', language: 'python3', code: 'x = 1', problem: { slug: 'two-sum', tags: ['Array'] } });
  });

  it('passes on the contest and its end', async () => {
    visit('https://leetcode.com/contest/weekly-contest-535/problems/two-sum/');
    graphql({ contest: { startTime: 1000, duration: 5400 }, currentTimestamp: 2800 });
    const info = (await accepted())?.contest;
    expect(info?.code).toBe('weekly-contest-535');
    expect(Math.abs(info!.endsAt! - (Date.now() + 3_600_000))).toBeLessThan(5000);
  });

  it('asks leetcode.cn about contests on leetcode.cn', async () => {
    visit('https://leetcode.cn/contest/weekly-contest-535/problems/two-sum/');
    graphql({});
    const info = (await accepted())?.contest;
    expect(vi.mocked(fetch).mock.calls[0][0]).toBe('https://leetcode.cn/graphql');
    expect(info).toEqual({ code: 'weekly-contest-535', origin: 'https://leetcode.cn' });
  });

  it('still names the contest when its end cannot be read', async () => {
    visit('https://leetcode.com/contest/weekly-contest-535/problems/two-sum/');
    vi.mocked(fetch).mockImplementation(async () => new Response('Just a moment...', { status: 403 }));
    expect((await accepted())?.contest).toEqual({ code: 'weekly-contest-535' });
  });
});

describe('CodeChef', () => {
  const accepted = (contestCode: string) => capture('CODESYNC_CODECHEF_ACCEPTED', { problemCode: 'ABC', contestCode });

  it('passes on the contest named by the request', async () => {
    visit('https://www.codechef.com/problems/ABC');
    expect((await accepted('START272A'))?.contest).toEqual({ code: 'START272A' });
  });

  it('uses the contest of the page when the interceptor only knows PRACTICE', async () => {
    visit('https://www.codechef.com/START272B/problems/ABC');
    expect((await accepted('PRACTICE'))?.contest).toEqual({ code: 'START272B' });
  });

  it.each([
    'https://www.codechef.com/practice/course/linked-lists/LINKEDP04/problems/ABC',
    'https://www.codechef.com/learn/course/linked-lists/LINKEDP04/problems/ABC',
  ])('treats a course as practice, without asking for its times: %s', async (url) => {
    visit(url);
    vi.mocked(fetch).mockClear();
    const submission = await accepted('LINKEDP04');
    expect(submission?.id).toMatch(/^cc_/);
    expect(submission).not.toHaveProperty('contest');
    expect(fetch).not.toHaveBeenCalled();
  });

  it('passes on the end read from the page', async () => {
    visit('https://www.codechef.com/START272B/problems/ABC');
    const respond = (body: unknown) => vi.mocked(fetch).mockImplementation(async () => new Response(JSON.stringify(body)));
    respond({ time: { start: 1000, end: 8200, current: 4600 } });
    const running = (await accepted('START272B'))?.contest;
    expect(Math.abs(running!.endsAt! - (Date.now() + 3_600_000))).toBeLessThan(5000);
    respond({ time: { start: 1000, end: 8200, current: 9000 } });
    expect((await accepted('START272B'))!.contest!.endsAt).toBeLessThan(Date.now());
    respond({ status: 'error', message: 'Please check contest code. No such contest exists.' });
    expect((await accepted('START272B'))?.contest).toEqual({ code: 'START272B', endsAt: 0 });
    vi.mocked(fetch).mockImplementation(async () => new Response('{}', { status: 403 }));
    expect((await accepted('START272B'))?.contest).toEqual({ code: 'START272B' });
  });

  it('does not invent a contest for practice problems', async () => {
    visit('https://www.codechef.com/problems/ABC');
    const submission = await accepted('PRACTICE');
    expect(submission?.id).toMatch(/^cc_/);
    expect(submission).not.toHaveProperty('contest');
  });
});

describe('HackerRank', () => {
  const accepted = (contest: string) =>
    capture('CODESYNC_HACKERRANK_ACCEPTED', { contest, slug: 'solve-me-first', status: 'Accepted' });

  const contest = (model: unknown) => vi.mocked(fetch).mockImplementation(async (url) =>
    String(url).endsWith('/rest/contests/w39') ? new Response(JSON.stringify({ model })) : new Response('{}', { status: 404 }));

  it('passes on the contest and its end, measured by the clock of the server', async () => {
    visit('https://www.hackerrank.com/contests/w39/challenges/solve-me-first/problem');
    contest({ ended: false, epoch_starttime: 1000, epoch_endtime: 8200, current_server_time: 4600 });
    const info = (await accepted('w39'))?.contest;
    expect(info?.code).toBe('w39');
    expect(Math.abs(info!.endsAt! - (Date.now() + 3_600_000))).toBeLessThan(5000);
    expect(info!.endsAt! - info!.startsAt!).toBe(7_200_000);
  });

  it('reports contests that are over, and leaves the end open when it is unknown', async () => {
    contest({ ended: true, epoch_starttime: 1000, epoch_endtime: 8200, current_server_time: 9000 });
    expect((await accepted('w39'))?.contest).toEqual({ code: 'w39', endsAt: 0 });
    vi.mocked(fetch).mockImplementation(async () => new Response('Access Denied', { status: 403 }));
    expect((await accepted('w39'))?.contest).toEqual({ code: 'w39' });
    vi.mocked(fetch).mockImplementation(async () => new Response('{}', { status: 404 }));
    expect((await accepted('w39'))?.contest).toEqual({ code: 'w39', endsAt: 0 });
  });

  it('does not treat the practice area as a contest', async () => {
    visit('https://www.hackerrank.com/challenges/solve-me-first/problem');
    const submission = await accepted('master');
    expect(submission?.id).toMatch(/^hr_/);
    expect(submission).not.toHaveProperty('contest');
  });
});
