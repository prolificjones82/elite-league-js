# TODO

Findings from a review of the codebase on 2026-12-10. Payload notes were checked against the live
API (season 2025, EIHL, match 4054).

## Game info (`GameInfoRequest`)

`src/Request/GameInfo.ts` is not public and does not work. Every method would fail against the
live API.

- [ ] Move every method onto `makeRequest`. They call `fetch(path, ...)` with a relative path, so
      `BASE_URL` is never added.
- [ ] Remove the `response.ok` body check. None of these payloads has an `ok` field, so every call
      would throw `Unknown API Error`.
- [ ] Fix `getTeamStats`. `/matches/team-stats/{game}/{team}.json` returns 404; find the right
      path or drop the method.
- [ ] Rework the response types to match the live payloads:
    - [ ] `game-info.json` is `{ gameInfo, roster }`, not a flat `GameInfo`. `roster.home` and
          `roster.visitor` are objects, not single `GamePlayer`s; check their structure.
    - [ ] `period-events.json` keys its periods as `"1"`, `"2"` and `"3"`, not `period_one` and so
          on.
    - [ ] `team-stats/{team}.json` is an array of players, not one `PlayerStat`.
    - [ ] `top-goalies.json` is an array, not `{ data: [...] }` (`GoalieStatList`).
    - [ ] `birthdate`, `realTime` and similar fields are strings, not `Date`.
    - [ ] Check the goalkeeper change event fields (`player`, `outgoingGoalkeeper` can be `null`).
- [ ] Fix `EventType`. The API sends `goal`, `penalty`, `goalkeeperChange` and `timeout`; the
      enum has no `timeout`, and the duplicate `GOAL_EVENT`-style members share values with the
      lowercase ones. Decide whether this becomes a display mapping like `GameStatus`. Changing it
      is a breaking change to a public enum.
- [ ] Fix `PenaltyType`. The API sends codes such as `BOARD` and `DELAY-THR`, not `BOARD_TYPE`,
      so no key matches. Collect the real codes before remapping. Also a breaking change.
- [ ] Add mocked tests (URL, method, headers) and live tests for each method.
- [ ] Export `GameInfoRequest` from `src/index.ts`, update the export list in
      `test/package-import.test.js`, and document it in the README.

## Client and internals

- [ ] Remove `getFetchParams()` once `GameInfoRequest` no longer uses it.
- [ ] Decide what to do with `EliteLeagueRequest` (an empty interface) and the request-body
      support in `makeRequest`. Every endpoint is a static GET, so a body is never sent.
- [ ] Remove the unused `DATE_FORMAT`, `TIME_FORMAT` and `DATETIME_FORMAT` constants (PHP-style
      format strings) from `src/Constants.ts`.
- [ ] Include the HTTP status when a non-2xx response has a JSON body without `message`. It
      currently throws a bare `Unknown API Error`.
- [ ] Consider accepting an `AbortSignal` or timeout per request.
- [ ] Check that `GameStatus.INTERUPTED` matches the key the API sends (the spelling is
      `INTERUPTED`, and the key must match exactly).

## Coverage of the API

- [ ] Survey the API for other areas worth wrapping (season player stats, team rosters, league
      leaders) and add request classes following `Schedule.ts`.

## Release

- [ ] Release `1.0.0` stable once the breaking changes above are settled, so they don't land in a
      `2.0.0` straight after.
- [ ] Fill in the empty `keywords` in `package.json`.
