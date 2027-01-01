# Platform Status

- **Last updated:** 2027-01-01
- **Parity checklist:** [`.agent/verification/platform-integration-matrix.md`](../verification/platform-integration-matrix.md)

| Platform | Adapter | Manifest | Fetch Hook | XHR Hook | Real Code Extraction | Difficulty Norm | Historical Guard | Status |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :--- |
| **LeetCode** | ✅ `src/platforms/leetcode/` | ✅ | ✅ | ✅ | ✅ (GraphQL) | ✅ | ✅ | **Verified** (user baseline — DO NOT REGRESS) |
| **Codeforces** | ✅ `src/platforms/codeforces/` | ✅ | ⚠️ Unverified | ⚠️ Minimal | ❌ DOM/stub fallback | ⚠️ Needs check | ❌ | **Implemented (Broken/Partial)** |
| **CodeChef** | ✅ `src/platforms/codechef/` | ✅ | ⚠️ Unverified | ❌ Missing | ❌ DOM/stub fallback | ❌ Called with no arg | ❌ | **Implemented (Broken/Partial)** |
| **HackerRank** | ✅ `src/platforms/hackerrank/` | ✅ | ✅ (fallback) | ✅ (`/rest/contests/.../submissions`) | ✅ (`model.code` / REST GET) | ✅ (`difficulty_name`) | ✅ | **Implemented** (live QA pending) |
| **GeeksforGeeks** | ⚠️ Stub (`matchesUrl` + `ext`) | ✅ | ❌ Missing | ❌ Missing | ❌ Missing | ❌ Missing | ❌ | **Proposed / Not Working** |
| **NeetCode** | ❌ Union type only | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ | **Proposed (Deferred)** |

> Do not promote any platform to **Verified** until unit tests AND live browser submission QA pass and are recorded in `.agent/context/changes/`.
