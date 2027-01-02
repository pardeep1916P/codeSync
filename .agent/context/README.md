# Persistent Project Context (`.agent/context/`)

This directory is the **single authoritative record** of what is currently true about CodeSync. It enables developers and different coding agents to resume work reliably without depending on prior chat histories.

It is **not** a substitute for reading actual source files, product specifications in [`requirements/`](../../requirements/README.md), operational skills in [`.agent/skills/`](../skills/README.md), or Git history.

## Required start-up reading

1. [`CURRENT_STATE.md`](CURRENT_STATE.md) — actual implementation state today.
2. [`ACTIVE_TASKS.md`](ACTIVE_TASKS.md) — ownership, priorities, status, blockers.
3. [`PLATFORM_STATUS.md`](PLATFORM_STATUS.md) — per-platform parity & verification status.
4. [`NEXT_STEPS.md`](NEXT_STEPS.md) — ordered concrete next tasks.
5. Read [`PROJECT_STATUS.md`](PROJECT_STATUS.md), [`ARCHITECTURE_SNAPSHOT.md`](ARCHITECTURE_SNAPSHOT.md), and [`KNOWN_ISSUES.md`](KNOWN_ISSUES.md) as relevant to your task.

Always verify claims in context against actual source files before editing.

## Directory roles

| Path | Responsibility |
| :--- | :--- |
| `CURRENT_STATE.md` | Factual snapshot of what exists and works today |
| `PROJECT_STATUS.md` | Phase-level progress and evidence |
| `ACTIVE_TASKS.md` | Active tasks, owners, priorities, blockers |
| `NEXT_STEPS.md` | Concrete ordered next steps |
| `ARCHITECTURE_SNAPSHOT.md` | Implemented architecture and module boundaries |
| `PLATFORM_STATUS.md` | Per-platform adapter, interception, extraction, and QA status |
| `KNOWN_ISSUES.md` | Verified issues, bugs, gaps, and technical debt |
| `decisions/` | Architecture Decision Records (`NNNN-title.md`) + `INDEX.md` |
| `changes/` | Chronological change records (`YYYY-MM-DD-short-description.md`) |
| `handoffs/` | Concise cross-session continuation notes |
| `agents/` | Durable non-sensitive agent ownership metadata |
| `history/phases/` | Archived historical phase summaries (`11`–`16`) migrated from legacy root `context/` |

## Updating context (mandatory for every meaningful change / commit)

1. Update the affected state files above.
2. Add or update `changes/YYYY-MM-DD-short-description.md` with these five exact validator-required headings:
   - `## Changed files`
   - `## Requirements affected`
   - `## Work completed`
   - `## Validation performed`
   - `## Remaining work`
3. Do **not** insert a commit's own full SHA into the same commit.
4. Run `python scripts/context/validate_context.py`. It checks all seven core files, every change record under `.agent/context/changes/`, and that project changes include a context + change record update.

Never claim an implementation, build, test, or live platform integration is verified without actual evidence.
