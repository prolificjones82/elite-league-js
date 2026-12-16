# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [1.0.0-rc.6] - 2026-12-16

### Added

- A `set-elite-league-team` command (`npx set-elite-league-team`) that lists the current season's
  EIHL teams, asks for yours, and saves its ID to `.env` as `ELITE_LEAGUE_DEFAULT_TEAM_ID`.

- `getLeagueSchedule()` takes a `teamIds` option, to return only the matches of one or more teams.
- `ScheduleRequest.getTeamSeasonSchedule(season, teamIds)` returns the teams' matches in every
  competition of a season (league, Challenge Cup and playoffs), sorted by start time. A
  competition with no schedule yet adds no matches.
- `getStandings()`, `getTopScorers()` and `getTopGoalies()` take the same `teamIds` option, to
  return only those teams' rows (keeping their league position), scorers and goalkeepers.
- `TeamOptions`, `ScheduleOptions` and `TeamIds` types.
- [docs/API.md](docs/API.md), a reference for every public method, option, enum and type.
- The package can be loaded with `require()` from CommonJS, through Node's support for requiring
  ES modules. In TypeScript, this needs `"module": "nodenext"` or `"node20"`.

### Changed

- **The licence is now MIT** (was GPL-3.0-or-later), so the SDK can be used in any project,
  including closed-source websites, as long as the copyright notice is kept. Versions published
  before `1.0.0-rc.6` keep their GPL licence.
- `getTeamSchedule()` reads the competition's schedule and keeps the team's matches, instead of
  the API's file for the team, which can hold stale entries (the 2025 playoffs file for team 96
  lists the third place playoff twice). It takes the same arguments and returns the same shape.
- **Breaking:** requires Node.js 22.12 or later, the first Node 22 release that can `require()`
  an ES module without a flag.

## [1.0.0-rc.5] - 2026-12-16

### Changed

- The request classes' `headers` argument is optional: `new ScheduleRequest()` works as well as
  `new ScheduleRequest(null)`.
- `package.json` declares `"sideEffects": false`, so bundlers can leave out the parts of the
  package an app doesn't import.

## [1.0.0-rc.4] - 2026-12-16

### Security

- Request methods now reject a game id, team id, year or league that isn't a whole number, with
  a `RangeError` and before any request is sent. An id such as `'../../other-bucket/file.json?'`
  could change the request path and, because the API is a path-style S3 URL, fetch a file from
  another bucket.

### Changed

- **Breaking:** `makeRequest` and `mergeHeaders` are now `protected`, so TypeScript code can only
  call them from a request class. Use the request methods instead.
- `getHeaders()` and `setHeaders()` now return a copy of the client's headers as a `Headers`
  object, so changing the result no longer changes the headers sent with later requests. Use
  `setHeaders()` to change them.
- Requests no longer send `Cache-Control: no-cache` or `Content-Type: application/json` by
  default. They use fetch's `cache: 'no-cache'` option instead, so a browser still checks for a
  newer copy of each feed, but no longer sends a CORS preflight before every request. Pass
  headers to the constructor or `setHeaders()` to send them again.

### Added

- Declaration maps and the TypeScript source are now in the package, so Go to Definition in an
  editor opens the SDK's source instead of its `.d.ts` files.

### Fixed

- `npm run build` now empties `dist/` first, so files built from deleted source files are no
  longer left behind and published.
- `npm start` now builds a `dist/` that Node can load. It ran `tsc --watch` alone, so the rebuilt
  files were missing the `.js` on their imports. It now runs `tsc-alias` in watch mode alongside
  it.

## [1.0.0-rc.3] - 2026-12-15

### Added

- `toDate()` turns an API date (`"1999-02-15"`) or UK local date and time
  (`"2025-09-17 19:30:00"`) into a `Date`, giving the right moment whatever time zone the code
  runs in.
