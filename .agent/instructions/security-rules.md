# Security Rules

- **Zero-client-secret OAuth:** Never commit or bundle GitHub OAuth Client Secrets inside `src/`, `public/`, `.env.example`, or docs.
- **At-rest encryption:** Always encrypt stored tokens with Web Crypto API (`crypto.subtle`) AES-GCM (256-bit) via `src/utils/crypto.ts`.
- **HTML sanitization:** Convert external problem HTML to Markdown safely using `src/utils/html.ts`; never render untrusted scraped HTML via `dangerouslySetInnerHTML`.
- **Non-destructive page interception:** In `src/content/interceptor.ts` (MAIN world), only inspect cloned responses (`response.clone()`), validate `event.source === window` in the ISOLATED bridge, and never leak tokens/storage data into `window.postMessage`.
- **Minimal manifest permissions:** Only request host permissions/content script matches for explicitly supported coding platforms and GitHub APIs.
- **No secrets in context/logs:** Never record PATs, OAuth tokens, or personal credentials in `.agent/context/` or change records.
- **CI safety:** Remember that `.github/workflows/release.yml` watches `src/**`, `public/**`, `package.json`, `package-lock.json`, and build configs. Do not modify `package.json` for docs-only tasks.
