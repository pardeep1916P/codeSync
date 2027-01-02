# Coding Standards

- **Status:** Approved
- **Last updated:** 2027-01-01

- **Language:** TypeScript 5.x (Strict Mode); avoid untyped `any` unless explicitly disabled with reason.
- **UI:** React 18 functional components & hooks, Tailwind CSS, Radix UI primitives, Zustand store. (Never Vue/Angular/Svelte or class components.)
- **Architecture:** Feature-based folders, single responsibility, decoupled layers (`src/github/` isolated from `src/platforms/` and UI).
- **Logging:** Use `logToBackground` / `warnToBackground` (`src/utils/logger.ts`); never rely on `console.log` surviving production builds (Vite strips them via `esbuild.drop`).
- **Formatting & linting:** ESLint (`--max-warnings 0`) + Prettier.
- **Testing:** Vitest 4 unit tests for all adapters, parsers, queue logic, and utilities.
- **Commits:** Conventional commits (`feat`, `fix`, `docs`, `perf`, `ci`, `test`, `refactor`, `chore`).
