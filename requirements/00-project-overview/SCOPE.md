# Scope

- **Status:** Approved
- **Last updated:** 2027-01-01

## Active branch scope (`fix/platform-integrations`)

### Frozen (working baseline — do not break or refactor unnecessarily)

- LeetCode interception (`src/content/interceptor.ts` LeetCode branch + `src/content/index.ts` LeetCode handler + `src/platforms/leetcode/` + `src/parser/leetcode.ts`)
- Background service worker lifecycle (`src/background/`)
- `CommitQueue`, deduplication, README table, and `stats.json` aggregation (`src/queue/`, `src/readme/`)
- GitHub REST/GraphQL client and zero-client-secret OAuth (`src/github/`)
- Storage wrapper & AES-GCM encryption (`src/storage/`, `src/utils/crypto.ts`)
- Zustand state store & `codesync_state` cross-device sync (`src/store/`)
- Popup, Options UI, themes, and GitHub Pages showcase (`src/popup/`, `src/options/`, `src/styles/`, `docs/`)

### In scope (next implementation phase on this branch)

- Adapting **Codeforces** capture, real source code extraction, language/rating/timestamp normalization, deduplication, and tests.
- Adapting **CodeChef** capture (fetch + XHR), rating/difficulty passing, real source code extraction, DOM fallback, and tests.
- Implementing **HackerRank** interception, content handler, metadata/code extraction, difficulty normalization, and tests.
- Implementing **GeeksforGeeks** interception, content handler, metadata/code extraction, difficulty normalization, and tests.
- Refactoring non-LeetCode platform capture logic into clean, platform-scoped modules if needed — while keeping LeetCode behavior untouched.

### Deferred / out of scope right now

- Full **NeetCode** adapter implementation (tracked as a `PlatformId` union member only).
- AI problem summaries / complexity analysis.
- Custom commit message templates and streak graph analytics.
