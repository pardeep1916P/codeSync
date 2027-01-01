import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CommitQueue } from '../index';
import { GitHubClient } from '../../github/client';
import type { Submission } from '../../parser/types';

let store: Record<string, unknown>;

const submission = (slug: string): Submission => ({
  id: `cf_${slug}`,
  platform: 'codeforces',
  problem: {
    id: slug,
    title: slug,
    slug,
    difficulty: 'Easy',
    description: '',
    tags: ['math'],
    url: `https://codeforces.com/contest/4/problem/${slug}`,
    platform: 'codeforces',
  },
  language: 'cpp',
  code: 'int main() {}',
  timestamp: Date.UTC(2027, 0, 1),
  status: 'ACCEPTED',
});

const pendingIds = () => (store.settings as { commitQueue: string[] }).commitQueue;

beforeEach(() => {
  store = {
    settings: { schemaVersion: 2, selectedRepo: 'me/repo', githubToken: 'token', githubUser: 'me', syncOnAccept: true, commitQueue: [] },
  };
  const get = async (keys: string | string[]) =>
    structuredClone(Object.fromEntries([keys].flat().filter((k) => k in store).map((k) => [k, store[k]])));
  vi.stubGlobal('chrome', {
    runtime: { id: 'x', sendMessage: async () => {} },
    storage: {
      local: {
        get: (keys: string | string[], done?: (r: unknown) => void) => {
          const result = get(keys);
          if (done) result.then(done);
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
  vi.spyOn(GitHubClient.prototype, 'fetchSyncContext').mockResolvedValue({
    branch: 'main', latestCommitSha: 'c0', baseTreeSha: 't0', rootReadmeContent: null, statsContent: null,
  });
  vi.spyOn(GitHubClient.prototype, 'createCommit').mockResolvedValue({ commitSha: 'c1', treeSha: 't1', branch: 'main' });
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe('CommitQueue', () => {
  it('commits an accepted submission once, dated when it was submitted', async () => {
    await new CommitQueue().enqueue(submission('a'));
    expect(GitHubClient.prototype.createCommit).toHaveBeenCalledTimes(1);
    expect(vi.mocked(GitHubClient.prototype.createCommit).mock.calls[0][1]).toMatchObject({
      message: 'feat(codeforces): add solution for a',
      authorDate: '2027-01-01T00:00:00.000Z',
    });
    expect(pendingIds()).toEqual([]);
  });

  it('keeps accepting submissions after one of them failed', async () => {
    const queue = new CommitQueue();
    await expect(queue.enqueue({ id: 'broken' } as Submission)).rejects.toThrow();
    await queue.enqueue(submission('a'));
    expect(GitHubClient.prototype.createCommit).toHaveBeenCalledTimes(1);
  });

  it('reports why a sync did not happen and keeps the queue', async () => {
    vi.mocked(GitHubClient.prototype.fetchSyncContext).mockRejectedValueOnce(new Error('offline'));
    const queue = new CommitQueue();
    await queue.enqueue(submission('a'));
    expect(pendingIds()).toEqual(['cf_a']);

    (store.settings as { selectedRepo: null }).selectedRepo = null;
    expect(await queue.processQueue()).toEqual({ success: false, synced: 0, error: 'Select a target repository first' });
    expect(pendingIds()).toEqual(['cf_a']);
  });

  it('picks up submissions that arrive while another sync is running', async () => {
    const queue = new CommitQueue();
    (store.settings as { commitQueue: string[] }).commitQueue = ['cf_a'];
    store.sub_cf_a = submission('a');

    let release = () => {};
    vi.mocked(GitHubClient.prototype.createCommit).mockImplementationOnce(() => new Promise((resolve) => {
      release = () => resolve({ commitSha: 'c1', treeSha: 't1', branch: 'main' });
    }));
    const manual = queue.processQueue();
    await vi.waitFor(() => expect(GitHubClient.prototype.createCommit).toHaveBeenCalledTimes(1));

    const live = queue.enqueue(submission('b'));
    await vi.waitFor(() => expect(pendingIds()).toContain('cf_b'));
    release();

    expect(await manual).toEqual({ success: true, synced: 2 });
    await live;
    expect(pendingIds()).toEqual([]);
  });
});
