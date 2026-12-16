# TODO

Findings from a review of the codebase on 2026-12-16. Completed items from the earlier reviews
(2026-12-10 and 2026-12-15) have been removed; see `CHANGELOG.md` for what changed.

## The docs and the S3 data disagree

The docs describe `https://api.hokejovyzapis.cz/v1/ntlzuklnba/`. We call the S3 mirror at
`BASE_URL`, and it doesn't match the docs everywhere. When they disagree, the live S3 payload wins.

- Schedule: the docs show a top-level array, but S3 wraps it in `{ matches: [...] }`. The
  `Schedule` type matches S3.
- Standings: the docs give `/tables/{standings}.json` (404 on S3). We use
  `/table/{season}/{league}.json`, which works. S3 returns groups (`{ groupId, groupName, complete,
clubs }`), not the docs' flat team list.
- Errors: the docs say a missing resource is a 502 and a bad key is a 403. S3 returns 404 with an
  XML body, which `makeRequest` already handles.
- Match team stats: the docs show `faceOffsWon` and `hits` as strings and include `xG`. On S3 they
  are numbers, there's no `xG`, and there's an extra `faceOffsTotal`. `TeamStat` matches S3.
- Match player stats: the docs include `xG` and `top5`. S3 has neither.
- Times: the docs say all times are UTC. On S3, `start_date` and event `realTime` are UK local
  time (games start at 19:00 in both BST and GMT).
- Period events: the docs list `goal`, `penalty` and `goalkeeperChange`. S3 also sends `timeout`.
- Shots: S3 sends much more than the docs show (per-shot `xG`, faceoff and expected-goals
  summaries), and a shot's `real_date` is Central European time, not UK time.
- Several documented feeds return 404 on S3: `league-playoffs`, `league-all-team-stats`,
  `league-team-top-scorers`, `league-team-top-goalies`, `matches/{game}/top-scorers` and
  `matches/{game}/faceoffs`.

## Data provider

- [ ] Ask the data provider (lukas.peroutka@esports.cz, from the API docs) for the full penalty
      code list with names. The `DELAY-*` and `FIGHT-*` variants, `DG-SHO` and `PS-INT` aren't in
      any published IIHF or IOC list, so `PenaltyType` gives them their family name for now.

## Release

- [ ] Release `1.0.0` stable once the breaking changes above are settled, so they don't land in a
      `2.0.0` straight after.
