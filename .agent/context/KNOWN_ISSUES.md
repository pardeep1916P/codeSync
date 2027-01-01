# Known Issues

- **Last updated:** 2027-01-02

## Verified platform integration issues (from static audit of `src/content/` & `src/platforms/`)

1. **CodeChef difficulty normalization — RESOLVED & VERIFIED** — `src/content/index.ts` now extracts rating/label from DOM/payload and passes it into `codeChefAdapter.normalizeDifficulty(rawDifficulty)`; user confirmed CodeChef working end-to-end.
2. **Codeforces non-deterministic IDs — RESOLVED** — IDs are `cf_<submissionId>` from the status table and the public API; synced IDs are kept in a per-repository ledger.
3. **Codeforces placeholder code stub — RESOLVED** — a submission without readable source is never queued.
4. **CodeChef XHR interception — RESOLVED & VERIFIED** — unified `handleCodeChefSubmitResult()` for both `XMLHttpRequest` and `fetch` covering `/api/ide/{contest}/languages/{problem}`, `POST /api/ide/submit`, and `GET /api/ide/submit?solution_id=...`.
5. **Codeforces historical guard — RESOLVED** — submissions older than 5 minutes need `syncHistoricalOnView`, unless they were captured from the submit form.
6. **HackerRank live QA pending** — adapter, XHR/fetch interception on `/rest/contests/{contest}/challenges/{slug}/submissions`, challenge metadata pre-cache/fetch, historical guard, language/difficulty normalization, and unit tests are now implemented; awaiting live Chrome Accepted-submission verification (confirming exact `model.status`, `model.code`, and `model.created_at` fields).
7. **GeeksforGeeks live capture — RESOLVED & VERIFIED** — live submission capture via `practiceapiorigin.geeksforgeeks.org/api/latest/problems/{slug}/submit/compile` and `/submission/submit/result` confirmed working end-to-end by user on `fix/platform-integrations`.
8. **NeetCode exists only in `PlatformId` union** — no adapter, registry entry, manifest match, or interceptor exists.
9. **Codeforces live capture — RESOLVED & VERIFIED** — user confirmed an accepted submission syncs end-to-end. Contest hold-back, History Sync and rejected verdicts are covered by unit tests only.
10. **Same-named problems on two platforms — NOT AN ISSUE** — an earlier entry claimed they count once. They do not clash: every non-LeetCode slug has a platform prefix (`geeksforgeeks-two-sum`). See [`changes/2027-01-02-solved-count-investigation.md`](changes/2027-01-02-solved-count-investigation.md).

## Non-code documentation / housekeeping issues

11. **`document.md` previously contained a hardcoded `file:///c:/Users/...` local link** — fixed in this restructure.
12. **`AGENTS.md` previously listed version `1.2.1`** instead of `1.3.0` — fixed in this restructure.
13. **`SECURITY.md` template placeholder text — RESOLVED** (`T-06`).
14. **Python on the Windows host** — earlier records used `python` 3.11; on 2027-01-02 no `python`, `python3` or `py` was found on PATH. CI uses `python3` on Ubuntu.
15. **`vite.config.ts` production log stripping — FIXED** — configured Vite 8 / Rolldown `output.minify.compress: { dropConsole: true, dropDebugger: true }` when `mode === 'production'` and `VITE_ENABLE_LOGS !== 'true'`. Verified `PROD console.* count: 0` vs `VITE_ENABLE_LOGS=true console.* count: 8`.
16. **`onInstalled` script injection previously skipped `interceptor.js`** — fixed in `src/background/index.ts` (now injects `interceptor.js` with `world: 'MAIN'` before `content.js` on already-open tabs).
