# Implement Codeforces capture, fix core sync bugs and close UI/UX gaps

## Changed files

- `src/platforms/codeforces/{index,parser,client}.ts` — page, status table, submit form and statement parsers; same-origin API client; language table and difficulty fixes (JavaScript was detected as Java).
- `src/content/codeforces.ts` (new), `src/content/index.ts`, `src/content/interceptor.ts` — `CodeforcesWatcher` replaces the old DOM polling, placeholder code and `dom_${Date.now()}` IDs.
- `src/queue/index.ts`, `src/queue/readmeTable.ts`, `src/github/client.ts`, `src/store/index.ts`, `src/background/index.ts` — core fixes listed below.
- `src/utils/{html,languages}.ts` — bold/italic conversion no longer matches other tags; more languages.
- `src/components/` — new `Modal`, `Toast`, `ErrorBanner`, `LoadingScreen`, `PatForm`, `RepoDropdown`, `ThemeList`, `UserAvatar`, `hooks.ts`, `messages.ts`; `Icons.tsx` moved here from the popup.
- `src/popup/`, `src/options/`, `src/styles/` — rebuilt on the shared components.
- `vite.config.ts` — build guard: `content.js` and `interceptor.js` must not contain imports.
- `package.json`, `package-lock.json` — `happy-dom` dev dependency for DOM tests.
- Tests for all of the above, `SECURITY.md`, `requirements/`, `openspec/specs/`, `.agent/`.

## Requirements affected

- `requirements/02-platforms/CODEFORCES.md` (rewritten: capture rules, contest hold-back)
- `requirements/01-architecture/MODULE_SPECIFICATION.md`
- `openspec/specs/core-sync/spec.md`, `openspec/specs/dashboard-ui/spec.md`
- ADR 0003 freeze: the user asked for plugin and UI fixes on this branch, recorded in ADR 0004. LeetCode capture code was not changed.

## Work completed

**Codeforces:** verdict, rating, tags and time come from the public API, the source from the site's source endpoint or the submit form. Only the signed-in user's submissions are handled, nothing is queued without real source, and solutions to a running contest wait until it has finished.

**Core fixes**

- Manual sync reported success even when it failed; it now returns the real result.
- One rejected submission blocked every later one until the worker restarted.
- A repository whose default branch is not `main` could get its README and `stats.json` overwritten.
- Opening the popup replaced local preferences with the ones stored in the repository.
- An expired token erased the queue and the selected repository.
- OAuth sign-in was lost when the popup closed during authorization.
- Root README rows had wrong platform labels, and same-title problems on different platforms replaced each other.
- Signing in on one extension page left other open pages without profile and repositories.

**UI/UX**

- Logout and disconnect ask for confirmation and say how many unsynced solutions are lost.
- Settings show sign-in errors, which were silent before. Long messages and repository names no longer overflow.
- Repository search, theme picker in Settings with full theme names, readable light theme, loading states.
- Dialog focus handling, Escape and arrow keys, visible focus, labels, reduced motion.

## Validation performed

- `npx tsc --noEmit` — exit code `0`.
- `npm run lint` — exit code `0`.
- `npm run test -- --run` — `22` test files, `154` tests passed.
- `npm run build` — exit code `0`; no imports in `dist/content.js` or `dist/interceptor.js`; no `console.log/warn/error` in the three scripts.
- Popup and options checked in a browser with a mocked `chrome` API and GitHub: signed out, no repository, loading, expired token, pending queue, failed sync, dialogs, dark and light theme, narrow width.
- `dist/` loaded unpacked in Microsoft Edge (clean profile): popup, options and background worker run without errors, and the content scripts are injected on `codeforces.com` and `leetcode.com`. Both sites answered with a Cloudflare check, so no submission was made.
- `python scripts/context/validate_context.py` — **not run**, no Python found on this machine. The same file, heading and bookkeeping checks were repeated with a Node script and passed.
- Live Codeforces submission while signed in — **not run**.

## Remaining work

- Codeforces (`T-02`) and HackerRank (`T-04`) live QA with signed-in accounts; see `NEXT_STEPS.md`.
- ~~`stats.json` counts the same slug on two platforms once.~~ Correction: wrong, see [`2027-01-02-solved-count-investigation.md`](2027-01-02-solved-count-investigation.md).
