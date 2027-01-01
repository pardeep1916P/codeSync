# GitHub Integration

- **Status:** Implemented (working baseline)
- **Source:** `src/github/`
- **Last updated:** 2027-01-01

## Requirements

- Keep all GitHub REST/GraphQL and OAuth logic strictly isolated inside `src/github/`.
- Use batched GraphQL queries for fast repository state fetching.
- Use Git Data Trees API (`/git/trees`) for atomic multi-file commits.
- **Authentic timestamps invariant:** explicitly set both `author.date` and `committer.date` to `new Date(submission.timestamp).toISOString()` for every commit (live or historical).
