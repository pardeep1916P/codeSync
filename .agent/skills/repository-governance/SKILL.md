---
name: repository-governance
description: Enforce CodeSync repository boundaries, the 7 domain invariants, documentation single-source-of-truth rules, and LeetCode freeze discipline during branch work.
---

# Repository Governance

## Purpose

Ensure every change follows CodeSync's architecture boundaries, docs standards, security constraints, and active branch scope.

## Activation triggers

- Reviewing PRs, restructuring docs/directories, updating `AGENTS.md` or `.agent/` rules.
- Checking whether a proposed change violates the LeetCode freeze rule or domain invariants.

## Required reading

- [`.agent/instructions/architecture-rules.md`](../../instructions/architecture-rules.md)
- [`.agent/instructions/documentation-rules.md`](../../instructions/documentation-rules.md)
- [`.agent/instructions/security-rules.md`](../../instructions/security-rules.md)
- [`.agent/instructions/contribution-rules.md`](../../instructions/contribution-rules.md)

## Checklist

- [ ] Change stays strictly within requested scope (on `fix/platform-integrations`, no unnecessary edits to working LeetCode/core code).
- [ ] All 7 domain invariants are preserved.
- [ ] Single source of truth maintained (`requirements/` vs `.agent/context/` vs `docs/` vs `openspec/`).
- [ ] Relative links used everywhere (no hardcoded `file:///c:/...` paths).
- [ ] Status labels strictly distinguish `Proposed`, `Approved`, `Implemented`, `Verified`, `Deprecated`.
- [ ] Conventional commit message used.
- [ ] Context validator passes (`python scripts/context/validate_context.py`).

## Related skills

- [`context-maintenance`](../context-maintenance/SKILL.md)
- [`verification-and-recovery`](../verification-and-recovery/SKILL.md)
