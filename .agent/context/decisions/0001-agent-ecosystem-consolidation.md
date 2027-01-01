# ADR 0001: Consolidate Agent Ecosystem Under `.agent/`

- **Status:** Proposed
- **Date:** 2027-01-01
- **Inspired by:** `pardeep1916P/FormaUI` ADR `0001`

## Context

Previously, CodeSync split project context and agent guidance across root `context/` (16 mixed files), root `AGENTS.md`, and `.agent/{skills,workflows}/`. Persistent state, known issues, platform status, ADRs, change records, and handoffs had no dedicated home.

## Decision

Consolidate all repository-local agent instructions, skills, workflows, verification runbooks, and persistent project context under `.agent/`, keeping root `AGENTS.md` and `.github/copilot-instructions.md` as thin cross-agent entry points. Migrate historical phase summaries (`11`–`16`) to `.agent/context/history/phases/` and add `scripts/context/validate_context.py` to enforce bookkeeping automatically.

## Consequences

- **Positive:** Single predictable home for agent productivity, zero stale duplicate context files, automated change-record enforcement.
- **Negative:** One-time migration of links from root `context/`.
