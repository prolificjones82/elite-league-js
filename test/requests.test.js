import assert from 'node:assert/strict';
import test from 'node:test';
import {
    GameInfoRequest,
    GameStatus,
    NotModifiedError,
    ScheduleRequest,
    StandingsRequest,
    StatsRequest,
} from '../dist/index.js';

const successResponse = { ok: true, data: [] };
const baseUrl = 'https://s3-eu-west-1.amazonaws.com/eihl.hokejovyzapis.cz';

async function assertRequest(t, request, invoke, expectedPath) {
    const calls = [];
    t.mock.method(globalThis, 'fetch', async (...args) => {
        calls.push(args);
        return new Response(JSON.stringify(successResponse));
    });

    const result = await invoke(request);

    assert.deepEqual(result, successResponse);
    assert.equal(calls.length, 1);
    assert.equal(calls[0][0], `${baseUrl}${expectedPath}`);
    assert.equal(calls[0][1].method, 'get');
    assert.deepEqual(Object.fromEntries(new Headers(calls[0][1].headers)), {});
    assert.equal(calls[0][1].cache, 'no-cache');
    // A real Request rejects unknown options, so this checks them on each Node version CI runs
    assert.equal(new Request(calls[0][0], calls[0][1]).cache, 'no-cache');
    assert.equal('body' in calls[0][1], false);
}

test('getLeagueSchedule requests the selected league and season', async (t) => {
    await assertRequest(
        t,
        new ScheduleRequest(null),
        (request) => request.getLeagueSchedule(3, 2025),
        '/league-matches/2025/3.json',
    );
});

test('getTeamSchedule requests the league file for the selected league and season', async (t) => {
    await assertRequest(
        t,
        new ScheduleRequest(null),
        (request) => request.getTeamSchedule(4, '2024', '17'),
        '/league-matches/2024/4.json',
    );
});

test('getStandings requests the selected league and season', async (t) => {
    await assertRequest(
        t,
        new StandingsRequest(null),
        (request) => request.getStandings(5, '2023'),
        '/table/2023/5.json',
    );
});

test('getGameInfoAndRoster requests the selected game', async (t) => {
    await assertRequest(
        t,
        new GameInfoRequest(null),
        (request) => request.getGameInfoAndRoster(4054),
        '/matches/4054/game-info.json',
    );
});

test('getGameEvents requests the selected game', async (t) => {
    await assertRequest(
        t,
        new GameInfoRequest(null),
        (request) => request.getGameEvents('4054'),
        '/matches/4054/period-events.json',
    );
});

test('getPlayerStats requests the selected game and team', async (t) => {
    await assertRequest(
        t,
        new GameInfoRequest(null),
        (request) => request.getPlayerStats(4054, 96),
        '/matches/4054/team-stats/96.json',
    );
});

test('getGoalieStats requests the selected game', async (t) => {
    await assertRequest(
        t,
        new GameInfoRequest(null),
        (request) => request.getGoalieStats(4054),
        '/matches/4054/top-goalies.json',
    );
});

test('getTeamStats requests the selected game and team', async (t) => {
    await assertRequest(
        t,
        new GameInfoRequest(null),
        (request) => request.getTeamStats('4054', '96'),
        '/match-detail/team-stats/4054/96.json',
    );
});

test('every request method passes an AbortSignal to fetch', async (t) => {
    const calls = [];
    t.mock.method(globalThis, 'fetch', async (...args) => {
        calls.push(args);
        return new Response(JSON.stringify({ matches: [] }));
    });

    const schedule = new ScheduleRequest(null);
    const standings = new StandingsRequest(null);
    const gameInfo = new GameInfoRequest(null);
    const stats = new StatsRequest(null);
    const signal = new AbortController().signal;
    const options = { signal };

    await schedule.getLeagueSchedule(3, 2025, options);
    await schedule.getTeamSchedule(3, 2025, 96, options);
    await standings.getStandings(3, 2025, options);
    await gameInfo.getGameInfoAndRoster(4054, options);
    await gameInfo.getGameEvents(4054, options);
    await gameInfo.getPlayerStats(4054, 96, options);
    await gameInfo.getGoalieStats(4054, options);
    await gameInfo.getTeamStats(4054, 96, options);
    await gameInfo.getShots(4054, options);
    await stats.getTeamPlayerStats(3, 2025, 96, options);
    await stats.getTopScorers(3, 2025, options);
    await stats.getTopGoalies(3, 2025, options);

    assert.equal(calls.length, 12);
    for (const [, init] of calls) {
        assert.equal(init.signal, signal);
    }
});

