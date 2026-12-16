#!/usr/bin/env node
/**
 * Choose your team and save its API ID to `.env` as ELITE_LEAGUE_DEFAULT_TEAM_ID.
 *
 *   npx set-elite-league-team
 *
 * Lists the teams in the current EIHL season (or last season's, before the new one has
 * standings), asks for a number, and writes the team's ID to the `.env` file in the folder it's
 * run from, creating the file if needed.
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { createInterface } from 'node:readline';
import { currentSeason, setEnvValue, teamsFromStandings } from '../dist/Cli/teamSetup.js';
import { League, StandingsRequest } from '../dist/index.js';

const ENV_KEY = 'ELITE_LEAGUE_DEFAULT_TEAM_ID';

async function seasonStandings() {
    const request = new StandingsRequest();
    const season = currentSeason(new Date());

    for (const year of [season, season - 1]) {
        try {
            return { season: year, standings: await request.getStandings(League.EIHL, year) };
        } catch (error) {
            if (!(error instanceof Error) || !error.message.includes('404')) throw error;
        }
    }

    throw new Error(`No EIHL standings for ${season} or ${season - 1}.`);
}

async function main() {
    const { season, standings } = await seasonStandings();
    const teams = teamsFromStandings(standings);

    if (teams.length === 0) throw new Error(`The ${season} EIHL standings list no teams.`);

    console.log(`EIHL teams, ${season}–${String(season + 1).slice(-2)} season:\n`);
    const width = String(teams.length).length;
    teams.forEach((team, index) => {
        console.log(`  ${String(index + 1).padStart(width)}) ${team.name}`);
    });

    // Read answers line by line so none are lost when input is piped
    const rl = createInterface({ input: process.stdin });
    const lines = rl[Symbol.asyncIterator]();
    let team;

    try {
        while (!team) {
            process.stdout.write(`\nYour team (1-${teams.length}, or q to cancel): `);
            const { value, done } = await lines.next();
            const answer = done ? 'q' : String(value).trim().toLowerCase();

            if (answer === 'q' || answer === '') {
                console.log('\nCancelled. .env is unchanged.');
                return;
            }

            const choice = /^\d+$/.test(answer) ? Number(answer) : NaN;
            if (choice >= 1 && choice <= teams.length) team = teams[choice - 1];
            else console.log(`Enter a number from 1 to ${teams.length}.`);
        }
    } finally {
        rl.close();
    }

    const file = join(process.cwd(), '.env');
    const before = existsSync(file) ? readFileSync(file, 'utf8') : '';
    writeFileSync(file, setEnvValue(before, ENV_KEY, String(team.id)));

    console.log(`\n${team.name} is team ${team.id}. Saved ${ENV_KEY}=${team.id} to ${file}`);
}

main().catch((error) => {
    console.error(`\n${error instanceof Error ? error.message : String(error)}`);
    process.exit(1);
});
