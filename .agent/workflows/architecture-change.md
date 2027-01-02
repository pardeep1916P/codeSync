# Workflow: Architecture Change

1. Read [`.agent/instructions/architecture-rules.md`](../instructions/architecture-rules.md).
2. Draft or update an ADR in `.agent/context/decisions/NNNN-short-title.md` and index it in `INDEX.md`.
3. Confirm all 7 domain invariants and the active branch LeetCode freeze rule are preserved.
4. Update affected specs in `requirements/01-architecture/` and `.agent/context/ARCHITECTURE_SNAPSHOT.md`.
5. Run applicable verification gates and record a dated change record in `.agent/context/changes/`.
