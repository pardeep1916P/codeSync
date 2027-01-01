# Workflow: Context Update

Follow this playbook after every meaningful change and before every commit.

1. Read [`.agent/skills/context-maintenance/SKILL.md`](../skills/context-maintenance/SKILL.md).
2. Update affected core state files in `.agent/context/`:
   - `CURRENT_STATE.md`
   - `PROJECT_STATUS.md`
   - `ACTIVE_TASKS.md`
   - `NEXT_STEPS.md`
   - `ARCHITECTURE_SNAPSHOT.md`
   - `PLATFORM_STATUS.md`
   - `KNOWN_ISSUES.md`
3. Create or update `.agent/context/changes/YYYY-MM-DD-short-description.md` with all five required headings (`Changed files`, `Requirements affected`, `Work completed`, `Validation performed`, `Remaining work`).
4. Update `.agent/context/decisions/` if a consequential architecture decision was made.
5. Update `.agent/context/handoffs/` if another agent/developer will continue the work.
6. Run `python scripts/context/validate_context.py` and confirm exit code `0`.
