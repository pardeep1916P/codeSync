import { Submission } from '../parser/types';
import { GitHubClient, isAuthError } from '../github/client';
import { ReadmeGenerator } from '../readme';
import { storage } from '../storage';
import { updateReadmeTable, computeGitSha, resolveFileExtension } from './readmeTable';
import { getLocalStorage } from '../utils/chrome';
import { holdContestSubmissions, readHeld } from './contestHold';
import { devLog, devWarn } from '../utils/logger';

export interface SyncResult {
  success: boolean;
  synced: number;
  /** Solutions kept in the queue because their contest is still running */
  held?: number;
  error?: string;
}

export class CommitQueue {
  private activeRun: Promise<SyncResult> | null = null;
  private rerunRequested = false;
  private enqueuePromise: Promise<void> = Promise.resolve();

  /**
   * Adds a submission to the queue.
   * If syncOnAccept is enabled, processes immediately.
   * Otherwise, the submission stays pending until manual sync or the periodic alarm.
   */
  async enqueue(submission: Submission): Promise<void> {
    const result = this.enqueuePromise.then(() => this.enqueueInternal(submission));
    // Keep the chain usable: one failed submission must not reject every later one
    this.enqueuePromise = result.catch(() => {});
    return result;
  }

  private async enqueueInternal(submission: Submission): Promise<void> {
    devLog('CodeSync:Queue', 'Starting enqueue for:', submission.id, submission.problem.title);
    const settings = await storage.getSettings();
    devLog('CodeSync:Queue', 'Current settings at enqueue:', {
      syncOnAccept: settings.syncOnAccept,
      queueLength: settings.commitQueue.length,
      currentQueue: settings.commitQueue,
    });
    
    // Check for duplicates of the exact same submission ID
    if (settings.commitQueue.includes(submission.id)) {
      devLog('CodeSync:Queue', 'Submission ID already in queue, skipping:', submission.id);
      return;
    }

    // Deduplicate: Find and remove any existing pending submission for the same problem slug
    const cleanedQueue: string[] = [];
    const keysToRemove: string[] = [];
    
    for (const id of settings.commitQueue) {
      const data = await this.getSubmissionData(id);
      const isSameProblem = data && data.problem && data.problem.slug === submission.problem.slug;
      if (isSameProblem && !submission.contest && data.contest) {
        // Seen again outside the contest page: it is still a solution to that contest
        submission = { ...submission, contest: data.contest };
      }
      const isSameLanguage = data && data.language && submission.language && data.language.toLowerCase().trim() === submission.language.toLowerCase().trim();
      
      if (isSameProblem && isSameLanguage) {
        devLog('CodeSync:Queue', 'Deduplicating previous pending submission for same problem:', id);
        keysToRemove.push(`sub_${id}`);
      } else {
        cleanedQueue.push(id);
      }
    }

    // Remove the old submission data from storage
    if (keysToRemove.length > 0) {
      if (typeof chrome !== 'undefined' && chrome.storage && chrome.storage.local) {
        await chrome.storage.local.remove(keysToRemove);
      } else {
        keysToRemove.forEach(k => localStorage.removeItem(k));
      }
    }

    // Store submission details temporarily
    devLog('CodeSync:Queue', 'Saving sub payload to storage:', `sub_${submission.id}`);
    if (typeof chrome !== 'undefined' && chrome.storage) {
      await chrome.storage.local.set({ [`sub_${submission.id}`]: submission });
    } else {
      localStorage.setItem(`sub_${submission.id}`, JSON.stringify(submission));
    }

    // Add to queue
    const updatedQueue = [...cleanedQueue, submission.id];
    devLog('CodeSync:Queue', 'Updating settings.commitQueue to:', updatedQueue);
    await storage.updateSettings({ commitQueue: updatedQueue });

    // Only process immediately if instant sync is enabled
    if (settings.syncOnAccept) {
      devLog('CodeSync:Queue', 'syncOnAccept is true, triggering processQueue()');
      await this.processQueue();
      if (submission.id in await readHeld()) {
        // Other solutions may have synced meanwhile
        const { commitQueue } = await storage.getSettings();
        this.notifyQueueUpdated(commitQueue.length, submission.problem.title, true);
      }
    } else {
      devLog('CodeSync:Queue', 'syncOnAccept is false, notifying queue updated with length:', updatedQueue.length);
      // Notify the popup that the queue updated so the count refreshes
      this.notifyQueueUpdated(updatedQueue.length, submission.problem.title);
    }
  }

  /**
   * Processes all pending submissions in chronological order using chained Git Tree commits
   * with a single deferred branch ref update at the end of the batch.
   */
  processQueue(): Promise<SyncResult> {
    if (this.activeRun) {
      devLog('CodeSync:Queue', 'processQueue already in progress, scheduling another pass');
      this.rerunRequested = true;
      return this.activeRun;
    }
    this.activeRun = this.drainQueue().finally(() => {
      this.activeRun = null;
    });
    return this.activeRun;
  }

