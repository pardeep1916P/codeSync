# Known Issues

- **Last updated:** 2027-01-01

## Verified platform integration issues (from static audit of `src/content/` & `src/platforms/`)

1. **CodeChef difficulty always defaults to `'Medium'`** — `src/content/index.ts` calls `codeChefAdapter.normalizeDifficulty()` with no argument (`line 368`).
2. **Codeforces DOM fallback generates non-deterministic IDs** — `src/content/index.ts` passes `submissionId: \`dom_${Date.now()}\`` every 5 seconds while `.verdict-accepted` is visible, risking duplicate enqueues.
3. **Codeforces & CodeChef write placeholder comments when code scraping fails** — both fall back to `extractPageCode()` DOM selectors and emit `// Codeforces Submission #...` or `// CodeChef Submission #...` stubs instead of fetching real submitted source.
4. **CodeChef lacks XHR interception & DOM fallback** — `src/content/interceptor.ts` only checks `fetch` for CodeChef; `src/content/index.ts` has no CodeChef DOM fallback.
5. **Codeforces & CodeChef lack historical submission guards** — neither checks `syncHistoricalOnView` for submissions older than 5 minutes.
6. **HackerRank live QA pending** — adapter, XHR/fetch interception on `/rest/contests/{contest}/challenges/{slug}/submissions`, challenge metadata pre-cache/fetch, historical guard, language/difficulty normalization, and unit tests are now implemented; awaiting live Chrome Accepted-submission verification (confirming exact `model.status`, `model.code`, and `model.created_at` fields).
7. **GeeksforGeeks live capture — RESOLVED & VERIFIED** — live submission capture via `practiceapiorigin.geeksforgeeks.org/api/latest/problems/{slug}/submit/compile` and `/submission/submit/result` confirmed working end-to-end by user on `fix/platform-integrations`.
8. **NeetCode exists only in `PlatformId` union** — no adapter, registry entry, manifest match, or interceptor exists.

## Non-code documentation / housekeeping issues

9. **`document.md` previously contained a hardcoded `file:///c:/Users/...` local link** — fixed in this restructure.
10. **`AGENTS.md` previously listed version `1.2.1`** instead of `1.3.0` — fixed in this restructure.
11. **`SECURITY.md` contains unedited GitHub template placeholder text** (versions `5.1.x` / `4.0.x`) — tracked as low-priority task `T-06`.
12. **`python3` alias is missing on Windows host** — only `python` (`Python 3.11.0`) is installed locally; CI uses `python3` on Ubuntu.
13. **`vite.config.ts` production log stripping — FIXED** — configured Vite 8 / Rolldown `output.minify.compress: { dropConsole: true, dropDebugger: true }` when `mode === 'production'` and `VITE_ENABLE_LOGS !== 'true'`. Verified `PROD console.* count: 0` vs `VITE_ENABLE_LOGS=true console.* count: 8`.
14. **`onInstalled` script injection previously skipped `interceptor.js`** — fixed in `src/background/index.ts` (now injects `interceptor.js` with `world: 'MAIN'` before `content.js` on already-open tabs).
