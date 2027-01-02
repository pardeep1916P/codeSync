import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CommitQueue } from '../index';
import { GitHubClient } from '../../github/client';
import { manualSyncMessage } from '../../components/messages';
import type { ContestInfo, Submission } from '../../parser/types';

const HOUR = 3_600_000;
const START = Date.UTC(2027, 0, 6, 15);

let store: Record<string, unknown>;
let messages: { action: string; payload: unknown }[];
let end: number;

const submission = (slug: string, contest?: string | ContestInfo): Submission => ({
  id: `cc_${slug}`,
  platform: 'codechef',
  problem: { id: slug, title: slug, slug: `codechef-${slug}`, difficulty: 'Easy', description: '', tags: ['x'], url: `https://www.codechef.com/problems/${slug}` },
  language: 'cpp',
  code: 'int main() {}',
  timestamp: START,
  status: 'ACCEPTED',
  ...(contest ? { contest: typeof contest === 'string' ? { code: contest } : contest } : {}),
});

const pendingIds = () => (store.settings as { commitQueue: string[] }).commitQueue;
const commits = () => vi.mocked(GitHubClient.prototype.createCommit).mock.calls;

beforeEach(() => {
  vi.useFakeTimers({ now: START, toFake: ['Date'] });
  end = START + HOUR;
  messages = [];
  store = {
    settings: { schemaVersion: 2, selectedRepo: 'me/repo', githubToken: 'token', githubUser: 'me', syncOnAccept: true, commitQueue: [] },
  };
  const pick = (keys: string | string[]) =>
    structuredClone(Object.fromEntries([keys].flat().filter((k) => k in store).map((k) => [k, store[k]])));
  vi.stubGlobal('chrome', {
    runtime: { id: 'x', sendMessage: async (message: (typeof messages)[number]) => { messages.push(message); } },
    storage: {
      local: {
        get: async (keys: string | string[], done?: (r: unknown) => void) => {
          const result = pick(keys);
          done?.(result);
          return result;
        },
        set: async (items: Record<string, unknown>, done?: () => void) => {
          Object.assign(store, structuredClone(items));
          done?.();
        },
        remove: async (keys: string | string[], done?: () => void) => {
          [keys].flat().forEach((k) => delete store[k]);
          done?.();
        },
      },
    },
  });
  vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify({
    time: { start: (START - HOUR) / 1000, end: end / 1000, current: Date.now() / 1000 },
  }))));
  vi.spyOn(console, 'warn').mockImplementation(() => {});
  vi.spyOn(GitHubClient.prototype, 'fetchSyncContext').mockResolvedValue({
    branch: 'main', latestCommitSha: 'c0', baseTreeSha: 't0', rootReadmeContent: null, statsContent: null,
  });
  vi.spyOn(GitHubClient.prototype, 'createCommit').mockResolvedValue({ commitSha: 'c1', treeSha: 't1', branch: 'main' });
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe('contest hold-back', () => {
  it('keeps a solution queued until the contest has ended, also on manual sync', async () => {
    const queue = new CommitQueue();
    await queue.enqueue(submission('a', 'START272A'));
    expect(messages).toContainEqual({ action: 'SUBMISSION_QUEUED', payload: { problemTitle: 'a', queueLength: 1, held: true } });
    expect(await queue.processQueue()).toEqual({ success: true, synced: 0, held: 1 });
    expect(commits()).toHaveLength(0);
    expect(GitHubClient.prototype.fetchSyncContext).not.toHaveBeenCalled();
    expect(pendingIds()).toEqual(['cc_a']);
    expect(store.codesync_held).toEqual({ cc_a: end });
    expect(fetch).toHaveBeenCalledTimes(1);

    vi.setSystemTime(end + 1000);
    expect(await queue.processQueue()).toEqual({ success: true, synced: 1, held: 0 });
    expect(commits()[0][1].authorDate).toBe(new Date(START).toISOString());
    expect(pendingIds()).toEqual([]);
    expect(store.codesync_held).toEqual({});
  });

  it('still holds after the service worker was restarted', async () => {
    await new CommitQueue().enqueue(submission('a', 'START272A'));
    expect(await new CommitQueue().processQueue()).toMatchObject({ synced: 0, held: 1 });
    expect(commits()).toHaveLength(0);
  });

  it('syncs other solutions meanwhile', async () => {
    const queue = new CommitQueue();
    await queue.enqueue(submission('a', 'START272A'));
    await queue.enqueue(submission('b'));
    expect(commits().map(([, commit]) => commit.message)).toEqual(['feat(codechef): add solution for b']);
    expect(pendingIds()).toEqual(['cc_a']);
  });

  it('reports the queue as it is after the sync', async () => {
    (store.settings as { syncOnAccept: boolean }).syncOnAccept = false;
    await new CommitQueue().enqueue(submission('b'));
    (store.settings as { syncOnAccept: boolean }).syncOnAccept = true;
    await new CommitQueue().enqueue(submission('a', 'START272A'));
    expect(messages).toContainEqual({ action: 'SUBMISSION_QUEUED', payload: { problemTitle: 'a', queueLength: 1, held: true } });
  });

  it('still holds a solution that is seen again outside the contest page', async () => {
    const queue = new CommitQueue();
    await queue.enqueue(submission('a', 'START272A'));
    await queue.enqueue({ ...submission('a'), id: 'cc_again' });
    await queue.enqueue({ ...submission('a'), id: 'cc_python', language: 'python3' });
    expect(commits()).toHaveLength(0);
    expect(pendingIds()).toEqual(['cc_again', 'cc_python']);
  });

  it('keeps holding when the contest was extended', async () => {
    const queue = new CommitQueue();
    await queue.enqueue(submission('a', 'START272A'));
    vi.setSystemTime(end + 1000);
    end += HOUR;
    expect(await queue.processQueue()).toMatchObject({ synced: 0, held: 1 });
    expect(commits()).toHaveLength(0);
  });

  it('holds while the contest cannot be looked up, but not forever', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => { throw new Error('offline'); }));
    const queue = new CommitQueue();
    await queue.enqueue(submission('a', 'START272A'));
    expect(commits()).toHaveLength(0);
    expect(store.codesync_held).toEqual({ cc_a: null });

    vi.setSystemTime(START + 11 * 24 * HOUR);
    expect(await queue.processQueue()).toMatchObject({ synced: 1, held: 0 });
  });
});

