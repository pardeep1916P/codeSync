# Goals

- **Status:** Approved
- **Last updated:** 2027-01-01

## Product goals

1. **Reliable real-time capture** — automatically detect accepted submissions without relying exclusively on brittle DOM selectors.
2. **LeetCode stability baseline** — keep every existing LeetCode, GitHub, OAuth, queue, UI, theme, and stats feature working with zero regressions.
3. **Working multi-platform parity** — adapt Codeforces, CodeChef, HackerRank, and GeeksforGeeks to the same end-to-end reliability bar as LeetCode.
4. **Cross-device consistency** — preserve repository layout (`difficulty`, `platform`, `flat`) and preferences via `codesync_state` inside `stats.json`.
5. **Fast, conflict-free sync** — sub-10ms enqueue using LRU caching, batched GraphQL state fetching, and atomic Git Trees API commits.

## Non-goals (for the current integration branch)

- Rewriting working LeetCode interception, `CommitQueue`, GitHub client, OAuth proxy, storage encryption, or Popup/Options UI flows.
- Adding new unrequested platforms (e.g., AtCoder, NeetCode) before the existing four non-LeetCode integrations are verified end-to-end.
- Bundling third-party backend servers or client secrets inside the extension.
