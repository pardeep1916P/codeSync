# Architecture Snapshot

- **Last updated:** 2027-01-01
- **Source of truth:** [`requirements/01-architecture/SYSTEM_ARCHITECTURE.md`](../../requirements/01-architecture/SYSTEM_ARCHITECTURE.md)

## Implemented boundaries today

- **MAIN world (`src/content/interceptor.ts`):** Patches `window.fetch` and `XMLHttpRequest` at `document_start`. Currently handles LeetCode (fetch + XHR), Codeforces (fetch + minimal XHR), and CodeChef (fetch only). **Zero** handling for HackerRank or GeeksforGeeks.
- **ISOLATED world (`src/content/index.ts`):** Listens for `window.postMessage` events, keeps `LRUCache(50)` for LeetCode question metadata and `LRUCache(200)` for processed submission IDs, enforces historical guard on LeetCode only, handles Codeforces/CodeChef with DOM code scraping fallback, and runs 5-second DOM polling for LeetCode and Codeforces.
- **Platform adapters (`src/platforms/`):** Five registered adapters (`leetcode`, `codeforces`, `hackerrank`, `geeksforgeeks`, `codechef`) implementing `PlatformAdapter`; `'neetcode'` is in the `PlatformId` union type only.
- **Queue, README, GitHub, Storage, Store, UI:** Decoupled and working baseline (`src/queue/`, `src/readme/`, `src/github/`, `src/storage/`, `src/store/`, `src/popup/`, `src/options/`).
- **CI/CD:** `.github/workflows/release.yml` runs on `src/**`, `public/**`, `package.json`, build configs. `.github/workflows/validate-context.yml` validates `.agent/context/` on pull requests.
