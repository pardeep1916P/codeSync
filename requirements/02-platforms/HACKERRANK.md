# Platform Spec: HackerRank

- **Status:** Verified (user live-confirmed an accepted submission)
- **Adapter:** `src/platforms/hackerrank/index.ts`
- **Live capture:** `src/content/interceptor.ts`, `handleHackerRankSubmission()` in `src/content/index.ts`
- **Last updated:** 2027-01-02

## Supported domains

- `https://*.hackerrank.com/*`

## Difficulty normalization

- `Easy` / `Basic` → `Easy`
- `Medium` / `Intermediate` → `Medium`
- `Hard` / `Advanced` / `Expert` → `Hard`
- Anything else → `Medium`

## Capture requirements

1. Intercept `/rest/contests/{contest}/challenges/{slug}/submissions` through `XMLHttpRequest`, with `fetch` as a fallback.
2. Only sync submissions with the status `Accepted`.
3. Take code, language and time from the response. When something is missing, request the submission from the same REST API. Never queue a submission without its source.
4. Take title, statement, tags and difficulty from the challenge endpoint.
5. Use `hr_<submissionId>` as the submission ID and `hackerrank-<slug>` as the problem slug.
6. Submissions older than 5 minutes need `syncHistoricalOnView`.
7. **Contest hold-back:** pass the contest and its end time to the queue, which syncs the solution only after the contest has ended. The page looks up the end time, because HackerRank may refuse requests from the background worker. `master` and contests without an end are practice areas.
