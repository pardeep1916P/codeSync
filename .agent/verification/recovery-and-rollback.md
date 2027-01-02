# Recovery and Rollback Runbook

## Broken platform interceptor / host page issue

1. Identify the affected hostname block in `src/content/interceptor.ts` or handler in `src/content/index.ts`.
2. Ensure non-LeetCode code is completely wrapped in `try/catch` and never alters the return value or consumes the original `Response` stream.
3. Revert only the offending platform commit (`git revert <sha>`) — never force-push shared branches.
4. Rebuild (`npm run build`), re-run `npm run test -- --run`, and reload the unpacked extension in `chrome://extensions/`.
5. Record the rollback and root cause in `.agent/context/KNOWN_ISSUES.md` and a new `.agent/context/changes/` record.

## LeetCode regression detected

1. Immediately halt further non-LeetCode edits.
2. Diff `src/content/interceptor.ts`, `src/content/index.ts`, `src/platforms/leetcode/`, and `src/parser/leetcode.ts` against `main`.
3. Restore LeetCode's baseline behavior before continuing.

## Failed release pipeline

1. Check `.github/workflows/release.yml` logs on GitHub Actions.
2. Remember: `release.yml` only triggers on changes to `src/**`, `public/**`, `package.json`, `package-lock.json`, or Vite/TS configs.
3. Fix forward with a targeted patch commit and update `.agent/context/changes/`.
