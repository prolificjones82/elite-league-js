import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));

test('built package imports in plain Node without a custom loader', () => {
    const output = execFileSync(
        process.execPath,
        [
            '--input-type=module',
            '-e',
            "const m = await import('@prolificjones82/elite-league-js'); console.log(Object.keys(m).sort().join(','));",
        ],
        { cwd: root, encoding: 'utf8' },
    );

    assert.equal(
        output.trim(),
        'EventType,GameInfoRequest,GameStatus,League,NotModifiedError,PenaltyType,ScheduleRequest,StandingsRequest,StatsRequest,toDate',
    );
});

test('built package loads with require() from CommonJS', () => {
    const result = spawnSync(
        process.execPath,
        [
            '--input-type=commonjs',
            '-e',
            "const m = require('@prolificjones82/elite-league-js'); console.log(Object.keys(m).sort().join(','), m.League.EIHL);",
        ],
        { cwd: root, encoding: 'utf8' },
    );

    assert.equal(result.stderr, '', 'no error or warning');
    assert.equal(
        result.stdout.trim(),
        'EventType,GameInfoRequest,GameStatus,League,NotModifiedError,PenaltyType,ScheduleRequest,StandingsRequest,StatsRequest,toDate 3',
    );
});

test('League enum is exported with the API league IDs', async () => {
    const { League } = await import('@prolificjones82/elite-league-js');

    assert.equal(League.EIHL, 3);
    assert.equal(League.CHALLENGE_CUP, 4);
    assert.equal(League.PLAYOFFS, 5);
});

test('EventType is keyed by the event types the API sends', async () => {
    const { EventType } = await import('@prolificjones82/elite-league-js');

    assert.deepEqual(Object.keys(EventType), [
        'goal',
        'penalty',
        'goalkeeperChange',
        'timeout',
        'videoReview',
        'penaltyShootout',
        'shootout',
    ]);
    assert.equal(EventType['goal'], 'Goal');
    assert.equal(EventType['penaltyShootout'], 'Penalty Shot');
});

test('PenaltyType is keyed by the penalty codes the API sends', async () => {
    const { PenaltyType } = await import('@prolificjones82/elite-league-js');

    // Codes seen in 60 matches of the 2025 season
    const codes = [
        'ABUSE',
        'BOARD',
        'CHE-H',
        'CROSS',
        'DELAY-CHA',
        'DELAY-EQ',
        'DELAY-FO',
        'DELAY-FR',
        'DELAY-LUP',
        'DELAY-THR',
        'DG-SHO',
        'DIVE',
        'ELBOW',
        'FIGHT',
        'FIGHT-AGR',
        'FIGHT-INST',
        'FIGHT-JER',
        'FIGHT-SEC',
        'GK-INT',
        'HI-ST',
        'HO-ST',
        'HOLD',
        'HOOK',
        'INTRF',
        'KNEE',
        'PS-INT',
        'ROUGH',
        'SLASH',
        'TOO-M',
        'TRIP',
        'UNSP',
    ];

    assert.deepEqual(Object.keys(PenaltyType).sort(), codes.sort());
    assert.equal(PenaltyType['SLASH'], 'Slashing');
    assert.equal(PenaltyType['HI-ST'], 'High Sticking');
});