- `ApiDate` and `ApiDateTime` types for the API's date strings.
- Every request method takes an optional `{ signal }` last argument, to cancel a request or
  give it a timeout with `AbortSignal.timeout()`. `RequestOptions` types it.
- `GameInfoRequest.getShots()`, for a match's shots with their locations, results and expected
  goals, plus faceoff and expected-goals summaries. Adds `ShotsResponse` and related types. Its
  `status` is mapped to a `GameStatus` display string, as in the schedule.
- `toDate()` takes an optional `{ timeZone }`, for a shot's `real_date`, which is Central
  European time rather than UK time.
- `StatsRequest`, for season stats: a team's player stats, and the league's top scorers and
  top goalies. Adds the `TopScorer` type.
- `ifNoneMatch` and `onResponse` request options, and `NotModifiedError`. Read a response's ETag
  with `onResponse` and send it back with `ifNoneMatch`. If the data hasn't changed, the request
  rejects with a `NotModifiedError` instead of `Request failed: 304 Not Modified`.
- `GameInfoRequest` is now exported, for a match's details, roster, events, player stats,
  goalie stats and team stats. Its methods previously failed on every call.

### Changed

- **Breaking (types):** `ScheduleGame.start_date` is `ApiDateTime` instead of `string`, and
  `birthdate` and `realTime` fields are `ApiDate` and `ApiDateTime` instead of `Date`. They are
  still strings at runtime.
- **Breaking (types):** the game info types match the live payloads. `GameInfo` no longer has a
  `roster` field (see the new `GameInfoResponse`, `GameRoster` and `RosterPlayer`),
  `GameEventList` keys its periods `'1'`, `'2'` and `'3'` instead of `period_one` and so on,
  `GoalieStat` no longer extends `Player`, and `GoalieStatList` is removed.
- **Breaking (types):** `PlayerStat` is now `SkaterStat | GoalkeeperStat`, because goalkeepers
  in a match's player stats have a different `statistics` object. Check `position === 'GK'`
  before reading `statistics`. The new `PlayerDetails`, `SkaterStatistics` and
  `GoalkeeperStatistics` types hold the shared fields, and `GoalieStat` reuses
  `GoalkeeperStatistics`. A player's `stick` and `statistics` can be `null`.
- **Breaking (types):** positions, game time and goal strength have their own types. A
  `PlayerPosition` is `'GK'` or a `SkaterPosition` (`FW`, `CE`, `LW`, `RW`, `DE`, `LD`, `RD`,
  `FO`), and `RosterPlayer.position` uses it. `actual_time_alias` and `actualTimeAlias` are
  `GameTimeAlias`, and a goal's `balance` is `GoalBalance`. Both list the documented values and
  still accept any string.
- **Breaking (types):** the match event types match the live payloads. Each event's `type` is
  the string the API sends (`'goal'`, `'penalty'` and so on), so checking `type` narrows
  `data`. New `TimeoutEvent`, `VideoReviewEvent` and `PenaltyShotEvent` types, plus
  `EventPlayer` and `EventTeam`. Penalty times are under `data.time.from` and `data.time.to`,
  fields the API sends as `null` are typed `| null`, `codename` is a `string`, and
  `ShootoutEvent` has no `time`. `BaseEvent`, `GamePlayer` and `Player` are removed.
- **Breaking:** `EventType` is keyed by the event types the API sends, so `EventType[event.type]`
  gives an event's display text. It adds `timeout`, `videoReview`, `penaltyShootout` ('Penalty
  Shot') and `shootout`, and removes `GOAL_EVENT`, `PENALTY_EVENT`, `GOALKEEPER_CHANGE_EVENT`
  and `SHOOTOUT_EVENT`.
- **Breaking:** `PenaltyType` is keyed by the penalty codes the API sends (`SLASH`, `HI-ST`,
  `DELAY-THR` and so on) instead of `*_TYPE` names that matched no code. Its values are the
  IIHF/IOC penalty names. `PenaltyEvent`'s `codename` lists the known codes but accepts any
  string, so check `codename in PenaltyType` before looking up a name.

