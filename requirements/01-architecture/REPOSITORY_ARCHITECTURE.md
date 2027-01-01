# Repository Architecture

- **Status:** Implemented
- **Last updated:** 2027-01-01

## Top-level layout

```text
codeSync/
├── .agent/                 # Single authoritative AI agent ecosystem (instructions, skills, workflows, verification, context)
├── .github/                # CI/CD workflows (release.yml, validate-context.yml), Copilot instructions, PR template
├── docs/                   # GitHub Pages showcase site (index.html, assets/) and architectural solution deep-dives
├── openspec/               # OpenSpec spec-driven development config and capability specs
├── public/                 # Manifest V3 manifest.json and extension icons
├── requirements/           # Canonical human-readable product requirements (this directory)
├── scripts/
│   ├── context/            # Context validator (validate_context.py)
│   └── generate_docs_landing.js
└── src/                    # Extension TypeScript/React source code
    ├── background/         # MV3 service worker (alarms, queue triggers, update checks, log relay)
    ├── components/         # Shared UI primitives (Button, ConfirmModal, PlatformIcons, Radix wrappers)
    ├── content/            # MAIN-world interceptor (interceptor.ts) & ISOLATED bridge (index.ts)
    ├── github/             # GitHub REST/GraphQL client, Git Trees API, OAuth proxy client
    ├── lib/                # Tailwind/shadcn class utility
    ├── options/            # Options page React app (layout, settings, platform activity breakdown)
    ├── parser/             # Pure problem/submission parsers with unit tests
    ├── platforms/          # PlatformAdapter contract, registry, and per-platform adapters
    ├── popup/              # Popup React app and modular components
    ├── queue/              # CommitQueue state machine, README table builder, stats.json aggregation
    ├── readme/             # Per-problem Markdown README generator
    ├── storage/            # Typed chrome.storage wrapper with AES-GCM encryption
    ├── store/              # Zustand store with cross-context messaging & codesync_state sync
    ├── styles/             # Tailwind CSS and 15+ CSS themes
    └── utils/              # crypto, html sanitizer, languages, logger, lru, chrome helpers, version
```

## Ownership boundaries

| Directory | Owns | Must NOT contain |
| :--- | :--- | :--- |
| `requirements/` | Product specs (*what* CodeSync must do) | Transient session logs or duplicated agent guides |
| `.agent/` | Agent instructions, skills, workflows, verification, context | Application runtime code |
| `src/platforms/` & `src/parser/` | Platform URL matching, extension maps, difficulty/metadata normalization | GitHub API calls or UI components |
| `src/github/` | GitHub REST/GraphQL & OAuth calls | Platform-specific scraping or DOM selectors |
| `src/queue/` | Deduplication, path resolution, batching, `stats.json` | Direct UI state mutation |
| `docs/` | GitHub Pages showcase & solution deep-dives | Duplicated active task state |
