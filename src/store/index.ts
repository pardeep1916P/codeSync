import { create } from 'zustand';
import { storage, UserSettings } from '../storage';
import { GitHubClient, isAuthError, GitHubAuthError } from '../github/client';
import { GitHubRepo, GitHubUser } from '../github/types';
import { GitHubOAuth } from '../github/oauth';
import { getLocalStorage, setLocalStorage, removeLocalStorage, sendRuntimeMessage, isChromeStorageAvailable } from '../utils/chrome';
import { getExtensionVersion } from '../utils/version';
import { HELD_KEY, HeldSubmissions } from '../queue/contestHold';
import { devLog, devWarn } from '../utils/logger';

let isListenerRegistered = false;

export type PlatformStats = Record<string, number>;

interface RepoStatsResult {
  solved: number;
  settings?: Partial<UserSettings>;
  platforms?: Record<string, number>;
}

export function parseRepoCodesyncState(stats: Record<string, unknown> | null | undefined): Partial<UserSettings> | null {
  if (!stats) return null;
  const rawConfig = stats.config as { layout?: UserSettings['folderLayout'] } | undefined;
  const stateStr = (typeof stats.codesync_state === 'string' ? stats.codesync_state : null) || rawConfig?.layout;
  if (!stateStr) return null;

  if (typeof stateStr === 'string' && stateStr.startsWith('cs:')) {
    try {
      const b64 = stateStr.slice(3);
      const jsonStr = typeof atob !== 'undefined' ? atob(b64) : Buffer.from(b64, 'base64').toString('utf8');
      const parsed = JSON.parse(jsonStr);
      const result: Partial<UserSettings> = {};
      if (parsed.layout) result.folderLayout = parsed.layout;
      if (typeof parsed.syncOnAccept === 'boolean') result.syncOnAccept = parsed.syncOnAccept;
      if (typeof parsed.syncHistoricalOnView === 'boolean') result.syncHistoricalOnView = parsed.syncHistoricalOnView;
      if (typeof parsed.desktopNotifications === 'boolean') result.desktopNotifications = parsed.desktopNotifications;
      if (parsed.theme && typeof parsed.theme === 'string') result.theme = parsed.theme;
      return result;
    } catch {
      return null;
    }
  }

  // Fallback for raw config
  if (rawConfig?.layout) {
    return { folderLayout: rawConfig.layout };
  }

  return null;
}

/**
 * Preferences stored in the repository are only returned, never applied here. They belong to
 * connecting or switching repositories; applying them on every read would undo local changes.
 */
async function fetchRepoSolvedCount(client: GitHubClient, repoFullName: string): Promise<RepoStatsResult> {
  try {
    const statsFile = await client.getFileContent(repoFullName, 'stats.json');
    if (statsFile) {
      const stats = JSON.parse(statsFile.content);
      const solved = typeof stats.solved === 'number' ? stats.solved : 0;
      const platforms: Record<string, number> = (stats.platforms && typeof stats.platforms === 'object')
        ? stats.platforms
        : (solved > 0 ? { leetcode: solved } : {});

      if (typeof stats.solved === 'number') {
        await setLocalStorage({
          codesync_solved_count: stats.solved,
          codesync_platform_stats: platforms,
        });
      }
      const repoSettings = parseRepoCodesyncState(stats);
      return { solved, settings: repoSettings || undefined, platforms };
    }
  } catch {
    // stats.json may not exist yet
  }
  return { solved: 0, platforms: {} };
}

async function applyRepoSettings(repoSettings?: Partial<UserSettings>): Promise<Partial<UserSettings>> {
  if (!repoSettings || Object.keys(repoSettings).length === 0) return {};
  await storage.updateSettings(repoSettings);
  if (repoSettings.theme) await setLocalStorage({ themeId: repoSettings.theme });
  return repoSettings;
}

const SESSION_EXPIRED = 'Your GitHub session expired. Reconnect to resume syncing. Queued solutions are kept.';

