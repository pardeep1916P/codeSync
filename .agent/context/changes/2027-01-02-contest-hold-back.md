# Hold back CodeChef and HackerRank solutions during contests

## Changed files

- `src/platforms/contests.ts`, `src/queue/contestHold.ts` (new), `src/queue/index.ts` — contest lookup and holding.
- `src/content/index.ts`, `src/platforms/codechef/index.ts`, `src/parser/types.ts` — submissions carry their contest.
- `src/store/index.ts`, `src/popup/`, `src/options/Options.tsx`, `src/components/{hooks,messages}.ts` — held solutions are shown.
- Tests: `contests.test.ts`, `contestHold.test.ts`, `contestSubmissions.test.ts`, `commitQueue.test.ts`.
- `requirements/`, `openspec/specs/core-sync/spec.md`, `.agent/context/`.

## Requirements affected

- `requirements/02-platforms/{CODECHEF,HACKERRANK}.md`, `requirements/03-sync-and-github/QUEUE_AND_DEDUPLICATION.md`
- `openspec/specs/core-sync/spec.md`

## Work completed

- Solutions to a running contest stay in the queue, survive a browser restart and sync after the end, dated when they were submitted. Manual sync does not bypass this, and other solutions sync meanwhile.
- The end is measured by the platform's clock and looked up again before releasing.
- Practice areas are not held: unknown contest codes, contests without an end, and anything longer than a year (CodeChef courses last 10,000 days).
- If the end cannot be determined, the solution is held for at most 10 days.
- CodeChef: the interceptor reports `PRACTICE` when a request names no contest, so the page address is checked too.
- HackerRank: the end is looked up from the page. A request from the background worker was refused (403) in an automated browser; whether that also happens in a normal browser is not known.

## Validation performed

- `npx tsc --noEmit`, `npm run lint`, `npm run test -- --run` (24 files, 183 tests) and `npm run build` passed; no imports in `dist/content.js` or `dist/interceptor.js`.
- Built extension in Microsoft Edge with simulated submissions: a solution for CodeChef Starters 272 was held until 2027-01-06 16:30 UTC using the live CodeChef API, and a HackerRank one until the end sent with it. Manual sync kept both, without any request to GitHub.
- HackerRank contest endpoint checked from a HackerRank page for a scheduled, a finished and a missing contest.
- Popup checked in a browser with a mocked `chrome` API in a dark and the light theme.
- `python scripts/context/validate_context.py` — **not run**, no Python on this machine. Its checks were repeated with a Node script and passed.
- Submission during a live contest — **not run**.

## Remaining work

- Live check during a contest (`T-09`).
- LeetCode and GeeksforGeeks contests have no hold-back.
