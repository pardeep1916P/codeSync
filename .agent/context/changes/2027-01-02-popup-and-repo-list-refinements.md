# Refine the popup sync controls, repository list and website platform icons

## Changed files

- `src/popup/components/SyncControl.tsx`, `src/popup/components/__tests__/SyncControl.test.tsx`
- `src/components/Icons.tsx`, `src/components/RepoDropdown.tsx`, `src/styles/themes.ts`
- `src/github/client.ts`, `src/github/__tests__/client.test.ts`
- `scripts/landing.template.html`, `docs/index.html` (regenerated)

## Requirements affected

- None. `SyncControl` keeps its role; no requirement describes when the sync button is shown.

## Work completed

- Auto sync on: the sync button is hidden unless solutions that can sync are still waiting (for example after a failed sync); then it reads `SYNC_NOW`. An empty queue reads `UP TO DATE`.
- Auto sync paused: `TRIGGER_SYNC` is unchanged.
- The clear-queue button sits next to the queue, so it stays available when the sync button is hidden.
- Public and private repository icons are coloured through `statusColor`, with separate values for light themes.
- The repository list requests `affiliation=owner`, so collaborator and organization repositories are no longer listed.
- Website: HackerRank and GeeksforGeeks icons are coloured, and the demo popup matches the new sync card.

## Validation performed

- `npx tsc --noEmit`, `npm run lint`, `npm run build:dev`: passed. `npx vitest run`: 26 files, 207 tests passed.
- The built popup was rendered in a browser with demo data: auto sync idle, auto sync with waiting solutions, all held, and paused on a light theme.
- `python scripts/context/validate_context.py`: **not run**, no working Python on this machine.
- Not tested as a loaded extension with a real GitHub account.

## Remaining work

- Load the extension and confirm the repository list and the retry button with a real account.
