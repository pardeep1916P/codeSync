# Module Specification

- **Status:** Implemented
- **Last updated:** 2027-01-02

| Module | Path | Responsibility |
| :--- | :--- | :--- |
| Background worker | `src/background/index.ts` | MV3 service worker lifecycle, alarms, `ENQUEUE_SUBMISSION` handling, `LOG` relay, update checks/reload |
| MAIN-world interceptor | `src/content/interceptor.ts` | Monkey-patches `window.fetch` and `XMLHttpRequest` at `document_start`, clones responses non-destructively, emits typed `window.postMessage` events |
| ISOLATED content bridge | `src/content/index.ts` | Listens for interceptor messages, manages `LRUCache` metadata & dedup trackers, fetches missing details, enforces historical guard, runs fallback DOM checks, dispatches `ENQUEUE_SUBMISSION` |
| Codeforces watcher | `src/content/codeforces.ts` | Submit-form capture, public API polling, historical guard, contest hold-back, per-repository ledger |
| Platform adapters | `src/platforms/` | `PlatformAdapter` contract (`types.ts`), lookup registry (`registry.ts`), and per-platform adapters (`leetcode`, `codeforces`, `hackerrank`, `geeksforgeeks`, `codechef`) |
| Parsers | `src/parser/` | Pure normalization helpers for descriptions and metadata (currently `leetcode.ts` + tests) |
| Commit queue | `src/queue/index.ts` | FIFO submission queue, problem+language deduplication, folder layout resolution, bulk atomic Git tree commits, `stats.json` updates |
| Contest hold-back | `src/queue/contestHold.ts`, `src/platforms/contests.ts` | Keeps solutions to a running contest in the queue until it has ended |
| README table | `src/queue/readmeTable.ts` | Generates and updates the root repository README index table |
| Problem README | `src/readme/index.ts` | Generates Markdown solution README files per problem |
| GitHub client | `src/github/` | Batched GraphQL state lookup, REST/Git Trees API commits with authentic `author.date`/`committer.date`, OAuth proxy integration |
| Storage | `src/storage/index.ts` | Typed `chrome.storage.local` wrapper, `UserSettings` schema, legacy migrations, AES-GCM encrypted tokens |
| Store | `src/store/index.ts` | Zustand reactive store with cross-context sync, platform stats state, `codesync_state` encode/decode, What's New tracking |
| Popup UI | `src/popup/` | Modular dashboard UI (`Header`, `UpdateBanner`, `UserProfileCard`, `RepoSelector`, `SyncControl`, `AuthForm`, `ConfirmModal`, `WhatsNewModal`, `Footer`, `PlatformStatsAggregator`) |
| Options UI | `src/options/` | Full configuration view including layout selector, sync toggles, theme picker, and platform activity grid |
| Shared UI | `src/components/` | `Button`, `Modal`, `ConfirmModal`, `Toast`, `ErrorBanner`, `LoadingScreen`, `PatForm`, `RepoDropdown`, `ThemeList`, `UserAvatar`, icons, Radix UI `label`/`switch`, and `hooks.ts` (theme, toast, popover, confirm, sync messages) |
| Utilities | `src/utils/` | `crypto.ts` (AES-GCM), `html.ts` (HTML-to-Markdown), `languages.ts`, `logger.ts`, `lru.ts`, `chrome.ts`, `version.ts` |
