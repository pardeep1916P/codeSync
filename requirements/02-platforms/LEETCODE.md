# Platform Spec: LeetCode (Baseline Reference)

- **Status:** Verified (user-confirmed working baseline — **DO NOT REGRESS**)
- **Adapter:** `src/platforms/leetcode/index.ts`
- **Last updated:** 2027-01-01

## Supported domains

- `https://*.leetcode.com/*`
- `https://*.leetcode.cn/*`

## Current implementation

- MAIN-world interception (`src/content/interceptor.ts`) covers `fetch` and `XMLHttpRequest` for `/graphql`, `/check/`, and `/submit`.
- Detects accepted status via `status_code === 10` / `statusCode === 10` / `status_msg === 'Accepted'` / `submissionProgress` / `submissionDetails`.
- Pre-caches question metadata via `CODESYNC_QUESTION_METADATA` into `LRUCache(50)`.
- `src/content/index.ts` fetches complete `submissionDetails` via GraphQL when code or question metadata is incomplete.
- Enforces 5-minute historical guard checking `syncHistoricalOnView`.
- Includes fallback DOM polling for accepted submission pages.

## Invariant

Do not alter LeetCode's working interception, detail-fetching, caching, or historical-guard behavior while fixing other platforms.

## Contest hold-back

A submission made under `/contest/{slug}/` carries the contest and its end time, and the queue syncs it only after the contest has ended. Submissions from any other page MUST be sent unchanged and without an extra request.
