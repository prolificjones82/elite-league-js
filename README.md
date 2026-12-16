# Elite Ice Hockey League (EIHL) JS SDK

An ES module SDK for retrieving schedules, standings and match details from the
Elite League API. Requests use the API's public JSON endpoints and return parsed response
data. TypeScript types are included.

It works with both `import` and `require()`:

```js
import { ScheduleRequest } from '@prolificjones82/elite-league-js';
// or, from CommonJS
const { ScheduleRequest } = require('@prolificjones82/elite-league-js');
```

The package is an ES module. `require()` loads it through Node's built-in support for requiring
ES modules, which needs Node.js 22.12 or later. In a CommonJS TypeScript project, set
`"module": "nodenext"` (or `"node20"`) in `tsconfig.json`; the older `"node16"` setting makes
TypeScript reject the `require()`.

## Requirements

- Node.js 22.12 or later

## Installation

```sh
npm install @prolificjones82/elite-league-js
```

## Usage

The package exports `ScheduleRequest`, `StandingsRequest`, `GameInfoRequest`
and `StatsRequest`, the `League`, `GameStatus`, `EventType` and `PenaltyType`
enums, the `toDate()` helper, the `NotModifiedError` class, and the TypeScript
types for responses and request options from its root entry point. League values are API IDs:

| League        |  ID |
| ------------- | --: |
| EIHL          |   3 |
| Challenge Cup |   4 |
| Playoffs      |   5 |

```js
import { League, ScheduleRequest, StandingsRequest } from '@prolificjones82/elite-league-js';

const league = League.EIHL; // or 3
const season = 2026;

const scheduleRequest = new ScheduleRequest();
const schedule = await scheduleRequest.getLeagueSchedule(league, season);
console.log(schedule.matches);

const teamId = schedule.matches[0].home.id;
const teamSchedule = await scheduleRequest.getTeamSchedule(league, season, teamId);
console.log(teamSchedule.matches);

const standingsRequest = new StandingsRequest();
const standings = await standingsRequest.getStandings(league, season);
console.log(standings);
```

### Available methods

[docs/API.md](docs/API.md) describes every method, option, enum and type in full.

- `getLeagueSchedule(league, season, options?)` returns a schedule with a `matches` array.
  `options.teamIds` keeps only the matches of one or more teams.
- `getTeamSeasonSchedule(season, teamIds)` returns the teams' matches in every competition of
  the season (league, Challenge Cup and playoffs), sorted by start time.
- `getTeamSchedule(league, season, teamId)` returns a team's schedule with a
  `matches` array.
- `getStandings(league, season, options?)` returns an array of standings groups. Each
  group contains a `clubs` array. `options.teamIds` keeps only those teams' rows.

