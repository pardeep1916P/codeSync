# Known Issues

- **Last updated:** 2027-01-01

## Verified platform integration issues (from static audit of `src/content/` & `src/platforms/`)

1. **CodeChef difficulty normalization — RESOLVED & VERIFIED** — `src/content/index.ts` now extracts rating/label from DOM/payload and passes it into `codeChefAdapter.normalizeDifficulty(rawDifficulty)`; user confirmed CodeChef working end-to-end.
2. **Codeforces DOM fallback generates non-deterministic IDs** — `src/content/index.ts` passes `submissionId: \`dom_${Date.now()}\`` every 5 seconds while `.verdict-accepted` is visible, risking duplicate enqueues.
3. **Codeforces placeholder code stub** — Codeforces still falls back to `extractPageCode()` DOM selectors and emits `// Codeforces Submission #...` stubs instead of fetching real submitted source. (CodeChef resolved & verified: reads real `sourceCode` from `POST /api/ide/submit` body with `extractPageCode()` fallback and empty-code guard.)
4. **CodeChef XHR interception — RESOLVED & VERIFIED** — unified `handleCodeChefSubmitResult()` for both `XMLHttpRequest` and `fetch` covering `/api/ide/{contest}/languages/{problem}`, `POST /api/ide/submit`, and `GET /api/ide/submit?solution_id=...`.
5. **Codeforces lacks historical submission guard** — Codeforces does not yet check `syncHistoricalOnView` for submissions older than 5 minutes. (CodeChef resolved & verified.)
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
