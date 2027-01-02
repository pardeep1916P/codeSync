# Contribution Rules

## Expected agent workflow

1. Start from [`AGENTS.md`](../../AGENTS.md) and [`.agent/README.md`](../README.md).
2. Read active context files (`.agent/context/CURRENT_STATE.md`, `ACTIVE_TASKS.md`, `PLATFORM_STATUS.md`, `NEXT_STEPS.md`) and relevant `requirements/`.
3. Explicitly read the matching skill(s) from [`.agent/skills/README.md`](../skills/README.md).
4. Follow the matching playbook in [`.agent/workflows/README.md`](../workflows/README.md).
5. Keep diffs tightly scoped — respect the LeetCode & core freeze rule on `fix/platform-integrations`.

## Quality gates

Run applicable checks before completing work and committing:

- `npm run lint`
- `npm run test -- --run`
- `npm run build`
- `python scripts/context/validate_context.py`

Report exact commands and outcomes. If a check could not be run, explicitly state why and mark it **Not run / Pending**.

## Mandatory context & change record update (every commit)

Every commit containing project changes MUST include:

1. Updated affected files under `.agent/context/` (`CURRENT_STATE.md`, `PROJECT_STATUS.md`, `ACTIVE_TASKS.md`, `NEXT_STEPS.md`, `ARCHITECTURE_SNAPSHOT.md`, `PLATFORM_STATUS.md`, `KNOWN_ISSUES.md`).
2. A new or updated chronological record under `.agent/context/changes/YYYY-MM-DD-short-description.md` containing these exact five validator-required headings:
   - `## Changed files`
   - `## Requirements affected`
   - `## Work completed`
   - `## Validation performed`
   - `## Remaining work`
3. Never insert a commit's own full SHA into the same commit.
