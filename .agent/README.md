# CodeSync Agent Ecosystem (`.agent/`)

This directory is the **single authoritative location** for all repository-local AI agent instructions, operational skills, workflows, verification runbooks, and persistent project context.

> **Important:** Do not assume every coding agent automatically discovers `.agent/`. Root [`AGENTS.md`](../AGENTS.md) and [`.github/copilot-instructions.md`](../.github/copilot-instructions.md) serve as lightweight cross-agent entry points that direct agents here.

## Directory layout

| Directory | Responsibility | Source of truth for |
| :--- | :--- | :--- |
| [`instructions/`](instructions/project-overview.md) | Repository-wide agent rules | Scope, LeetCode freeze rule, 7 domain invariants, coding/security/doc/contribution standards |
| [`skills/`](skills/README.md) | Focused operational guides | *How* agents perform specific categories of work (explicitly loaded per task) |
| [`context/`](context/README.md) | Persistent project memory | *What* is currently true in the repository: state, milestones, tasks, platform matrix, ADRs, change records, handoffs, ownership |
| [`workflows/`](workflows/README.md) | Repeatable step-by-step playbooks | End-to-end sequences for fixing/adding platforms, context updates, docs, architecture changes, and OpenSpec flows |
| [`verification/`](verification/README.md) | Verification & recovery runbooks | Platform integration matrix, foundation gates, and rollback/recovery procedures |
| [`requirements/`](requirements/README.md) | Zero-duplication pointer index | Links directly to canonical [`../../requirements/`](../requirements/README.md) (ADR `0002`) |
| [`decisions/`](decisions/README.md) | Zero-duplication pointer index | Links directly to canonical [`context/decisions/`](context/decisions/INDEX.md) (ADR `0002`) |

Product requirements live at the repository root in [`requirements/`](../requirements/README.md) so human contributors find them immediately. Requirements define *what* CodeSync must do; `.agent/` defines *how* agents collaborate, execute, verify, and preserve state.

## Mandatory start-up sequence

Before editing any file, every agent MUST:

1. Read this file (`.agent/README.md`).
2. Read [`.agent/context/README.md`](context/README.md).
3. Read [`CURRENT_STATE.md`](context/CURRENT_STATE.md), [`ACTIVE_TASKS.md`](context/ACTIVE_TASKS.md), [`PLATFORM_STATUS.md`](context/PLATFORM_STATUS.md), and [`NEXT_STEPS.md`](context/NEXT_STEPS.md).
4. Read the relevant rules in [`.agent/instructions/`](instructions/architecture-rules.md).
5. Inspect the relevant requirements in [`requirements/`](../requirements/README.md).
6. Explicitly select and read the relevant skill(s) from [`.agent/skills/README.md`](skills/README.md).
7. Verify every context claim against actual source files before editing.
8. Check task ownership and blockers in [`ACTIVE_TASKS.md`](context/ACTIVE_TASKS.md) and [`agents/README.md`](context/agents/README.md).

## Closing sequence (every meaningful change / commit)

After meaningful work and **before every commit**:

1. Update applicable files under `.agent/context/` (`CURRENT_STATE.md`, `PROJECT_STATUS.md`, `ACTIVE_TASKS.md`, `NEXT_STEPS.md`, `ARCHITECTURE_SNAPSHOT.md`, `PLATFORM_STATUS.md`, `KNOWN_ISSUES.md`).
2. Add or update a chronological record under `.agent/context/changes/YYYY-MM-DD-short-description.md` containing all five validator-required headings.
3. Never insert a commit's own full SHA into the same commit.
4. Run applicable checks from [`.agent/verification/`](verification/README.md) (`npm run lint`, `npm run test -- --run`, `npm run build`, `python scripts/context/validate_context.py`) and report exact verified vs. unrun results.
5. Create or update a handoff note under `.agent/context/handoffs/` when another agent or developer needs continuation details.
