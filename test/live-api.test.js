import assert from 'node:assert/strict';
import test from 'node:test';
import {
    GameInfoRequest,
    GameStatus,
    ScheduleRequest,
    StandingsRequest,
    StatsRequest,
} from '../dist/index.js';

const season = process.env.ELITE_LEAGUE_SEASON ?? String(new Date().getFullYear());
const league = 3;

test(
    'schedule and standings methods return data from the live API',
    { skip: process.env.ELITE_LEAGUE_LIVE_TEST !== '1' },
    async () => {
        const scheduleRequest = new ScheduleRequest(null);
        const standingsRequest = new StandingsRequest(null);

        const schedule = await scheduleRequest.getLeagueSchedule(league, season);
        assert.ok(Array.isArray(schedule.matches), 'league schedule should contain matches');
        assert.ok(schedule.matches.length > 0, 'league schedule should not be empty');

        const teamId = schedule.matches[0].home.id;
        const teamSchedule = await scheduleRequest.getTeamSchedule(league, season, teamId);
        assert.ok(Array.isArray(teamSchedule.matches), 'team schedule should contain matches');
        assert.ok(teamSchedule.matches.length > 0, 'team schedule should not be empty');
        assert.ok(
            teamSchedule.matches.every(
                (match) => match.home.id === teamId || match.guest.id === teamId,
            ),
            'team schedule should only contain matches involving the selected team',
        );

        const standings = await standingsRequest.getStandings(league, season);
        assert.ok(Array.isArray(standings), 'standings should contain groups');
        assert.ok(standings.length > 0, 'standings should not be empty');
        assert.ok(
            standings.every((group) => Array.isArray(group.clubs)),
            'each standings group should contain clubs',
        );
    },
);

test(
    'game info methods return data for a finished match from the live API',
    { skip: process.env.ELITE_LEAGUE_LIVE_TEST !== '1' },
    async () => {
        const schedule = await new ScheduleRequest(null).getLeagueSchedule(league, season);
        const match = schedule.matches.find((m) => m.status === GameStatus.AFTER_MATCH);
        assert.ok(match, `season ${season} should have a finished match`);

        const request = new GameInfoRequest(null);
        const teamId = match.home.id;

        const info = await request.getGameInfoAndRoster(match.id);
        assert.equal(info.gameInfo.teamInfo.home.id, teamId, 'game info should be for the match');
        assert.ok(
            Object.values(info.roster.home).some((player) => player.roster === '101'),
            'home roster should have a starting goalkeeper',
        );

        const events = await request.getGameEvents(match.id);
        for (const period of ['1', '2', '3', 'overtime', 'shootout']) {
            assert.ok(Array.isArray(events[period]), `events should have period ${period}`);
        }
        assert.ok(
            events['1'].every((event) => typeof event.type === 'string' && 'data' in event),
            'each event should have a type and data',
        );

        const players = await request.getPlayerStats(match.id, teamId);
        assert.ok(players.length > 0, 'player stats should not be empty');
        assert.ok(
            players.some((p) => p.position === 'GK' && p.statistics && 'saves' in p.statistics),
            'goalkeepers should have goalkeeper statistics',
        );
        assert.ok(
            players.some((p) => p.position !== 'GK' && p.statistics && 'goals' in p.statistics),
            'skaters should have skater statistics',
        );

        const goalies = await request.getGoalieStats(match.id);
        assert.ok(goalies.length > 0, 'goalie stats should not be empty');
        assert.ok(
            goalies.every((g) => typeof g.saves === 'number'),
            'each goalie has saves',
        );

        const teamStats = await request.getTeamStats(match.id, teamId);
        assert.equal(typeof teamStats.goals, 'number', 'team stats should include goals');
        assert.equal(
            teamStats.goals,
            match.results.score.final.score_home,
            'team stats goals should match the final score',
        );

        const shots = await request.getShots(match.id);
        assert.equal(shots.match.home_id, teamId, 'shots should be for the match');
        assert.equal(shots.match.status, GameStatus.AFTER_MATCH, 'status should be mapped');
        assert.ok(shots.match.shots.length > 0, 'shots should not be empty');
        assert.ok(
            shots.match.shots.every((s) => s.xG >= 0 && s.xG <= 1),
            'each shot should have an xG between 0 and 1',
        );
    },
);

test(
    'season stats methods return data from the live API',
    { skip: process.env.ELITE_LEAGUE_LIVE_TEST !== '1' },
    async () => {
        const schedule = await new ScheduleRequest(null).getLeagueSchedule(league, season);
        const teamId = schedule.matches[0].home.id;
        const request = new StatsRequest(null);

        const players = await request.getTeamPlayerStats(league, season, teamId);
        assert.ok(players.length > 0, 'team player stats should not be empty');
        assert.ok(
            players.every(
                (p) => p.statistics === null || (p.position === 'GK') === 'saves' in p.statistics,
            ),
            'goalkeepers, and only goalkeepers, should have goalkeeper statistics',
        );

        const scorers = await request.getTopScorers(league, season);
        assert.ok(scorers.length > 0, 'top scorers should not be empty');
        assert.ok(
            scorers.every((s, i) => i === 0 || scorers[i - 1].points >= s.points),
            'top scorers should be sorted by points',
        );

        const goalies = await request.getTopGoalies(league, season);
        assert.ok(goalies.length > 0, 'top goalies should not be empty');
        assert.ok(goalies.every((g) => typeof g.savesPercent === 'number'));
    },
);
