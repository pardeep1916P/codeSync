# Active Tasks

- **Last updated:** 2027-01-01
- **Active branch:** `fix/platform-integrations`

| ID | Task | Owner | Priority | Status | Blockers / Notes |
| :--- | :--- | :--- | :--- | :--- | :--- |
| T-01 | Checkout branch & refine `.agent/`, `requirements/`, validation script (inspired by FormaUI) | Agent | High | **Done** | Zero `src/`/`public/`/`package.json` edits |
| T-02 | Fix **Codeforces** interception, real source code extraction, dedup ID, and historical guard | Unassigned | High | **Pending** | See `requirements/02-platforms/CODEFORCES.md` |
| T-03 | Fix **CodeChef** `normalizeDifficulty()` call, XHR interception, real code extraction, DOM fallback, historical guard | Agent | High | **Verified** | User live-confirmed working on `fix/platform-integrations` |
| T-04 | Implement **HackerRank** interception, handler, difficulty normalization, real code extraction, dedup, tests | Agent | High | **Implemented (live QA pending)** | See `requirements/02-platforms/HACKERRANK.md` |
| T-05 | Implement **GeeksforGeeks** interception, handler, difficulty normalization, language map expansion, real code extraction, dedup, tests | Agent | High | **Verified** | User live-confirmed working on `fix/platform-integrations` |
| T-06 | Clean up root `SECURITY.md` template placeholder text | Unassigned | Low | **Pending** | Separate docs PR/commit |
