# Platform Spec: HackerRank

- **Status:** Proposed (Adapter stub only — **zero interception; fix target**)
- **Adapter:** `src/platforms/hackerrank/index.ts`
- **Last updated:** 2027-01-01

## Supported domains

- `https://*.hackerrank.com/*`

## Verified gaps to fix (from code audit)

1. `src/platforms/hackerrank/index.ts` only provides `matchesUrl()` and `getFileExtension()`. It lacks `normalizeDifficulty()` and any metadata/code helpers.
2. `src/content/interceptor.ts` has **zero** HackerRank `fetch` or `XMLHttpRequest` interception.
3. `src/content/index.ts` has **zero** HackerRank message listener, handler, or DOM fallback detection.
4. `public/manifest.json` already grants `host_permissions` and injects `interceptor.js` / `content.js` on `https://*.hackerrank.com/*`, so injection works — only the capture & normalization pipeline is missing.
5. Need to inspect live HackerRank submission polling endpoints (typically REST endpoints returning submission status/code/challenge metadata), extract real submitted code, problem statement, tags/difficulty, and use stable `hr_<submissionId>` deduplication IDs.
