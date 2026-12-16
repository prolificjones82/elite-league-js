import assert from 'node:assert/strict';
import test from 'node:test';
import { League, StandingsRequest, StatsRequest } from '../dist/index.js';

const baseUrl = 'https://s3-eu-west-1.amazonaws.com/eihl.hokejovyzapis.cz';

/** Mock fetch to answer every request with `body`, and record the URLs. */
function mockBody(t, body) {
    const urls = [];
    t.mock.method(globalThis, 'fetch', async (url) => {
        urls.push(url);
        return new Response(JSON.stringify(body));
    });

    return urls;
}

const standings = [
    {
        groupName: 'North',
        clubs: [
            { id: 96, position: 1, name: 'Glasgow Clan' },
            { id: 93, position: 2, name: 'Dundee Stars' },
        ],
    },
    {
        groupName: 'South',
        clubs: [
            { id: 97, position: 1, name: 'Guildford Flames' },
            { id: 92, position: 2, name: 'Cardiff Devils' },
        ],
    },
];

const scorers = [
    { playerId: 1, teamId: 96, points: 40 },
    { playerId: 2, teamId: 92, points: 35 },
    { playerId: 3, teamId: 96, points: 30 },
];

test('getStandings without teamIds returns the whole table', async (t) => {
    mockBody(t, standings);

    const table = await new StandingsRequest().getStandings(League.EIHL, 2025);

    assert.deepEqual(table, standings);
});

test('getStandings with teamIds keeps the groups and the chosen rows, with their positions', async (t) => {
    const urls = mockBody(t, standings);

    const table = await new StandingsRequest().getStandings(League.EIHL, 2025, {
        teamIds: [92, '93'],
    });

    assert.deepEqual(urls, [`${baseUrl}/table/2025/3.json`]);
    assert.deepEqual(
        table.map((group) => [group.groupName, group.clubs.map((c) => [c.id, c.position])]),
        [
            ['North', [[93, 2]]],
            ['South', [[92, 2]]],
        ],
    );
});

test('getTopScorers with teamIds keeps those teams’ scorers in order', async (t) => {
    const urls = mockBody(t, scorers);

    const result = await new StatsRequest().getTopScorers(League.EIHL, 2025, { teamIds: 96 });

    assert.deepEqual(urls, [`${baseUrl}/league-top-scorers/2025/3.json`]);
    assert.deepEqual(
        result.map((p) => p.playerId),
        [1, 3],
    );
});

test('getTopGoalies with teamIds keeps those teams’ goalkeepers', async (t) => {
    const urls = mockBody(t, scorers);

    const result = await new StatsRequest().getTopGoalies(League.EIHL, 2025, { teamIds: [92] });

    assert.deepEqual(urls, [`${baseUrl}/league-top-goalies/2025/3.json`]);
    assert.deepEqual(
        result.map((p) => p.playerId),
        [2],
    );
});

test('without teamIds the stats methods return every entry', async (t) => {
    mockBody(t, scorers);

    assert.equal((await new StatsRequest().getTopScorers(League.EIHL, 2025)).length, 3);
    assert.equal((await new StatsRequest().getTopGoalies(League.EIHL, 2025)).length, 3);
});

test('invalid teamIds reject with a RangeError before any request', async (t) => {
    const urls = mockBody(t, scorers);
    const calls = [
        (teamIds) => new StandingsRequest().getStandings(League.EIHL, 2025, { teamIds }),
        (teamIds) => new StatsRequest().getTopScorers(League.EIHL, 2025, { teamIds }),
        (teamIds) => new StatsRequest().getTopGoalies(League.EIHL, 2025, { teamIds }),
    ];

    for (const call of calls) {
        for (const teamIds of [[], ['../x'], [96, -1], 4.5]) {
            await assert.rejects(call(teamIds), RangeError);
        }
    }
    assert.deepEqual(urls, []);
});

test('teamIds is not sent to fetch', async (t) => {
    let init;
    t.mock.method(globalThis, 'fetch', async (url, options) => {
        init = options;
        return new Response(JSON.stringify(standings));
    });

    await new StandingsRequest().getStandings(League.EIHL, 2025, { teamIds: [96] });

    assert.equal('teamIds' in init, false);
});
