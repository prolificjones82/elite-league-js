# API reference

Every public class, method, function, enum and type in `@prolificjones82/elite-league-js`.
Everything is imported from the package root:

```js
import { ScheduleRequest, League } from '@prolificjones82/elite-league-js';
// or, from CommonJS (Node.js 22.12 or later)
const { ScheduleRequest, League } = require('@prolificjones82/elite-league-js');
```

- [Arguments](#arguments)
- [Request classes](#request-classes): [`ScheduleRequest`](#schedulerequest),
  [`StandingsRequest`](#standingsrequest), [`GameInfoRequest`](#gameinforequest),
  [`StatsRequest`](#statsrequest)
- [Request options](#request-options)
- [Errors](#errors)
- [Enums](#enums): [`League`](#league), [`GameStatus`](#gamestatus), [`EventType`](#eventtype),
  [`PenaltyType`](#penaltytype)
- [`toDate()`](#todate)
- [`set-elite-league-team` command](#set-elite-league-team-command)
- [Types](#types)

## Arguments

These arguments appear throughout the methods below:

| Argument  | Meaning                                                                                                                |
| --------- | ---------------------------------------------------------------------------------------------------------------------- |
| `league`  | A competition, as a [`League`](#league) value: `League.EIHL` (3), `League.CHALLENGE_CUP` (4) or `League.PLAYOFFS` (5). |
| `season`  | The year a season starts, e.g. `2025` for 2025–26.                                                                     |
| `teamId`  | A team's ID, as in a match's `home.id` or `guest.id`.                                                                  |
| `gameId`  | A match's `id` from a schedule.                                                                                        |
| `teamIds` | One team ID or an array of them, e.g. `96` or `[96, 98]`.                                                              |

Each ID, season and league must be a whole number, given as a number (`2025`) or a string of
digits (`'2025'`). Anything else rejects with a `RangeError` before a request is sent.

## Request classes

Each class fetches one area of the API. Create one and reuse it:

```js
const scheduleRequest = new ScheduleRequest();
```

Every method is `async`, returns the API's JSON parsed, and takes optional
[request options](#request-options) as its last argument.

### Shared methods

Every request class also has these:

#### `new ScheduleRequest(headers?)`

Creates a request class. `headers` (optional) is an object, `Headers` or array of headers to send
with every request. By default no headers are sent. In a browser, most custom headers make every
request send a CORS preflight first; `Accept` doesn't.

#### `getHeaders()`

Returns a copy of the headers sent with every request, as a `Headers` object. Changing the copy
doesn't change the requests; use `setHeaders()`.

#### `setHeaders(headers)`

Adds `headers` to those sent with every later request, replacing any with the same name. Returns a
copy of the result.

### `ScheduleRequest`

Match schedules. Each match's `status` is returned as a [`GameStatus`](#gamestatus) display string
(`'Result'`, not the API's `'AFTER_MATCH'`).

#### `getLeagueSchedule(league, season, options?)`

Every match of one competition's season.

- `options.teamIds` (optional): only return matches where one of these teams plays, at home or
  away. This is the way to build a schedule for one club, or a few.
- Returns: `Promise<Schedule>`, i.e. `{ matches: ScheduleGame[] }`, in the API's order.
- Fetches: `/league-matches/{season}/{league}.json`

```js
const { matches } = await scheduleRequest.getLeagueSchedule(League.EIHL, 2025, {
    teamIds: [96],
});
```

#### `getTeamSeasonSchedule(season, teamIds, options?)`

The teams' matches in every competition of a season (league, Challenge Cup and playoffs) in one
list, sorted by start time. Each match's `league_id` says which competition it's in. Made for
single-club websites.

- A competition with no schedule yet, such as the playoffs early in a season, adds no matches.
  The request only rejects with `Request failed: 404 Not Found` when no competition has a
  schedule for the season.
- `options` takes `signal` and `onResponse`, which is called once per competition's file. It
  doesn't take `ifNoneMatch`, because the result comes from three files.
- Returns: `Promise<Schedule>`
- Fetches: `/league-matches/{season}/3.json`, `/4.json` and `/5.json`

```js
const teamId = Number(process.env.ELITE_LEAGUE_DEFAULT_TEAM_ID);
const { matches } = await scheduleRequest.getTeamSeasonSchedule(2025, teamId);

for (const match of matches) {
    console.log(match.start_date, match.league, match.home.name, 'v', match.guest.name);
}
```

#### `getTeamSchedule(league, season, teamId, options?)`

One team's matches in one competition: the same as
`getLeagueSchedule(league, season, { teamIds: [teamId] })`.

- Returns: `Promise<Schedule>`
- Fetches: `/league-matches/{season}/{league}.json`, keeping the team's matches

The API also has a file per team (`/league-team-matches/{season}/{league}/{teamId}.json`), but it
can hold stale entries: the 2025 playoffs file for team 96 lists the third place playoff twice,
once as an unplayed fixture on the wrong date. So this method reads the competition's file
instead.

### `StandingsRequest`

#### `getStandings(league, season, options?)`

The league table.

- `options.teamIds` (optional): each group keeps only these teams' rows. A row keeps its real
  `position`, so a club site can show its place without the whole table.
- Returns: `Promise<Standings>`, an array of groups (`StandingsGroup`). Each group has a `clubs`
  array of `StandingsTeam`, with each club's position, points, games and goals.
- A club's `id` is its team ID, as used in schedules and the other methods and by `teamIds`.
  `partTeamId` is the team's entry in that competition and season, and changes with each (Belfast Giants are `id` 91, with
  `partTeamId` 515 in the 2025 league and 516 in the 2025 Challenge Cup).
- Fetches: `/table/{season}/{league}.json`

### `GameInfoRequest`

The details of one match.

#### `getGameInfoAndRoster(gameId, options?)`

- Returns: `Promise<GameInfoResponse>`, i.e. `{ gameInfo, roster }`: the venue, officials,
  attendance and score, plus each team's roster (`roster.home`, `roster.visitor`) keyed by roster
  code. `'101'` is the starting goalkeeper and `'102'` the backup.
- Fetches: `/matches/{gameId}/game-info.json`

#### `getGameEvents(gameId, options?)`

- Returns: `Promise<GameEventList>`: the events of periods `'1'`, `'2'` and `'3'`, `overtime` and
  `shootout`. Each event's `type` (`'goal'`, `'penalty'`, ...) tells TypeScript which `data` it
  has; [`EventType`](#eventtype) gives its display text.
- Fetches: `/matches/{gameId}/period-events.json`

#### `getPlayerStats(gameId, teamId, options?)`

- Returns: `Promise<PlayerStat[]>`: one team's players with their statistics for the match.
  Check `position === 'GK'` to tell a goalkeeper's statistics from a skater's. `statistics` is
  `null` for a player without any.
- Fetches: `/matches/{gameId}/team-stats/{teamId}.json`

#### `getGoalieStats(gameId, options?)`

- Returns: `Promise<GoalieStat[]>`: both teams' goalkeepers in the match.
- Fetches: `/matches/{gameId}/top-goalies.json`

#### `getTeamStats(gameId, teamId, options?)`

- Returns: `Promise<TeamStat>`: one team's statistics for the match (shots, power plays,
  faceoffs, hits, ...).
- Fetches: `/match-detail/team-stats/{gameId}/{teamId}.json`

#### `getShots(gameId, options?)`

- Returns: `Promise<ShotsResponse>`, i.e. `{ match }`: every shot with its location, result and
  expected goals (`xG`), plus faceoff and expected-goals summaries. A shot's
  `match_shot_resutl_id` (the API's spelling) is `1` saved, `2` missed, `3` blocked or `4` goal.
  A shot's `real_date` is Central European time: read it with
  `toDate(shot.real_date, { timeZone: 'Europe/Prague' })`.
- Fetches: `/visualization/shots/{gameId}.json`

### `StatsRequest`

Statistics for a whole season.

#### `getTeamPlayerStats(league, season, teamId, options?)`

- Returns: `Promise<PlayerStat[]>`: a team's players with their statistics for the season, in the
  same shape as `getPlayerStats()`.
- Fetches: `/league-team-stats/{season}/{league}/{teamId}.json`

#### `getTopScorers(league, season, options?)`

- `options.teamIds` (optional): only these teams' scorers, still sorted by points.
- Returns: `Promise<TopScorer[]>`: the league's scorers, sorted by points. Each has a `teamId`.
- Fetches: `/league-top-scorers/{season}/{league}.json`

#### `getTopGoalies(league, season, options?)`

- `options.teamIds` (optional): only these teams' goalkeepers.
- Returns: `Promise<GoalieStat[]>`: the league's goalkeepers. Each has a `teamId`.
- Fetches: `/league-top-goalies/{season}/{league}.json`

## Request options

The optional last argument of every request method (`RequestOptions`):

| Option        | Type                           | Meaning                                                                                                           |
| ------------- | ------------------------------ | ----------------------------------------------------------------------------------------------------------------- |
| `signal`      | `AbortSignal`                  | Cancels the request, e.g. `AbortSignal.timeout(5000)`.                                                            |
| `ifNoneMatch` | `string`                       | An ETag from an earlier response. If the data hasn't changed, rejects with a `NotModifiedError`.                  |
| `onResponse`  | `(response: Response) => void` | Called with every raw response, including errors, before it's read, e.g. to read its `ETag`. Don't read the body. |

`getLeagueSchedule()`, `getStandings()`, `getTopScorers()` and `getTopGoalies()` also take
`teamIds` (`TeamOptions`): one team ID or an array of them, checked like the other IDs, so an
invalid ID or an empty array rejects with a `RangeError` before a request is sent. `getTeamSeasonSchedule()` takes `signal`
and `onResponse` only.

ETags can't be read from a browser, because the API doesn't let browser code see that header. A
browser keeps its own copy of each feed and checks with the API whether it has changed, so it
doesn't need them.

## Errors

A request rejects with:

| Error               | When                                                                                                                               |
| ------------------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| `Error`             | The HTTP response is unsuccessful or the API returns an error, e.g. `Request failed: 404 Not Found` for a feed that doesn't exist. |
| `RangeError`        | An argument isn't a whole number, e.g. `Invalid gameId: "../x"`. Nothing is requested.                                             |
| `NotModifiedError`  | `ifNoneMatch` was set and the data hasn't changed. Its `etag` property is the unchanged ETag.                                      |
| The signal's reason | The request was cancelled: a `TimeoutError` for `AbortSignal.timeout()`, an `AbortError` for `AbortController.abort()`.            |

### `NotModifiedError`

A class, so `error instanceof NotModifiedError` works.

- `etag`: `string | null`, the ETag of the unchanged data.

## Enums

### `League`

The API's competition IDs.

| Member          | Value |
| --------------- | ----: |
| `EIHL`          |     3 |
| `CHALLENGE_CUP` |     4 |
| `PLAYOFFS`      |     5 |

### `GameStatus`

A match's status. The schedule methods and `getShots()` return these display strings in place of
the API's keys, so compare with `match.status === GameStatus.AFTER_MATCH` or show it directly. A
status the enum doesn't know is returned unchanged.

| Member         | Value          |
| -------------- | -------------- |
| `BEFORE_MATCH` | `'Fixture'`    |
| `LIVE`         | `'Live'`       |
| `AFTER_MATCH`  | `'Result'`     |
| `POSTPONED`    | `'Postponed'`  |
| `INTERUPTED`   | `'Interupted'` |
| `CANCELLED`    | `'Cancelled'`  |

`INTERUPTED` is the API's spelling.

### `EventType`

Display text for a match event, keyed by the event's `type`. Events keep the API's `type`, so use
`EventType[event.type]` for the text.

| Key                | Value                                            |
| ------------------ | ------------------------------------------------ |
| `goal`             | `'Goal'`                                         |
| `penalty`          | `'Penalty'`                                      |
| `goalkeeperChange` | `'Goalkeeper Change'`                            |
| `timeout`          | `'Timeout'`                                      |
| `videoReview`      | `'Video Review'`                                 |
| `penaltyShootout`  | `'Penalty Shot'` (during play, not the shootout) |
| `shootout`         | `'Shootout'`                                     |

### `PenaltyType`

Penalty names, keyed by the penalty codes the API sends in a penalty event's `codename` (31 codes,
e.g. `SLASH` is `'Slashing'`, `HI-ST` is `'High Sticking'`). The API can send codes the enum
doesn't list, so check before looking one up:

```ts
const code = event.data.codename;
const name = code in PenaltyType ? PenaltyType[code as keyof typeof PenaltyType] : code;
```

## `toDate()`

```ts
toDate(value: string, options?: { timeZone?: string }): Date
```

Turns an API date into a `Date`.

- A date and time (`'2025-09-17 19:30:00'`, e.g. a match's `start_date`) is read as UK local time,
  so the result is the right moment wherever the code runs. Pass `{ timeZone }` for a value in
  another zone, such as a shot's `real_date` (`'Europe/Prague'`).
- A date (`'1999-02-15'`, e.g. a player's `birthdate`) becomes midnight in the time zone the code
  runs in, so local formatting shows the same day. `timeZone` is ignored.
- Throws a `RangeError` for a value in any other format, a date that doesn't exist, or an unknown
  time zone.

Don't pass the API's dates to `new Date()`: it reads them in the machine's time zone, which is
wrong outside the UK.

## `set-elite-league-team` command

```sh
npx set-elite-league-team
```

Finds your team's ID and saves it to `.env`, for single-club sites:

1. Lists the teams in the current EIHL season's standings, numbered from 1 and sorted by name.
   Before a new season has standings, it uses last season's.
2. Asks for your team's number. An invalid answer asks again; `q` or an empty answer cancels and
   leaves `.env` alone.
3. Sets `ELITE_LEAGUE_DEFAULT_TEAM_ID` in the `.env` file in the current folder: it replaces an
   existing value, or adds the line, or creates the file. Other lines are kept.

Your app then reads the value itself, e.g. `Number(process.env.ELITE_LEAGUE_DEFAULT_TEAM_ID)` with
`node --env-file=.env`. The package doesn't read environment variables.

## Types

All of these are TypeScript types only, imported with `import type { ... }`. They match the JSON
the API sends; for example dates are strings (`ApiDate`, `ApiDateTime`), not `Date`.

| Area            | Types                                                                                                                                                                                                                   |
| --------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Options         | `RequestOptions`, `TeamOptions`, `ScheduleOptions`, `TeamIds`, `ToDateOptions`                                                                                                                                          |
| Dates           | `ApiDate`, `ApiDateTime`                                                                                                                                                                                                |
| Schedules       | `Schedule`, `ScheduleGame`, `Team`, `Result`, `GameTimeAlias`                                                                                                                                                           |
| Standings       | `Standings`, `StandingsGroup`, `StandingsTeam`                                                                                                                                                                          |
| Match info      | `GameInfoResponse`, `GameInfo`, `GameRoster`, `RosterPlayer`, `GamePeriods`, `GamePeriodScore`, `HomeVisitor`                                                                                                           |
| Match events    | `GameEventList`, `PeriodEvent`, `ShootoutEvent`, `GoalEvent`, `PenaltyEvent`, `GoalkeeperChangeEvent`, `TimeoutEvent`, `VideoReviewEvent`, `PenaltyShotEvent`, `EventPlayer`, `EventTeam`, `GoalBalance`, `PenaltyTime` |
| Players         | `PlayerStat`, `SkaterStat`, `GoalkeeperStat`, `PlayerDetails`, `SkaterStatistics`, `GoalkeeperStatistics`, `PlayerStatPoint`, `PlayerPosition`, `SkaterPosition`, `GoalieStat`, `TopScorer`                             |
| Team statistics | `TeamStat`                                                                                                                                                                                                              |
| Shots           | `ShotsResponse`, `ShotsMatch`, `Shot`, `ShotResult`, `ShotDanger`, `FaceoffSpot`, `XGGoal`, `XGPoint`                                                                                                                   |

Codes the API can add to (game time, goal strength, penalty codes, shot results, shot danger and
faceoff spots) are typed as the known values plus any other string or number, so new values still
type-check.
