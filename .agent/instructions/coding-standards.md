# Coding Standards

## Approved vs. prohibited stack

| Layer | Approved | Prohibited |
| :--- | :--- | :--- |
| Extension | Chrome Extension Manifest V3 | Manifest V2, persistent background pages |
| UI | React 18 functional components & hooks | Vue, Angular, Svelte, class components |
| Styling | Tailwind CSS, Radix UI primitives | Bootstrap, styled-components, CSS-in-JS |
| State | Zustand (cross-context messaging) | Redux, MobX, Context API wrappers |
| Language | TypeScript 5.x (Strict Mode) | Plain JS for new app code, untyped `any` without justification |
| Crypto | Web Crypto API (`crypto.subtle`) AES-GCM 256-bit | Node `crypto` polyfills, plaintext tokens |
| Build/Test | Vite 8, Vitest 4, ESLint (`--max-warnings 0`) | Webpack, Jest, Mocha, Chai |

## Platform adaptation coding conventions

- Prefix platform submission IDs deterministically: `cf_`, `cc_`, `hr_`, `gfg_` (LeetCode keeps numeric ID).
- Never generate `dom_${Date.now()}` IDs inside polling loops (`setInterval`) — derive IDs from DOM submission links, API payloads, or deterministic hashes of problem+code.
- Always honor `syncHistoricalOnView` for submissions older than 5 minutes (300,000 ms).
- Always clone fetch responses (`response.clone()`) before reading JSON/text, and wrap interceptor hooks in `try/catch` so host pages never break.
- Check `isContextInvalidated()` before calling `chrome.runtime` or `chrome.storage` in content scripts.
- Use `LRUCache` (`src/utils/lru.ts`) for bounded in-memory caches to prevent memory leaks.
- Keep commits formatted with Conventional Commits (`feat`, `fix`, `docs`, `perf`, `ci`, `test`, `refactor`, `chore`).
