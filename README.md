# Elite Ice Hockey League (EIHL) JS SDK

An ES module SDK for retrieving schedules and standings from the Elite League
API. Requests use the API's public JSON endpoints and return parsed response
data. TypeScript types are included.

The package is ESM-only. From CommonJS, load it with `await import()`.

## Requirements

- Node.js 22 or later

## Installation

```sh
npm install @prolificjones82/elite-league-js
```

## Usage

The package exports `ScheduleRequest` and `StandingsRequest`, the `League`,
`GameStatus`, `EventType` and `PenaltyType` enums, and the TypeScript response
types from its root entry point. League values are API IDs:

| League        |  ID |
| ------------- | --: |
| EIHL          |   3 |
| Challenge Cup |   4 |
| Playoffs      |   5 |

```js
import { League, ScheduleRequest, StandingsRequest } from '@prolificjones82/elite-league-js';

const league = League.EIHL; // or 3
const season = 2026;

const scheduleRequest = new ScheduleRequest(null);
const schedule = await scheduleRequest.getLeagueSchedule(league, season);
console.log(schedule.matches);

const teamId = schedule.matches[0].home.id;
const teamSchedule = await scheduleRequest.getTeamSchedule(league, season, teamId);
console.log(teamSchedule.matches);

const standingsRequest = new StandingsRequest(null);
const standings = await standingsRequest.getStandings(league, season);
console.log(standings);
```

### Available methods

- `getLeagueSchedule(league, season)` returns a schedule with a `matches` array.
- `getTeamSchedule(league, season, teamId)` returns a team's schedule with a
  `matches` array.
- `getStandings(league, season)` returns an array of standings groups. Each
  group contains a `clubs` array.

Each match's `status` is returned as a display-friendly `GameStatus` value
(for example `'Result'` rather than the API's `AFTER_MATCH`), so you can
compare it with `GameStatus.AFTER_MATCH` or show it directly.

The `league` argument is a league ID from the table above. The `season` and
`teamId` arguments accept either a string or a number.

A match's `start_date` is returned as the API sends it: a string such as
`'2025-09-17 19:30:00'`, in UK local time with no time zone. Passing it to
`new Date()` reads it in the time zone of the machine running the code, which
is wrong outside the UK. Use `toDate()` instead. It returns the right moment
wherever the code runs, and it also takes date-only values such as a player's
`birthdate`:

```ts
import { toDate } from '@prolificjones82/elite-league-js';

const kickOff = toDate(match.start_date);

kickOff.toLocaleString('en-GB', { timeZone: 'Europe/London' }); // '17/09/2025, 19:30:00'
```

`toDate()` throws a `RangeError` for a value in any other format.

### Request headers

Every request sends `Cache-Control: no-cache` and `Content-Type: application/json`.
Pass an object of headers to the constructor to add to or override them, or
`null` to use only the defaults:

```js
const scheduleRequest = new ScheduleRequest({ 'Cache-Control': 'max-age=60' });
```

### TypeScript

The response types (`Schedule`, `ScheduleGame`, `Standings`, `StandingsTeam`
and others) can be imported by name:

```ts
import { GameStatus, ScheduleRequest, type ScheduleGame } from '@prolificjones82/elite-league-js';

const { matches } = await new ScheduleRequest(null).getLeagueSchedule(3, 2025);
const results: ScheduleGame[] = matches.filter((m) => m.status === GameStatus.AFTER_MATCH);
```

Requests reject with an `Error` when the HTTP response is unsuccessful or the
API returns an error response.

## Development

```sh
npm install
npm run build
npm run check
npm test
npm run lint:package   # publint and Are the Types Wrong?
```

`npm test` runs mocked tests and does not require network access. To exercise the
request methods against the live API, run:

```sh
npm run test:live
```

The live test uses EIHL and the current calendar year by default. Set
`ELITE_LEAGUE_SEASON` to select a different season:

```sh
ELITE_LEAGUE_SEASON=2025 npm run test:live
```

### Releasing

```sh
npm run release -- --dry-run   # rehearse: run every check, pick a version, npm publish --dry-run
npm run release                # release for real
```

The release script must be run from an up-to-date, clean `main` branch while logged in to npm
(`npm login`). It runs the type check, format check, tests and package lint, then asks which
version to release, offering the next prerelease or stable version (and the current version if
it isn't on npm yet). It then commits and tags the bump (`vX.Y.Z`), publishes to npm (prereleases
under their id, e.g. `rc`, stable versions under `latest`) and pushes the commit and tag.

See [CHANGELOG.md](CHANGELOG.md) for release notes.
