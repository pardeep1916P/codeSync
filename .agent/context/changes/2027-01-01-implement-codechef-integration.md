# Implement CodeChef XHR live capture from captured course/IDE endpoints

## Changed files

- `src/platforms/codechef/index.ts` — added `parseCodeChefPageUrl()` (practice courses, contests, classic `/problems` & `/submit`), `extractCodeChefSubmitPayload()`, `normalizeLanguage()`, expanded `getFileExtension()`, and upgraded `normalizeDifficulty()` to extract embedded ratings like `"Difficulty: 1120"`.
- `src/content/interceptor.ts` — added unified `handleCodeChefSubmitResult()` wired into **both** `XMLHttpRequest` and `fetch` for `/api/ide/{contest}/languages/{problem}`, `POST /api/ide/submit`, and `GET /api/ide/submit?solution_id=...` (plus `/api/ide/status/`). Caches real `sourceCode` and resolved language name from the `POST` body and language map.
- `src/content/index.ts` — updated `handleCodeChefSubmission()` to require numeric `submissionId`, use real captured code (no placeholder comment stubs!), parse practice course URLs, pass real DOM/API difficulty to `normalizeDifficulty()`, normalize language for `CommitQueue`, and enforce the 5-minute `syncHistoricalOnView` historical guard.
- `src/platforms/__tests__/multiPlatform.test.ts` — added 3 unit test blocks for CodeChef URL parsing, payload extraction (JSON & form-encoded), language normalization, and embedded rating normalization.
- `.agent/context/{PLATFORM_STATUS,ACTIVE_TASKS,KNOWN_ISSUES}.md` and this change record.

## Requirements affected

- `requirements/02-platforms/CODECHEF.md` (moved from broken/partial to **Verified**; live QA confirmed by user)
- `requirements/02-platforms/PLATFORM_ADAPTER_CONTRACT.md`
- `requirements/02-platforms/LEETCODE.md` (baseline untouched)

## Work completed

Fixed all verified CodeChef gaps using the live XHR endpoints captured from `https://www.codechef.com/practice/course/linked-lists-new/LINKEDP04/problems/PREP55`. Kept LeetCode, HackerRank, GeeksforGeeks, and Codeforces untouched.

## Validation performed

- `npm run lint` — exit code `0` (0 errors, 0 warnings).
- `npm run test -- --run` — exit code `0` (`16` test files passed, `81` tests passed, including 3 new CodeChef test blocks).
- `npm run build` (silent production) — exit code `0` (`79 modules transformed`, `2.84s`; `PROD console.* count: 0`; `0` top-level ES `import` statements in `dist/content.js` and `dist/interceptor.js`).
- `python scripts/context/validate_context.py` — exit code `0` (`Context validation passed (8 change record(s) checked).`).
- Live CodeChef submission QA: **Verified** (user confirmed working end-to-end).

## Remaining work

- Push `fix/platform-integrations` when requested.
- Finish live QA and commit **Codeforces** (`T-02`) and live QA on **HackerRank** (`T-04`).
