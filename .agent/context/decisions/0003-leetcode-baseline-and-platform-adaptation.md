# ADR 0003: Freeze LeetCode Baseline & Adapt Non-LeetCode Platforms

- **Status:** Proposed
- **Date:** 2027-01-01

## Context

On `main` (`v1.3.0`), LeetCode sync and core extension features (queue, Git Trees API, OAuth, encrypted storage, Zustand sync, UI, themes, stats aggregation) work cleanly, while Codeforces, CodeChef, HackerRank, and GeeksforGeeks integrations are broken or stubbed.

## Decision

On branch `fix/platform-integrations`, treat LeetCode and all core modules as a **frozen working baseline**. Limit upcoming code changes strictly to adapting Codeforces, CodeChef, HackerRank, and GeeksforGeeks to meet the 7-point parity bar in `requirements/02-platforms/PLATFORM_ADAPTER_CONTRACT.md`. Do not modify `src/`, `public/`, or `package.json` during documentation/agent-structure commits.

## Consequences

- **Positive:** Minimizes regression risk and avoids triggering unnecessary store release CI runs (`.github/workflows/release.yml`).
- **Negative:** Any larger refactor of shared interception architecture waits until platform parity is achieved and verified.
