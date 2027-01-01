import { CommitQueue } from '../queue';
import { Submission } from '../parser/types';
import { storage } from '../storage';
import { devLog, isLoggingEnabled } from '../utils/logger';

const queue = new CommitQueue();

// Ensure sync state lock is cleanly cleared when the service worker initializes
if (typeof chrome !== 'undefined' && chrome.storage?.local) {
  chrome.storage.local.set({ codesync_is_syncing: false }).catch(() => {});
}

// Listen for browser / extension startup
if (typeof chrome !== 'undefined' && chrome.runtime?.onStartup) {
  chrome.runtime.onStartup.addListener(() => {
    if (chrome.storage?.local) {
      chrome.storage.local.set({ codesync_is_syncing: false }).catch(() => {});
    }
  });
}

// Listen for runtime extension installation
chrome.runtime.onInstalled.addListener(async () => {
  if (chrome.storage?.local) {
    chrome.storage.local.set({ codesync_is_syncing: false }).catch(() => {});
  }

  // Set up an alarm to process the queue periodically (every 5 minutes)
  chrome.alarms.create('process-queue-alarm', { periodInMinutes: 5 });

  // Set up an alarm to check for extension updates periodically (every 60 minutes)
  chrome.alarms.create('check-updates-alarm', { periodInMinutes: 60 });

  // Programmatically inject content script into all active LeetCode tabs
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
    for (const tab of tabs) {
      if (tab.id && tab.url && !tab.url.startsWith('chrome://')) {
        await chrome.scripting.executeScript({
          target: { tabId: tab.id },
          files: ['content.js']
        }).catch(() => {
          // Silent catch
        });
      }
    }
  } catch (err) {
    // Silent catch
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
  if (alarm.name === 'process-queue-alarm') {
    storage.getSettings().then((settings) => {
      if (settings.syncOnAccept) {
        queue.processQueue().catch(() => {});
      }
    }).catch(() => {});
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
    devLog('CodeSync:Background', 'Received ENQUEUE_SUBMISSION for:', submission?.id, submission?.problem?.title);
    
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
      .then(() => {
        devLog('CodeSync:Background', 'TRIGGER_SYNC completed successfully');
        sendResponse({ success: true });
      })
      .catch((err) => {
        console.error('[CodeSync:Background] TRIGGER_SYNC failed:', err);
        sendResponse({ success: false, error: err.message });
      });
    
    return true;
  }

  if (message.action === 'CHECK_FOR_UPDATES') {
    if (typeof chrome !== 'undefined' && chrome.runtime && chrome.runtime.requestUpdateCheck) {
      chrome.runtime.requestUpdateCheck((status, details) => {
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

  return false;
});
