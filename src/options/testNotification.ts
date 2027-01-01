/** Sends a sample notification. Resolves with the reason when Chrome or the OS blocks it. */
export async function sendTestNotification(): Promise<string | null> {
  if (typeof chrome === 'undefined' || !chrome.notifications?.create) {
    return 'Notifications are not available in this browser.';
  }

  const level = await new Promise<string>((resolve) => {
    if (typeof chrome.notifications.getPermissionLevel !== 'function') resolve('granted');
    else chrome.notifications.getPermissionLevel(resolve);
  });
  if (level !== 'granted') {
    return 'Blocked by browser or system settings. Allow notifications for your browser.';
  }

  return new Promise((resolve) => {
    chrome.notifications.create(`test_${Date.now()}`, {
      type: 'basic',
      iconUrl: chrome.runtime.getURL('icon-128.png'),
      title: 'CodeSync',
      message: 'Desktop notifications are enabled.',
      priority: 1,
    }, () => {
      const error = chrome.runtime.lastError;
      resolve(error ? `Notification blocked: ${error.message}` : null);
    });
  });
}
