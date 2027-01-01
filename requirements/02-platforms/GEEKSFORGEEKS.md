# Platform Spec: GeeksforGeeks

- **Status:** Proposed (Adapter stub only — **zero interception; fix target**)
- **Adapter:** `src/platforms/geeksforgeeks/index.ts`
- **Last updated:** 2027-01-01

## Supported domains

- `https://*.geeksforgeeks.org/*`

## Verified gaps to fix (from code audit)

1. `src/platforms/geeksforgeeks/index.ts` only provides `matchesUrl()` and `getFileExtension()`. It lacks `normalizeDifficulty()` (mapping `Basic`/`School`/`Easy` → `Easy`, `Medium` → `Medium`, `Hard` → `Hard`) and language mapping is minimal (missing `ts`, `rs`, `go`, `kt`, etc.).
2. `src/content/interceptor.ts` has **zero** GeeksforGeeks `fetch` or `XMLHttpRequest` interception.
3. `src/content/index.ts` has **zero** GeeksforGeeks message listener, handler, or DOM fallback detection.
4. `public/manifest.json` already grants `host_permissions` and injects `interceptor.js` / `content.js` on `https://*.geeksforgeeks.org/*`, so injection works — only the capture & normalization pipeline is missing.
5. Need to inspect live GeeksforGeeks practice submission polling APIs (submit/check endpoints), extract real submitted code, problem title/slug/statement/tags/difficulty, and use stable `gfg_<submissionId>` deduplication IDs.
