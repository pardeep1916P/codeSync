# Roadmap

- **Status:** Implemented (Phases 1–6) / In Progress (Phase 7)
- **Last updated:** 2027-01-01

Historical phase write-ups are preserved in [`.agent/context/history/phases/`](../../.agent/context/history/phases/11_PHASE_1_SUMMARY.md).

## Completed phases

- **Phase 1 — Foundation:** Extension skeleton, LeetCode parser, OAuth, single commit flow.
- **Phase 2 — Modularity & Store Deployment:** Improved README, settings, folder customization, modular UI, Chrome Web Store pipeline.
- **Phase 3 — Audit, Security & Optimizations:** AES-GCM (256-bit) token encryption, zero-client-secret OAuth proxy, security audit.
- **Phase 4 — Performance & Historical Sync:** Batched GraphQL repo state fetching (<800ms), bulk atomic Git Tree commits, chained SHAs / 409 conflict elimination, strict popup flex layout.
- **Phase 5 — Speed, Timestamps & Multi-Platform Foundation:** Native MV3 MAIN-world interceptor, authentic historical commit timestamps, `PlatformAdapter` registry (`leetcode`, `codeforces`, `hackerrank`, `geeksforgeeks`), O(1) LRU cache, layout selector dropdown.
- **Phase 6 — CodeChef & Preference Sync:** `CodeChefAdapter`, default layout set to `difficulty` (`{platform}/{difficulty}/{problem_slug}/`), cross-device `codesync_state` in `stats.json`, Microsoft Edge Add-ons CI/CD deployment.

## Current phase

- **Phase 7 — Multi-Platform Integration Fixes & Parity (`v1.3.0`, branch `fix/platform-integrations`):**
  - Manifest permissions, `stats.json` multi-platform breakdown, and Options page platform activity grid are implemented.
  - **Remaining:** Fix and verify real end-to-end submission capture, source code extraction, metadata/difficulty parsing, and deduplication for Codeforces, CodeChef, HackerRank, and GeeksforGeeks without regressing LeetCode.

## Backlog / future phases

- **High priority:** Complete and manually verify Codeforces, CodeChef, HackerRank, and GeeksforGeeks live + DOM fallback capture.
- **Medium priority:** Customizable commit message templates, enhanced streak graphs, custom folder structuring rules, NeetCode adapter.
- **Low priority:** AI problem summaries & complexity analysis, multi-language README styling themes.
