# Handoff: `fix/platform-integrations` Branch Ready

- **Date:** 2027-01-01
- **Branch:** `fix/platform-integrations`

## Scope completed

- Branch created from `main`.
- Refined `requirements/`, `.agent/`, `scripts/context/validate_context.py`, `AGENTS.md`, `document.md`, `.github/copilot-instructions.md`, `.github/PULL_REQUEST_TEMPLATE.md`, and `.github/workflows/validate-context.yml` following `pardeep1916P/FormaUI` conventions.
- Zero changes made to `src/`, `public/`, or `package.json`.

## Verified gaps for next agent

See exact file-verified details in [`.agent/context/PLATFORM_STATUS.md`](../PLATFORM_STATUS.md) and [`.agent/context/KNOWN_ISSUES.md`](../KNOWN_ISSUES.md):

1. **Codeforces** — non-deterministic `dom_${Date.now()}` ID in DOM fallback, DOM/stub code extraction, missing historical guard, unverified live endpoints.
2. **CodeChef** — `normalizeDifficulty()` called with no argument, missing XHR interception, missing DOM fallback, DOM/stub code extraction, missing historical guard.
3. **HackerRank** — adapter stub only, zero interception/handler/difficulty normalization.
4. **GeeksforGeeks** — adapter stub only (minimal language map), zero interception/handler/difficulty normalization.

## Next concrete actions

Follow [`.agent/workflows/fix-platform-integration.md`](../../workflows/fix-platform-integration.md) starting with Codeforces & CodeChef (quickest wins) or HackerRank & GeeksforGeeks (clean greenfield handlers), keeping LeetCode completely untouched. Run lint, tests, build, live browser QA, and `python scripts/context/validate_context.py` before every commit.
