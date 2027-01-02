# Acceptance Criteria (Platform Integration Fixes)

- **Status:** Proposed
- **Last updated:** 2027-01-01

A non-LeetCode platform integration (`codeforces`, `codechef`, `hackerrank`, `geeksforgeeks`) is accepted only when ALL criteria pass:

1. **No LeetCode regression:** existing LeetCode interception, detail fetch, historical guard, and tests pass unchanged.
2. **Real accepted verdict detection:** live submission triggers capture via `fetch` or `XHR` (with non-destructive `response.clone()`); non-AC verdicts (WA, TLE, MLE, CE, RE, Pending) are ignored.
3. **Real code captured:** committed file contains the actual submitted solution code (not placeholder comments).
4. **Accurate metadata:** correct problem title, slug, URL, difficulty (`Easy` / `Medium` / `Hard`), tags, language extension, and submission timestamp.
5. **Deterministic deduplication:** stable platform-prefixed ID (`cf_`, `cc_`, `hr_`, `gfg_`); repeated polls or page revisits never enqueue duplicate commits.
6. **Historical guard:** honors `syncHistoricalOnView` for submissions older than 5 minutes.
7. **Quality gates pass:** `npm run lint`, `npm run test -- --run`, `npm run build`, and `python scripts/context/validate_context.py`.
8. **Docs updated:** [`.agent/context/PLATFORM_STATUS.md`](../../.agent/context/PLATFORM_STATUS.md), `KNOWN_ISSUES.md`, and a dated `.agent/context/changes/` record updated with exact evidence.
