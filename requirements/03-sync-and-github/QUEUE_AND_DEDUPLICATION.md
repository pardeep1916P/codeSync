# Queue and Deduplication

- **Status:** Verified (core queue unit tests exist; maintain invariants)
- **Source:** `src/queue/index.ts`, `src/queue/readmeTable.ts`
- **Last updated:** 2027-01-01

## Requirements

- All uploads MUST route through `CommitQueue` — never commit directly from content scripts, popup, or options.
- Deduplicate submissions by problem slug and language (exactly one commit per accepted submission).
- Resolve folder paths from user layout setting (`difficulty` default: `{platform}/{difficulty}/{problem_slug}/`, plus `platform` and `flat` layouts).
- Batch pending submissions into atomic Git Trees API commits to prevent 409 SHA conflicts.
- Preserve multi-platform breakdown inside `stats.json`.
- Keep LeetCode, CodeChef and HackerRank solutions in the queue while their contest is running, also on manual sync. Look the end up again before releasing, because contests can be extended. When the end cannot be determined, hold the solution for at most 10 days.
- A solution to a problem that is already queued for a contest belongs to that contest too, even when it is seen on a normal page.
