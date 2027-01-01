# Next Steps

Ordered actions for the next agent or developer working on `fix/platform-integrations`:

1. Read `.agent/workflows/fix-platform-integration.md`, `.agent/verification/platform-integration-matrix.md`, and `KNOWN_ISSUES.md`.
2. **Codeforces (`T-02`) remaining live checks.** An accepted submission is confirmed; these are unit tested only:
   - submit a wrong answer and check nothing is queued;
   - open "My submissions" with History Sync off, then on;
   - submit during a running contest and check the solution is only queued after the contest has finished.
3. **HackerRank (`T-04`) remaining checks.** An accepted submission is confirmed. Add unit tests for the content handler, and check History Sync and a rejected submission live.
4. Decide whether CodeChef and HackerRank should hold back solutions to a running contest, as Codeforces does (see `KNOWN_ISSUES.md`).
5. Record the results in `PLATFORM_STATUS.md` and the verification matrix, and only then mark a platform **Verified**.
6. Run `npm run lint`, `npm run test -- --run`, `npm run build`, and live manual browser QA for each fixed platform. Never alter LeetCode's working baseline.
7. Update `.agent/context/PLATFORM_STATUS.md`, `KNOWN_ISSUES.md`, and add a dated `.agent/context/changes/` record before every commit, then run `python scripts/context/validate_context.py`.
