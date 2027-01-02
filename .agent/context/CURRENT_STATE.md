# Current State

- **Last updated:** 2027-01-02
- **Version:** `2.0.0` (`package.json` and `public/manifest.json`)
- **Active branch:** `fix/platform-integrations` (branched from `main` at `29c3067`; merged with `origin/main` at `c74a73b` on 2027-01-02, see [`changes/2027-01-02-merge-main-refresh-docs.md`](changes/2027-01-02-merge-main-refresh-docs.md))

## What exists and works today

- **LeetCode end-to-end sync:** Working baseline (MAIN-world fetch/XHR interception, GraphQL detail fetcher, LRU metadata cache, historical guard, DOM fallback, `CommitQueue`, Git Trees API with authentic timestamps).
- **Core extension platform:** MV3 background service worker, zero-client-secret OAuth proxy + PAT login, AES-GCM (256-bit) encrypted storage, Zustand cross-context store, `codesync_state` cross-device sync, 15+ themes, Popup & Options UI, multi-platform `stats.json` breakdown, and GitHub Pages showcase (`docs/`).
- **Codeforces, CodeChef, HackerRank and GeeksforGeeks live sync:** user live-confirmed.
- **Dashboard UI:** shared `Modal`, `Toast`, `RepoDropdown`, `ThemeList`, `PatForm` and hooks in `src/components/`, used by both the popup and the options page.
- **Manifest permissions:** `public/manifest.json` already declares host permissions and `interceptor.js`/`content.js` matches for `leetcode.com`, `leetcode.cn`, `codechef.com`, `codeforces.com`, `codeforces.net`, `hackerrank.com`, and `geeksforgeeks.org`.
- **Agent & docs ecosystem:** Consolidated under `.agent/` + root `requirements/` + `scripts/context/validate_context.py`, modeled on `pardeep1916P/FormaUI`.

## What is incomplete (target for this branch)

- **Codeforces:** the accepted-submission sync is confirmed; the contest hold-back, History Sync and rejected verdicts are covered by unit tests only. See [`changes/2027-01-02-codeforces-live-verification.md`](changes/2027-01-02-codeforces-live-verification.md).
- **HackerRank:** the accepted-submission sync is confirmed; History Sync and rejected verdicts were not tried live.
- **Contest hold-back:** not tried in a live contest yet. See [`changes/2027-01-02-contest-hold-back.md`](changes/2027-01-02-contest-hold-back.md).
- Open problems are tracked in [`KNOWN_ISSUES.md`](KNOWN_ISSUES.md).
