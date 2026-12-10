# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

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

[Unreleased]: https://github.com/prolificjones82/elite-league-js/compare/v1.0.0-rc.1...HEAD
[1.0.0-rc.1]: https://github.com/prolificjones82/elite-league-js/releases/tag/v1.0.0-rc.1
