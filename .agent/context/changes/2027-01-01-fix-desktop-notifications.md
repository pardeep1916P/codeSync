# Fix silent desktop notification failures and add permission/test check

## Changed files

- `src/queue/index.ts` — extracted `sendDesktopNotification()`, added `chrome.notifications.getPermissionLevel()` check, checked `chrome.runtime.lastError` instead of silent empty callbacks, and logged storage read errors.
- `src/options/Options.tsx` — when toggling **Desktop Notifications** ON, checks `chrome.notifications.getPermissionLevel()`, fires an immediate test notification if granted, and surfaces any OS/browser permission block or `chrome.runtime.lastError` in the UI toast.
- `.agent/context/changes/2027-01-01-fix-desktop-notifications.md` — this change record.

## Requirements affected

- `requirements/04-security-and-storage/STORAGE_AND_ENCRYPTION.md` (`desktopNotifications` setting behavior)
- `requirements/03-sync-and-github/QUEUE_AND_DEDUPLICATION.md` (`CommitQueue` notification hooks)

## Work completed

Eliminated silent failure paths in `CommitQueue` desktop notifications, added immediate permission checking and test-notification feedback in **Options**, and removed all temporary `[CodeSync:Notify:*]` debug trace logs after confirming notifications work once OS app notifications are enabled.

## Validation performed

- User verified live desktop notifications work after enabling OS app notifications.
- `npm run lint`, `npm run test -- --run`, `npm run build` (silent prod: `dist/ console.* count: 0`), and `python scripts/context/validate_context.py` run cleanly prior to commit.

## Remaining work

- None for desktop notifications.