test('requests without options send no AbortSignal', async (t) => {
    const calls = [];
    t.mock.method(globalThis, 'fetch', async (...args) => {
        calls.push(args);
        return new Response(JSON.stringify(successResponse));
    });

    await new StandingsRequest(null).getStandings(3, 2025);

    assert.equal('signal' in calls[0][1], false);
});

test('an aborted request rejects with the abort reason', async (t) => {
    t.mock.method(globalThis, 'fetch', async (url, init) => {
        init.signal.throwIfAborted();
        return new Response(JSON.stringify(successResponse));
    });

    const controller = new AbortController();
    controller.abort();

    await assert.rejects(
        new StandingsRequest(null).getStandings(3, 2025, {
            signal: controller.signal,
        }),
        {
            name: 'AbortError',
        },
    );
});

test('ifNoneMatch sends an If-None-Match header on that request only', async (t) => {
    const calls = [];
    t.mock.method(globalThis, 'fetch', async (...args) => {
        calls.push(args);
        return new Response(JSON.stringify(successResponse));
    });

    const request = new StandingsRequest(null);
    await request.getStandings(3, 2025, { ifNoneMatch: '"abc123"' });
    await request.getStandings(3, 2025);

    assert.equal(new Headers(calls[0][1].headers).get('if-none-match'), '"abc123"');
    assert.equal(new Headers(calls[1][1].headers).has('if-none-match'), false);
});

test('onResponse is called with the response so callers can read its ETag', async (t) => {
    t.mock.method(
        globalThis,
        'fetch',
        async () =>
            new Response(JSON.stringify(successResponse), { headers: { ETag: '"abc123"' } }),
    );

    let etag;
    const result = await new StandingsRequest(null).getStandings(3, 2025, {
        onResponse: (response) => {
            etag = response.headers.get('ETag');
        },
    });

    assert.equal(etag, '"abc123"');
    assert.deepEqual(result, successResponse);
});

test('onResponse is called for error responses too', async (t) => {
    t.mock.method(
        globalThis,
        'fetch',
        async () => new Response('<Error/>', { status: 404, statusText: 'Not Found' }),
    );

    let status;
    await assert.rejects(
        new StandingsRequest(null).getStandings(3, 1999, {
            onResponse: (response) => {
                status = response.status;
            },
        }),
    );

    assert.equal(status, 404);
});

test('a 304 rejects with NotModifiedError carrying the ETag', async (t) => {
    t.mock.method(
        globalThis,
        'fetch',
        async () =>
            new Response(null, {
                status: 304,
                statusText: 'Not Modified',
                headers: { ETag: '"abc123"' },
            }),
    );

    await assert.rejects(
        new ScheduleRequest(null).getLeagueSchedule(3, 2025, { ifNoneMatch: '"abc123"' }),
        (error) => {
            assert.ok(error instanceof NotModifiedError);
            assert.equal(error.name, 'NotModifiedError');
            assert.equal(error.etag, '"abc123"');
            return true;
        },
    );
});

test('a 304 without an ETag header carries the ETag that was sent', async (t) => {
    t.mock.method(globalThis, 'fetch', async () => new Response(null, { status: 304 }));

    await assert.rejects(
        new StandingsRequest(null).getStandings(3, 2025, { ifNoneMatch: '"sent"' }),
        { name: 'NotModifiedError', etag: '"sent"' },
    );
});

test('getShots requests the selected game', async (t) => {
    await assertRequest(
        t,
        new GameInfoRequest(null),
        (request) => request.getShots(4054),
        '/visualization/shots/4054.json',
    );
});

test('getShots maps the API status key to its GameStatus display string', async (t) => {
    t.mock.method(
        globalThis,
        'fetch',
        async () => new Response(JSON.stringify({ match: { status: 'AFTER_MATCH', shots: [] } })),
    );

    const shots = await new GameInfoRequest(null).getShots(4054);

    assert.equal(shots.match.status, GameStatus.AFTER_MATCH);
    assert.equal(shots.match.status, 'Result');
});

test('getTeamPlayerStats requests the selected team, league, and season', async (t) => {
    await assertRequest(
        t,
        new StatsRequest(null),
        (request) => request.getTeamPlayerStats(3, 2025, 96),
        '/league-team-stats/2025/3/96.json',
    );
});

test('getTopScorers requests the selected league and season', async (t) => {
    await assertRequest(
        t,
        new StatsRequest(null),
        (request) => request.getTopScorers(4, '2024'),
        '/league-top-scorers/2024/4.json',
    );
});

test('getTopGoalies requests the selected league and season', async (t) => {
    await assertRequest(
        t,
        new StatsRequest(null),
        (request) => request.getTopGoalies(3, 2025),
        '/league-top-goalies/2025/3.json',
    );
});

