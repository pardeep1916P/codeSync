import { afterEach, describe, expect, it, vi } from 'vitest';
import { GitHubClient } from '../client';

const commit = { target: { oid: 'commit-sha', tree: { oid: 'tree-sha' } } };
const reply = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status });
const toBase64 = (text: string) => Buffer.from(text, 'utf8').toString('base64');

afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

describe('GitHubClient.fetchSyncContext', () => {
  it('reads README and stats from the default branch when there is no "main"', async () => {
    vi.stubGlobal('fetch', vi.fn(async (_url: string, init: RequestInit) => {
      const { branchRef } = JSON.parse(String(init.body)).variables;
      const exists = branchRef === 'refs/heads/master';
      return reply({
        data: {
          repository: {
            defaultBranchRef: { name: 'master', ...commit },
            ref: exists ? commit : null,
            readme: exists ? { text: '# Mine' } : null,
            stats: exists ? { text: '{"solved":42}' } : null,
          },
        },
      });
    }));

    expect(await new GitHubClient('t').fetchSyncContext('me/repo')).toEqual({
      branch: 'master',
      latestCommitSha: 'commit-sha',
      baseTreeSha: 'tree-sha',
      rootReadmeContent: '# Mine',
      statsContent: '{"solved":42}',
    });
  });

  const stubRest = (readme: () => Response) => {
    vi.stubGlobal('fetch', vi.fn(async (url: string) => {
      if (url.endsWith('/graphql')) return reply({}, 502);
      if (url.includes('/contents/README.md')) return readme();
      if (url.includes('/contents/stats.json')) return reply({ message: 'Not Found' }, 404);
      if (url.includes('/git/ref/')) return reply({ object: { sha: 'commit-sha' } });
      if (url.includes('/git/commits/')) return reply({ tree: { sha: 'tree-sha' } });
      return reply({ default_branch: 'main' });
    }));
  };

  it('keeps non-ASCII text intact in the REST fallback', async () => {
    stubRest(() => reply({ content: toBase64('# Решения — ✅'), sha: 'x' }));
    const context = await new GitHubClient('t').fetchSyncContext('me/repo');
    expect(context.rootReadmeContent).toBe('# Решения — ✅');
    expect(context.statsContent).toBeNull();
  });

  it('aborts instead of treating an unreadable README as missing', async () => {
    vi.useFakeTimers();
    stubRest(() => reply({ message: 'Server Error' }, 500));
    const result = new GitHubClient('t').fetchSyncContext('me/repo').catch((err: Error) => err.message);
    await vi.runAllTimersAsync();
    expect(await result).toContain('500');
  });
});

describe('GitHubClient.getRepositories', () => {
  it('asks GitHub only for repositories the user owns', async () => {
    const fetchMock = vi.fn(async (_url: string, _init?: RequestInit) => reply([{ id: 1, name: 'mine', full_name: 'me/mine', private: false }]));
    vi.stubGlobal('fetch', fetchMock);

    const repos = await new GitHubClient('t').getRepositories();

    expect(repos).toHaveLength(1);
    const url = String(fetchMock.mock.calls[0][0]);
    expect(url).toContain('/user/repos?');
    expect(url).toContain('affiliation=owner');
  });
});
