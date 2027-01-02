# GitHub Copilot Instructions

Follow the repository-wide [`AGENTS.md`](../AGENTS.md) and [`.agent/README.md`](../.agent/README.md).

## Start here

1. Read [`.agent/context/README.md`](../.agent/context/README.md), `CURRENT_STATE.md`, `ACTIVE_TASKS.md`, `PLATFORM_STATUS.md`, and `NEXT_STEPS.md`.
2. Inspect actual source files before relying on context claims.
3. Explicitly select and read relevant skills from [`.agent/skills/README.md`](../.agent/skills/README.md) (skills are not auto-loaded).
4. Treat [`requirements/`](../requirements/README.md) as the product specification and [`.agent/context/`](../.agent/context/README.md) as current verified state.

## Key rules

- Uphold all 7 domain invariants in [`.agent/instructions/architecture-rules.md`](../.agent/instructions/architecture-rules.md).
- On `fix/platform-integrations`, treat LeetCode and core modules as a frozen working baseline; adapt only Codeforces, CodeChef, HackerRank, and GeeksforGeeks.
- Never use `console.log` for diagnostics (use `logToBackground` from `src/utils/logger.ts`); never bundle client secrets; always clone `Response` objects in `src/content/interceptor.ts`.
- Update `.agent/context/` and add a dated `.agent/context/changes/*.md` record for every meaningful change/commit.
- Run `python scripts/context/validate_context.py`, `npm run lint`, `npm run test -- --run`, and `npm run build` when applicable; never claim unrun checks or untested live platform flows passed.
