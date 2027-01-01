# Product Requirements

This directory is the **single authoritative specification** for **CodeSync**. It defines *what* CodeSync must do. Agent methodology lives under [`.agent/`](../.agent/README.md), verified project state lives under [`.agent/context/`](../.agent/context/README.md), and OpenSpec delta proposals live under [`../openspec/`](../openspec/config.yaml).

## Status lifecycle

Every requirement document uses one of five explicit status labels:

| Status | Meaning |
| :--- | :--- |
| **Proposed** | Drafted and awaiting maintainer review/approval. |
| **Approved** | Accepted as target behavior; implementation may not yet exist. |
| **Implemented** | Source files exist in the repository; runtime verification may still be pending. |
| **Verified** | Implemented **and** backed by executed build, test, and/or runtime evidence. |
| **Deprecated** | Superseded or scheduled for removal, linking to its replacement. |

Do not infer **Approved** or **Verified** status merely because files exist in the repository.

## Categories

| Category | Directory | Key documents |
| :--- | :--- | :--- |
| 00 Project overview | `00-project-overview/` | [Vision](00-project-overview/VISION.md), [Goals](00-project-overview/GOALS.md), [Scope](00-project-overview/SCOPE.md), [Roadmap](00-project-overview/ROADMAP.md) |
| 01 Architecture | `01-architecture/` | [System](01-architecture/SYSTEM_ARCHITECTURE.md), [Repository](01-architecture/REPOSITORY_ARCHITECTURE.md), [Modules](01-architecture/MODULE_SPECIFICATION.md) |
| 02 Platforms | `02-platforms/` | [Adapter Contract](02-platforms/PLATFORM_ADAPTER_CONTRACT.md), [LeetCode](02-platforms/LEETCODE.md), [Codeforces](02-platforms/CODEFORCES.md), [CodeChef](02-platforms/CODECHEF.md), [HackerRank](02-platforms/HACKERRANK.md), [GeeksforGeeks](02-platforms/GEEKSFORGEEKS.md), [NeetCode](02-platforms/NEETCODE.md) |
| 03 Sync & GitHub | `03-sync-and-github/` | [Queue & Deduplication](03-sync-and-github/QUEUE_AND_DEDUPLICATION.md), [GitHub Integration](03-sync-and-github/GITHUB_INTEGRATION.md), [README & Stats](03-sync-and-github/README_AND_STATS.md) |
| 04 Security & Storage | `04-security-and-storage/` | [Auth & OAuth](04-security-and-storage/AUTH_AND_OAUTH.md), [Storage & Encryption](04-security-and-storage/STORAGE_AND_ENCRYPTION.md) |
| 05 Quality | `05-quality/` | [Testing Strategy](05-quality/TESTING_STRATEGY.md), [Acceptance Criteria](05-quality/ACCEPTANCE_CRITERIA.md) |
| 06 Governance | `06-governance/` | [Coding Standards](06-governance/CODING_STANDARDS.md), [Contribution Rules](06-governance/CONTRIBUTION_RULES.md) |

Record consequential architectural decisions in [`.agent/context/decisions/`](../.agent/context/decisions/INDEX.md).
