# CodeSync Store Listings

Text and images for the Chrome Web Store and Microsoft Edge Add-ons. Copy each block into the matching dashboard field.

> [!IMPORTANT]
> This text describes **v2.0.0**, which added live sync for HackerRank and GeeksforGeeks. Publish it together with that version or a later one.

## Shared

### Name and short description

Both stores read these from `public/manifest.json`, so they change only when a new package is uploaded.

- **Name:** CodeSync
- **Short description:** Sync your accepted LeetCode, Codeforces, CodeChef, HackerRank and GeeksforGeeks solutions to your own GitHub repository.

### Full description

```text
Solve a problem. Get a commit.

CodeSync saves your accepted solutions to your own GitHub repository as you solve them. It works with LeetCode, Codeforces, CodeChef, HackerRank and GeeksforGeeks.

WHAT IT DOES

• Syncs on accept
When your solution is accepted, CodeSync commits the code to the repository you chose. The commit carries the time of your submission, so your contribution graph shows when you solved the problem.

• Keeps your repository organized
Each problem gets its own folder with your code and a README containing the problem statement. Your main README lists every problem by topic. Arrange folders by difficulty, by platform, or in one flat list.

• Avoids duplicates
Solve a problem again and the existing file is updated. Solve it in another language and both solutions are kept together.

• Lets you stay in control
Sync instantly, or turn auto-sync off and review solutions in a queue before pushing them. If a sync fails, the solution stays in the queue.

• Brings in past LeetCode solutions
Turn on Historical Submissions Sync, then open an older accepted submission to save it with its original date.

• Fits your setup
Choose from 40 themes. Your preferences are stored in your repository and restored when you connect another browser.

GETTING STARTED

1. Install CodeSync and connect your GitHub account.
2. Choose a repository.
3. Solve a problem. CodeSync does the rest.

PRIVACY

CodeSync has no analytics and no ads. Your solutions go from your browser to your GitHub repository. Your GitHub token is encrypted before it is saved in your browser's extension storage.

CodeSync is open source: https://github.com/pardeep1916P/codeSync
```

### Links

| Field | Value |
| :--- | :--- |
| Website | `https://pardeep1916p.github.io/codeSync/` |
| Support | `https://github.com/pardeep1916P/codeSync/issues` |
| Privacy policy | `https://github.com/pardeep1916P/codeSync/blob/main/PRIVACY.md` |

## Images

All files are in [`docs/assets`](docs/assets/). The screenshots show the real extension with demo data.

| File | Size | Chrome | Edge |
| :--- | :--- | :---: | :---: |
| `store_icon_128.png` | 128 × 128 | Store icon | |
| `store_logo_300.png` | 300 × 300 | | Extension logo |
| `store_screenshot_1.png` to `store_screenshot_5.png` | 1280 × 800 | Screenshots | Screenshots |
| `store_promo_small.png` | 440 × 280 | Small promo tile | Small promotional tile |
| `store_promo_marquee.png` | 1400 × 560 | Marquee promo tile | Large promotional tile |

## Chrome Web Store

Open the [Developer Dashboard](https://chrome.google.com/webstore/devconsole) and select CodeSync (`abdemcedoopepnjfjdbgomcandofbljd`).

**Category:** Developer Tools

### Privacy practices

**Single purpose**

```text
CodeSync saves a user's accepted coding problem solutions to a GitHub repository they choose.
```

**Permission justifications**

| Permission | Justification |
| :--- | :--- |
| `storage` | Saves the user's settings, encrypted GitHub token and queue of solutions waiting to sync. |
| `alarms` | Retries queued solutions every 5 minutes and checks for extension updates every hour. |
| `identity` | Opens the GitHub sign-in window when the user connects with OAuth. |
| `notifications` | Shows sync results when the user turns on desktop notifications. They are off by default. |
| `scripting` | Loads the content script into coding platform tabs that were already open when the extension was installed or updated. |
| Coding platform sites | Detects accepted submissions and reads the solution and problem details to be saved. |
| `github.com`, `api.github.com` | Signs the user in and commits solutions to the repository they chose. |

> [!NOTE]
> An earlier submission was rejected because its description contained a list of programming languages, which was flagged as keyword stuffing. Keep descriptions in plain sentences and avoid lists of languages or sites.

## Microsoft Edge Add-ons

Open [Partner Center](https://partner.microsoft.com/dashboard/microsoftedge/overview) and select CodeSync.

**Category:** Developer tools

**Search terms** (up to 7 terms, 30 characters each, 21 words in total):

```text
leetcode to github
codeforces sync
codechef sync
coding solutions backup
competitive programming
```