  /** Repeats while submissions were added during a pass, so none has to wait for the alarm. */
  private async drainQueue(): Promise<SyncResult> {
    let synced = 0;
    let result: SyncResult;
    do {
      this.rerunRequested = false;
      result = await this.syncPending();
      synced += result.synced;
    } while (result.success && this.rerunRequested);
    return { ...result, synced };
  }

  private async syncPending(): Promise<SyncResult> {
    devLog('CodeSync:Queue', 'processQueue started');

    if (typeof chrome !== 'undefined' && chrome.storage && chrome.storage.local) {
      await chrome.storage.local.set({ codesync_is_syncing: true });
    }

    try {
      const settings = await storage.getSettings();
      if (!settings.githubToken || !settings.selectedRepo) {
        devWarn('CodeSync:Queue', 'Cannot process queue: missing token or repo');
        return {
          success: false,
          synced: 0,
          error: settings.githubToken ? 'Select a target repository first' : 'Connect your GitHub account first',
        };
      }

      const client = new GitHubClient(settings.githubToken);
      const repoFullName = settings.selectedRepo;
      const pendingIds = [...settings.commitQueue];
      devLog('CodeSync:Queue', 'Pending IDs to commit:', pendingIds);
      if (pendingIds.length === 0) {
        devLog('CodeSync:Queue', 'No pending IDs in queue to commit');
        return { success: true, synced: 0 };
      }

      // Load all pending submissions in parallel
      const rawSubmissions = await Promise.all(pendingIds.map(id => this.getSubmissionData(id)));
      const validSubmissions: Submission[] = [];
      for (let i = 0; i < pendingIds.length; i++) {
        const sub = rawSubmissions[i];
        if (!sub) {
          await this.removeIdFromQueue(pendingIds[i]);
        } else {
          validSubmissions.push(sub);
        }
      }

      const { ready, held } = await holdContestSubmissions(validSubmissions);
      const heldCount = Object.keys(held).length;
      if (ready.length === 0) {
        devLog('CodeSync:Queue', 'Nothing to commit now. Held for a running contest:', heldCount);
        return { success: true, synced: 0, held: heldCount };
      }

      // Commit chronologically, oldest to newest
      ready.sort((a, b) => (a.timestamp || 0) - (b.timestamp || 0));

      // Fetch entire repository sync context in ONE batched request (via GraphQL or parallel REST)
      devLog('CodeSync:Queue', 'Fetching sync context for repo:', repoFullName);
      const context = await client.fetchSyncContext(repoFullName);

      let workingReadme = context.rootReadmeContent;
      interface StatsData {
        shas: Record<string, Record<string, string>>;
        solved: number;
        codesync_state?: string;
        platforms?: Record<string, number>;
      }
      let workingStats: StatsData = {
        shas: {},
        solved: 0,
        platforms: {},
      };

      if (context.statsContent) {
        try {
          workingStats = JSON.parse(context.statsContent);
          if (!workingStats.shas) workingStats.shas = {};
          if (!workingStats.platforms) workingStats.platforms = {};
        } catch {
          workingStats = { shas: {}, solved: 0, platforms: {} };
        }
      }

      let currentLatestCommitSha = context.latestCommitSha;
      let currentBaseTreeSha = context.baseTreeSha;
      const processedIds: string[] = [];
      const problemTitles: string[] = [];
      const problemReadmeCache = new Map<string, string>();

      for (let i = 0; i < ready.length; i++) {
        const submission = ready[i];
        const isLastSubmission = (i === ready.length - 1);
        const problem = submission.problem;
        const platform = (submission.platform || problem.platform || 'leetcode').toLowerCase();
        const fileExtension = this.getFileExtension(submission.language, platform);
        const layout = settings.folderLayout || 'difficulty';
        let problemFolder = `${problem.slug}`;
        if (layout === 'platform') {
          problemFolder = `${platform}/${problem.slug}`;
        } else if (layout === 'difficulty') {
          problemFolder = `${platform}/${problem.difficulty || 'Medium'}/${problem.slug}`;
        }

        const codePath = `${problemFolder}/${problem.slug}.${fileExtension}`;
        const readmePath = `${problemFolder}/README.md`;

        // Check if this problem slug was already tracked
        const isNewProblem = !workingStats.shas[problem.slug];

        // Preserve existing multi-language solutions when updating a previously solved problem README
        let existingProblemReadme: string | null = problemReadmeCache.get(readmePath) || null;
        if (!existingProblemReadme && workingStats.shas[problem.slug]?.['README.md']) {
          try {
            const existingFile = await client.getFileContent(repoFullName, readmePath, context.branch);
            existingProblemReadme = existingFile?.content || null;
          } catch (err) {
            if (isAuthError(err)) throw err;
            existingProblemReadme = null;
          }
        }

        // Generate problem README and update table in memory
        const readmeContent = ReadmeGenerator.generate(problem, submission, existingProblemReadme);
        problemReadmeCache.set(readmePath, readmeContent);
        workingReadme = updateReadmeTable(workingReadme, problem, submission, repoFullName, problemFolder, fileExtension);

        // Compute Git SHAs
        const [codeSha, problemReadmeSha] = await Promise.all([
          computeGitSha(submission.code),
          computeGitSha(readmeContent),
        ]);

        workingStats.shas[problem.slug] = {
          ...(workingStats.shas[problem.slug] || {}),
          [`${problem.slug}.${fileExtension}`]: codeSha,
          "README.md": problemReadmeSha,
        };
        delete workingStats.shas[problem.slug]["difficulty"];

        if (isNewProblem) {
          if (!workingStats.platforms) workingStats.platforms = {};
          workingStats.platforms[platform] = (workingStats.platforms[platform] || 0) + 1;
        }

        const singleFilesToCommit: { path: string; content: string }[] = [
          { path: codePath, content: submission.code },
          { path: readmePath, content: readmeContent }
        ];

        // Finalize Root README and stats.json
        const finalReadme = workingReadme || '# Solutions\n';
        const rootReadmeSha = await computeGitSha(finalReadme);
        workingStats.shas["README.md"] = { "": rootReadmeSha };
        workingStats.solved = Object.keys(workingStats.shas).filter(k => k !== 'README.md' && k !== 'stats.json').length;

        // Ensure platforms total reflects solved count
        if (!workingStats.platforms) workingStats.platforms = {};
        const recordedPlatformTotal = Object.values(workingStats.platforms).reduce((sum, count) => sum + (count || 0), 0);
        if (recordedPlatformTotal < workingStats.solved) {
          workingStats.platforms.leetcode = (workingStats.platforms.leetcode || 0) + (workingStats.solved - recordedPlatformTotal);
        }

        const themeData = await getLocalStorage('themeId');
        const activeThemeId = (themeData as { themeId?: string }).themeId || settings.theme || 'amoled';

        const statePayload = {
          layout: settings.folderLayout || 'difficulty',
          syncOnAccept: settings.syncOnAccept ?? true,
          syncHistoricalOnView: settings.syncHistoricalOnView ?? false,
          desktopNotifications: settings.desktopNotifications ?? false,
          theme: activeThemeId,
        };
        try {
          const stateJson = JSON.stringify(statePayload);
          const encoded = typeof btoa !== 'undefined'
            ? btoa(Array.from(new TextEncoder().encode(stateJson), byte => String.fromCharCode(byte)).join(''))
            : Buffer.from(stateJson, 'utf8').toString('base64');
          workingStats.codesync_state = `cs:${encoded}`;
        } catch {
          // ignore encoding failure fallback
        }

        workingStats.shas["stats.json"] = { "": "" };
        let statsStr = JSON.stringify(workingStats, null, 2);
        const statsSha = await computeGitSha(statsStr);
        workingStats.shas["stats.json"] = { "": statsSha };
        statsStr = JSON.stringify(workingStats, null, 2);

        singleFilesToCommit.push(
          { path: 'README.md', content: finalReadme },
          { path: 'stats.json', content: statsStr }
        );

        const commitMessage = `feat(${platform}): add solution for ${problem.title}`;
        const authorDate = submission.timestamp ? new Date(submission.timestamp).toISOString() : undefined;

        devLog('CodeSync:Queue', `Creating commit for ${problem.title} with timestamp: ${authorDate}`);

        const result = await client.createCommit(repoFullName, {
          message: commitMessage,
          files: singleFilesToCommit,
          branch: context.branch,
          baseCommitSha: currentLatestCommitSha || undefined,
          baseTreeSha: currentBaseTreeSha || undefined,
          authorDate,
          author: settings.githubUser ? {
            name: settings.githubUser,
            email: `${settings.githubUser}@users.noreply.github.com`,
          } : undefined,
          updateRef: isLastSubmission,
        });

        currentLatestCommitSha = result.commitSha;
        currentBaseTreeSha = result.treeSha;

        processedIds.push(submission.id);
        problemTitles.push(problem.title);
      }

      // Update local stats count and platforms breakdown once after batch completion
      if (typeof chrome !== 'undefined' && chrome.storage && chrome.storage.local) {
        await chrome.storage.local.set({
          codesync_solved_count: workingStats.solved,
          codesync_platform_stats: workingStats.platforms,
        });
      }

      // Clean up individual submission data from storage in parallel
      await Promise.all(processedIds.map(id => this.clearSubmissionData(id)));

      // Update remaining queue
      const remainingQueue = (await storage.getSettings()).commitQueue.filter(id => !processedIds.includes(id));
      await storage.updateSettings({ commitQueue: remainingQueue });

      this.notifySyncResult(
        problemTitles.length === 1 ? problemTitles[0] : `${problemTitles.length} problems`,
        true
      );
      return { success: true, synced: processedIds.length, held: heldCount };
    } catch (error) {
      const message = (error as Error).message;
      this.notifySyncResult('Queue', false, message);
      return { success: false, synced: 0, error: message };
    } finally {
      if (typeof chrome !== 'undefined' && chrome.storage && chrome.storage.local) {
        await chrome.storage.local.set({ codesync_is_syncing: false });
      }
    }
  }