test('request methods reject API errors with the response message', async (t) => {
    t.mock.method(globalThis, 'fetch', async () => ({
        ok: false,
        json: async () => ({ ok: false, message: 'Season not found' }),
    }));

    await assert.rejects(new ScheduleRequest(null).getLeagueSchedule(3, 2025), {
        message: 'Season not found',
    });
});

test('an HTTP error with a JSON body but no message rejects with the HTTP status', async (t) => {
    t.mock.method(
        globalThis,
        'fetch',
        async () =>
            new Response(JSON.stringify({ ok: false }), {
                status: 500,
                statusText: 'Internal Server Error',
            }),
    );

    await assert.rejects(new StandingsRequest(null).getStandings(3, 2025), {
        message: 'Request failed: 500 Internal Server Error',
    });
});

test('an ok: false body with no message in a successful response uses a fallback', async (t) => {
    t.mock.method(globalThis, 'fetch', async () => new Response(JSON.stringify({ ok: false })));

    await assert.rejects(new StandingsRequest(null).getStandings(3, 2025), {
        message: 'Unknown API Error',
    });
});

test('request methods reject API errors returned in a successful HTTP response', async (t) => {
    t.mock.method(globalThis, 'fetch', async () => ({
        ok: true,
        json: async () => ({ ok: false, message: 'Season not found' }),
    }));

    await assert.rejects(new StandingsRequest(null).getStandings(3, 2025), {
        message: 'Season not found',
    });
});

test('constructor headers are sent with requests', async (t) => {
    const calls = [];
    t.mock.method(globalThis, 'fetch', async (...args) => {
        calls.push(args);
        return new Response(JSON.stringify(successResponse));
    });

    await new StandingsRequest({
        'X-Api-Client': 'test',
        'Cache-Control': 'max-age=60',
    }).getStandings(3, 2025);

    assert.deepEqual(Object.fromEntries(new Headers(calls[0][1].headers)), {
        'cache-control': 'max-age=60',
        'x-api-client': 'test',
    });
});

function mockScheduleResponse(t, statuses) {
    t.mock.method(
        globalThis,
        'fetch',
        async () =>
            new Response(
                JSON.stringify({
                    matches: statuses.map((status, id) => ({
                        id,
                        status,
                        home: { id: 96 },
                        guest: { id: 97 },
                    })),
                }),
            ),
    );
}

test('getLeagueSchedule maps API status keys to GameStatus display strings', async (t) => {
    mockScheduleResponse(t, ['AFTER_MATCH', 'BEFORE_MATCH', 'LIVE']);

    const schedule = await new ScheduleRequest(null).getLeagueSchedule(3, 2025);

    assert.deepEqual(
        schedule.matches.map((match) => match.status),
        [GameStatus.AFTER_MATCH, GameStatus.BEFORE_MATCH, GameStatus.LIVE],
    );
    assert.deepEqual(
        schedule.matches.map((match) => match.status),
        ['Result', 'Fixture', 'Live'],
    );
});

test('getTeamSchedule maps API status keys to GameStatus display strings', async (t) => {
    mockScheduleResponse(t, ['POSTPONED', 'CANCELLED']);

    const schedule = await new ScheduleRequest(null).getTeamSchedule(3, 2025, 96);

    assert.deepEqual(
        schedule.matches.map((match) => match.status),
        ['Postponed', 'Cancelled'],
    );
});

test('schedule status values not in GameStatus are returned unchanged', async (t) => {
    mockScheduleResponse(t, ['SOMETHING_NEW', 'AFTER_MATCH']);

    const schedule = await new ScheduleRequest(null).getLeagueSchedule(3, 2025);

    assert.deepEqual(
        schedule.matches.map((match) => match.status),
        ['SOMETHING_NEW', 'Result'],
    );
});

test('a 404 with a non-JSON body rejects with the HTTP status', async (t) => {
    t.mock.method(
        globalThis,
        'fetch',
        async () =>
            new Response('<?xml version="1.0"?><Error><Code>NoSuchKey</Code></Error>', {
                status: 404,
                statusText: 'Not Found',
                headers: { 'Content-Type': 'application/xml' },
            }),
    );

    await assert.rejects(new StandingsRequest(null).getStandings(3, 1999), {
        name: 'Error',
        message: 'Request failed: 404 Not Found',
    });
});

test('a successful response that is not JSON rejects with a clear error', async (t) => {
    t.mock.method(globalThis, 'fetch', async () => new Response('not json', { status: 200 }));

    await assert.rejects(new StandingsRequest(null).getStandings(3, 2025), {
        name: 'Error',
        message: 'The API returned a response that is not valid JSON.',
    });
});

