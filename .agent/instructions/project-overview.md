# Project Overview Instructions

## Identity

- **Project name:** CodeSync (`codesync@2.0.0`)
- **Repository:** `https://github.com/pardeep1916P/codeSync`
- **Live showcase:** `https://pardeep1916p.github.io/codeSync/`
- **License:** Apache-2.0 (see root [`LICENSE`](../../LICENSE))
- **Active branch focus:** `fix/platform-integrations` — fixing non-LeetCode platform integrations (`codeforces`, `codechef`, `hackerrank`, `geeksforgeeks`) while preserving all working LeetCode and core features.

## Core technology stack

- **Platform:** Chrome Extension Manifest V3 (Chrome, Edge, Brave, Opera)
- **UI:** React 18 (functional components + hooks), Tailwind CSS, Radix UI primitives
- **State:** Zustand (cross-context messaging)
- **Language:** TypeScript 5.x (Strict Mode)
- **Crypto:** Web Crypto API (`crypto.subtle`) AES-GCM (256-bit)
- **Build & Test:** Vite 8, Vitest 4, ESLint (`--max-warnings 0`), Prettier
- **Specs:** Product requirements (`requirements/`) + OpenSpec (`openspec/`)

## Authoritative document map

- Product requirements: [`requirements/README.md`](../../requirements/README.md)
- Agent ecosystem: [`.agent/README.md`](../README.md)
- Operational skills: [`.agent/skills/README.md`](../skills/README.md)
- Persistent project state: [`.agent/context/README.md`](../context/README.md)
- Repeatable workflows: [`.agent/workflows/README.md`](../workflows/README.md)
- Verification runbooks: [`.agent/verification/README.md`](../verification/README.md)
- Root entry point: [`AGENTS.md`](../../AGENTS.md)

## Status honesty rule

Always distinguish between **Proposed**, **Approved**, **Implemented**, **Verified**, and **Deprecated**. Never claim an unrun command passed, never claim mocked unit tests prove live browser interception works, and never claim non-LeetCode platforms are working until verified end-to-end.
