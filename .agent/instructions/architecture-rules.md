# Architecture Rules

## Seven inviolable domain invariants

Every agent and contributor MUST uphold all seven invariants:

1. **Never break public interfaces** — preserve backward compatibility for `PlatformAdapter` (`src/platforms/types.ts`) and `UserSettings` (`src/storage/index.ts`).
2. **Every platform must implement `PlatformAdapter`** — provide `id`, `name`, `domainPatterns`, `matchesUrl()`, `getFileExtension()`, difficulty normalization, and register in `src/platforms/registry.ts`.
3. **All uploads must route through `CommitQueue`** — never bypass `src/queue/index.ts` from content scripts, popup, or options.
4. **Exactly one commit per accepted submission** — deduplicate by problem slug and language (and deterministic platform-prefixed submission ID in content scripts).
5. **Decoupled architecture layers** — keep `src/github/` completely isolated from `src/parser/`, `src/platforms/`, and UI (`src/popup/`, `src/options/`).
6. **Zero console noise in production** — Vite strips `console.log` via `esbuild.drop`. Always use `logToBackground` / `warnToBackground` (`src/utils/logger.ts`) and `action: 'LOG'` messaging.
7. **Authentic historical timestamps** — explicitly set both `author.date` and `committer.date` to `new Date(submission.timestamp).toISOString()` on every commit (live or historical).

## Active branch freeze rule (`fix/platform-integrations`)

- **Do NOT modify working core/LeetCode features** unless strictly required for a minimal shared adapter interface hook.
- Specifically treat these as **frozen baseline**:
  - LeetCode interception (`interceptor.ts` LeetCode block), handler (`content/index.ts` LeetCode path), `src/platforms/leetcode/`, `src/parser/leetcode.ts`
  - `src/github/`, `src/storage/`, `src/store/`, `src/queue/`, `src/readme/`, `src/background/`
  - `src/popup/`, `src/options/`, `src/styles/`
- Focus code changes strictly on adapting **Codeforces**, **CodeChef**, **HackerRank**, and **GeeksforGeeks** to match LeetCode's contract and reliability bar.

## Dependency direction

```text
src/content/interceptor.ts (MAIN) --postMessage--> src/content/index.ts (ISOLATED)
src/content/index.ts              --ENQUEUE-->     src/background/index.ts --> src/queue/index.ts
src/platforms/*                   <--              src/content/*, src/queue/*
src/utils/*                       <--              all layers
src/github/*                      <--              src/queue/*, src/store/* (NEVER src/platforms/* or UI directly)
```

## Architectural decisions

Material choices must be recorded in `.agent/context/decisions/NNNN-short-title.md` and indexed in `.agent/context/decisions/INDEX.md`.
