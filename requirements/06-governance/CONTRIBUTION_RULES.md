# Contribution Rules

- **Status:** Approved
- **Last updated:** 2027-01-01

1. Fork or create a focused feature/fix branch from `main` (e.g., `fix/platform-integrations`).
2. Follow the mandatory agent startup & closing sequences in [`.agent/README.md`](../../.agent/README.md).
3. Uphold all seven domain invariants documented in [`.agent/instructions/architecture-rules.md`](../../.agent/instructions/architecture-rules.md).
4. Keep changes tightly scoped; do not refactor working LeetCode/core code when adapting other platforms.
5. Run lint, tests, production build, and `python scripts/context/validate_context.py`.
6. Update `.agent/context/` and add a dated change record in `.agent/context/changes/` before committing.
7. Open a pull request using [`.github/PULL_REQUEST_TEMPLATE.md`](../../.github/PULL_REQUEST_TEMPLATE.md).