describe('end reported by the page', () => {
  const offline = () => vi.stubGlobal('fetch', vi.fn(async () => { throw new Error('offline'); }));

  it('is used without asking the platform, and releases two hours later when the platform does not answer', async () => {
    offline();
    const queue = new CommitQueue();
    await queue.enqueue(submission('a', { code: 'w39', startsAt: START - HOUR, endsAt: end }));
    expect(store.codesync_held).toEqual({ cc_a: end });
    expect(fetch).not.toHaveBeenCalled();

    vi.setSystemTime(end + 1000);
    expect(await queue.processQueue()).toMatchObject({ synced: 0, held: 1 });
    vi.setSystemTime(end + 2 * HOUR);
    expect(await queue.processQueue()).toMatchObject({ synced: 1, held: 0 });
  });

  it('is checked again once it has passed, because contests can be extended', async () => {
    const queue = new CommitQueue();
    await queue.enqueue(submission('a', { code: 'w39', startsAt: START - HOUR, endsAt: end }));
    vi.setSystemTime(end + 1000);
    end += HOUR;
    expect(await queue.processQueue()).toMatchObject({ synced: 0, held: 1 });
    expect(store.codesync_held).toEqual({ cc_a: end });
  });

  it.each([
    ['a contest without an end', { code: 'area', endsAt: 0 }],
    ['an area that lasts for years', { code: 'euler', startsAt: START - HOUR, endsAt: START + 4000 * 24 * HOUR }],
  ])('does not hold back solutions to %s', async (_, contest) => {
    offline();
    await new CommitQueue().enqueue(submission('a', contest));
    expect(commits()).toHaveLength(1);
    expect(fetch).not.toHaveBeenCalled();
  });
});

it('tells the user what a manual sync did', () => {
  expect(manualSyncMessage(0, 0)).toBe('Nothing left to sync.');
  expect(manualSyncMessage(0, 1)).toBe('1 solution held until the contest ends.');
  expect(manualSyncMessage(2, 1)).toBe('Synced 2 solutions to GitHub. 1 held until the contest ends.');
});
