# TODO

Findings from reviews of the codebase on 2026-12-16, the last after `1.0.0-rc.4`. Completed
items from earlier reviews have been removed; see `CHANGELOG.md` for what changed.

## Documentation

- [x] Update the README for the path argument check. "The `season` and `teamId` arguments accept
      either a string or a number" should say they must be whole numbers, and that anything else
      rejects with a `RangeError`.
- [x] List every error a request can reject with in the README's TypeScript section: `Error` for
      HTTP and API errors, `RangeError` for an invalid argument, `NotModifiedError` for a 304, and
      the signal's reason for a cancelled request. It only mentions `Error`.
- [x] Add `NotModifiedError` to the README's list of what the package exports.

## Client

- [ ] Make the constructor's `headers` argument optional, so `new ScheduleRequest()` works as well
      as `new ScheduleRequest(null)`. Not breaking.

## Package

- [ ] Add `"sideEffects": false` to `package.json`, so bundlers can drop the parts of the package
      an app doesn't import. Checked: no module runs code with side effects when it loads.

## Tooling

- [ ] Merge Dependabot's pull request #3 into `develop` (Prettier 3.10.2,
      `@arethetypeswrong/cli` 0.18.6). CI passes on it.
- [ ] Handle a version that's staged but not yet approved. Re-running the Publish workflow before
      approving fails with npm's own error from `npm stage publish`, and `npm run release` offers
      that version as "not yet published". Neither says to approve the staged version instead.
- [ ] Test `scripts/publish.js`'s decisions (stage or not, move `latest` or not, wait or not).
      Only `scripts/release-version.js` has tests. Moving the decisions into a pure function, like
      `movesLatest`, would make them testable.
- [ ] Make `npm run test:live` work on Windows. It sets `ELITE_LEAGUE_LIVE_TEST=1` with shell
      syntax that Windows' `cmd` doesn't understand.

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