  private async getSubmissionData(id: string): Promise<Submission | null> {
    if (typeof chrome !== 'undefined' && chrome.storage) {
      const key = `sub_${id}`;
      const result = await chrome.storage.local.get(key);
      return result[key] || null;
    } else {
      const item = localStorage.getItem(`sub_${id}`);
      return item ? JSON.parse(item) : null;
    }
  }

  private async clearSubmissionData(id: string): Promise<void> {
    if (typeof chrome !== 'undefined' && chrome.storage) {
      await chrome.storage.local.remove(`sub_${id}`);
    } else {
      localStorage.removeItem(`sub_${id}`);
    }
  }

  private async removeIdFromQueue(id: string): Promise<void> {
    const settings = await storage.getSettings();
    const updatedQueue = settings.commitQueue.filter(qId => qId !== id);
    await storage.updateSettings({ commitQueue: updatedQueue });
  }

  getFileExtension(language: string, platform?: string): string {
    return resolveFileExtension(language, platform);
  }

  private sendDesktopNotification(idPrefix: string, title: string, message: string, priority: 0 | 1 | 2) {
    if (typeof chrome === 'undefined' || !chrome.notifications?.create) return;

    const iconUrl = typeof chrome.runtime?.getURL === 'function'
      ? chrome.runtime.getURL('icon-128.png')
      : 'icon-128.png';

    const dispatch = () => {
      chrome.notifications.create(`${idPrefix}_${Date.now()}`, {
        type: 'basic',
        iconUrl,
        title,
        message,
        priority,
      }, () => {
        if (chrome.runtime?.lastError) {
          devWarn('CodeSync:Queue', 'Notification failed:', chrome.runtime.lastError.message);
        }
      });
    };

    if (typeof chrome.notifications.getPermissionLevel === 'function') {
      chrome.notifications.getPermissionLevel((level) => {
        if (level === 'granted') {
          dispatch();
        } else {
          devWarn('CodeSync:Queue', 'Desktop notification permission is:', level);
        }
      });
    } else {
      dispatch();
    }
  }