### Removed

- **Breaking:** `getFetchParams()` on the request classes. Nothing used it after
  `GameInfoRequest` moved onto `makeRequest()`.
- **Breaking:** the request-body parameter of `makeRequest()`, and the empty
  `EliteLeagueRequest` interface it took. Every endpoint is a GET, so no body was ever sent.
  `makeRequest()` is now `makeRequest(method, path, headers?)`, so `headers` moves from the
  fourth argument to the third.

### Fixed

- An HTTP error whose JSON body has no `message` rejects with `Request failed: <status>
<statusText>` instead of a bare `Unknown API Error`.

## [1.0.0-rc.2] - 2026-12-10

### Changed

- **Breaking (types):** `ScheduleGame` now matches the data the API sends. `start_date` is a
  `string` (e.g. `"2025-09-17 19:30:00"`, local time with no time zone) instead of `Date`,
  `season` is a `string` instead of `number`, and `group` and `overtimeCount` are
  `string | null` and `number | null` instead of optional.
- **Breaking:** requires Node.js 22 or later (`engines` field). Node 18 was never tested and is
  end-of-life.

### Fixed

- Requests for a season or team that doesn't exist reject with `Request failed: 404 Not Found`
  instead of a `SyntaxError` from parsing the API's XML error page. A successful response that
  isn't JSON rejects with a clear error too. The original error is kept as `cause`.
- `setHeaders()` now stores the merged headers, so they are sent with later requests. It
  previously returned them without saving them.

## [1.0.0-rc.1] - 2026-12-10

First release, published to npm as `@prolificjones82/elite-league-js` under the `rc` tag.

### Added

- `ScheduleRequest` with `getLeagueSchedule(league, season)` and
  `getTeamSchedule(league, season, teamId)`.
- `StandingsRequest` with `getStandings(league, season)`.
- The `League`, `GameStatus`, `EventType` and `PenaltyType` enums and the response types
  (`Schedule`, `ScheduleGame`, `Standings` and others) are exported from the package entry point.
- Each schedule match's `status` is returned as its `GameStatus` display string (for example
  `'Result'` instead of the API's `AFTER_MATCH`). Unknown values are returned unchanged.
- Headers passed to a request class's constructor are sent with every request, merged over the
  defaults (`Cache-Control: no-cache`, `Content-Type: application/json`).
- `release` script (`npm run release`): checks, tests and builds, asks which version to release,
  commits and tags the bump, publishes to npm under the matching dist-tag and pushes. Supports
  `--dry-run`. `prepublishOnly` also runs the type check and tests before any publish.
- `lint:package` script (publint and Are the Types Wrong?), also run in CI.

### Fixed

- The built package now loads in plain Node.js. Relative imports in the output have explicit
  `.js` extensions (`NodeNext` module resolution).

[Unreleased]: https://github.com/prolificjones82/elite-league-js/compare/1.0.0-rc.6...HEAD
[1.0.0-rc.6]: https://github.com/prolificjones82/elite-league-js/compare/1.0.0-rc.5...1.0.0-rc.6
[1.0.0-rc.5]: https://github.com/prolificjones82/elite-league-js/compare/1.0.0-rc.4...1.0.0-rc.5
[1.0.0-rc.4]: https://github.com/prolificjones82/elite-league-js/compare/1.0.0-rc.3...1.0.0-rc.4
[1.0.0-rc.3]: https://github.com/prolificjones82/elite-league-js/compare/v1.0.0-rc.2...1.0.0-rc.3
[1.0.0-rc.2]: https://github.com/prolificjones82/elite-league-js/compare/1.0.0-rc.1...v1.0.0-rc.2
[1.0.0-rc.1]: https://github.com/prolificjones82/elite-league-js/releases/tag/1.0.0-rc.1
