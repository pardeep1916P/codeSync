import { CommitQueue } from '../queue';
import { Submission } from '../parser/types';
import { storage } from '../storage';
import { devLog, isLoggingEnabled } from '../utils/logger';

const queue = new CommitQueue();

console.log('[CodeSync:Background] Service worker initialized');

// Ensure sync state lock is cleanly cleared when the service worker initializes
if (typeof chrome !== 'undefined' && chrome.storage?.local) {
  chrome.storage.local.set({ codesync_is_syncing: false }).catch((err) => {
    console.warn('[CodeSync:Background] Failed to clear sync lock on init:', err);
  });
}

// Listen for browser / extension startup
if (typeof chrome !== 'undefined' && chrome.runtime?.onStartup) {
  chrome.runtime.onStartup.addListener(() => {
    console.log('[CodeSync:Background] Browser/extension startup event');
    if (chrome.storage?.local) {
      chrome.storage.local.set({ codesync_is_syncing: false }).catch((err) => {
        console.warn('[CodeSync:Background] Failed to clear sync lock on startup:', err);
      });
    }
  });
}

// Listen for runtime extension installation
chrome.runtime.onInstalled.addListener(async (details) => {
  console.log('[CodeSync:Background] onInstalled triggered:', details?.reason, details?.previousVersion || '');
  if (chrome.storage?.local) {
    chrome.storage.local.set({ codesync_is_syncing: false }).catch(() => {});
  }

  // Set up an alarm to process the queue periodically (every 5 minutes)
  chrome.alarms.create('process-queue-alarm', { periodInMinutes: 5 });

  // Set up an alarm to check for extension updates periodically (every 60 minutes)
  chrome.alarms.create('check-updates-alarm', { periodInMinutes: 60 });

  // Programmatically inject content script into all active supported platform tabs
  try {
    const tabs = await chrome.tabs.query({
      url: [
        '*://*.leetcode.com/*',
        '*://leetcode.com/*',
        '*://*.leetcode.cn/*',
        '*://leetcode.cn/*',
        '*://*.codechef.com/*',
        '*://*.codeforces.com/*',
        '*://*.codeforces.net/*',
        '*://*.hackerrank.com/*',
        '*://*.geeksforgeeks.org/*'
      ]
    });
    console.log(`[CodeSync:Background] Found ${tabs.length} open supported platform tab(s) for script injection`);
    for (const tab of tabs) {
      if (tab.id && tab.url && !tab.url.startsWith('chrome://')) {
        await chrome.scripting.executeScript({
          target: { tabId: tab.id },
          world: 'MAIN',
          files: ['interceptor.js']
        }).then(() => {
          console.log('[CodeSync:Background] Injected interceptor.js (MAIN) into tab:', tab.id, tab.url);
        }).catch((err) => {
          console.warn('[CodeSync:Background] Failed to inject interceptor.js into tab:', tab.id, tab.url, err?.message || err);
        });
        await chrome.scripting.executeScript({
          target: { tabId: tab.id },
          files: ['content.js']
        }).then(() => {
          console.log('[CodeSync:Background] Injected content.js into tab:', tab.id, tab.url);
        }).catch((err) => {
          console.warn('[CodeSync:Background] Failed to inject content.js into tab:', tab.id, tab.url, err?.message || err);
        });
      }
    }
  } catch (err) {
    console.warn('[CodeSync:Background] Error querying tabs onInstalled:', err);
  }
});

// Listen for background update downloads from Chrome Web Store
if (typeof chrome !== 'undefined' && chrome.runtime && chrome.runtime.onUpdateAvailable) {
  chrome.runtime.onUpdateAvailable.addListener((details) => {
    storage.setUpdateInfo({ version: details.version }).catch(() => {});
  });
}

// Listen for alarm triggers
chrome.alarms.onAlarm.addListener((alarm) => {
  console.log('[CodeSync:Background] Alarm triggered:', alarm.name);
  if (alarm.name === 'process-queue-alarm') {
    storage.getSettings().then((settings) => {
      console.log('[CodeSync:Background] process-queue-alarm syncOnAccept:', settings.syncOnAccept, 'queueLength:', settings.commitQueue?.length ?? 0);
      if (settings.syncOnAccept) {
        queue.processQueue().catch((err) => {
          console.error('[CodeSync:Background] process-queue-alarm processQueue failed:', err);
        });
      }
    }).catch((err) => {
      console.error('[CodeSync:Background] process-queue-alarm getSettings failed:', err);
    });
  }

  if (alarm.name === 'check-updates-alarm') {
    if (typeof chrome !== 'undefined' && chrome.runtime && chrome.runtime.requestUpdateCheck) {
      chrome.runtime.requestUpdateCheck((status, details) => {
        if (status === 'update_available' && details?.version) {
          storage.setUpdateInfo({ version: details.version }).catch(() => {});
        }
      });
    }
  }
});

