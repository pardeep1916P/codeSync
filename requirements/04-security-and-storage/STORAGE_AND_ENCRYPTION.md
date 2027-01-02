# Storage and Encryption

- **Status:** Implemented (working baseline)
- **Source:** `src/storage/index.ts`, `src/utils/crypto.ts`
- **Last updated:** 2027-01-01

## Requirements

- Encrypt all stored GitHub tokens at rest in `chrome.storage.local` using Web Crypto API (`crypto.subtle`) **AES-GCM (256-bit)**.
- Never use Node `crypto` polyfills or plaintext token storage.
- Maintain backward compatibility for `UserSettings` schema in `src/storage/index.ts` and preserve migration paths.
- Sync user preferences (`layout`, `syncOnAccept`, `syncHistoricalOnView`, `desktopNotifications`, `theme`) cleanly via `codesync_state`.
