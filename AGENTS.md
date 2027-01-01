# CodeSync Agent Entry Point

CodeSync (`codesync@1.3.0`) is an open-source Manifest V3 browser extension that captures and syncs accepted coding problem submissions from competitive programming platforms (LeetCode, Codeforces, HackerRank, GeeksforGeeks, CodeChef) to personal GitHub repositories in real time.

All repository-local agent instructions, skills, workflows, verification runbooks, and persistent context live under **[`.agent/`](.agent/README.md)**. Canonical product requirements live at **[`requirements/`](requirements/README.md)**.

## Mandatory start-up

Coding agents do **not** automatically discover `.agent/skills/`. Before modifying any file:

1. Read [`.agent/README.md`](.agent/README.md).
2. Read [`.agent/context/README.md`](.agent/context/README.md), [`CURRENT_STATE.md`](.agent/context/CURRENT_STATE.md), [`ACTIVE_TASKS.md`](.agent/context/ACTIVE_TASKS.md), [`PLATFORM_STATUS.md`](.agent/context/PLATFORM_STATUS.md), and [`NEXT_STEPS.md`](.agent/context/NEXT_STEPS.md).
3. Read [`.agent/instructions/architecture-rules.md`](.agent/instructions/architecture-rules.md) (7 domain invariants + active branch LeetCode freeze rule).
4. Read the relevant product requirements under [`requirements/`](requirements/README.md).
5. Explicitly select and read the relevant skill(s) from [`.agent/skills/README.md`](.agent/skills/README.md).
6. Verify context claims against actual source files before editing.

## Non-negotiable boundaries

- `requirements/` — authoritative product requirements (*what* CodeSync must do).
- `.agent/` — authoritative agent rules, skills, workflows, verification runbooks, and persistent context (*how* agents work + *current verified state*).
- `src/platforms/` & `src/parser/` — platform adapters & normalization (zero GitHub API or UI imports).
- `src/github/` — GitHub REST/GraphQL & OAuth proxy (isolated from platform parsers and UI).
- `src/queue/` — **all** uploads route through `CommitQueue`; exactly one commit per accepted submission; authentic `author.date` and `committer.date` ISO 8601 timestamps.
- `openspec/` — OpenSpec delta proposals and capability specs.
- `docs/` — GitHub Pages showcase & architectural solution deep-dives.
- **Active branch (`fix/platform-integrations`) freeze rule:** LeetCode and all core extension features are working baselines. Do **not** modify working LeetCode/core code unless strictly required; focus code edits strictly on adapting Codeforces, CodeChef, HackerRank, and GeeksforGeeks.

## Closing workflow (every meaningful change / commit)

1. Update affected files under `.agent/context/` (including `PLATFORM_STATUS.md` and `KNOWN_ISSUES.md` when applicable).
2. Add or update a dated change record under `.agent/context/changes/YYYY-MM-DD-short-description.md` containing all five validator-required headings.
3. Run applicable checks (`python scripts/context/validate_context.py`, `npm run lint`, `npm run test -- --run`, `npm run build`) and report exact verified vs. unrun status.
4. See [`.github/copilot-instructions.md`](.github/copilot-instructions.md) for Copilot-specific entry guidance.