interface AppState extends UserSettings {
  isLoading: boolean;
  isSyncing: boolean;
  /** GitHub profile, repositories or stats are being fetched while cached data is shown */
  isLoadingGithub: boolean;
  user: GitHubUser | null;
  repositories: GitHubRepo[];
  error: string | null;
  solvedCount: number;
  platformStats: Record<string, number>;
  /** Queued solutions waiting for the end of their contest */
  heldSubmissions: HeldSubmissions;
  updateInfo: { version: string } | null;
  isCheckingUpdate: boolean;
  showWhatsNew: boolean;
  dismissWhatsNew: () => Promise<void>;

  // Actions
  initialize: () => Promise<void>;
  login: (token: string) => Promise<void>;
  loginOAuth: () => Promise<void>;
  logout: () => Promise<void>;
  expireSession: () => Promise<void>;
  selectRepo: (repoFullName: string) => Promise<void>;
  setSyncOnAccept: (value: boolean) => Promise<void>;
  setSyncHistoricalOnView: (value: boolean) => Promise<void>;
  setDesktopNotifications: (value: boolean) => Promise<void>;
  setFolderLayout: (layout: UserSettings['folderLayout']) => Promise<void>;
  removeItemFromQueue: (id: string) => Promise<void>;
  clearQueue: (id?: string) => Promise<void>;
  refreshGithubData: (silent?: boolean) => Promise<void>;
  checkForUpdates: () => Promise<{ status: string; version?: string }>;
  applyUpdate: () => void;
}

