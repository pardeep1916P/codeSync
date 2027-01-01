# Testing Strategy

- **Status:** Implemented (Vitest 4 configured)
- **Last updated:** 2027-01-01

## Automated test layers

- **Unit tests (Vitest 4):**
  - Platform adapters: URL matching, language extensions, difficulty normalization (`src/platforms/__tests__/`).
  - Parsers: pure payload-to-`Problem`/`Submission` normalization (`src/parser/__tests__/`).
  - Queue & README: file extensions, README table formatting, `stats.json` aggregation (`src/queue/__tests__/`, `src/readme/__tests__/`).
  - Storage & Store: migrations, `codesync_state`, platform stats, What's New (`src/storage/__tests__/`, `src/store/__tests__/`).
  - Utilities: crypto, HTML sanitizer, LRU cache, version helpers (`src/utils/__tests__/`).
  - UI: `PlatformStatsAggregator.test.tsx`.
- **Static checks:** `npm run lint` (ESLint `--max-warnings 0`), `npm run build` (`tsc && vite build --mode production`).
- **Context validation:** `python scripts/context/validate_context.py`.

## Manual QA (required for platform integrations)

Unit tests with mocked payloads do **not** prove live browser interception works. Every platform fix MUST be checked against real captured network payloads / live submission flows before promoting status to **Verified**.
