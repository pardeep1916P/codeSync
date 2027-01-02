# ADR 0004: Codeforces Capture Through the Public API & Scoped Core/UI Fixes

- **Status:** Proposed
- **Date:** 2027-01-02

## Context

Codeforces has no judging response that could be intercepted the way LeetCode's can. Adding it also exposed bugs in core modules (for example, a failed sync was reported as successful), while ADR 0003 freezes those modules. The user explicitly asked for the plugin issues and the UI/UX gaps to be fixed on this branch.

## Decision

1. Detect Codeforces verdicts with the public API and take the source from the site's own source endpoint or the submit form.
2. Hold back solutions to a running contest until it has finished.
3. Lift the freeze of ADR 0003 for bug fixes in the queue, store, GitHub client and README table, and for the popup and options UI. LeetCode capture stays frozen.

## Alternatives considered

- **Scraping verdict text:** rejected, because Codeforces replaces it on some days ("Happy New Year!").
- **Committing contest solutions immediately:** rejected, because it publishes solutions during a contest.

## Consequences

- **Positive:** IDs, ratings, tags and timestamps are exact, and failures are visible to the user.
- **Negative:** Sync depends on the API being reachable and on a rate limit of one call per 2 seconds. Contest solutions appear in the repository only after the contest, once a Codeforces page is open.
