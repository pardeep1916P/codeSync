# README and Stats Generation

- **Status:** Implemented (working baseline)
- **Source:** `src/readme/index.ts`, `src/queue/readmeTable.ts`, `src/queue/index.ts`
- **Last updated:** 2027-01-02

## Requirements

- Generate a clean Markdown README per problem containing title, difficulty, tags, link, and sanitized problem statement.
- Maintain a root repository README index table updated atomically alongside solution commits.
- Maintain `stats.json` with overall solved counts, per-platform breakdown, file SHAs, and opaque `codesync_state` cross-device preference string (`cs:<base64>`).
- Problems are keyed by slug in `stats.json`, in the pending queue and in solution folders. Every platform except LeetCode MUST therefore prefix its slugs with the platform ID (e.g. `geeksforgeeks-two-sum`), so that same-named problems are kept and counted separately.
