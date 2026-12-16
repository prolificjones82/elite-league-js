import assert from 'node:assert/strict';
import test from 'node:test';
import { League, ScheduleRequest } from '../dist/index.js';

const baseUrl = 'https://s3-eu-west-1.amazonaws.com/eihl.hokejovyzapis.cz';

function match(id, home, guest, startDate = '2025-09-20 19:00:00', leagueId = 3) {
    return {
        id,
        start_date: startDate,
        league_id: leagueId,
        home: { id: home },
        guest: { id: guest },
        status: 'AFTER_MATCH',
    };
}

/** Mock fetch with one response per URL path; a path not listed answers 404 like S3. */
function mockFiles(t, files) {
    const urls = [];
    t.mock.method(globalThis, 'fetch', async (url) => {
        urls.push(url);
        const path = url.slice(baseUrl.length);

        if (typeof files[path] === 'number') {
            return new Response('{"message":"Server error"}', { status: files[path] });
        }
        if (!(path in files)) {
            return new Response('<Error>NoSuchKey</Error>', {
                status: 404,
                statusText: 'Not Found',
            });
        }
        return new Response(JSON.stringify({ matches: files[path] }));
    });

    return urls;
}

const leagueFile = [match(1, 96, 10), match(2, 10, 11), match(3, 11, 96), match(4, 12, 13)];

test('getLeagueSchedule without teamIds returns every match', async (t) => {
    mockFiles(t, { '/league-matches/2025/3.json': leagueFile });

    const { matches } = await new ScheduleRequest().getLeagueSchedule(League.EIHL, 2025);

    assert.deepEqual(
        matches.map((m) => m.id),
        [1, 2, 3, 4],
    );
});

test('getLeagueSchedule with teamIds keeps matches where a team is home or away', async (t) => {
    mockFiles(t, { '/league-matches/2025/3.json': leagueFile });

    const { matches } = await new ScheduleRequest().getLeagueSchedule(League.EIHL, 2025, {
        teamIds: [96],
    });

    assert.deepEqual(
        matches.map((m) => m.id),
        [1, 3],
    );
    assert.equal(matches[0].status, 'Result');
});

test('teamIds accepts several teams, digit strings and a single id', async (t) => {
    mockFiles(t, { '/league-matches/2025/3.json': leagueFile });
    const request = new ScheduleRequest();

    const several = await request.getLeagueSchedule(3, 2025, { teamIds: ['96', 12] });
    const single = await request.getLeagueSchedule(3, 2025, { teamIds: '13' });

    assert.deepEqual(
        several.matches.map((m) => m.id),
        [1, 3, 4],
    );
    assert.deepEqual(
        single.matches.map((m) => m.id),
        [4],
    );
});

test("getTeamSchedule returns the team's matches from the league file", async (t) => {
    const urls = mockFiles(t, { '/league-matches/2025/3.json': leagueFile });

    const { matches } = await new ScheduleRequest().getTeamSchedule(League.EIHL, 2025, '96');

    assert.deepEqual(urls, [`${baseUrl}/league-matches/2025/3.json`]);
    assert.deepEqual(
        matches.map((m) => m.id),
        [1, 3],
    );
    assert.equal(matches[0].status, 'Result');
});

test('invalid teamIds reject with a RangeError before any request', async (t) => {
    const urls = mockFiles(t, {});
    const request = new ScheduleRequest();

    for (const teamIds of [['../x'], [96, -1], [], 4.5, ['']]) {
        await assert.rejects(
            request.getLeagueSchedule(3, 2025, { teamIds }),
            (error) => error instanceof RangeError && error.message.startsWith('Invalid teamIds'),
            JSON.stringify(teamIds),
        );
        await assert.rejects(
            request.getTeamSeasonSchedule(2025, teamIds),
            (error) => error instanceof RangeError && error.message.startsWith('Invalid teamIds'),
            JSON.stringify(teamIds),
        );
    }

    assert.equal(urls.length, 0);
});

test('getTeamSeasonSchedule without teamIds rejects with a RangeError', async (t) => {
    const urls = mockFiles(t, {});

    await assert.rejects(new ScheduleRequest().getTeamSeasonSchedule(2025), {
        name: 'RangeError',
        message: 'Invalid teamIds: undefined',
    });
    assert.deepEqual(urls, []);
});

test('getTeamSeasonSchedule combines every competition, sorted by start time', async (t) => {
    const urls = mockFiles(t, {
        '/league-matches/2025/3.json': [
            match(1, 96, 10, '2025-09-20 19:00:00', 3),
            match(2, 10, 11, '2025-09-21 19:00:00', 3),
            match(3, 11, 96, '2026-01-10 19:00:00', 3),
        ],
        '/league-matches/2025/4.json': [
            match(20, 96, 12, '2025-10-05 17:00:00', 4),
            match(21, 12, 13, '2025-10-06 17:00:00', 4),
        ],
        '/league-matches/2025/5.json': [match(30, 96, 11, '2026-04-11 19:00:00', 5)],
    });

    const { matches } = await new ScheduleRequest().getTeamSeasonSchedule(2025, 96);

    assert.deepEqual(urls.sort(), [
        `${baseUrl}/league-matches/2025/3.json`,
        `${baseUrl}/league-matches/2025/4.json`,
        `${baseUrl}/league-matches/2025/5.json`,
    ]);
    assert.deepEqual(
        matches.map((m) => [m.id, m.league_id]),
        [
            [1, 3],
            [20, 4],
            [3, 3],
            [30, 5],
        ],
    );
    assert.ok(matches.every((m) => m.status === 'Result'));
});

test('getTeamSeasonSchedule skips a competition with no schedule yet', async (t) => {
    mockFiles(t, {
        '/league-matches/2026/3.json': [match(1, 96, 10, '2026-09-19 19:00:00', 3)],
        '/league-matches/2026/4.json': [match(20, 10, 96, '2026-09-05 17:00:00', 4)],
    });

    const { matches } = await new ScheduleRequest().getTeamSeasonSchedule(2026, [96]);

    assert.deepEqual(
        matches.map((m) => m.id),
        [20, 1],
    );
});

test('getTeamSeasonSchedule rejects when no competition has a schedule', async (t) => {
    mockFiles(t, {});

    await assert.rejects(new ScheduleRequest().getTeamSeasonSchedule(2027, [96]), {
        message: 'Request failed: 404 Not Found',
    });
});

test('getTeamSeasonSchedule rejects on any other error', async (t) => {
    mockFiles(t, {
        '/league-matches/2025/3.json': leagueFile,
        '/league-matches/2025/4.json': 500,
    });

    await assert.rejects(new ScheduleRequest().getTeamSeasonSchedule(2025, [96]), {
        message: 'Server error',
    });
});

test('getTeamSeasonSchedule passes the signal and calls onResponse for each file', async (t) => {
    const calls = [];
    t.mock.method(globalThis, 'fetch', async (url, init) => {
        calls.push(init.signal);
        return new Response(JSON.stringify({ matches: [] }));
    });
    const controller = new AbortController();
    const seen = [];

    await new ScheduleRequest().getTeamSeasonSchedule(2025, [96], {
        signal: controller.signal,
        onResponse: (response) => seen.push(response.status),
    });

    assert.equal(calls.length, 3);
    assert.ok(calls.every((signal) => signal === controller.signal));
    assert.deepEqual(seen, [200, 200, 200]);
});
