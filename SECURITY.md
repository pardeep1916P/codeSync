# Security Policy

## Supported Versions

Only the latest minor release line receives security fixes.

| Version | Supported |
| :--- | :--- |
| `1.3.x` | Supported |
| `< 1.3.0` | Not supported |

## Reporting a Vulnerability

Please **do not** open a public issue for security vulnerabilities.

Instead, report vulnerabilities privately through GitHub Security Advisories:
- **Private report**: https://github.com/pardeep1916P/codeSync/security/advisories/new
- **Repository**: https://github.com/pardeep1916P/codeSync

Include:
1. Affected extension version and browser (Chrome, Edge, Brave, etc.).
2. Steps to reproduce or a minimal proof of concept.
3. Expected impact (e.g., token exposure, unauthorized repo writes, script spoofing).

## Security Architecture & Known Scope

- **Zero-Client-Secret OAuth**: GitHub OAuth client secrets are never bundled into the extension. Token exchanges route through the external OAuth proxy (`codesync-oauth`).
- **Permissions**: The extension requests GitHub `repo` scope solely to commit accepted problem solutions, `README.md` indexes, and `stats.json` to the user-selected repository.
- **Local Storage Threat Model**: GitHub tokens are stored locally in `chrome.storage.local` and obfuscated with Web Crypto AES-GCM. Because MV3 client-side extensions have no user-supplied passphrase or backend vault, local obfuscation protects against casual inspection rather than an attacker with full local access to the browser profile and extension source.
- **Content Script Boundary**: Network interception runs in the page's `MAIN` world (`interceptor.js`) and communicates with the isolated content script (`content.js`) via `window.postMessage`.
