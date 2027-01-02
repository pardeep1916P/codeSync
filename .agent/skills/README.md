# CodeSync Agent Skills

Skills are focused, reusable operational instructions stored locally in `.agent/skills/`. They explain **how** coding agents perform specific categories of work in CodeSync.

> **Explicit loading required:** Coding agents do not automatically discover `.agent/skills/`. Root [`AGENTS.md`](../../AGENTS.md) and [`.github/copilot-instructions.md`](../../.github/copilot-instructions.md) require agents to select and read the relevant `SKILL.md` files before starting work.

Skills supplement — and never override — approved product requirements in [`requirements/`](../../requirements/README.md), repository rules in [`.agent/instructions/`](../instructions/architecture-rules.md), or verified facts in [`.agent/context/`](../context/README.md).

## Governance, context & verification skills

| Skill | Use when |
| :--- | :--- |
| [`context-maintenance`](context-maintenance/SKILL.md) | Updating `.agent/context/`, change records, ADRs, ownership, or handoffs |
| [`repository-governance`](repository-governance/SKILL.md) | Enforcing repo rules, documentation standards, invariants, and commit hygiene |
| [`verification-and-recovery`](verification-and-recovery/SKILL.md) | Running lint/test/build/context checks, platform QA matrices, or rollback steps |

## CodeSync domain skills

| Skill | Use when |
| :--- | :--- |
| [`codesync-platform-adapter`](codesync-platform-adapter/SKILL.md) | Creating, fixing, extending, or testing platform adapters in `src/platforms/` |
| [`codesync-network-interception`](codesync-network-interception/SKILL.md) | Debugging or updating MAIN-world `fetch`/`XHR` interceptors and ISOLATED bridge |
| [`codesync-queue-and-sync`](codesync-queue-and-sync/SKILL.md) | Maintaining `CommitQueue`, deduplication, layouts, README tables, and `codesync_state` |
| [`codesync-github-integration`](codesync-github-integration/SKILL.md) | Working with Git Data Trees API, GraphQL sync, authentic timestamps, and OAuth proxy |
| [`codesync-storage-and-security`](codesync-storage-and-security/SKILL.md) | Managing AES-GCM encryption, `UserSettings`, migrations, and MV3 CSP rules |
| [`codesync-ui-and-state`](codesync-ui-and-state/SKILL.md) | Updating Zustand store, cross-context messaging, themes, and React UI components |
| [`codesync-extension-ops-and-release`](codesync-extension-ops-and-release/SKILL.md) | Vite build configs, service worker lifecycle/alarms, CI/CD, and store deployment |

## OpenSpec workflow skills

| Skill | Use when |
| :--- | :--- |
| [`openspec-explore`](openspec-explore/SKILL.md) | Exploring ideas and clarifying requirements before proposing a change |
| [`openspec-propose`](openspec-propose/SKILL.md) | Creating a new OpenSpec proposal, design, delta specs, and tasks |
| [`openspec-apply-change`](openspec-apply-change/SKILL.md) | Implementing tasks from an OpenSpec change |
| [`openspec-update-change`](openspec-update-change/SKILL.md) | Revising OpenSpec planning artifacts |
| [`openspec-sync-specs`](openspec-sync-specs/SKILL.md) | Syncing delta specs into `openspec/specs/` |
| [`openspec-archive-change`](openspec-archive-change/SKILL.md) | Archiving a completed OpenSpec change |

## Adding or updating a skill

Every skill lives at `.agent/skills/<skill-name>/SKILL.md` with YAML frontmatter (`name`, `description`), purpose, activation triggers, rules, workflow, checklist, and related skills. Do not duplicate entire requirement docs inside a skill.
