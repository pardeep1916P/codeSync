# Verification & Recovery Runbooks (`.agent/verification/`)

This directory defines **exact repeatable verification and recovery procedures**. Unlike `requirements/` (what must be true) or `.agent/context/` (what is true right now), these runbooks are checklists to execute during PRs and platform integration testing.

## Runbooks

| Runbook | When to use |
| :--- | :--- |
| [`foundation-checklist.md`](foundation-checklist.md) | Checking lint, TypeScript, Vitest, production build, and context validation gates |
| [`platform-integration-matrix.md`](platform-integration-matrix.md) | Verifying parity and manual live QA across LeetCode, Codeforces, CodeChef, HackerRank, and GeeksforGeeks |
| [`recovery-and-rollback.md`](recovery-and-rollback.md) | Recovering from broken platform interceptors, regressed LeetCode sync, or failed store releases |

## Strict reporting rule

Record exact executed command outputs and exit codes. Never mark an unrun check or untested live submission flow as passed.
