# Documentation Rules

## Single source of truth

| Information | Authoritative location |
| :--- | :--- |
| Product requirements & specs | `requirements/` |
| OpenSpec delta proposals | `openspec/` |
| Agent rules, skills, workflows, context | `.agent/` |
| Live showcase & solution deep-dives | `docs/` |
| Extension source code | `src/` and `public/` |
| Change history | Git + concise summaries in `.agent/context/changes/` |

Link between documents instead of duplicating large sections.

## Status labels

Every requirement and status document uses one explicit label:

- **Proposed** — drafted, awaiting review/approval.
- **Approved** — accepted target behavior, not yet implemented.
- **Implemented** — code exists in repo; runtime verification pending.
- **Verified** — implemented **and** backed by executed test/build/live verification evidence.
- **Deprecated** — superseded; link to replacement.

## Writing rules

- Use **relative links** inside the repo — never hardcoded local machine paths like `file:///c:/Users/...`.
- Keep Markdown concise, concrete, and scannable.
- Do not fabricate metrics, test results, URLs, or commit SHAs.
- Do not store conversation transcripts, tokens, emails, or secrets inside repo docs.
- Update `.agent/context/` and add a dated `.agent/context/changes/YYYY-MM-DD-short-description.md` record for every meaningful change/commit.
