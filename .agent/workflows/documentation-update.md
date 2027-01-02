# Workflow: Documentation Update

1. Read [`.agent/instructions/documentation-rules.md`](../instructions/documentation-rules.md) and [`.agent/skills/repository-governance/SKILL.md`](../skills/repository-governance/SKILL.md).
2. Edit only the canonical source of truth (`requirements/` for specs, `.agent/` for agent rules/context, `docs/` for showcase/deep-dives, root `README.md`/`document.md` for onboarding).
3. Use relative links and accurate 5-state status labels.
4. Confirm zero unintended edits under `src/`, `public/`, or `package.json`.
5. Update `.agent/context/` and a dated change record, then run `python scripts/context/validate_context.py`.
