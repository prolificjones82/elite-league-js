import { Client, type RequestOptions } from '../Client';
import { pathSegment } from '../Utils/pathSegment';
import { League } from '../Enums';
import { Schedule } from '../Response';
import { toGameStatus } from '../Utils/gameStatus';

/** Swap each match's API status key for its GameStatus display string. */
function mapGameStatuses(schedule: Schedule): Schedule {
    if (!Array.isArray(schedule?.matches)) return schedule;

    for (const match of schedule.matches) {
        match.status = toGameStatus(match.status);
    }

    return schedule;
}

export class ScheduleRequest extends Client {
    async getLeagueSchedule(
        league: League,
        year: number | string,
        options?: RequestOptions,
    ): Promise<Schedule> {
        const path = `/league-matches/${pathSegment('year', year)}/${pathSegment('league', league)}.json`;

        return mapGameStatuses(await this.makeRequest<Schedule>('get', path, undefined, options));
    }

    async getTeamSchedule(
        league: League,
        year: number | string,
        team: string | number,
        options?: RequestOptions,
    ): Promise<Schedule> {
        const path = `/league-team-matches/${pathSegment('year', year)}/${pathSegment('league', league)}/${pathSegment('team', team)}.json`;

        return mapGameStatuses(await this.makeRequest<Schedule>('get', path, undefined, options));
    }
}
