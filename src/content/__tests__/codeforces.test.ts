// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CodeforcesWatcher, matchCapture, SubmissionCapture } from '../codeforces';
import type { CodeforcesApiSubmission } from '../../platforms/codeforces';

const NOW = Date.UTC(2027, 0, 2, 12, 0, 0);

let store: Record<string, unknown>;
let sent: { id: string; code: string; timestamp: number; [key: string]: unknown }[];
let submissions: CodeforcesApiSubmission[];
let phase: string | null;
let problemPage: string | null;
let source: string | null;
let pageId = 0;

const submission = (over: Partial<CodeforcesApiSubmission> = {}): CodeforcesApiSubmission => ({
  id: 500,
  contestId: 4,
  creationTimeSeconds: NOW / 1000 - 30,
  problem: { contestId: 4, index: 'A', name: 'Watermelon', rating: 800, tags: ['math'] },
  author: { participantType: 'PRACTICE' },
  programmingLanguage: 'C++17 (GCC 7-32)',
  verdict: 'OK',
  testset: 'TESTS',
  ...over,
});

const capture = (over: Partial<SubmissionCapture> = {}): SubmissionCapture => ({
  submittedAt: NOW - 30_000,
  code: 'captured source',
  problem: { contestId: '4', index: 'A' },
  ...over,
});

const row = (id: number, handle: string, when = 'Jan/02/2027 11:59') => `
  <table><tr data-submission-id="${id}">
    <td>${id}</td><td>${when}<sup class="tz-superscript">UTC</sup></td>
    <td class="status-party-cell"><a href="/profile/${handle}">${handle}</a></td>
    <td><a href="/contest/4/problem/A">A - Watermelon</a></td><td>C++17</td>
    <td class="status-verdict-cell"><span submissionverdict="OK">Happy New Year!</span></td>
  </tr></table>`;

function open(path: string, body = '', handle = 'alice') {
  window.location.href = `https://codeforces.com${path}`;
  document.head.innerHTML = '<meta name="X-Csrf-Token" content="token">';
  document.body.innerHTML = `<div class="lang-chooser">${handle ? `<a href="/profile/${handle}">${handle}</a>` : ''}</div>${body}`;
  // Opening a page ends the previous one
  const id = ++pageId;
  const watcher = new CodeforcesWatcher(() => id !== pageId);
  watcher.start();
  return watcher;
}

const run = (ms = 20_000) => vi.advanceTimersByTimeAsync(ms);

beforeEach(() => {
  vi.useFakeTimers({ now: NOW });
  store = { settings: { selectedRepo: 'alice/solutions', syncHistoricalOnView: false } };
  sent = [];
  submissions = [];
  phase = 'FINISHED';
  problemPage = null;
  source = 'int main() {}';

  vi.stubGlobal('chrome', {
    runtime: {
      id: 'test',
      sendMessage: (message: { action: string; payload: never }, reply?: (r: unknown) => void) => {
        if (message.action === 'ENQUEUE_SUBMISSION') {
          sent.push(message.payload);
          reply?.({ success: true });
        }
        return Promise.resolve();
      },
    },
    storage: {
      local: {
        get: async (keys: string | string[]) =>
          structuredClone(Object.fromEntries([keys].flat().filter((k) => k in store).map((k) => [k, store[k]]))),
        set: async (items: Record<string, unknown>) => { Object.assign(store, structuredClone(items)); },
      },
    },
  });
  vi.stubGlobal('fetch', vi.fn(async (url: string) => {
    const json = (body: unknown) => ({ ok: true, json: async () => body });
    if (url.includes('/api/contest.standings')) return json(phase ? { status: 'OK', result: { contest: { phase } } } : { status: 'FAILED' });
    if (url.includes('/api/')) return json({ status: 'OK', result: submissions });
    if (url.includes('/data/submitSource')) return source ? json({ source }) : { ok: false };
    if (problemPage && url.includes('/problem/')) return { ok: true, text: async () => problemPage };
    return { ok: false };
  }));
});

