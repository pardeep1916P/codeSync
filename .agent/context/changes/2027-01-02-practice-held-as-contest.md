# Do not hold CodeChef practice solutions as contest solutions

## Changed files

- `src/content/index.ts` — course pages count as practice; the CodeChef page looks up the contest times itself; a missing HackerRank contest (404) counts as practice.
- `src/content/__tests__/contestSubmissions.test.ts`
- `requirements/02-platforms/CODECHEF.md`, `.agent/context/KNOWN_ISSUES.md`

## Requirements affected

- `requirements/02-platforms/CODECHEF.md` (contest hold-back)

## Work completed

The user reported that a normal problem was held and then synced; the platform was not named. CodeChef course problems carry a contest code such as `LINKEDP04`, and only the background worker looked it up. One failed lookup held the solution until the next retry, 5 minutes later. Solutions to finished CodeChef contests were affected in the same way.

## Validation performed

- `npx tsc --noEmit`, `npm run lint`, `npm run test -- --run` (24 files, 194 tests) and `npm run build` passed.
- Old and new build compared in Microsoft Edge with simulated submissions while the worker's lookups failed. Old: a course problem and a finished contest were held. New: neither was held, and a contest that had not ended still was. Normal LeetCode, CodeChef and HackerRank problems were held in neither build.
- `python scripts/context/validate_context.py` — **not run**, no Python on this machine. Its checks were repeated with a Node script and passed.
- Whether this is the hold the user saw — **not confirmed**.

## Remaining work

- Confirm with the user which platform and problem were held.
- Live contest checks (`T-09`).
