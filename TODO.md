# TODO

Findings from a review of the codebase on 2026-12-16. Completed items from the earlier reviews
(2026-12-10 and 2026-12-15) have been removed; see `CHANGELOG.md` for what changed.

## Security

- [x] Validate or encode the ids and years that go into request paths. Every request method puts
      its arguments into the URL with `String(...)`, so an id from untrusted input (a route
      parameter, a query string) can change the path. Because `BASE_URL` is a path-style S3 URL,
      `..` segments climb out of the EIHL bucket: `getGameInfoAndRoster('../../other-bucket/payload.json?')`
      fetches `https://s3-eu-west-1.amazonaws.com/other-bucket/payload.json`, and the `?` turns the
      rest of the path into a query string. An app would then treat someone else's JSON as EIHL
      data, and could render it. Accept only whole numbers for game, team and year arguments, and
      a `League` value for the league, and throw a `RangeError` otherwise. Add mocked tests for the
      rejected values.

## Client

- [x] Make `makeRequest`, `mergeHeaders` and `getHeaders` `protected`. They are public on every
      request class, so callers can fetch any path through `makeRequest` (which skips the
      validation above), and `getHeaders()` hands out the client's own `Headers` object for
      callers to change. Breaking, so do it before `1.0.0`. Done: `getHeaders()` stayed public and
      returns a copy instead, as does `setHeaders()`.
- [x] Drop the default `Content-Type: application/json` header. A GET has no body, so it means
      nothing, and with `Cache-Control` it makes every browser request send a CORS preflight
      first (S3 allows it, but it's an extra round trip). Decide whether `Cache-Control: no-cache`
      should stay a default: it makes every cache on the way revalidate. The mocked tests assert
      the exact headers and will need updating.
- [x] Document that ETags don't work from a browser. S3 sends no `Access-Control-Expose-Headers`,
      so `response.headers.get('ETag')` in `onResponse` returns `null` there. Browsers already
      revalidate with their own HTTP cache, so this is a README note, not a code change.

## Tooling

- [x] Fix `npm start`. It runs `tsc --watch` without `tsc-alias`, so the watched `dist/` has
      imports without `.js` that Node can't load. `tsc-alias` has a watch mode (`-w`).
- [x] Update `actions/checkout` and `actions/setup-node` from v4 to v5 in
      `.github/workflows/ci.yml`. GitHub warns that v4 runs on the deprecated Node 20. Done: both went to v7, the latest.
- [x] Only print `git tag -d <tag>` in the release script's publish-failure message when the
      script created the tag. When the tag already existed (as it did for `1.0.0-rc.3`, which
      was pushed before publishing), deleting it locally is the wrong advice.
- [ ] Consider Dependabot for GitHub Actions and npm dev dependencies. `npm audit` is clean
      today (0 vulnerabilities).
- [ ] Consider publishing from GitHub Actions with npm trusted publishing and provenance, instead
      of from a local machine. It removes the long-lived local npm login, and the one-time
      password prompts, from releases.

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
