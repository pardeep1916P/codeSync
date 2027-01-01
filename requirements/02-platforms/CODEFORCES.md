# Platform Spec: Codeforces

- **Status:** Implemented (Partial — **broken / incomplete live capture; fix target**)
- **Adapter:** `src/platforms/codeforces/index.ts`
- **Last updated:** 2027-01-01

## Supported domains

- `https://*.codeforces.com/*`
- `https://*.codeforces.net/*`

## Difficulty normalization

- Rating `< 1400` → `Easy`
- Rating `1400–1800` → `Medium`
- Rating `> 1800` → `Hard`
- Also parses `Div. 3` / `Div. 4` (`Easy`), `Div. 2` (`Medium`), `Div. 1` (`Hard`).

## Verified gaps to fix (from code audit)

1. `src/content/interceptor.ts` checks `/data/submit`, `/data/judge`, `/data/problemSubmission`, `mySubmissions`, `/api/` — needs verification against real Codeforces submission/verdict/polling flows (including WebSocket/HTML status tables and `contest.status` API responses).
2. `handleCodeforcesSubmission()` in `src/content/index.ts` falls back to DOM scraping (`extractPageCode()`) and writes a placeholder comment (`// Codeforces Submission #...`) when code is unavailable instead of fetching the actual submission source.
3. DOM fallback creates non-deterministic IDs (`dom_${Date.now()}`) on every 5-second poll while `.verdict-accepted` is visible, risking duplicate enqueues.
4. No historical submission timestamp guard (`syncHistoricalOnView`).
5. No dedicated Codeforces module under `src/platforms/codeforces/` for parsing/fetching submission details cleanly.
