# Add diagnostic console logging for HackerRank & pipeline operations

## Changed files

- `src/content/interceptor.ts` — added startup platform detection summary, HackerRank `fetch` and `XMLHttpRequest` diagnostic logging (`[DIAG][HackerRank:*]` with method, status, URL, content-type, top-level JSON keys, and 600-char preview), CodeChef XHR diagnostic log, and fetch catch error logging.
- `src/content/index.ts` — added `getPlatformForUrl()` startup log, explicit warnings when visiting HackerRank or GeeksforGeeks (no capture handler yet), window message receipt logs for `CODESYNC_*` events, Codeforces DOM diagnostic logs, HackerRank DOM status probe (log-only), and DOM poll error logging.
- `src/background/index.ts` — added lifecycle logs (`init`, `onStartup`, `onInstalled` + tab `content.js` injection results), alarm logs, enriched `ENQUEUE_SUBMISSION` payload summary log (no secrets), update check/apply logs, `START_OAUTH_FLOW` entry log (no tokens), and unhandled message action log.
- `.agent/context/KNOWN_ISSUES.md` — documented `vite.config.ts` missing `esbuild.drop` discrepancy and temporary `[DIAG]` logging note.
- `.agent/context/changes/2027-01-01-add-hackerrank-diagnostic-logs.md` — this change record.

## Requirements affected

- `requirements/02-platforms/HACKERRANK.md` (diagnostic telemetry to capture live contract before implementing)
- `requirements/02-platforms/CODECHEF.md` (XHR diagnostic probe)
- `requirements/02-platforms/LEETCODE.md` (baseline logic unchanged)

## Work completed

Added non-destructive diagnostic console logging across the MAIN-world interceptor, ISOLATED content script, and background service worker so live HackerRank requests/responses and pipeline lifecycle events are clearly visible in both page DevTools and the Extension Service Worker DevTools without altering LeetCode's working capture logic or leaking any tokens/secrets.

## Validation performed

- `npm run lint` — exit code `0` (zero errors/warnings).
- `npm run test -- --run` — exit code `0` (`16` test files passed, `70` tests passed).
- `npm run build:dev` (`tsc && vite build --mode development`) — exit code `0` (`79 modules transformed`, built in `10.16s`).
- `python scripts/context/validate_context.py` — exit code `0` (`Context validation passed (2 change record(s) checked).`).
- Verified zero top-level ES `import` statements in rebuilt `dist/content.js` and `dist/interceptor.js`.
- Live HackerRank browser capture: **Pending user QA** (rebuilt `dist/` ready to reload).

## Remaining work

- Capture live HackerRank Console logs (`[DIAG][HackerRank:fetch]`, `[DIAG][HackerRank:xhr]`, `[DIAG][HackerRank:DOM]`) from a real Accepted submission.
- Implement HackerRank interception, handler, difficulty normalization, and unit tests using those real endpoints/payloads.
- Clean up or gate temporary `[DIAG]` logging before merging to `main`.