export const useStore = create<AppState>((set, get) => ({
  githubToken: null,
  githubUser: null,
  selectedRepo: null,
  syncOnAccept: true,
  syncHistoricalOnView: false,
  desktopNotifications: false,
  folderLayout: 'difficulty',
  commitQueue: [],
  isLoading: true,
  isSyncing: false,
  isLoadingGithub: false,
  user: null,
  repositories: [],
  error: null,
  solvedCount: 0,
  platformStats: {},
  heldSubmissions: {},
  updateInfo: null,
  isCheckingUpdate: false,
  showWhatsNew: false,

  initialize: async () => {
    try {
      const settings = await storage.getSettings();
      const updateInfo = await storage.getUpdateInfo();

      // Phase 1: Load cached user/repos instantly
      const cached = await getLocalStorage([
        'cached_user',
        'cached_repos',
        'codesync_solved_count',
        'codesync_platform_stats',
        'codesync_is_syncing',
        HELD_KEY,
      ]);
      const cachedUser = (cached.cached_user as GitHubUser) || null;
      const cachedRepos = (cached.cached_repos as GitHubRepo[]) || [];
      const cachedSolvedCount = typeof cached.codesync_solved_count === 'number' ? cached.codesync_solved_count : 0;
      const cachedPlatformStats = (cached.codesync_platform_stats as Record<string, number>) || {};
      const cachedIsSyncing = typeof cached.codesync_is_syncing === 'boolean' ? cached.codesync_is_syncing : false;

      const currentVersion = getExtensionVersion();
      const shouldShowWhatsNew = settings.lastSeenVersion !== null
        ? settings.lastSeenVersion !== currentVersion
        : Boolean(settings.githubUser || settings.selectedRepo);

      // Immediately show UI with cached data (no loading flash)
      set({
        ...settings,
        updateInfo,
        showWhatsNew: shouldShowWhatsNew,
        user: cachedUser,
        repositories: cachedRepos,
        solvedCount: cachedSolvedCount,
        platformStats: cachedPlatformStats,
        heldSubmissions: (cached[HELD_KEY] as HeldSubmissions) || {},
        isSyncing: cachedIsSyncing,
        isLoadingGithub: Boolean(settings.githubToken),
        isLoading: false,
        error: null,
      });

      // Register storage listener once to sync changes dynamically from background process
      if (!isListenerRegistered && isChromeStorageAvailable() && chrome.storage.onChanged) {
        isListenerRegistered = true;
        chrome.storage.onChanged.addListener((changes, areaName) => {
          if (areaName === 'local') {
            devLog('CodeSync:Store', 'chrome.storage.onChanged fired:', Object.keys(changes));
            if (changes.settings) {
              devLog('CodeSync:Store', 'storage.onChanged detected settings update');
              storage.getSettings().then((decryptedSettings) => {
                console.log('[CodeSync:Store] Loaded decrypted settings. commitQueue length:', decryptedSettings.commitQueue?.length);
                const signedInElsewhere = !get().githubToken && !get().isLoading && Boolean(decryptedSettings.githubToken);
                set({
                  githubToken: decryptedSettings.githubToken,
                  githubUser: decryptedSettings.githubUser,
                  selectedRepo: decryptedSettings.selectedRepo,
                  syncOnAccept: decryptedSettings.syncOnAccept,
                  syncHistoricalOnView: decryptedSettings.syncHistoricalOnView,
                  desktopNotifications: decryptedSettings.desktopNotifications,
                  folderLayout: decryptedSettings.folderLayout,
                  theme: decryptedSettings.theme,
                  lastSeenVersion: decryptedSettings.lastSeenVersion,
                  commitQueue: decryptedSettings.commitQueue || [],
                });
                // Connected from another extension page: this one still needs the profile and repositories
                if (signedInElsewhere) void get().initialize();
              }).catch((err) => {
                console.error('[CodeSync:Store] Error getting decrypted settings on change:', err);
              });
            }
            if (changes.codesync_is_syncing) {
              devLog('CodeSync:Store', 'isSyncing changed to:', !!changes.codesync_is_syncing.newValue);
              set({ isSyncing: !!changes.codesync_is_syncing.newValue });
            }
            if (changes.codesync_solved_count) {
              devLog('CodeSync:Store', 'solvedCount changed to:', changes.codesync_solved_count.newValue);
              set({ solvedCount: changes.codesync_solved_count.newValue });
            }
            if (changes.codesync_platform_stats) {
              devLog('CodeSync:Store', 'platformStats changed to:', changes.codesync_platform_stats.newValue);
              set({ platformStats: changes.codesync_platform_stats.newValue || {} });
            }
            if (changes[HELD_KEY]) {
              set({ heldSubmissions: changes[HELD_KEY].newValue || {} });
            }
            if (changes.updateInfo) {
              set({ updateInfo: changes.updateInfo.newValue || null });
            }
          }
        });
      }

      // Phase 2: Silently refresh from GitHub API in background
      if (settings.githubToken) {
        try {
          devLog('CodeSync:Store', 'Phase 2: Fetching user and repositories from GitHub API');
          const client = new GitHubClient(settings.githubToken);
          const [user, repositories] = await Promise.all([
            client.getUser(),
            client.getRepositories(),
          ]);

          await setLocalStorage({ cached_user: user, cached_repos: repositories });
          set({ user, repositories, error: null });

          let selectedRepo = settings.selectedRepo;
          if (settings.githubUser !== user.login) {
            // Signed in from the background worker, possibly with a different account
            if (settings.githubUser) selectedRepo = null;
            await storage.updateSettings({ githubUser: user.login, selectedRepo });
            set({ githubUser: user.login, selectedRepo });
          }

          if (selectedRepo) {
            const statsResult = await fetchRepoSolvedCount(client, selectedRepo);
            if (statsResult.solved > 0) {
              set({
                solvedCount: statsResult.solved,
                platformStats: statsResult.platforms || (statsResult.solved > 0 ? { leetcode: statsResult.solved } : {}),
              });
            }
          }
        } catch (err) {
          devWarn('CodeSync:Store', 'Phase 2 GitHub API error:', err);
          if (isAuthError(err)) {
            console.warn('[CodeSync:Store] Revoked/expired token detected');
            await get().expireSession();
          } else {
            set({ error: (err as Error).message });
          }
        } finally {
          set({ isLoadingGithub: false });
        }
      }
    } catch (e) {
      set({ error: (e as Error).message, isLoading: false });
    }
  },

  login: async (token: string) => {
    set({ isLoading: true, error: null });
    try {
      const client = new GitHubClient(token);
      const [user, repositories] = await Promise.all([
        client.getUser(),
        client.getRepositories(),
      ]);

      const previousUser = (await storage.getSettings()).githubUser;
      await storage.updateSettings({
        githubToken: token,
        githubUser: user.login,
        // A repository picked by another account may not be writable for this one
        ...(previousUser && previousUser !== user.login ? { selectedRepo: null } : {}),
      });

      let solvedCount = 0;
      let platformStats: Record<string, number> = {};
      let repoSettings: Partial<UserSettings> | undefined;
      const settings = await storage.getSettings();
      if (settings.selectedRepo) {
        const statsResult = await fetchRepoSolvedCount(client, settings.selectedRepo);
        solvedCount = statsResult.solved;
        platformStats = statsResult.platforms || (solvedCount > 0 ? { leetcode: solvedCount } : {});
        repoSettings = await applyRepoSettings(statsResult.settings);
      }

      await setLocalStorage({
        cached_user: user,
        cached_repos: repositories,
        codesync_solved_count: solvedCount,
        codesync_platform_stats: platformStats,
      });

      set({
        githubToken: token,
        githubUser: user.login,
        selectedRepo: settings.selectedRepo,
        user,
        repositories,
        solvedCount,
        platformStats,
        ...(repoSettings || {}),
        isLoading: false,
        error: null,
      });
    } catch (e) {
      const errorMsg = isAuthError(e)
        ? 'Invalid or expired GitHub token. Please verify permissions (repo scope) and try again.'
        : (e as Error).message;
      set({ error: errorMsg, isLoading: false });
    }
  },

  loginOAuth: async () => {
    set({ isLoading: true, error: null });
    try {
      const oauth = new GitHubOAuth({
        clientId: import.meta.env.VITE_GITHUB_CLIENT_ID || '',
        proxyUrl: import.meta.env.VITE_OAUTH_PROXY_URL || 'https://codesync-oauth.chaitanyacharan07.workers.dev',
        scopes: ['repo'],
      });
      const token = await oauth.authenticate();
      if (token) {
        await get().login(token);
      } else {
        set({ isLoading: false, error: 'OAuth authentication failed or returned empty token' });
      }
    } catch (e) {
      set({ error: (e as Error).message, isLoading: false });
    }
  },

  /** Drops only the rejected token, so reconnecting continues where the user left off. */
  expireSession: async () => {
    await storage.updateSettings({ githubToken: null });
    await setLocalStorage({ codesync_is_syncing: false });
    set({ githubToken: null, isLoading: false, isLoadingGithub: false, isSyncing: false, error: SESSION_EXPIRED });
  },

  logout: async () => {
    const { commitQueue } = await storage.getSettings();
    await storage.clearSettings();
    await removeLocalStorage([
      'cached_user',
      'cached_repos',
      'codesync_solved_count',
      'codesync_platform_stats',
      // Source code must not outlive the account it was captured for
      'codesync_cf_captures',
      'codesync_cf_deferred',
      'codesync_cf_ledger',
      HELD_KEY,
      ...commitQueue.map((id) => `sub_${id}`),
    ]);
    await setLocalStorage({ codesync_is_syncing: false });

    set({
      githubToken: null,
      githubUser: null,
      selectedRepo: null,
      syncOnAccept: true,
      syncHistoricalOnView: false,
      desktopNotifications: false,
      folderLayout: 'difficulty',
      commitQueue: [],
      heldSubmissions: {},
      user: null,
      repositories: [],
      solvedCount: 0,
      platformStats: {},
      isLoading: false,
      isLoadingGithub: false,
      isSyncing: false,
      error: null,
    });
  },

  selectRepo: async (repoFullName: string) => {
    await storage.updateSettings({ selectedRepo: repoFullName });
    set({ selectedRepo: repoFullName, isLoadingGithub: true });

    let solvedCount = 0;
    let platformStats: Record<string, number> = {};
    let repoSettings: Partial<UserSettings> | undefined;
    const token = get().githubToken;
    if (token) {
      try {
        const client = new GitHubClient(token);
        const statsResult = await fetchRepoSolvedCount(client, repoFullName);
        solvedCount = statsResult.solved;
        platformStats = statsResult.platforms || (solvedCount > 0 ? { leetcode: solvedCount } : {});
        repoSettings = await applyRepoSettings(statsResult.settings);
      } catch (e) {
        if (isAuthError(e)) {
          await get().expireSession();
          return;
        }
      }
    }

    set({ solvedCount, platformStats, ...(repoSettings || {}), isLoadingGithub: false });
  },

  setSyncOnAccept: async (value: boolean) => {
    await storage.updateSettings({ syncOnAccept: value });
    set({ syncOnAccept: value });
  },

  setSyncHistoricalOnView: async (value: boolean) => {
    await storage.updateSettings({ syncHistoricalOnView: value });
    set({ syncHistoricalOnView: value });
  },

  setDesktopNotifications: async (value: boolean) => {
    await storage.updateSettings({ desktopNotifications: value });
    set({ desktopNotifications: value });
  },

  setFolderLayout: async (layout: UserSettings['folderLayout']) => {
    await storage.updateSettings({ folderLayout: layout });
    set({ folderLayout: layout });
  },

  removeItemFromQueue: async (id: string) => {
    const settings = await storage.getSettings();
    const updatedQueue = settings.commitQueue.filter(item => item !== id);
    await storage.updateSettings({ commitQueue: updatedQueue });

    const key = `sub_${id}`;
    await removeLocalStorage(key);
    if (updatedQueue.length === 0) {
      await setLocalStorage({ codesync_is_syncing: false });
    }

    set({
      commitQueue: updatedQueue,
      isSyncing: updatedQueue.length === 0 ? false : get().isSyncing,
    });
  },

  clearQueue: async () => {
    const settings = await storage.getSettings();
    const keysToRemove = settings.commitQueue.map(id => `sub_${id}`);

    await removeLocalStorage(keysToRemove);
    await setLocalStorage({ codesync_is_syncing: false });

    await storage.updateSettings({ commitQueue: [] });
    set({ commitQueue: [], isSyncing: false });
  },

  refreshGithubData: async (silent = false) => {
    if (!silent) set({ isLoading: true });
    set({ error: null });
    try {
      const token = get().githubToken;
      if (!token) return;

      const client = new GitHubClient(token);
      const [user, repositories] = await Promise.all([
        client.getUser(),
        client.getRepositories(),
      ]);

      await setLocalStorage({
        cached_user: user,
        cached_repos: repositories,
        last_github_refresh: Date.now(),
      });

      await storage.updateSettings({
        githubUser: user.login,
      });

      let solved = get().solvedCount;
      let platformStats = get().platformStats;
      const settings = await storage.getSettings();
      if (settings.selectedRepo) {
        const statsResult = await fetchRepoSolvedCount(client, settings.selectedRepo);
        solved = statsResult.solved;
        platformStats = statsResult.platforms || (solved > 0 ? { leetcode: solved } : {});
      }

      set({
        user,
        repositories,
        githubUser: user.login,
        solvedCount: solved,
        platformStats,
        error: null
      });
    } catch (e) {
      if (isAuthError(e)) {
        await get().expireSession();
        throw new GitHubAuthError('Session expired. Please reconnect your account.');
      }
      set({ error: (e as Error).message });
      throw e;
    } finally {
      if (!silent) set({ isLoading: false });
    }
  },

  checkForUpdates: async () => {
    set({ isCheckingUpdate: true });
    try {
      const response = await sendRuntimeMessage<{ status: string; version?: string }>({ action: 'CHECK_FOR_UPDATES' });
      set({ isCheckingUpdate: false });
      if (response?.status === 'update_available' && response?.version) {
        set({ updateInfo: { version: response.version } });
      }
      return response || { status: 'no_update' };
    } catch {
      set({ isCheckingUpdate: false });
      return { status: 'no_update' };
    }
  },

  dismissWhatsNew: async () => {
    const currentVersion = getExtensionVersion();
    await storage.updateSettings({ lastSeenVersion: currentVersion });
    set({ showWhatsNew: false, lastSeenVersion: currentVersion });
  },

  applyUpdate: () => {
    sendRuntimeMessage({ action: 'APPLY_UPDATE' }).catch(() => {
      window.location.reload();
    });
  },
}));
