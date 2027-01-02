/**
 * Get the current extension version dynamically from manifest
 */
export function getExtensionVersion(): string {
  if (typeof chrome !== 'undefined' && chrome.runtime && chrome.runtime.getManifest) {
    try {
      const manifest = chrome.runtime.getManifest();
      return manifest.version || '2.0.0';
    } catch {
      return '2.0.0';
    }
  }
  return '2.0.0';
}