Each match's `status` is returned as a display-friendly `GameStatus` value
(for example `'Result'` rather than the API's `AFTER_MATCH`), so you can
compare it with `GameStatus.AFTER_MATCH` or show it directly.

The `league` argument is a league ID from the table above. The `season` and
`teamId` arguments, like every match ID, must be whole numbers, given as a
number (`2025`) or a string of digits (`'2025'`). Anything else rejects with a
`RangeError` before a request is sent, so an ID from user input can't change
the request's URL.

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

One field is in a different time zone: a shot's `real_date` is Central European
time, an hour ahead of UK time. Pass the zone to `toDate()`:

```ts
const shotTime = toDate(shot.real_date, { timeZone: 'Europe/Prague' });
```

### Single-team websites

To find your team's ID and save it to your project's `.env` file, run:

```sh
npx set-elite-league-team
```

It lists the teams in the current EIHL season, asks for your team's number, and sets
`ELITE_LEAGUE_DEFAULT_TEAM_ID` in the `.env` in the folder you run it from (creating the file if
there isn't one, and keeping its other lines).

To show one club's fixtures and results, pass its team ID. Read it from your own configuration;
the package doesn't read environment variables itself:

```js
const teamId = Number(process.env.ELITE_LEAGUE_DEFAULT_TEAM_ID);

// One competition
const { matches } = await scheduleRequest.getLeagueSchedule(League.EIHL, 2025, {
    teamIds: [teamId],
});

// The whole season: league, Challenge Cup and playoffs, sorted by start time
const season = await scheduleRequest.getTeamSeasonSchedule(2025, teamId);
```

`getTeamSeasonSchedule()` skips a competition with no schedule yet, such as the playoffs early in
a season, and each match's `league_id` says which competition it's in. Both methods take several
team IDs, e.g. `[96, 98]`.

The same `teamIds` option gives your club's row in the table, and its scorers and goalkeepers:

```js
const [group] = await standingsRequest.getStandings(League.EIHL, 2025, { teamIds: [teamId] });
const [club] = group.clubs; // keeps its league position, e.g. club.position === 8

const scorers = await statsRequest.getTopScorers(League.EIHL, 2025, { teamIds: [teamId] });
const goalies = await statsRequest.getTopGoalies(League.EIHL, 2025, { teamIds: [teamId] });
```

### Match details

`GameInfoRequest` fetches the details of one match. Its methods take a match
`id` from the schedule and, where needed, a team ID:

- `getGameInfoAndRoster(gameId)` returns `{ gameInfo, roster }`: the venue,
  officials, attendance and score, plus each team's roster keyed by roster code
  (`'101'` is the starting goalkeeper).
- `getGameEvents(gameId)` returns the events of periods `'1'`, `'2'` and `'3'`,
  `overtime` and `shootout`.
- `getPlayerStats(gameId, teamId)` returns an array of a team's players with
  their statistics for the match.
- `getGoalieStats(gameId)` returns an array of both teams' goalkeepers.
- `getTeamStats(gameId, teamId)` returns a team's statistics for the match.
- `getShots(gameId)` returns `{ match }`: every shot with its location, result
  and expected goals (`xG`), plus faceoff and expected-goals summaries. A
  shot's `match_shot_resutl_id` (the API's spelling) is `1` saved, `2` missed,
  `3` blocked or `4` goal.

Each event's `type` is the string the API sends, such as `'goal'` or
`'penalty'`. Checking it tells TypeScript which `data` the event has, and
`EventType[event.type]` gives its display text:

```ts
import { EventType, GameInfoRequest, PenaltyType } from '@prolificjones82/elite-league-js';

const gameInfoRequest = new GameInfoRequest();
const events = await gameInfoRequest.getGameEvents(4054);

for (const event of events['1']) {
    if (event.type === 'goal') {
        console.log(EventType[event.type], event.data.scorer.surname, event.data.currentScore);
    }

    if (event.type === 'penalty') {
        // The API can send penalty codes that PenaltyType doesn't list
        const code = event.data.codename;
        const name = code in PenaltyType ? PenaltyType[code as keyof typeof PenaltyType] : code;
        console.log(EventType[event.type], name, event.data.duration / 60, 'min');
    }
}
```

Goalkeepers and skaters have different statistics, so check a player's
`position` before reading `statistics`. A player with no statistics, such as an
inactive player in the season stats, has `statistics: null`:

```ts
const players = await gameInfoRequest.getPlayerStats(4054, 96);

for (const player of players) {
    if (!player.statistics) continue;

    if (player.position === 'GK') {
        console.log(player.surname, player.statistics.saves, 'saves');
    } else {
        console.log(player.surname, player.statistics.points.home + player.statistics.points.away);
    }
}
```

### Request headers

Requests send no headers of their own. They ask the browser to check with the API for a newer
copy each time (fetch's `cache: 'no-cache'`), so a browser never shows a feed it cached earlier.
Pass an object of headers to the constructor to send with every request:

```js
const scheduleRequest = new ScheduleRequest({ Accept: 'application/json' });
```

In a browser, any header other than a few standard ones (such as `Accept`) makes every request
send a CORS preflight first.

### Season stats

`StatsRequest` fetches statistics for a whole season:

- `getTeamPlayerStats(league, season, teamId)` returns an array of a team's
  players with their statistics for the season, in the same shape as
  `getPlayerStats()`.
- `getTopScorers(league, season, options?)` returns an array of the league's scorers,
  sorted by points. `options.teamIds` keeps only those teams' scorers.
- `getTopGoalies(league, season, options?)` returns an array of the league's goalkeepers.
  `options.teamIds` keeps only those teams' goalkeepers.

```js
import { StatsRequest } from '@prolificjones82/elite-league-js';

const statsRequest = new StatsRequest();
const [leader] = await statsRequest.getTopScorers(3, 2025);
console.log(leader.surname, leader.goals, leader.assists, leader.points);
```

### Timeouts and cancelling

Every request method takes an optional last argument, `{ signal }`. Pass an
`AbortSignal` to cancel the request, for example with a timeout:

```js
const standings = await standingsRequest.getStandings(league, season, {
    signal: AbortSignal.timeout(5000),
});
```

A cancelled request rejects with the signal's reason: a `TimeoutError` for
`AbortSignal.timeout()`, or an `AbortError` for `AbortController.abort()`.

### Downloading only what changed

Every response has an ETag. Read it with the `onResponse` option, then send it
back with `ifNoneMatch`. If the data hasn't changed, the request rejects with a
`NotModifiedError` instead of downloading it again, and you can reuse the copy
you saved:

```js
import { NotModifiedError, ScheduleRequest } from '@prolificjones82/elite-league-js';

const scheduleRequest = new ScheduleRequest();
let saved = null; // { etag, schedule }

async function getSchedule() {
    let etag = null;

    try {
        const schedule = await scheduleRequest.getLeagueSchedule(3, 2025, {
            ifNoneMatch: saved?.etag,
            onResponse: (response) => {
                etag = response.headers.get('ETag');
            },
        });

        saved = { etag, schedule };
    } catch (error) {
        if (!(error instanceof NotModifiedError)) throw error;
    }

    return saved.schedule;
}
```

`onResponse` is called for every response, including errors. Don't read the
response body in it.

This is for Node and other servers. In a browser, `response.headers.get('ETag')` returns `null`,
because the API doesn't let browser code read that header. A browser doesn't need it, though: it
keeps its own copy of each feed and asks the API whether it has changed, so an unchanged feed
isn't downloaded again.

### TypeScript

The response types (`Schedule`, `ScheduleGame`, `Standings`, `StandingsTeam`
and others) can be imported by name:

```ts
import { GameStatus, ScheduleRequest, type ScheduleGame } from '@prolificjones82/elite-league-js';

const { matches } = await new ScheduleRequest().getLeagueSchedule(3, 2025);
const results: ScheduleGame[] = matches.filter((m) => m.status === GameStatus.AFTER_MATCH);
```

### Errors

A request rejects with:

- an `Error` when the HTTP response is unsuccessful or the API returns an error
  response (`Request failed: 404 Not Found` for a feed that doesn't exist)
- a `RangeError` for an argument that isn't a whole number
- a `NotModifiedError` when `ifNoneMatch` is set and the data hasn't changed
- the signal's reason (a `TimeoutError` or an `AbortError`) when the request is
  cancelled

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

The release script must be run from an up-to-date, clean `main` branch. It runs the type check,
format check, tests and package lint, then asks which version to release, offering the next
prerelease or stable version (and the current version if it isn't on npm yet). It then commits
and tags the bump (`X.Y.Z`, with no `v`) and pushes the commit and tag.

Pushing the tag starts the Publish workflow (`.github/workflows/publish.yml`), which runs the
checks again and stages the version on npm with
[trusted publishing](https://docs.npmjs.com/trusted-publishers) (no npm login or token) and a
provenance statement. A staged version isn't public until you approve it: on npmjs.com, open the
package's **Staged Packages** tab and click **Approve** (this asks for your second factor), or run
`npm stage approve <stage-id>`. Prereleases are staged under their id (e.g. `rc`), stable
versions under `latest`.

Until the first stable version is published, a prerelease also moves `latest`, so a plain
`npm install` gets the newest prerelease. The workflow waits up to 30 minutes for your approval
and then moves it. If you approve later, re-run the workflow from the repository's Actions tab:
for a version that's already live, it only moves `latest`.

If a run fails, fix the cause and re-run it from the Actions tab. To run it for a tag that's
already on GitHub, open Actions > Publish > Run workflow and pick the tag under "Use workflow
from".

The package's trusted publisher on npmjs.com must name this repository and the workflow file
`publish.yml`, and allow `npm dist-tag`. Staging (`npm stage publish`) is always allowed.

See [CHANGELOG.md](CHANGELOG.md) for release notes.

## Licence

[MIT](LICENSE)
