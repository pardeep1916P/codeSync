# Workflow: New Platform

Use this playbook when adding a new competitive programming platform beyond the existing five registered adapters.

## Required skills

- [`codesync-platform-adapter`](../skills/codesync-platform-adapter/SKILL.md)
- [`codesync-network-interception`](../skills/codesync-network-interception/SKILL.md)
- [`verification-and-recovery`](../skills/verification-and-recovery/SKILL.md)
- [`context-maintenance`](../skills/context-maintenance/SKILL.md)

## Steps

1. Add a product requirement doc under `requirements/02-platforms/<PLATFORM>.md` (status: `Proposed`).
2. Add the platform ID to `PlatformId` in `src/platforms/types.ts` (if not already present).
3. Implement `src/platforms/<id>/index.ts` implementing `PlatformAdapter`, export in `src/platforms/index.ts`, and register in `src/platforms/registry.ts`.
4. Add host permissions and content script matches to `public/manifest.json` (`interceptor.js`, `content.js`, `web_accessible_resources`).
5. Add non-destructive MAIN-world interception and ISOLATED-world handler honoring the 7-point parity bar (`requirements/02-platforms/PLATFORM_ADAPTER_CONTRACT.md`).
6. Add Vitest tests, verify live capture, update `.agent/context/PLATFORM_STATUS.md` + `changes/`, and run all checks.
