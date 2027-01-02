---
name: context-maintenance
description: Update .agent/context/ state files, dated change records, ADRs, ownership records, and cross-session handoff notes accurately after every meaningful change or commit.
---

# Context Maintenance

## Purpose

Keep `.agent/context/` truthful, concise, and synchronized with actual repository files so any developer or agent can resume work immediately without prior chat history.

## Activation triggers

- After completing any code, docs, requirement, workflow, or CI change.
- Before creating any Git commit.
- When recording an architectural decision (ADR) or handing off unfinished work.

## Required files to inspect

- [`.agent/context/README.md`](../../context/README.md)
- [`.agent/context/changes/README.md`](../../context/changes/README.md)
- [`.agent/context/decisions/INDEX.md`](../../context/decisions/INDEX.md)
- [`.agent/instructions/documentation-rules.md`](../../instructions/documentation-rules.md)

## Workflow

1. Update only the state files affected by the change:
   - `CURRENT_STATE.md` — what exists and works today
   - `PROJECT_STATUS.md` — milestone/phase progress
   - `ACTIVE_TASKS.md` — active task status, owners, blockers
   - `NEXT_STEPS.md` — ordered concrete next steps
   - `ARCHITECTURE_SNAPSHOT.md` — implemented architecture changes
   - `PLATFORM_STATUS.md` — per-platform parity & verification status
   - `KNOWN_ISSUES.md` — resolved or newly discovered bugs/gaps
2. Create or update `.agent/context/changes/YYYY-MM-DD-short-description.md` containing all five exact validator headings:
   - `## Changed files`
   - `## Requirements affected`
   - `## Work completed`
   - `## Validation performed`
   - `## Remaining work`
3. Record any consequential architectural decision as `.agent/context/decisions/NNNN-short-title.md` and index it in `INDEX.md`.
4. Add or update a handoff note in `.agent/context/handoffs/` when another session needs continuation details.
5. Never insert a commit's own full SHA into the same commit.
6. Run `python scripts/context/validate_context.py` and confirm it passes before committing.

## Common mistakes

- Promoting a platform or feature to **Verified** without live or executed test evidence.
- Leaving stale numbers, versions, or broken relative paths in `CURRENT_STATE.md`.
- Editing project files without updating `.agent/context/` and a dated change record.
- Storing credentials, personal emails, or raw chat transcripts in context files.

## Related skills

- [`repository-governance`](../repository-governance/SKILL.md)
- [`verification-and-recovery`](../verification-and-recovery/SKILL.md)
