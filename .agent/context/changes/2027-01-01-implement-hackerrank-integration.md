# Implement HackerRank live capture pipeline from captured XHR endpoints

## Changed files

- `src/platforms/hackerrank/index.ts` — expanded `getFileExtension()`, added `normalizeLanguage()`, `normalizeDifficulty()`, `parseHackerRankSubmissionUrl()`, and `parseHackerRankChallengePageUrl()`.
- `src/content/interceptor.ts` — replaced noisy HackerRank analytics diagnostic logging with targeted XHR (and fetch fallback) interception for `/rest/contests/{contest}/challenges/{slug}/submissions` and challenge metadata pre-caching (`/rest/contests/{contest}/challenges/{slug}`), emitting `CODESYNC_HACKERRANK_ACCEPTED` and `CODESYNC_HACKERRANK_CHALLENGE_METADATA`.
- `src/content/index.ts` — added `hackerRankCache`, `toTimestampMs()`, `fetchHackerRankSubmission()`, `fetchHackerRankChallenge()`, `handleHackerRankSubmission()` with deterministic `hr_<id>` deduplication, empty-code guard, and 5-minute `syncHistoricalOnView` historical guard.
- `src/background/index.ts` — updated `onInstalled` to also inject `interceptor.js` (`world: 'MAIN'`) before `content.js` on already-open supported platform tabs.
- `src/platforms/__tests__/multiPlatform.test.ts` — added unit tests for HackerRank URL matching, REST/page URL parsing, difficulty normalization, language normalization, and extension mapping.
- `.agent/context/{PLATFORM_STATUS,ACTIVE_TASKS,KNOWN_ISSUES}.md` and this change record.

## Requirements affected

- `requirements/02-platforms/HACKERRANK.md` (moved from stub to implemented; live verification pending)
- `requirements/02-platforms/PLATFORM_ADAPTER_CONTRACT.md`
- `requirements/02-platforms/LEETCODE.md` (baseline untouched)

## Work completed

Using the live HackerRank XHR endpoints captured from Chrome DevTools (`POST/GET /rest/contests/master/challenges/welcome-to-java/submissions[/489511623]`), implemented full end-to-end HackerRank submission capture avoiding Monaco Editor scraping (which HackerRank blocks via editor protection). Added canonical language normalization so `CommitQueue` writes `.cpp`, `.java`, `.py`, `.js`, `.sql`, etc. without editing `src/utils/languages.ts`. Kept LeetCode, Codeforces, and CodeChef logic untouched.

## Validation performed

- `npm run lint` — exit code `0` (zero errors/warnings).
- `npm run test -- --run` — exit code `0` (`16` test files passed, `74` tests passed, including 4 new HackerRank tests).
- `npm run build:dev` (`tsc && vite build --mode development`) — exit code `0` (`79 modules transformed`, built in `2.33s`).
- `python scripts/context/validate_context.py` — exit code `0` (`Context validation passed (3 change record(s) checked).`).
- Live HackerRank submission QA: **Pending user verification**.

## Remaining work

- User reloads extension in `chrome://extensions/` and submits a HackerRank solution to verify real `model.status`, `model.code`, `model.created_at`, and GitHub commit output end-to-end.
- Promote HackerRank to **Verified** in `PLATFORM_STATUS.md` only after live QA passes.
- Repeat the same flow for Codeforces (`T-02`), CodeChef (`T-03`), and GeeksforGeeks (`T-05`).
