# Hold back LeetCode solutions during contests

## Changed files

- `src/content/index.ts` — submissions made on a contest page carry the contest and its end time.
- `src/platforms/contests.ts` — LeetCode contest lookup for the queue.
- `src/queue/index.ts` — a solution to a problem already queued for a contest inherits that contest.
- `src/options/Options.tsx`, `src/popup/components/releaseNotes.ts` — texts.
- Tests: `contests.test.ts`, `contestHold.test.ts`, `contestSubmissions.test.ts`.
- `requirements/`, `openspec/specs/core-sync/spec.md`, `.agent/context/`.

## Requirements affected

- `requirements/02-platforms/LEETCODE.md`, `requirements/03-sync-and-github/QUEUE_AND_DEDUPLICATION.md`, `openspec/specs/core-sync/spec.md`
- LeetCode freeze (ADR 0003): changed at the user's request. The interceptor is untouched, and submissions outside contest pages are sent as before.

## Work completed

LeetCode solutions submitted on a contest page stay in the queue until the contest has ended, like those of CodeChef and HackerRank. Without a readable end time they are held, not published.

## Validation performed

- `npx tsc --noEmit`, `npm run lint`, `npm run test -- --run` (24 files, 191 tests) and `npm run build` passed. One test asserts that a normal LeetCode submission keeps the same fields and causes no extra request.
- Built extension in Microsoft Edge with simulated submissions and the live LeetCode API: a solution for Biweekly Contest 199 was held until its end, 2027-01-02 16:00 UTC, as was the same problem seen again outside the contest page. Manual sync kept them.
- Contest query checked from a LeetCode page for two upcoming, a finished and a missing contest.
- `python scripts/context/validate_context.py` — **not run**, no Python on this machine. Its checks were repeated with a Node script and passed.
- Submission during a live contest — **not run**. Whether LeetCode solutions are captured during a contest at all has not been tested either.

## Remaining work

- Live check during a contest (`T-09`).
- A contest solution that is first seen outside the contest page, while the contest is running, is not recognized as one.
- GeeksforGeeks contests have no hold-back.
