import { GitHubClient } from '../github/client';
import { storage } from '../storage';
import { setLocalStorage } from '../utils/chrome';

/**
 * Stores a new token together with the account it belongs to. Queued solutions may sync before
 * any page is opened, so a repository of the previous account must not stay selected.
 * Throws, and stores nothing, when GitHub does not confirm the account.
 */
export async function connectAccount(token: string): Promise<void> {
  const { login } = await new GitHubClient(token).getUser();
  const { githubUser } = await storage.getSettings();
  const isOtherAccount = Boolean(githubUser) && githubUser !== login;

  await storage.updateSettings({
    githubToken: token,
    githubUser: login,
    ...(isOtherAccount ? { selectedRepo: null } : {}),
  });
  if (isOtherAccount) {
    await setLocalStorage({ codesync_solved_count: 0, codesync_platform_stats: {} });
  }
}
