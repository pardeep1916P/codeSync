# Fix Vite 8 production console/debugger log stripping

## Changed files

- `vite.config.ts` — migrated `rollupOptions` to `rolldownOptions` and enabled `minify: 'oxc'` with `output.minify.compress: { dropConsole: true, dropDebugger: true }` when `mode === 'production'` and `VITE_ENABLE_LOGS !== 'true'`.
- `.agent/skills/codesync-extension-ops-and-release/SKILL.md` — updated code snippet from legacy `esbuild.drop` to Vite 8 `rolldownOptions.output.minify.compress`.
- `.agent/context/KNOWN_ISSUES.md` — marked issue #13 fixed with verified counts.
- `.agent/context/changes/2027-01-01-fix-vite8-prod-log-stripping.md` — this change record.

## Requirements affected

- `requirements/06-governance/CODING_STANDARDS.md` (zero production console noise)
- `.agent/instructions/architecture-rules.md` (Invariant 6: zero console noise in production)

## Work completed

Fixed the missing production log-stripping configuration using Vite 8's native Rolldown/OXC minifier (`dropConsole: true`, `dropDebugger: true`) while preserving logs in development mode (`npm run build:dev`) and when `VITE_ENABLE_LOGS=true`.

## Validation performed

- `npm run build` (`VITE_ENABLE_LOGS` unset) — exit code `0`, `79 modules transformed`, **`PROD console.* count: 0`** across `dist/*.js` and `dist/assets/*.js` (`background.js` `16.65 kB`).
- `$env:VITE_ENABLE_LOGS="true"; npm run build` — exit code `0`, `79 modules transformed`, **`VITE_ENABLE_LOGS=true console.* count: 8`** across `dist/*.js` and `dist/assets/*.js` (`background.js` `20.27 kB`).
- `python scripts/context/validate_context.py` — exit code `0` (`Context validation passed (4 change record(s) checked).`).
- `npm run lint` — exit code `0` (0 errors, 0 warnings).
- Final `dist/` rebuilt with plain `npm run build` (`enableLogs = false`, **`dist/ console.* count: 0`**).

## Remaining work

- Live HackerRank browser QA (use `npm run build:dev` or `$env:VITE_ENABLE_LOGS="true"; npm run build` when logs are needed for debugging; plain `npm run build` keeps prod silent).
- Note that `interceptor.ts` still emits `CODESYNC_LOG` `postMessage` payloads even in silent prod builds (no console output occurs because `background.js` drops `console.*`); optionally gate those behind a build-time flag later.
