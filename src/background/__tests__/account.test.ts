import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { connectAccount } from '../account';
import { GitHubClient } from '../../github/client';
import { storage } from '../../storage';

const updateSettings = vi.spyOn(storage, 'updateSettings');
const signedInAs = (githubUser: string | null) =>
  vi.spyOn(storage, 'getSettings').mockResolvedValue({ githubUser } as Awaited<ReturnType<typeof storage.getSettings>>);

beforeEach(() => {
  updateSettings.mockReset().mockResolvedValue(undefined as never);
  vi.spyOn(GitHubClient.prototype, 'getUser').mockResolvedValue({ login: 'bob', id: 2, avatar_url: '' });
});

afterEach(() => vi.unstubAllGlobals());

describe('connectAccount', () => {
  it('deselects the repository of a different account', async () => {
    signedInAs('alice');
    await connectAccount('t');
    expect(updateSettings).toHaveBeenCalledExactlyOnceWith({ githubToken: 't', githubUser: 'bob', selectedRepo: null });
  });

  it.each(['bob', null])('keeps the repository when %j signs in again', async (previous) => {
    signedInAs(previous);
    await connectAccount('t');
    expect(updateSettings).toHaveBeenCalledExactlyOnceWith({ githubToken: 't', githubUser: 'bob' });
  });

  it('stores nothing when GitHub does not confirm the account', async () => {
    signedInAs('alice');
    vi.mocked(GitHubClient.prototype.getUser).mockRejectedValue(new Error('offline'));
    await expect(connectAccount('t')).rejects.toThrow('offline');
    expect(updateSettings).not.toHaveBeenCalled();
  });
});
