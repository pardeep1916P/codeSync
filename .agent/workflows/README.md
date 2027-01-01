# Agent Workflows

Workflows are repeatable end-to-end playbooks combining CodeSync's instructions, skills, requirements, context rules, and OpenSpec flows.

## Core & platform playbooks

| Workflow | Use when |
| :--- | :--- |
| [Fix platform integration](fix-platform-integration.md) | Adapting/fixing Codeforces, CodeChef, HackerRank, or GeeksforGeeks without breaking LeetCode |
| [New platform](new-platform.md) | Adding a brand-new coding platform adapter and interception pipeline end-to-end |
| [Context update](context-update.md) | Recording state changes, platform status, ADRs, change records, and handoffs |
| [Documentation update](documentation-update.md) | Updating requirements, READMEs, guides, or `.agent/` instructions |
| [Architecture change](architecture-change.md) | Changing module boundaries, contracts, build pipelines, or cross-cutting patterns |

## OpenSpec playbooks

| Workflow | Use when |
| :--- | :--- |
| [`opsx-explore.md`](opsx-explore.md) | Exploring ideas and requirements before proposing |
| [`opsx-propose.md`](opsx-propose.md) | Generating an OpenSpec proposal, design, specs, and tasks |
| [`opsx-apply.md`](opsx-apply.md) | Implementing tasks from an OpenSpec change |
| [`opsx-update.md`](opsx-update.md) | Revising an OpenSpec change plan |
| [`opsx-sync.md`](opsx-sync.md) | Syncing delta specs into `openspec/specs/` |
| [`opsx-archive.md`](opsx-archive.md) | Archiving a completed OpenSpec change |
