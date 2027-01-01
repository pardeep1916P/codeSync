# ADR 0002: Documentation, Requirements, and Verification Layout

- **Status:** Proposed
- **Date:** 2027-01-01
- **Inspired by:** `pardeep1916P/FormaUI` ADR `0004`

## Context

Human contributors expect product requirements visible at the repository root, while coding agents expect predictable navigation paths inside `.agent/{context,requirements,skills,workflows,decisions,verification}/`.

## Decision

Keep canonical product specifications at root `requirements/` (`00-project-overview/`–`06-governance/`) and canonical ADRs at `.agent/context/decisions/`. Add zero-duplication pointer indexes at `.agent/requirements/README.md` and `.agent/decisions/README.md`, and keep repeatable QA/rollback runbooks at `.agent/verification/`. Preserve `docs/` (GitHub Pages showcase & solution deep-dives) and `openspec/` unchanged.

## Consequences

- **Positive:** Zero duplicated docs, clear separation of concerns (*what* vs *how* vs *current state* vs *how to verify*).
- **Negative:** One extra navigation hop when traversing pointer indexes inside `.agent/`.
