# Next Steps

Ordered actions for the next agent or developer working on `fix/platform-integrations`:

1. Read `.agent/workflows/fix-platform-integration.md`, `.agent/verification/platform-integration-matrix.md`, and `KNOWN_ISSUES.md`.
2. **Codeforces (`T-02`):** Inspect real Codeforces submission/verdict responses, replace `dom_${Date.now()}` fallback ID with a deterministic ID, fetch/extract real submitted code instead of placeholder comments, add historical guard, and add unit tests.
3. **CodeChef (`T-03`):** Pass actual rating/difficulty to `codeChefAdapter.normalizeDifficulty(...)` in `src/content/index.ts`, add XHR interception in `src/content/interceptor.ts`, extract real submitted code, add DOM fallback and historical guard, and add unit tests.
4. **HackerRank (`T-04`):** Add `normalizeDifficulty()` to `HackerRankAdapter`, add fetch/XHR interception in `src/content/interceptor.ts`, add handler + DOM fallback + historical guard in `src/content/index.ts`, and add unit tests.
5. **GeeksforGeeks (`T-05`):** Expand `GeeksforGeeksAdapter` language map and add `normalizeDifficulty()`, add fetch/XHR interception in `src/content/interceptor.ts`, add handler + DOM fallback + historical guard in `src/content/index.ts`, and add unit tests.
6. Run `npm run lint`, `npm run test -- --run`, `npm run build`, and live manual browser QA for each fixed platform. Never alter LeetCode's working baseline.
7. Update `.agent/context/PLATFORM_STATUS.md`, `KNOWN_ISSUES.md`, and add a dated `.agent/context/changes/` record before every commit, then run `python scripts/context/validate_context.py`.
