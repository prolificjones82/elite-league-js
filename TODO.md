# TODO

Findings from a final sweep of the codebase on 2026-12-16, after `1.0.0-rc.6`. Completed items
from earlier reviews have been removed; see `CHANGELOG.md` for what changed.

## Decisions for you

- [x] Decide on the licence before `1.0.0`. GPL-3.0-or-later requires any app that bundles the SDK
      and is distributed (such as a club website's JavaScript) to be released under the GPL too.
      That can put off the single-club sites the team schedules are meant for. MIT, or LGPL to
      keep changes to the SDK itself open, are common for SDKs.
- [x] Decide what to do with `getTeamSchedule()`. The API's team files can hold stale entries
      (the 2025 playoffs file for team 96 lists the third place playoff twice), which
      `getLeagueSchedule(..., { teamIds })` avoids. Options: keep it with the warning in
      `docs/API.md`, make it filter the league file instead, or deprecate it.
- [ ] Protect `main` on GitHub: require pull requests and passing CI before merging. It has no
      branch protection or rules, so anything can be pushed to it directly, and a version tag
      pushed from it publishes.

## Single-team support

- [ ] Document that a standings row's `id` is the team ID used everywhere else. `partTeamId` is a
      different number (Belfast Giants: `id` 91, `partTeamId` 515), so filtering standings on it
      finds nothing. Add a comment to `StandingsTeam` and a note in `docs/API.md`.
- [ ] Consider a `teamIds` option for `getStandings()`, `getTopScorers()` and `getTopGoalies()`,
      like `getLeagueSchedule()`'s, so a club site can get its own row, scorers and goalkeepers
      the same way. Each response already carries the team ID (`id`, `teamId`).

## Tests

- [ ] Cover `getTeamSeasonSchedule()` and the `teamIds` option in the live API tests. They were
      only tried by hand against the live data.
- [ ] Run CI on Node 22.12.0 as well, the oldest version `engines` allows and the first that can
      `require()` an ES module without a flag. CI only runs the newest 22 and 24.

## Tooling

- [ ] Pin npm's major version in the Publish workflow (`npm install -g npm@12`). `npm@latest`
      would pick up a future npm 13 with breaking changes on the next release.
- [ ] Create the GitHub release in the Publish workflow, from the version's `CHANGELOG.md`
      section, marked as a pre-release for an rc. The releases are made by hand at the moment.
      Needs `contents: write` on that job.

## Documentation

- [ ] Keep the README and `docs/API.md` from drifting apart. The README repeats much of the
      reference; consider trimming its method details to a quick start that links to
      `docs/API.md`.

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

- [ ] Release `1.0.0` stable. The breaking changes planned before it (`protected` methods, no
      default headers) shipped in `1.0.0-rc.4`.
