# Workflow: Fix Platform Integration

Use this playbook when fixing **Codeforces**, **CodeChef**, **HackerRank**, or **GeeksforGeeks** on branch `fix/platform-integrations`.

## Required skills

- [`codesync-platform-adapter`](../skills/codesync-platform-adapter/SKILL.md)
- [`codesync-network-interception`](../skills/codesync-network-interception/SKILL.md)
- [`verification-and-recovery`](../skills/verification-and-recovery/SKILL.md)
- [`context-maintenance`](../skills/context-maintenance/SKILL.md)

## Steps

1. **Confirm baseline & requirements:**
   - Read the target spec under `requirements/02-platforms/<PLATFORM>.md`.
   - Read `.agent/context/PLATFORM_STATUS.md` and `.agent/context/KNOWN_ISSUES.md`.
   - Verify LeetCode code paths remain frozen (do not edit unless strictly necessary for a tiny shared interface hook).
2. **Capture real platform contract:**
   - Document the real submission/verdict URLs (`fetch` and/or `XHR`), response JSON schemas, source code retrieval endpoint/selector, difficulty field, tags, and submission timestamp format.
3. **Update adapter (`src/platforms/<platform>/index.ts`):**
   - Implement/verify `matchesUrl()`, `getFileExtension()`, and `normalizeDifficulty()`.
   - Add pure parser helper(s) for payload → `Problem`/`Submission` normalization where appropriate.
4. **Update capture pipeline (`src/content/interceptor.ts`, `src/content/index.ts`):**
   - Clone responses non-destructively (`response.clone()`).
   - Cover both `fetch` and `XHR` when used by the platform.
   - Extract real submitted code (avoid placeholder comment stubs).
   - Use deterministic platform-prefixed IDs (`cf_`, `cc_`, `hr_`, `gfg_`) — never `Date.now()` in polling loops.
   - Honor `syncHistoricalOnView` for submissions older than 5 minutes.
5. **Write/update Vitest unit tests:**
   - Cover URL matching, language extensions, difficulty normalization, payload parsing, non-AC verdicts ignored, and deduplication stability.
6. **Verify:**
   - Run `npm run lint`, `npm run test -- --run`, and `npm run build`.
   - Walk `.agent/verification/platform-integration-matrix.md` and test live submission in browser before marking **Verified**.
7. **Update context & commit:**
   - Follow [`context-update.md`](context-update.md) and run `python scripts/context/validate_context.py`.
