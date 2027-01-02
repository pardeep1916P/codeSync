---
name: verification-and-recovery
description: Run CodeSync verification gates, evaluate platform integration matrices, honestly report verified vs unrun checks, and execute safe rollbacks.
---

# Verification and Recovery

## Purpose

Provide repeatable verification procedures and safe rollback guidance so regressions never silently ship to users.

## Activation triggers

- Before committing or opening a pull request.
- When verifying a non-LeetCode platform fix (`codeforces`, `codechef`, `hackerrank`, `geeksforgeeks`).
- When a platform interceptor breaks a host page or regresses LeetCode.

## Required runbooks

- [`.agent/verification/foundation-checklist.md`](../../verification/foundation-checklist.md)
- [`.agent/verification/platform-integration-matrix.md`](../../verification/platform-integration-matrix.md)
- [`.agent/verification/recovery-and-rollback.md`](../../verification/recovery-and-rollback.md)

## Workflow

1. Run `python scripts/context/validate_context.py`.
2. For code changes, run `npm run lint`, `npm run test -- --run`, and `npm run build`.
3. For platform fixes, walk every row in `platform-integration-matrix.md` and capture real payload/browser QA evidence before marking **Verified**.
4. Record exact executed commands and outcomes in `.agent/context/changes/` — clearly mark unrun checks as **Not run / Pending** (and explain why).
5. If a regression occurs, follow `recovery-and-rollback.md` immediately and log the root cause in `KNOWN_ISSUES.md`.

## Related skills

- [`context-maintenance`](../context-maintenance/SKILL.md)
- [`codesync-network-interception`](../codesync-network-interception/SKILL.md)
- [`codesync-platform-adapter`](../codesync-platform-adapter/SKILL.md)
