# Architecture Snapshot

- **Last updated:** 2027-01-02
- **Source of truth:** [`requirements/01-architecture/SYSTEM_ARCHITECTURE.md`](../../requirements/01-architecture/SYSTEM_ARCHITECTURE.md)

## Implemented boundaries today

- **MAIN world (`src/content/interceptor.ts`):** Patches `window.fetch` and `XMLHttpRequest` at `document_start`. Handles LeetCode, CodeChef, HackerRank and GeeksforGeeks (fetch + XHR) and the Codeforces source popup (XHR).
- **ISOLATED world (`src/content/index.ts`):** Listens for `window.postMessage` events, keeps `LRUCache(50)` for LeetCode question metadata and `LRUCache(200)` for processed submission IDs, enforces the historical guard per platform, and runs 5-second DOM polling for LeetCode. Codeforces has its own `CodeforcesWatcher` (`src/content/codeforces.ts`): submit-form capture, public API polling, contest hold-back and a per-repository ledger.
- **Platform adapters (`src/platforms/`):** Five registered adapters (`leetcode`, `codeforces`, `hackerrank`, `geeksforgeeks`, `codechef`) implementing `PlatformAdapter`; `'neetcode'` is in the `PlatformId` union type only.
- **Queue, README, GitHub, Storage, Store, UI:** Decoupled and working baseline (`src/queue/`, `src/readme/`, `src/github/`, `src/storage/`, `src/store/`, `src/popup/`, `src/options/`).
- **Contest hold-back:** `src/queue/contestHold.ts` keeps LeetCode, CodeChef and HackerRank submissions with a running contest in the queue; `src/platforms/contests.ts` looks up contest times. Codeforces does this in its own watcher.
- **Build guard:** `vite.config.ts` fails the build if `content.js` or `interceptor.js` contains an `import`, because both run as classic scripts.
- **CI/CD:** `.github/workflows/release.yml` runs on `src/**`, `public/**`, `package.json`, build configs. `.github/workflows/validate-context.yml` validates `.agent/context/` on pull requests.
