# Active Tasks

- **Last updated:** 2027-01-02
- **Active branch:** `fix/platform-integrations`

| ID | Task | Owner | Priority | Status | Blockers / Notes |
| :--- | :--- | :--- | :--- | :--- | :--- |
| T-01 | Checkout branch & refine `.agent/`, `requirements/`, validation script (inspired by FormaUI) | Agent | High | **Done** | Zero `src/`/`public/`/`package.json` edits |
| T-02 | Implement **Codeforces** capture, real source code extraction, dedup ID, historical guard, contest hold-back, tests | Agent | High | **Verified** | User live-confirmed an accepted submission on `fix/platform-integrations` |
| T-03 | Fix **CodeChef** `normalizeDifficulty()` call, XHR interception, real code extraction, DOM fallback, historical guard | Agent | High | **Verified** | User live-confirmed working on `fix/platform-integrations` |
| T-04 | Implement **HackerRank** interception, handler, difficulty normalization, real code extraction, dedup, tests | Agent | High | **Verified** | User live-confirmed an accepted submission on `fix/platform-integrations` |
| T-05 | Implement **GeeksforGeeks** interception, handler, difficulty normalization, language map expansion, real code extraction, dedup, tests | Agent | High | **Verified** | User live-confirmed working on `fix/platform-integrations` |
| T-06 | Clean up root `SECURITY.md` template placeholder text | Agent | Low | **Done** | |
| T-07 | Fix queue, store, GitHub client and README table bugs found while integrating Codeforces | Agent | High | **Done** | Unit tested; see the 2027-01-02 change record |
| T-08 | Close UI/UX gaps in popup and options | Agent | Medium | **Done** | Checked in a browser with a mocked `chrome` API |
| T-09 | Hold back LeetCode, CodeChef and HackerRank solutions while their contest is running | Agent | High | **Implemented (live contest check pending)** | LeetCode: Biweekly 199, 2027-01-02 20:00–21:30 IST, and Weekly 535, 2027-01-03 08:00–09:30 IST. CodeChef: Starters 272, 2027-01-06 20:00–22:00 IST |
