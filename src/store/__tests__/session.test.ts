import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useStore } from '../index';
import { GitHubAuthError, GitHubClient } from '../../github/client';
import type { GitHubUser } from '../../github/types';

let store: Map<string, string>;
const read = (key: string) => JSON.parse(store.get(key) || 'null');

const repoState = `cs:${btoa(JSON.stringify({ theme: 'nord', syncOnAccept: false }))}`;

beforeEach(() => {
  store = new Map();
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => store.get(key) ?? null,
    setItem: (key: string, value: string) => store.set(key, value),
    removeItem: (key: string) => store.delete(key),
  });
  store.set('themeId', 'dracula');
  store.set('sub_cf_1', '{}');
  store.set('settings', JSON.stringify({
    schemaVersion: 2, githubToken: 'token', githubUser: 'me', selectedRepo: 'me/repo', syncOnAccept: true, commitQueue: ['cf_1'],
  }));
  vi.spyOn(GitHubClient.prototype, 'getUser').mockResolvedValue({ login: 'me' } as GitHubUser);
  vi.spyOn(GitHubClient.prototype, 'getRepositories').mockResolvedValue([]);
  vi.spyOn(GitHubClient.prototype, 'getFileContent').mockResolvedValue({
    sha: 'x', content: JSON.stringify({ solved: 3, platforms: { codeforces: 3 }, codesync_state: repoState }),
  });
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe('repository preferences', () => {
  it('does not override local choices when the popup opens or data is refreshed', async () => {
    await useStore.getState().initialize();
    await useStore.getState().refreshGithubData(true);
    expect(store.get('themeId')).toBe('dracula');
    expect(read('settings').syncOnAccept).toBe(true);
    expect(useStore.getState()).toMatchObject({ solvedCount: 3, syncOnAccept: true, isLoadingGithub: false });
  });

  it('restores them when a repository is selected', async () => {
    await useStore.getState().initialize();
    await useStore.getState().selectRepo('me/other');
    expect(store.get('themeId')).toBe('nord');
    expect(read('settings')).toMatchObject({ selectedRepo: 'me/other', syncOnAccept: false });
  });
});

describe('session', () => {
  it('explains an expired token and keeps the queue and repository', async () => {
    vi.mocked(GitHubClient.prototype.getUser).mockRejectedValue(new GitHubAuthError());
    await useStore.getState().initialize();
    expect(useStore.getState().githubToken).toBeNull();
    expect(useStore.getState().error).toContain('session expired');
    expect(read('settings')).toMatchObject({ githubToken: null, selectedRepo: 'me/repo', commitQueue: ['cf_1'] });
    expect(store.has('sub_cf_1')).toBe(true);
  });

  it('does not carry the repository over to another account', async () => {
    vi.mocked(GitHubClient.prototype.getUser).mockResolvedValue({ login: 'someone-else' } as GitHubUser);
    await useStore.getState().initialize();
    expect(read('settings')).toMatchObject({ githubUser: 'someone-else', selectedRepo: null });
  });

  it('removes stored solutions on logout', async () => {
    store.set('codesync_cf_captures', '[]');
    await useStore.getState().logout();
    expect(store.has('sub_cf_1')).toBe(false);
    expect(store.has('codesync_cf_captures')).toBe(false);
    expect(store.has('settings')).toBe(false);
  });
});
