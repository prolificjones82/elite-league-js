import { Client, type RequestOptions } from '../Client/index.js';
import { GameStatus, League } from '../Enums/index.js';
import { Schedule } from '../Response/index.js';

/**
 * The API sends status as an enum key (e.g. "AFTER_MATCH"). Swap it for the
 * GameStatus display string (e.g. "Result"). Unknown values are left as-is.
 */
function mapGameStatuses(schedule: Schedule): Schedule {
    if (!Array.isArray(schedule?.matches)) return schedule;

    for (const match of schedule.matches) {
        const key = match.status as string;

        if (Object.hasOwn(GameStatus, key)) {
            match.status = GameStatus[key as keyof typeof GameStatus];
        }
    }

    return schedule;
}

export class ScheduleRequest extends Client {
    async getLeagueSchedule(
        league: League,
        year: number | string,
        options?: RequestOptions,
    ): Promise<Schedule> {
        const path = `/league-matches/${String(year)}/${String(league)}.json`;

        return mapGameStatuses(await this.makeRequest<Schedule>('get', path, undefined, options));
    }

    async getTeamSchedule(
        league: League,
        year: number | string,
        team: string | number,
        options?: RequestOptions,
    ): Promise<Schedule> {
        const path = `/league-team-matches/${String(year)}/${String(league)}/${String(team)}.json`;

        return mapGameStatuses(await this.makeRequest<Schedule>('get', path, undefined, options));
    }
}