test('setHeaders stores the headers for later requests', async (t) => {
    const calls = [];
    t.mock.method(globalThis, 'fetch', async (...args) => {
        calls.push(args);
        return new Response(JSON.stringify(successResponse));
    });

    const request = new StandingsRequest(null);
    request.setHeaders({ 'X-Api-Client': 'test' });
    await request.getStandings(3, 2025);

    assert.deepEqual(Object.fromEntries(new Headers(calls[0][1].headers)), {
        'x-api-client': 'test',
    });
});

test('a request class can be made without a headers argument', async (t) => {
    const calls = [];
    t.mock.method(globalThis, 'fetch', async (...args) => {
        calls.push(args);
        return new Response(JSON.stringify(successResponse));
    });

    await new StandingsRequest().getStandings(3, 2025);

    assert.deepEqual(Object.fromEntries(new Headers(calls[0][1].headers)), {});
});

test('getHeaders and setHeaders return copies that do not change the client', async (t) => {
    const calls = [];
    t.mock.method(globalThis, 'fetch', async (...args) => {
        calls.push(args);
        return new Response(JSON.stringify(successResponse));
    });

    const request = new StandingsRequest(null);
    new Headers(request.getHeaders()).set('x-from-get', '1');
    request.getHeaders().set('x-from-get', '1');
    request.setHeaders({ 'X-Api-Client': 'test' }).set('x-from-set', '1');
    await request.getStandings(3, 2025);

    assert.deepEqual(Object.fromEntries(new Headers(calls[0][1].headers)), {
        'x-api-client': 'test',
    });
    assert.equal(request.getHeaders().get('x-api-client'), 'test');
});

// Every request method, with an argument list builder that puts `bad` in one named position
const pathArguments = [
    ['getLeagueSchedule', ScheduleRequest, ['league', 'year'], (a) => [a.league, a.year]],
    [
        'getTeamSchedule',
        ScheduleRequest,
        ['league', 'year', 'team'],
        (a) => [a.league, a.year, a.team],
    ],
    ['getStandings', StandingsRequest, ['league', 'year'], (a) => [a.league, a.year]],
    ['getGameInfoAndRoster', GameInfoRequest, ['gameId'], (a) => [a.gameId]],
    ['getGameEvents', GameInfoRequest, ['gameId'], (a) => [a.gameId]],
    ['getPlayerStats', GameInfoRequest, ['gameId', 'teamId'], (a) => [a.gameId, a.teamId]],
    ['getGoalieStats', GameInfoRequest, ['gameId'], (a) => [a.gameId]],
    ['getTeamStats', GameInfoRequest, ['gameId', 'teamId'], (a) => [a.gameId, a.teamId]],
    ['getShots', GameInfoRequest, ['gameId'], (a) => [a.gameId]],
    [
        'getTeamPlayerStats',
        StatsRequest,
        ['league', 'year', 'team'],
        (a) => [a.league, a.year, a.team],
    ],
    ['getTopScorers', StatsRequest, ['league', 'year'], (a) => [a.league, a.year]],
    ['getTopGoalies', StatsRequest, ['league', 'year'], (a) => [a.league, a.year]],
];
const validArguments = { league: 3, year: 2025, gameId: 4054, teamId: 96, team: 96 };

test('every request method rejects path arguments that are not whole numbers', async (t) => {
    const fetchMock = t.mock.method(globalThis, 'fetch', async () => {
        throw new Error('fetch should not be called');
    });
    // Path traversal (out of the bucket on path-style S3), query, fragment and non-integers
    const badValues = [
        '../../other-bucket/payload.json?',
        '4054/../x',
        '%2e%2e',
        '4054?',
        '4054#',
        '',
        ' 4054',
        '-1',
        '4054.5',
        -1,
        4054.5,
        NaN,
        Infinity,
        null,
        undefined,
    ];

    for (const [method, RequestClass, names, build] of pathArguments) {
        for (const name of names) {
            for (const bad of badValues) {
                const args = build({ ...validArguments, [name]: bad });
                await assert.rejects(
                    new RequestClass(null)[method](...args),
                    (error) =>
                        error instanceof RangeError &&
                        error.message.startsWith(`Invalid ${name}: `),
                    `${method} ${name}=${String(bad)}`,
                );
            }
        }
    }

    assert.equal(fetchMock.mock.callCount(), 0);
});

test('path arguments accept whole numbers given as numbers or digit strings', async (t) => {
    const calls = [];
    t.mock.method(globalThis, 'fetch', async (url) => {
        calls.push(url);
        return new Response('{}');
    });

    await new GameInfoRequest(null).getPlayerStats('4054', 96);
    await new GameInfoRequest(null).getPlayerStats(4054, '096');

    assert.deepEqual(calls, [
        `${baseUrl}/matches/4054/team-stats/96.json`,
        `${baseUrl}/matches/4054/team-stats/096.json`,
    ]);
});
