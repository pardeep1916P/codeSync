# Record the cause of the held CodeChef problem

## Changed files

- `.agent/context/KNOWN_ISSUES.md`

## Requirements affected

- None. The rule in `requirements/02-platforms/CODECHEF.md` is unchanged.

## Work completed

Closes the open question in [`2027-01-02-practice-held-as-contest.md`](2027-01-02-practice-held-as-contest.md). The user said the held problem was on CodeChef, and that a CodeChef problem syncs right away with the fix (`246f488`). A failed contest lookup is therefore recorded as the cause. Documentation only, no code changes.

## Validation performed

- Live CodeChef submission with the fix: **the user reported that it synced right away**. The problem was not named, and the report came within two minutes of the fix being committed.
- The cause is inferred from the reproduction in the earlier record and this report. No log of the original hold exists.
- Tests, lint and build passed for `246f488` and were not repeated, because no code changed.
- `python scripts/context/validate_context.py` — **not run**, no Python on this machine. Its checks were repeated with a Node script and passed.

## Remaining work

- Live contest checks (`T-09`) on LeetCode, CodeChef and HackerRank.