afterEach(() => {
  pageId++;
  vi.clearAllTimers();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe('CodeforcesWatcher', () => {
  it('syncs a submitted solution once it is accepted, from any Codeforces page', async () => {
    store.codesync_cf_captures = [capture()];
    submissions = [submission({ verdict: 'TESTING' })];
    open('/problemset');
    await run();
    expect(sent).toHaveLength(0);

    submissions = [submission()];
    await run();
    expect(sent).toHaveLength(1);
    expect(sent[0]).toMatchObject({
      id: 'cf_500',
      platform: 'codeforces',
      language: 'cpp',
      code: 'int main() {}',
      timestamp: NOW - 30_000,
      problem: {
        id: '4A',
        title: 'Watermelon',
        slug: 'codeforces-4-a',
        difficulty: 'Easy',
        tags: ['math'],
        url: 'https://codeforces.com/contest/4/problem/A',
      },
    });
    expect(store.codesync_cf_captures).toEqual([]);
  });

  it('falls back to the captured source when the site does not return it', async () => {
    source = null;
    store.codesync_cf_captures = [capture()];
    submissions = [submission()];
    open('/contest/4/my');
    await run();
    expect(sent.map((s) => s.code)).toEqual(['captured source']);
  });

  it('never invents source code', async () => {
    source = null;
    submissions = [submission()];
    open('/contest/4/my', row(500, 'alice'));
    await run(60_000);
    expect(sent).toHaveLength(0);
  });

  it('does not sync the same submission again after a page load', async () => {
    submissions = [submission()];
    open('/contest/4/my', row(500, 'alice'));
    await run();
    open('/contest/4/my', row(500, 'alice'));
    await run();
    expect(sent).toHaveLength(1);
  });

  it('ignores accepted submissions of other users and signed-out visitors', async () => {
    submissions = [submission()];
    open('/problemset/status', row(500, 'bob'));
    await run();
    open('/problemset/status', row(500, 'bob'), '');
    await run();
    expect(sent).toHaveLength(0);
  });

  it('drops captures of rejected submissions', async () => {
    store.codesync_cf_captures = [capture()];
    submissions = [submission({ verdict: 'WRONG_ANSWER' })];
    open('/contest/4/my');
    await run();
    expect(sent).toHaveLength(0);
    expect(store.codesync_cf_captures).toEqual([]);
  });

  it('syncs old submissions only when History Sync is on', async () => {
    submissions = [submission({ creationTimeSeconds: NOW / 1000 - 86_400 })];
    open('/contest/4/submission/500');
    await run();
    expect(sent).toHaveLength(0);

    store.settings = { selectedRepo: 'alice/solutions', syncHistoricalOnView: true };
    await run();
    expect(sent).toHaveLength(1);
    expect(sent[0].timestamp).toBe(NOW - 86_400_000);
  });

  it('holds contest solutions back until the contest has finished', async () => {
    phase = 'CODING';
    source = null;
    store.codesync_cf_captures = [capture()];
    submissions = [submission({ author: { participantType: 'CONTESTANT' } })];
    open('/contest/4/my', row(500, 'alice'));
    await run(60_000);
    expect(sent).toHaveLength(0);
    expect(store.codesync_cf_deferred).toMatchObject([{ id: '500', contestId: '4', code: 'captured source' }]);

    phase = 'FINISHED';
    await run(11 * 60_000);
    expect(sent.map((s) => s.code)).toEqual(['captured source']);
    expect(store.codesync_cf_deferred).toEqual([]);
  });

  it('holds private group solutions while the page says the contest is running', async () => {
    const page = (state: string) => `<div class="problem-statement"><div class="header"><div class="title">A. Watermelon</div></div></div>
      <div id="sidebar"><table class="rtable"><tr><td><span class="contest-state-phase">${state}</span></td></tr></table></div>`;
    phase = null;
    problemPage = page('Contest is running');
    store.codesync_cf_captures = [capture()];
    open('/contest/4/my', row(500, 'alice'));
    await run(60_000);
    expect(sent).toHaveLength(0);

    problemPage = page('Finished');
    open('/');
    await run(11 * 60_000);
    expect(sent.map((s) => s.id)).toEqual(['cf_500']);
  });

  it('uses the source the user opened in the popup', async () => {
    store.settings = { selectedRepo: 'alice/solutions', syncHistoricalOnView: true };
    submissions = [submission({ creationTimeSeconds: NOW / 1000 - 86_400 })];
    const watcher = open('/contest/4/my', row(500, 'alice', 'Jan/01/2027 12:00'));
    await run();
    expect(sent).toHaveLength(0);

    watcher.handleViewedSource('500', 'popup source');
    await run();
    expect(sent.map((s) => s.code)).toEqual(['popup source']);
  });

  it('captures the form while it is being submitted', async () => {
    open('/contest/4/submit');
    const data = new FormData();
    data.append('programTypeId', '54');
    data.append('source', 'typed source');
    data.append('submittedProblemIndex', 'A');
    document.dispatchEvent(Object.assign(new Event('formdata'), { formData: data }));
    await run(100);
    expect(store.codesync_cf_captures).toEqual([
      { submittedAt: NOW, code: 'typed source', problem: { contestId: '4', index: 'A' } },
    ]);
  });
});

describe('matchCapture', () => {
  it('matches by problem and picks the closest in time', () => {
    const older = capture({ submittedAt: NOW - 120_000, code: 'first' });
    const newer = capture({ code: 'second' });
    const other = capture({ problem: { contestId: '4', index: 'B' } });
    expect(matchCapture([older, newer, other], submission())?.code).toBe('second');
    expect(matchCapture([other], submission())).toBeNull();
    expect(matchCapture([capture({ submittedAt: NOW - 3_600_000 })], submission())).toBeNull();
  });
});
