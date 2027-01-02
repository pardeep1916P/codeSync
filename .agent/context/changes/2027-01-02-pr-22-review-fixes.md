# Fix the review findings of pull request 22

## Changed files

- `src/background/index.ts`, `src/background/account.ts`, `src/store/index.ts`
- `src/queue/contestHold.ts`, `src/queue/index.ts`, `src/platforms/contests.ts`, `src/parser/types.ts`
- `src/content/index.ts`, `src/content/interceptor.ts`, `src/content/codeforces.ts`, `src/platforms/codeforces/parser.ts`, `src/utils/host.ts`
- `vite.config.ts`, `package.json`, `package-lock.json`, `.github/workflows/{ci,release}.yml`, `README.md`, `document.md`
- Tests next to the changed modules

## Requirements affected

- None. LeetCode code was changed only for leetcode.cn, host matching and logging.

## Work completed

- **Account switch:** OAuth sign-in stores the token together with its account, and deselects the repository when the account is a different one. If GitHub does not confirm the account, nothing is stored.
- **Contest end:** a contest that the page reported as endless or years long is not looked up again. An announced end that has passed is still checked, because contests can be extended; without an answer the solution is held for two more hours instead of being released at once. It is not held longer because some platforms always refuse lookups from the service worker.
- **leetcode.cn:** contest times are read from leetcode.cn. Its API has no `currentTimestamp`, so the `Date` response header is the clock.
- **Codeforces private groups:** submissions the API does not know are checked through the contest phase, then the problem page sidebar, and keep their details while deferred.
- **Host matching:** `isOnDomain` replaces substring checks in the content scripts.
- **Interceptor:** uses the shared request parsers, and reads the CodeChef source from `fetch(new Request(...))` too.
- **Logging:** raw `console.log`/`console.warn` calls use `devLog`/`devWarn`; errors are kept in production.
- **Install:** `@vitejs/plugin-react` 6 supports Vite 8, so `--legacy-peer-deps` is no longer needed.
- The queued message reports the queue length after the sync.

## Validation performed

- `npx tsc --noEmit`, `npm run lint`, `npx vitest run` (29 files, 225 tests), `npm run build`, `npm audit` (0) and a clean `npm ci` without flags: passed.
- The leetcode.cn and leetcode.com contest queries were sent to the real APIs. The Codeforces sidebar was checked on a finished contest.
- `python scripts/context/validate_context.py`: **not run** locally; it runs in CI.
- Not tested live: submitting on any platform with this build, a running contest, switching GitHub accounts.

## Remaining work

- The live checks in `NEXT_STEPS.md`.