// Listen for messages from content scripts or UI panels
chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message.action === 'LOG') {
    const { level, prefix, args } = message.payload || {};
    if (!isLoggingEnabled() && level !== 'error') return false;
    const formattedPrefix = `[${prefix || 'CodeSync'}]`;
    if (level === 'warn') {
      console.warn(formattedPrefix, ...(args || []));
    } else if (level === 'error') {
      console.error(formattedPrefix, ...(args || []));
    } else {
      console.log(formattedPrefix, ...(args || []));
    }
    return false;
  }

  if (message.action === 'ENQUEUE_SUBMISSION') {
    const submission = message.payload as Submission;
    console.log('[CodeSync:Background] Received ENQUEUE_SUBMISSION:', {
      id: submission?.id,
      platform: submission?.platform || submission?.problem?.platform || 'unknown',
      title: submission?.problem?.title,
      language: submission?.language,
      difficulty: submission?.problem?.difficulty,
      codeLength: submission?.code?.length ?? 0,
    });
    
    queue.enqueue(submission)
      .then(() => {
        devLog('CodeSync:Background', 'Successfully processed enqueue for:', submission?.id);
        sendResponse({ success: true });
      })
      .catch((err) => {
        console.error('[CodeSync:Background] Error enqueuing submission:', err);
        sendResponse({ success: false, error: err.message });
      });
    
    return true; // Keep message port open for async response
  }

  if (message.action === 'TRIGGER_SYNC') {
    devLog('CodeSync:Background', 'Received TRIGGER_SYNC');
    queue.processQueue()
      .then((result) => {
        console.log('[CodeSync:Background] TRIGGER_SYNC finished:', result);
        sendResponse(result);
      })
      .catch((err) => {
        console.error('[CodeSync:Background] TRIGGER_SYNC failed:', err);
        sendResponse({ success: false, error: err.message });
      });
    
    return true;
  }

  if (message.action === 'CHECK_FOR_UPDATES') {
    console.log('[CodeSync:Background] Received CHECK_FOR_UPDATES');
    if (typeof chrome !== 'undefined' && chrome.runtime && chrome.runtime.requestUpdateCheck) {
      chrome.runtime.requestUpdateCheck((status, details) => {
        console.log('[CodeSync:Background] Update check result:', status, details?.version || '');
        if (status === 'update_available' && details?.version) {
          storage.setUpdateInfo({ version: details.version }).catch(() => {});
          sendResponse({ status: 'update_available', version: details.version });
        } else {
          sendResponse({ status, version: details?.version });
        }
      });
    } else {
      sendResponse({ status: 'no_update' });
    }
    return true;
  }

  if (message.action === 'START_OAUTH_FLOW') {
    console.log('[CodeSync:Background] Received START_OAUTH_FLOW');
    const clientId = (message.payload?.clientId as string) || 'Ov23liu5G6Wn6s2zUBnc';
    const proxyUrl = (message.payload?.proxyUrl as string) || 'https://codesync-oauth.chaitanyacharan07.workers.dev';
    const redirectUri = typeof chrome !== 'undefined' && chrome.identity
      ? chrome.identity.getRedirectURL()
      : 'https://' + chrome.runtime.id + '.chromiumapp.org/';

    const authUrl = `https://github.com/login/oauth/authorize?client_id=${clientId}&scope=${encodeURIComponent(
      'repo'
    )}&redirect_uri=${encodeURIComponent(`${proxyUrl}/callback`)}&state=${encodeURIComponent(redirectUri)}&prompt=select_account`;

    chrome.identity.launchWebAuthFlow(
      {
        url: authUrl,
        interactive: true,
      },
      async (redirectUrl) => {
        if (chrome.runtime.lastError) {
          sendResponse({ success: false, error: chrome.runtime.lastError.message });
          return;
        }

        if (!redirectUrl) {
          sendResponse({ success: false, error: 'No redirect URL returned' });
          return;
        }

        try {
          const url = new URL(redirectUrl);
          const hashParams = new URLSearchParams(url.hash.replace(/^#/, ''));
          const token = url.searchParams.get('access_token') || hashParams.get('access_token');
          const error = url.searchParams.get('error_description') || url.searchParams.get('error') || hashParams.get('error');

          if (error) {
            sendResponse({ success: false, error });
            return;
          }

          if (token) {
            // The popup closes as soon as the GitHub window takes focus, so it cannot be
            // relied on to receive and store the token
            await storage.updateSettings({ githubToken: token });
            sendResponse({ success: true, token });
            return;
          }

          sendResponse({ success: false, error: `Invalid response URL: ${redirectUrl}` });
        } catch (e) {
          sendResponse({ success: false, error: (e as Error).message });
        }
      }
    );

    return true; // Keep async response channel open
  }

  if (message.action === 'APPLY_UPDATE') {
    console.log('[CodeSync:Background] Received APPLY_UPDATE — reloading extension');
    storage.setUpdateInfo(null).then(() => {
      if (typeof chrome !== 'undefined' && chrome.runtime && chrome.runtime.reload) {
        chrome.runtime.reload();
      }
      sendResponse({ success: true });
    }).catch(() => {
      sendResponse({ success: false });
    });
    return true;
  }

  console.log('[CodeSync:Background] Unhandled message action:', message?.action);
  return false;
});
