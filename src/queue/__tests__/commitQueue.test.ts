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

    expect(await manual).toEqual({ success: true, synced: 2, held: 0 });
    await live;
    expect(pendingIds()).toEqual([]);
  });
});

describe('solved counts', () => {
  // Same problem name and language. Only LeetCode slugs have no platform prefix.
  const twoSum = (platform: 'leetcode' | 'geeksforgeeks'): Submission => {
    const base = submission(platform === 'leetcode' ? 'two-sum' : `${platform}-two-sum`);
    return { ...base, id: `${platform}_1`, platform, problem: { ...base.problem, title: 'Two Sum', platform } };
  };
  const committedStats = () => {
    const files = vi.mocked(GitHubClient.prototype.createCommit).mock.lastCall![1].files;
    return JSON.parse(files.find((file) => file.path === 'stats.json')!.content);
  };
  const withStats = (stats: unknown) => vi.mocked(GitHubClient.prototype.fetchSyncContext).mockResolvedValue({
    branch: 'main', latestCommitSha: 'c0', baseTreeSha: 't0', rootReadmeContent: null, statsContent: JSON.stringify(stats),
  });

  it('keeps and counts a same-named problem on each platform', async () => {
    (store.settings as { syncOnAccept: boolean }).syncOnAccept = false;
    const queue = new CommitQueue();
    await queue.enqueue(twoSum('leetcode'));
    await queue.enqueue(twoSum('geeksforgeeks'));
    expect(pendingIds()).toEqual(['leetcode_1', 'geeksforgeeks_1']);

    await queue.processQueue();
    expect(committedStats()).toMatchObject({ solved: 2, platforms: { leetcode: 1, geeksforgeeks: 1 } });
    expect(store.codesync_solved_count).toBe(2);
  });

  it('does not count a problem again when it is solved again', async () => {
    withStats({ shas: { 'two-sum': {} }, solved: 1, platforms: { leetcode: 1 } });
    await new CommitQueue().enqueue({ ...twoSum('leetcode'), language: 'python3' });
    expect(committedStats()).toMatchObject({ solved: 1, platforms: { leetcode: 1 } });
  });

  it('attributes problems from before the platform breakdown to LeetCode', async () => {
    withStats({ shas: { 'two-sum': {}, 'add-two-numbers': {} }, solved: 2 });
    await new CommitQueue().enqueue(twoSum('geeksforgeeks'));
    expect(committedStats()).toMatchObject({ solved: 3, platforms: { leetcode: 2, geeksforgeeks: 1 } });
  });
});
