# System Architecture

- **Status:** Implemented (LeetCode verified by user; non-LeetCode platform capture pending fixes)
- **Last updated:** 2027-01-01

CodeSync uses a decoupled Manifest V3 architecture separating page-level network interception, isolated content bridging, background queuing, and GitHub API persistence.

## Core architectural flow

```text
[MAIN World Page]                 [ISOLATED Content Script]          [Background Service Worker]              [GitHub REST / GraphQL API]
src/content/interceptor.ts  --->  src/content/index.ts         --->  src/queue/index.ts (CommitQueue)   --->  Git Trees API (/git/trees)
(fetch / XHR monkey-patch)        (window.postMessage bridge)        (dedup, layout, README, stats)           (authentic author/committer dates)
                                  (LRUCache + fallback DOM)
```

## UI & state flow

```mermaid
flowchart TD
    subgraph UI ["Popup & Options UI (src/popup, src/options)"]
        HB[Header.tsx]
        UB[UpdateBanner.tsx]
        RC[RepoSelector.tsx]
        SC[SyncControl.tsx]
        AF[AuthForm.tsx]
        PSA[PlatformStatsAggregator.tsx]
        FT[Footer.tsx]
    end

    subgraph Store ["Reactive State (src/store)"]
        ZS[Zustand Store]
    end

    subgraph Background ["Service Worker (src/background)"]
        SW[Background Worker]
        UC[requestUpdateCheck]
        UA[onUpdateAvailable]
        RL[runtime.reload]
    end

    subgraph Domain ["Core Domain Logic"]
        CQ[CommitQueue / src/queue]
        GH[GitHubClient / src/github]
        RD[ReadmeGenerator / src/readme]
        PL[Platform Adapters / src/platforms]
        PS[LeetCodeParser / src/parser]
        LRU[LRUCache / src/utils/lru]
    end

    HB & UB & RC & SC & AF & PSA & FT --> ZS
    ZS --> SW
    SW --> UC & UA & RL
    SW --> CQ
    CQ --> GH & RD & PL & PS
    PS -.-> LRU
```

## Supported platform layers

- Registered adapters in `src/platforms/registry.ts`: **LeetCode**, **Codeforces**, **HackerRank**, **GeeksforGeeks**, **CodeChef**.
- Declared in `PlatformId` union (`src/platforms/types.ts`) but unimplemented: **NeetCode**.
- Host permissions & content script matches declared in `public/manifest.json`: `leetcode.com`, `leetcode.cn`, `codechef.com`, `codeforces.com`, `codeforces.net`, `hackerrank.com`, `geeksforgeeks.org`.

## Key architectural constraints

- All commits route through `CommitQueue` (`src/queue/index.ts`).
- GitHub API calls (`src/github/`) remain completely isolated from platform parsers and UI.
- Diagnostic logging uses `logToBackground` / `warnToBackground` (`src/utils/logger.ts`) and `action: 'LOG'` messaging so Vite strips `console.log` cleanly in production builds.
