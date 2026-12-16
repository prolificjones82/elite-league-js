import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { currentSeason, setEnvValue, teamsFromStandings } from '../dist/Cli/teamSetup.js';

const bin = fileURLToPath(new URL('../bin/set-elite-league-team.js', import.meta.url));

const standings = [
    {
        groupName: '',
        complete: false,
        clubs: [
            { id: 96, name: 'Glasgow Clan' },
            { id: 91, name: 'Belfast Giants' },
            { id: 92, name: 'Cardiff Devils' },
        ],
    },
];

test('teamsFromStandings lists each team once, sorted by name', () => {
    const twoGroups = [...standings, { clubs: [{ id: 91, name: 'Belfast Giants' }] }];

    assert.deepEqual(teamsFromStandings(twoGroups), [
        { id: 91, name: 'Belfast Giants' },
        { id: 92, name: 'Cardiff Devils' },
        { id: 96, name: 'Glasgow Clan' },
    ]);
});

test('setEnvValue replaces an existing value and keeps the other lines', () => {
    const env = 'A=1\nELITE_LEAGUE_DEFAULT_TEAM_ID=91\nB=2\n';

    assert.equal(
        setEnvValue(env, 'ELITE_LEAGUE_DEFAULT_TEAM_ID', '96'),
        'A=1\nELITE_LEAGUE_DEFAULT_TEAM_ID=96\nB=2\n',
    );
});

test('setEnvValue adds the value when it is missing', () => {
    assert.equal(setEnvValue('A=1\n', 'KEY', '96'), 'A=1\nKEY=96\n');
    assert.equal(setEnvValue('A=1', 'KEY', '96'), 'A=1\nKEY=96\n');
    assert.equal(setEnvValue('', 'KEY', '96'), 'KEY=96\n');
});

test('setEnvValue handles spaces, export and Windows line endings', () => {
    assert.equal(setEnvValue('KEY = 91\n', 'KEY', '96'), 'KEY=96\n');
    assert.equal(setEnvValue('export KEY=91\n', 'KEY', '96'), 'export KEY=96\n');
    assert.equal(setEnvValue('A=1\r\nKEY=91\r\n', 'KEY', '96'), 'A=1\r\nKEY=96\r\n');
    // A key that only starts the same is a different key
    assert.equal(setEnvValue('KEY_OLD=1\n', 'KEY', '96'), 'KEY_OLD=1\nKEY=96\n');
});

test('currentSeason is the year a season starts', () => {
    assert.equal(currentSeason(new Date('2026-12-16T12:00:00Z')), 2026);
    assert.equal(currentSeason(new Date('2027-03-01T12:00:00Z')), 2026);
    assert.equal(currentSeason(new Date('2026-08-01T12:00:00Z')), 2026);
    assert.equal(currentSeason(new Date('2026-07-31T12:00:00Z')), 2025);
});

/** Run the command in a temporary folder, with fetch answering from `files` (path to JSON). */
function runCommand(input, files, env) {
    const dir = mkdtempSync(join(tmpdir(), 'set-team-'));
    const mock = join(dir, 'mock-fetch.mjs');
    writeFileSync(
        mock,
        `const files = ${JSON.stringify(files)};
globalThis.fetch = async (url) => {
    const path = new URL(url).pathname.split('/').slice(2).join('/');
    if (!(path in files)) return new Response('<Error/>', { status: 404, statusText: 'Not Found' });
    return new Response(JSON.stringify(files[path]));
};`,
    );
    if (env !== undefined) writeFileSync(join(dir, '.env'), env);

    const result = spawnSync(process.execPath, ['--import', mock, bin], {
        cwd: dir,
        input,
        encoding: 'utf8',
    });
    let written = null;
    try {
        written = readFileSync(join(dir, '.env'), 'utf8');
    } catch {}
    rmSync(dir, { recursive: true, force: true });

    return { ...result, written };
}

const season = currentSeason(new Date());

test('the command lists the teams and writes the chosen team ID to .env', () => {
    const result = runCommand('3\n', { [`table/${season}/3.json`]: standings }, 'OTHER=1\n');

    assert.equal(result.status, 0, result.stderr);
    assert.match(result.stdout, /1\) Belfast Giants\n\s*2\) Cardiff Devils\n\s*3\) Glasgow Clan/);
    assert.match(result.stdout, /ELITE_LEAGUE_DEFAULT_TEAM_ID=96/);
    assert.equal(result.written, 'OTHER=1\nELITE_LEAGUE_DEFAULT_TEAM_ID=96\n');
});

test('the command creates .env when there is none', () => {
    const result = runCommand('1\n', { [`table/${season}/3.json`]: standings });

    assert.equal(result.status, 0, result.stderr);
    assert.equal(result.written, 'ELITE_LEAGUE_DEFAULT_TEAM_ID=91\n');
});

test('the command falls back to last season when this season has no standings', () => {
    const result = runCommand('2\n', { [`table/${season - 1}/3.json`]: standings });

    assert.equal(result.status, 0, result.stderr);
    assert.equal(result.written, 'ELITE_LEAGUE_DEFAULT_TEAM_ID=92\n');
});

test('the command asks again after an invalid choice', () => {
    const result = runCommand('0\nfour\n9\n2\n', { [`table/${season}/3.json`]: standings });

    assert.equal(result.status, 0, result.stderr);
    assert.equal((result.stdout.match(/Enter a number from 1 to 3/g) ?? []).length, 3);
    assert.equal(result.written, 'ELITE_LEAGUE_DEFAULT_TEAM_ID=92\n');
});

test('the command leaves .env alone when cancelled', () => {
    const result = runCommand('q\n', { [`table/${season}/3.json`]: standings }, 'OTHER=1\n');

    assert.equal(result.status, 0, result.stderr);
    assert.match(result.stdout, /Cancelled/);
    assert.equal(result.written, 'OTHER=1\n');
});
