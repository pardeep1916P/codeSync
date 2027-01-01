# Platform Integration Verification Matrix

Use this matrix when fixing and verifying non-LeetCode platforms. Do not promote a platform to **Verified** in `.agent/context/PLATFORM_STATUS.md` until all rows are checked with real evidence.

| Verification Check | LeetCode (Baseline) | Codeforces | CodeChef | HackerRank | GeeksforGeeks |
| :--- | :---: | :---: | :---: | :---: | :---: |
| Adapter registered in `registry.ts` | ✅ | ✅ | ✅ | ✅ | ✅ |
| `public/manifest.json` host + content matches | ✅ | ✅ | ✅ | ✅ | ✅ |
| `normalizeDifficulty()` implemented & called | ✅ | ✅ | ✅ | ✅ | ✅ |
| `fetch` interception (`response.clone()`) | ✅ | N/A (server-rendered) | ✅ | ✅ | ✅ |
| `XMLHttpRequest` interception | ✅ | ✅ (source popup) | ✅ | ✅ | ✅ |
| Real submitted code extracted (no stub) | ✅ | ✅ | ✅ | ✅ | ✅ |
| Deterministic submission ID (dedup safe) | ✅ | ✅ | ✅ | ✅ | ✅ |
| Historical guard (`syncHistoricalOnView`) | ✅ | ✅ | ✅ | ✅ | N/A (live capture only) |
| Problem metadata (title, slug, tags, desc) | ✅ | ✅ | ✅ | ✅ | ✅ |
| Vitest unit tests passing | ✅ | ✅ | ✅ | ✅ | ✅ |
| Live manual browser QA completed | ✅ (user baseline) | ✅ (user) | ✅ (user) | ✅ (user) | ✅ (user) |

Legend: `✅` verified/present · `⚠️` partial/unverified · `❌` missing or broken
