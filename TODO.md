# TODO

Findings from a review of the codebase on 2026-12-10, updated on 2026-12-15 after reading the
[API documentation](https://api.hokejovyzapis.cz/docs/ntlzuklnba/en). Payload notes were checked
against the live API (season 2025, EIHL, match 4054, team 96).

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

## Game info (`GameInfoRequest`)

`src/Request/GameInfo.ts` is not public and does not work. Every method would fail against the
live API.

- [x] Move every method onto `makeRequest`. They call `fetch(path, ...)` with a relative path, so
      `BASE_URL` is never added.
- [x] Remove the `response.ok` body check. None of these payloads has an `ok` field, so every call
      would throw `Unknown API Error`.
- [x] Fix `getTeamStats`. The path is `/match-detail/team-stats/{game}/{team}.json` (from the
      docs, returns 200 on S3), not `/matches/team-stats/{game}/{team}.json`. `TeamStat` already
      matches the payload.
- [x] Rework the response types to match the live payloads:
    - [x] `game-info.json` is `{ gameInfo, roster }`, not a flat `GameInfo`. `roster.home` and
          `roster.visitor` are objects keyed by roster code (`"101"`, `"102"`, `"211"`, ...). Each
          entry has `playerId`, `matchPlayerId`, `name`, `surname`, `jersey`, `position`,
          `roster` and `startingSix`.
    - [x] `period-events.json` has the keys `"1"`, `"2"`, `"3"`, `overtime`, `shootout` and
          `last_event_time`. Only the regulation periods are wrong in the current type (it uses
          `period_one` and so on).
    - [x] `team-stats/{team}.json` is an array of players, not one `PlayerStat`.
    - [x] `top-goalies.json` is an array, not `{ data: [...] }` (`GoalieStatList`). `GoalieStat`
          inherited a `position` from `Player` that the payload doesn't have.
    - [x] `birthdate`, `realTime` and similar fields are strings, not `Date`. They are now
          `ApiDate` and `ApiDateTime`, and `toDate()` turns them into a `Date`.
    - [x] In `team-stats/{team}.json`, goalkeepers have a different `statistics` object
          (`teamId`, `matches`, `saves`, `savesPercent` and the other `GoalieStat` fields), so
          `PlayerStat` only fits skaters. `PlayerStat` is now `SkaterStat | GoalkeeperStat`,
          told apart by `position`.
    - [x] Check the goalkeeper change and penalty event fields. The docs cut both examples off,
          so only the live payload can tell. The event types now cover all seven event types
          and their nulls, checked against 60 matches.
- [x] Fix `EventType`. The API sends `goal`, `penalty`, `goalkeeperChange`, `timeout`,
      `videoReview`, `penaltyShootout` and, in the shootout, `shootout`. The enum has only the
      first three, and the duplicate `GOAL_EVENT`-style members share values with the lowercase
      ones. Events keep the raw `type`, because narrowing depends on it, so this must not rewrite
      `type` the way `ScheduleRequest` rewrites `status`. Offer display text as a lookup instead
      (`EventType[e.type]`). Changing it is a breaking change to a public enum.
- [x] Fix `PenaltyType`. The API sends codes such as `BOARD` and `DELAY-THR`, not `BOARD_TYPE`,
      so no key matches. The docs don't list penalty codes. These came from 60 matches in the
      2025 season: `ABUSE`, `BOARD`, `CHE-H`, `CROSS`, `DELAY-CHA`, `DELAY-EQ`, `DELAY-FO`,
      `DELAY-FR`, `DELAY-LUP`, `DELAY-THR`, `DG-SHO`, `DIVE`, `ELBOW`, `FIGHT`, `FIGHT-AGR`,
      `FIGHT-INST`, `FIGHT-JER`, `FIGHT-SEC`, `GK-INT`, `HI-ST`, `HO-ST`, `HOLD`, `HOOK`,
      `INTRF`, `KNEE`, `PS-INT`, `ROUGH`, `SLASH`, `TOO-M`, `TRIP`, `UNSP`. Expect more in other
      matches, so unknown codes must still work. Also a breaking change.
- [ ] Ask the data provider (lukas.peroutka@esports.cz, from the API docs) for the full penalty
      code list with names. The `DELAY-*` and `FIGHT-*` variants, `DG-SHO` and `PS-INT` aren't in
      any published IIHF or IOC list, so `PenaltyType` gives them their family name for now.
- [x] Add mocked tests (URL, method, headers) and live tests for each method.
- [x] Export `GameInfoRequest` from `src/index.ts`, update the export list in
      `test/package-import.test.js`, and document it in the README. Include an example of
      narrowing an event on `type` and showing its `EventType[event.type]` display text.

## Documented values to type

The docs list these values. Add them as string literal types, or enums if a display mapping is
wanted. A new enum becomes a public runtime export.

- [x] Game time (`actual_time_alias` / `actualTimeAlias`): `0`, `1`, `10`, `2`, `20`, `3`, `30`,
      `P` (overtime), `N` (shootout), `K` (end), `KP` (end after overtime), `KN` (end after
      shootout), `NE` (unfinished). Now `GameTimeAlias`, which still accepts other values.
- [x] Goal strength (`balance`): `EQ`, `PP1`, `PP2`, `SH1`, `SH2`, `PS` (penalty shot), `GWS`
      (game-winning shot). Now `GoalBalance`, which still accepts other values.
- [x] Player position: the docs list `GK`, `DE` and `FO`, but the live values are `GK`, `FW`,
      `CE`, `LW`, `RW`, `DE`, `LD` and `RD`. Now `PlayerPosition` and `SkaterPosition`, used by
      `SkaterStat` and `RosterPlayer`.
- [x] Roster code: three digits, position (1 goalkeeper, 2 defence, 3 forward), line, then side (1
      left, 2 centre, 3 right). `101` is the starting goalkeeper, `102` the backup. Documented on
      `RosterPlayer.roster` but not typed, because the first digit doesn't always match the
      player's position.

## Client and internals

- [x] Remove `getFetchParams()` once `GameInfoRequest` no longer uses it.
- [x] Decide what to do with `EliteLeagueRequest` (an empty interface) and the request-body
      support in `makeRequest`. Every endpoint is a static GET, so a body is never sent.
- [x] Remove the unused `DATE_FORMAT`, `TIME_FORMAT` and `DATETIME_FORMAT` constants (PHP-style
      format strings) from `src/Constants.ts`.
- [x] Include the HTTP status when a non-2xx response has a JSON body without `message`. It
      currently throws a bare `Unknown API Error`.
- [x] Consider accepting an `AbortSignal` or timeout per request.
- [x] Decide how to handle ETags. Every S3 response has one, and `If-None-Match` returns a 304
      with an empty body. A caller can already send that header, but `makeRequest` then throws
      `Request failed: 304 Not Modified`. The docs ask clients to download feeds only as often as
      they need. Also, the default `Cache-Control: no-cache` header stops any caching on the way.
- [x] Check that `GameStatus.INTERUPTED` matches the key the API sends. The docs confirm the
      spelling `INTERUPTED`.

## Packaging

- [x] Modify tsconfig and imports to remove the .js extension. This is a personal preference.

## Coverage of the API

These documented feeds work on S3 and have no request method yet. Follow the pattern in
`Schedule.ts`.

- [x] `league-team-stats/{season}/{league}/{team}.json`: season player stats for a team.
- [x] `league-top-scorers/{season}/{league}.json`: league scoring leaders.
- [x] `league-top-goalies/{season}/{league}.json`: league goalie leaders.
- [x] `visualization/shots/{game}.json`: shot locations for a match. Note the field names
      `match_shot_resutl_id` (sic) and `visitor_*`, and that `match.id` is a string. The docs
      don't list the shot result values.

## Release

- [ ] Release `1.0.0` stable once the breaking changes above are settled, so they don't land in a
      `2.0.0` straight after.
- [x] Fill in the empty `keywords` in `package.json`.
