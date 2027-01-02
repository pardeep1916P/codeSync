# Platform Spec: Codeforces

- **Status:** Verified (user live-confirmed an accepted submission)
- **Adapter:** `src/platforms/codeforces/` (`index.ts`, `parser.ts`, `client.ts`)
- **Live capture:** `src/content/codeforces.ts`
- **Last updated:** 2027-01-02

## Supported domains

- `https://*.codeforces.com/*`
- `https://*.codeforces.net/*`

## Difficulty normalization

- Rating `< 1400` → `Easy`
- Rating `1400–1800` → `Medium`
- Rating `> 1800` → `Hard`
- Also parses `Div. 3` / `Div. 4` (`Easy`), `Div. 2` (`Medium`), `Div. 1` (`Hard`).

## Capture requirements

Codeforces is server rendered: submitting posts a form and redirects to a status table, so there is no judging response to intercept.

1. Capture the source from the submit form as it is sent.
2. Read the verdict, rating and tags from the public API (`user.status`, `contest.status`). The verdict text on the page is not reliable: it can be replaced by a greeting. API calls are spaced at least 2 seconds apart.
3. Read the submitted source from the "view source" popup or `/data/submitSource`, and fall back to the captured form.
4. Only handle the signed-in user's own submissions. Never queue a submission without its real source.
5. Use `cf_<submissionId>` as the ID and never queue the same submission twice for a repository.
6. Submissions older than 5 minutes that were not captured live need `syncHistoricalOnView`.
7. **Contest hold-back:** a solution to a running contest must not be queued before the contest phase is `FINISHED`, because publishing it earlier breaks the Codeforces rules.
8. Do not work around Cloudflare or login checks. When a page is blocked, use the next source or give up.
