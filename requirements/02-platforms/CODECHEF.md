# Platform Spec: CodeChef

- **Status:** Implemented (Partial — **broken / incomplete live capture; fix target**)
- **Adapter:** `src/platforms/codechef/index.ts`
- **Last updated:** 2027-01-01

## Supported domains

- `https://*.codechef.com/*`

## Difficulty normalization

- `School` / `Beginner` / `Easy` or rating `< 1400` → `Easy`
- `Medium` or rating `1400–1800` → `Medium`
- `Hard` / `Challenge` or rating `> 1800` → `Hard`

## Verified gaps to fix (from code audit)

1. `src/content/index.ts` calls `codeChefAdapter.normalizeDifficulty()` with **no argument**, so every CodeChef problem is committed as `Medium`.
2. `src/content/interceptor.ts` only hooks `fetch` for CodeChef (`/api/ide/submit`, `/api/ide/run`, `/api/ide/status/`); **no XHR handler** exists for CodeChef.
3. Code extraction relies solely on `extractPageCode()` DOM selectors (Monaco/Ace/textarea) and falls back to a placeholder comment (`// CodeChef Submission #...`).
4. No DOM fallback detection exists in `src/content/index.ts` for CodeChef.
5. No historical submission timestamp guard (`syncHistoricalOnView`).
6. No real verification against live CodeChef problem/submit/status JSON payloads (including practice vs. contest URLs and `/submit` polling).

## Contest hold-back

The submission carries its contest code, taken from the request or from the page address. The queue looks up the contest and syncs the solution only after it has ended. Submissions made under `/practice/` or `/learn/` are practice and MUST NOT be held, although courses have contest codes too. Elsewhere, anything longer than a year counts as practice. The page looks up the contest times first; the queue asks again only when they are missing or the contest is over.
