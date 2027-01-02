# Check solved counts for same-named problems

## Changed files

- `src/queue/__tests__/commitQueue.test.ts` — solved counts are tested through the real `CommitQueue`.
- `src/queue/__tests__/statsAggregation.test.ts` — removed; it tested a copy of the logic instead of the queue, and its cases are covered by the new tests.
- `requirements/03-sync-and-github/README_AND_STATS.md` — the slug prefix rule is written down.
- `.agent/context/{KNOWN_ISSUES,NEXT_STEPS}.md` and a correction in `2027-01-02-codeforces-integration-core-fixes-and-ui.md`.

## Requirements affected

- `requirements/03-sync-and-github/README_AND_STATS.md`

## Work completed

The reported issue, that the same slug on two platforms counts once, was wrong. `stats.json` is keyed by slug, but every non-LeetCode slug has a platform prefix, in every past version of the content script too. No production code was changed, and no migration was added, because there is no wrong data to repair.

## Validation performed

- Git history of `src/content/index.ts` checked for slug formats: always prefixed for Codeforces, CodeChef, HackerRank and GeeksforGeeks.
- `npx tsc --noEmit`, `npm run lint`, `npm run test -- --run` and `npm run build` passed.
- `python scripts/context/validate_context.py` — **not run**, no Python on this machine. Its checks were repeated with a Node script and passed.

## Remaining work

- None for solved counts.
