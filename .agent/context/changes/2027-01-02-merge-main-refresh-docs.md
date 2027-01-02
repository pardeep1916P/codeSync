# Merge main into the platform branch and refresh README and GitHub Pages

## Changed files

- Merge of `origin/main` (`c74a73b`) into `fix/platform-integrations`, 14 conflicted files resolved.
- `README.md`: platform table now lists HackerRank and GeeksforGeeks as live sync (past submissions: No).
- `scripts/landing.template.html`: platform list and meta descriptions list all five platforms; HackerRank and GeeksforGeeks marked Live.
- `docs/index.html`: regenerated with `npm run build:docs`.
- `.agent/context/CURRENT_STATE.md`: active-branch note updated.

## Requirements affected

- None. No product behavior was changed by this record. Platform requirement files were not edited.

## Work completed

- Resolved conflicts by ownership:
  - Branch side kept for LeetCode/core behavior (freeze rule), platform captures, the Popup rewrite, contest hold-back, `expireSession` on revoked tokens, and `AGENTS.md` (the `.agent/` entry point).
  - Main side kept for `SECURITY.md` and the vite build that bundles `content.js` and `interceptor.js` as standalone IIFEs.
  - Both sides kept for the readme-table tests, the GeeksforGeeks tests, and the store settings fields (`theme`, `lastSeenVersion`).
- Main's Codeforces handler in `content/index.ts` and `interceptor.ts` was dropped. The branch's Codeforces capture in `src/platforms/codeforces/` replaces it.
- Main's `AGENTS.md` constitution text (stack table, seven invariants, command table) was replaced by the branch's `.agent/` entry point. The `devLog` invariant is still enforced in main's code via `src/utils/logger.ts`.
- Small fixes on top of the resolution: CodeChef descriptions pass `window.location.origin` to `htmlToMarkdown`; GeeksforGeeks maps `clang` to `c`; the GeeksforGeeks "Scala" test expects `scala` (the branch supports it).

## Validation performed

- `npx tsc --noEmit`: passed.
- `npx vitest run`: 25 files, 201 tests passed.
- `npm run build`: passed. `dist/content.js` and `dist/interceptor.js` contain no `import` or `export`.
- `npm run lint`: passed.
- `npm run build:docs`: passed. `docs/index.html` no longer contains "Planned".
- `python scripts/context/validate_context.py`: **not run**, no working Python on this machine.
- No live browser test of the merged extension was run.

## Remaining work

- Run `python scripts/context/validate_context.py` where Python is available.
- `STORE_LISTING.md` still describes v1.3.0 with LeetCode, Codeforces and CodeChef only. Update it with the release that ships all five platforms.
- The README flow diagram (`docs/assets/readme/flow-*.svg`) still shows three platforms. Its alt text is unchanged.
