# Platform Adapter Contract

- **Status:** Implemented (`src/platforms/types.ts`, `src/platforms/registry.ts`)
- **Last updated:** 2027-01-01

## Canonical interface

All competitive programming platforms MUST implement `PlatformAdapter` from `src/platforms/types.ts` and register in `src/platforms/registry.ts`. Maintain backward compatibility with existing public types:

- `PlatformId`: `'leetcode' | 'codeforces' | 'hackerrank' | 'geeksforgeeks' | 'codechef' | 'neetcode'`
- `Difficulty`: `'Easy' | 'Medium' | 'Hard' | string`
- `Problem`: `{ id, title, slug, difficulty, description, tags, url, platform? }`
- `Submission`: `{ id, problem, language, code, timestamp, status, platform? }`
- `PlatformAdapter`: `{ readonly id, readonly name, readonly domainPatterns, matchesUrl(url), getFileExtension(language) }`

## Normalized integration pipeline (parity target)

Every supported platform should meet the same 7-point parity bar:

1. **Adapter & Registry** — URL matching, language extension mapping, difficulty normalization (`Easy` / `Medium` / `Hard`).
2. **Manifest Registration** — `host_permissions`, MAIN-world `interceptor.js` matches, ISOLATED `content.js` matches, `web_accessible_resources`.
3. **Network Interception** — non-destructive `response.clone()` on both `fetch` and `XMLHttpRequest` where the platform uses AJAX.
4. **Real Submission Code Extraction** — actual submitted source code (not empty strings or placeholder comments unless genuinely unavailable).
5. **Problem Metadata & Difficulty** — accurate title, slug, HTML-to-Markdown description, tags, canonical URL, and normalized difficulty.
6. **Deterministic Deduplication & Historical Guard** — stable platform-prefixed submission ID (never random `Date.now()` in DOM polling) and honoring `syncHistoricalOnView` for submissions older than 5 minutes.
7. **Queue Dispatch & Tests** — dispatches via `ENQUEUE_SUBMISSION` to `CommitQueue`, covered by Vitest unit tests.
