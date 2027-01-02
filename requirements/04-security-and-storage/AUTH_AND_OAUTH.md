# Authentication and OAuth

- **Status:** Implemented (working baseline)
- **Source:** `src/github/oauth.ts`, `src/popup/components/AuthForm.tsx`
- **Last updated:** 2027-01-01

## Requirements

- Support GitHub OAuth via zero-client-secret proxy worker (`VITE_OAUTH_PROXY_URL`) plus Personal Access Token login.
- NEVER bundle a GitHub OAuth client secret inside frontend/extension bundles.
- Support cross-browser callback forwarding (Chrome, Edge, Brave, Opera, Arc, Vivaldi, local dev builds).
- Load secrets strictly via `.env` (gitignored) locally and GitHub Actions Secrets in CI.