  private notifySyncResult(problemTitle: string, success: boolean, errorMessage?: string) {
    if (typeof chrome !== 'undefined') {
      if (chrome.runtime && chrome.runtime.sendMessage) {
        chrome.runtime.sendMessage({
          action: success ? 'SYNC_SUCCESS' : 'SYNC_FAILED',
          payload: { problemTitle, error: errorMessage }
        }).catch(() => {
          // Ignore errors when popup is closed and no listener exists
        });
      }

      storage.getSettings().then((settings) => {
        if (settings.desktopNotifications) {
          this.sendDesktopNotification(
            'sync',
            success ? 'CodeSync - Sync Success' : 'CodeSync - Sync Failed',
            success
              ? `Successfully synced "${problemTitle}" to GitHub!`
              : `Failed to sync "${problemTitle}": ${errorMessage || 'Unknown error'}`,
            2
          );
        }
      }).catch((err) => {
        devWarn('CodeSync:Queue', 'Failed to read settings for sync notification:', err);
      });
    }
  }

  private notifyQueueUpdated(queueLength: number, problemTitle: string, held = false) {
    if (typeof chrome !== 'undefined') {
      if (chrome.runtime && chrome.runtime.sendMessage) {
        chrome.runtime.sendMessage({
          action: 'SUBMISSION_QUEUED',
          payload: { problemTitle, queueLength, held }
        }).catch(() => {
          // Ignore errors when popup is closed
        });
      }

      storage.getSettings().then((settings) => {
        if (settings.desktopNotifications) {
          this.sendDesktopNotification(
            'queued',
            'CodeSync - Submission Queued',
            held
              ? `"${problemTitle}" will sync after the contest has ended.`
              : `"${problemTitle}" added to queue (${queueLength} pending). Sync manually or wait for auto-sync.`,
            1
          );
        }
      }).catch((err) => {
        devWarn('CodeSync:Queue', 'Failed to read settings for queue notification:', err);
      });
    }
  }
}
