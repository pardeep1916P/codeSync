# Platform Status

- **Last updated:** 2027-01-02
- **Parity checklist:** [`.agent/verification/platform-integration-matrix.md`](../verification/platform-integration-matrix.md)

| Platform | Adapter | Manifest | Fetch Hook | XHR Hook | Real Code Extraction | Difficulty Norm | Historical Guard | Status |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :--- |
| **LeetCode** | ✅ `src/platforms/leetcode/` | ✅ | ✅ | ✅ | ✅ (GraphQL) | ✅ | ✅ | **Verified** (user baseline — DO NOT REGRESS) |
| **Codeforces** | ✅ `src/platforms/codeforces/` | ✅ | N/A (server-rendered; public API polling) | ✅ (`/data/submitSource` popup) | ✅ (`submitSource`, fallback: submit form) | ✅ (rating, `*800` tag, division) | ✅ | **Verified** (user live-confirmed) |
| **CodeChef** | ✅ `src/platforms/codechef/` | ✅ | ✅ (`/api/ide/submit`) | ✅ (`/api/ide/submit` + `/languages/`) | ✅ (POST body + DOM fallback) | ✅ (DOM/API rating + label) | ✅ | **Verified** (user live-confirmed) |
| **HackerRank** | ✅ `src/platforms/hackerrank/` | ✅ | ✅ (fallback) | ✅ (`/rest/contests/.../submissions`) | ✅ (`model.code` / REST GET) | ✅ (`difficulty_name`) | ✅ | **Verified** (user live-confirmed) |
| **GeeksforGeeks** | ✅ `src/platforms/geeksforgeeks/` | ✅ | ✅ (`practiceapiorigin` submit/result) | ✅ (fallback) | ✅ (POST request body + DOM fallback) | ✅ (`School`/`Basic`→`Easy`) | N/A (live capture only) | **Verified** (user live-confirmed) |
| **NeetCode** | ❌ Union type only | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ | **Proposed (Deferred)** |

> Do not promote any platform to **Verified** until unit tests AND live browser submission QA pass and are recorded in `.agent/context/changes/`.
