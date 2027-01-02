/* eslint-disable @typescript-eslint/no-explicit-any */
export function isLoggingEnabled(): boolean {
  try {
    return !import.meta.env.PROD || import.meta.env.VITE_ENABLE_LOGS === 'true';
  } catch {
    return false;
  }
}

export function devLog(prefix: string, ...args: any[]) {
  if (!isLoggingEnabled()) return;
  console.log(`[${prefix}]`, ...args);
}

export function devWarn(prefix: string, ...args: any[]) {
  if (!isLoggingEnabled()) return;
  console.warn(`[${prefix}]`, ...args);
}

export function logToBackground(prefix: string, ...args: any[]) {
  if (!isLoggingEnabled()) return;
  console.log(`[${prefix}]`, ...args);
  try {
    if (typeof chrome !== 'undefined' && chrome.runtime && chrome.runtime.sendMessage) {
      chrome.runtime.sendMessage({
        action: 'LOG',
        payload: { level: 'log', prefix, args }
      }).catch(() => {});
    }
  } catch {
    // Ignore runtime messaging errors
  }
}

export function warnToBackground(prefix: string, ...args: any[]) {
  if (!isLoggingEnabled()) return;
  console.warn(`[${prefix}]`, ...args);
  try {
    if (typeof chrome !== 'undefined' && chrome.runtime && chrome.runtime.sendMessage) {
      chrome.runtime.sendMessage({
        action: 'LOG',
        payload: { level: 'warn', prefix, args }
      }).catch(() => {});
    }
  } catch {
    // Ignore runtime messaging errors
  }
}

export function errorToBackground(prefix: string, ...args: any[]) {
  console.error(`[${prefix}]`, ...args);
  try {
    if (typeof chrome !== 'undefined' && chrome.runtime && chrome.runtime.sendMessage) {
      chrome.runtime.sendMessage({
        action: 'LOG',
        payload: { level: 'error', prefix, args }
      }).catch(() => {});
    }
  } catch {
    // Ignore runtime messaging errors
  }
}
