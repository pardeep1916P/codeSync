# Platform Integration Verification Matrix

Use this matrix when fixing and verifying non-LeetCode platforms. Do not promote a platform to **Verified** in `.agent/context/PLATFORM_STATUS.md` until all rows are checked with real evidence.

| Verification Check | LeetCode (Baseline) | Codeforces | CodeChef | HackerRank | GeeksforGeeks |
| :--- | :---: | :---: | :---: | :---: | :---: |
| Adapter registered in `registry.ts` | ✅ | ✅ | ✅ | ✅ | ✅ |
| `public/manifest.json` host + content matches | ✅ | ✅ | ✅ | ✅ | ✅ |
| `normalizeDifficulty()` implemented & called | ✅ | ⚠️ (verify) | ❌ (no arg passed) | ❌ | ❌ |
| `fetch` interception (`response.clone()`) | ✅ | ⚠️ (unverified) | ⚠️ (unverified) | ❌ | ❌ |
| `XMLHttpRequest` interception | ✅ | ⚠️ (minimal) | ❌ | ❌ | ❌ |
| Real submitted code extracted (no stub) | ✅ | ❌ (DOM fallback/stub) | ❌ (DOM fallback/stub) | ❌ | ❌ |
| Deterministic submission ID (dedup safe) | ✅ | ❌ (`dom_${Date.now()}`) | ⚠️ (verify) | ❌ | ❌ |
| Historical guard (`syncHistoricalOnView`) | ✅ | ❌ | ❌ | ❌ | ❌ |
| Problem metadata (title, slug, tags, desc) | ✅ | ⚠️ (DOM only) | ⚠️ (DOM only) | ❌ | ❌ |
| Vitest unit tests passing | ✅ | ⚠️ (basic) | ⚠️ (basic) | ⚠️ (basic) | ⚠️ (basic) |
| Live manual browser QA completed | ✅ (user baseline) | ❌ | ❌ | ❌ | ❌ |

Legend: `✅` verified/present · `⚠️` partial/unverified · `❌` missing or broken
