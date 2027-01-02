# Foundation Verification Checklist

Run these gates before marking any change ready to merge:

## Automated checks

- [ ] `python scripts/context/validate_context.py` — confirms all 7 core `.agent/context/` files exist, change records contain the 5 required sections, and project edits include a context + change record update.
- [ ] `npm run lint` — ESLint passes with `--max-warnings 0`.
- [ ] `npm run test -- --run` — Vitest unit tests pass across adapters, parsers, queue, README, storage, store, utils, and UI.
- [ ] `npm run build` — `tsc && vite build --mode production` succeeds with zero TypeScript errors and production log stripping enabled.

## Docs-only changes

- Only `python scripts/context/validate_context.py` is strictly required; note `npm run lint` / `test` / `build` as **Skipped (docs-only)** or run them if desired.
- Remember: `.github/workflows/release.yml` skips runs when only docs/context/requirements/.agent files change.
