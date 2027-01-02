<h1 align="center">
  <a href="https://pardeep1916p.github.io/codeSync/">
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset="docs/assets/readme/hero-dark.svg">
      <img src="docs/assets/readme/hero-light.svg" alt="CodeSync" width="100%">
    </picture>
  </a>
</h1>

<p align="center">
  <b>Solve a problem. Get a commit.</b><br>
  CodeSync is a browser extension that pushes your accepted solutions to your own GitHub repository as you solve them.
</p>

<p align="center">
  <a href="https://chromewebstore.google.com/detail/codesync/abdemcedoopepnjfjdbgomcandofbljd"><img src="https://img.shields.io/chrome-web-store/v/abdemcedoopepnjfjdbgomcandofbljd?style=flat-square&logo=googlechrome&logoColor=white&label=Chrome%20Web%20Store&color=059669" alt="Chrome Web Store version"></a>
  <a href="https://github.com/pardeep1916P/codeSync/releases"><img src="https://img.shields.io/github/v/release/pardeep1916P/codeSync?style=flat-square&logo=github&label=Release&color=059669" alt="Latest release"></a>
  <a href="https://github.com/pardeep1916P/codeSync/actions/workflows/ci.yml"><img src="https://img.shields.io/github/actions/workflow/status/pardeep1916P/codeSync/ci.yml?branch=main&style=flat-square&label=CI" alt="CI status"></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/License-Apache%202.0-059669?style=flat-square" alt="Apache 2.0 license"></a>
</p>

<p align="center">
  <a href="https://chromewebstore.google.com/detail/codesync/abdemcedoopepnjfjdbgomcandofbljd"><b>Install for Chrome</b></a> ·
  <a href="https://microsoftedge.microsoft.com/addons/detail/codesync/mhfhhccgklfjjgplmgkcoafobidjhhmj"><b>Install for Edge</b></a> ·
  <a href="https://pardeep1916p.github.io/codeSync/">Website</a> ·
  <a href="document.md">Developer docs</a>
</p>

## How it works

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/assets/readme/flow-dark.svg">
  <img src="docs/assets/readme/flow-light.svg" alt="Accepted solutions from LeetCode, Codeforces, CodeChef, HackerRank and GeeksforGeeks pass through CodeSync and become one commit with the solution, its README, the repository index and stats.json" width="100%">
</picture>

CodeSync watches for the "Accepted" verdict on the page, then queues the solution and commits it through the GitHub API. Each commit carries the time of the submission, so your contribution graph shows when you solved the problem.

## Get started

1. **Install it** from the [Chrome Web Store](https://chromewebstore.google.com/detail/codesync/abdemcedoopepnjfjdbgomcandofbljd) or [Edge Add-ons](https://microsoftedge.microsoft.com/addons/detail/codesync/mhfhhccgklfjjgplmgkcoafobidjhhmj). Brave and Opera can use the Chrome Web Store version.
2. **Connect GitHub** from the extension popup, with OAuth or a personal access token.
3. **Pick a repository** and solve something.

## What lands in your repository

```text
your-repo/
├── README.md                     every problem, indexed by topic
├── stats.json                    solved counts and your CodeSync preferences
├── leetcode/
│   └── Easy/
│       └── two-sum/
│           ├── two-sum.java      your accepted code
│           └── README.md         statement, difficulty, tags and solution
└── codeforces/
    └── Easy/
        └── codeforces-4-a/
            ├── codeforces-4-a.cpp
            └── README.md
```

That is the default layout. You can switch it in the options page:

| Layout | Path |
| :--- | :--- |
| Difficulty (default) | `{platform}/{difficulty}/{problem}/` |
| Platform | `{platform}/{problem}/` |
| Flat | `{problem}/` |

Solve the same problem in a second language and both solutions sit side by side in one folder. Solve it again in the same language and the file is updated, not duplicated.

## Platforms

| Platform | Live sync | Past submissions |
| :--- | :---: | :---: |
| LeetCode | Yes | Yes |
| Codeforces | Yes | Beta |
| CodeChef | Yes | No |
| HackerRank | Yes | Beta |
| GeeksforGeeks | Yes | No |

To bring in older solutions, turn on **Historical Submissions Sync** in the options page and open them in your submissions tab. They are committed with their original dates.

## Made to stay out of your way

- **Instant or on your terms.** Sync on every accepted answer, or let solutions collect in a queue and push them together.
- **Settings that follow you.** Your layout, theme and sync preferences are saved in the repository and restored when you connect another browser.
- **Contest-safe.** Solutions to a running LeetCode, Codeforces, CodeChef or HackerRank contest wait until it has finished.
- **Progress at a glance.** See how many problems you have solved, broken down by platform.

It also comes in 40 themes:

<img src="docs/assets/readme/themes.svg" alt="Previews of all 40 CodeSync themes, including AMOLED, Catppuccin, Dracula, Nord, Tokyo Night, Gruvbox, Matrix and Synthwave '84" width="100%">

## Privacy and security

Your solutions go from your browser to your GitHub repository, with no analytics and no CodeSync account. GitHub tokens are encrypted with AES-GCM before being saved in the browser's extension storage.

OAuth sign-in passes through a small proxy that keeps the client secret out of the extension; a personal access token skips it. CodeSync needs GitHub's `repo` scope to write to the repository you choose. The [security policy](SECURITY.md) explains what the encryption does and does not protect against, and how to report a vulnerability. See also the [privacy policy](PRIVACY.md).

## Build it yourself

```bash
git clone https://github.com/pardeep1916P/codeSync.git
cd codeSync
npm install --legacy-peer-deps
npm run build
```

Open `chrome://extensions`, turn on **Developer mode**, choose **Load unpacked** and select the `dist` folder.

| Command | What it does |
| :--- | :--- |
| `npm run dev` | Rebuilds on every change, with debug logs |
| `npm run test` | Runs the Vitest suite |
| `npm run lint` | Runs ESLint |

Built with React 18, TypeScript, Tailwind CSS, Zustand and Vite on Manifest V3. The [developer documentation](document.md) covers the architecture, OAuth setup and release pipeline.

Found a bug or want another platform supported? [Open an issue](https://github.com/pardeep1916P/codeSync/issues).

## License

[Apache License 2.0](LICENSE)
