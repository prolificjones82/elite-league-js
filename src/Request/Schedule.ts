import { Client, type RequestOptions } from '../Client';
import { pathSegment } from '../Utils/pathSegment';
import { League } from '../Enums';
import { Schedule, ScheduleGame } from '../Response';
import { toGameStatus } from '../Utils/gameStatus';

/** One team ID or several, each a whole number or a string of digits. */
export type TeamIds = string | number | readonly (string | number)[];

export type ScheduleOptions = RequestOptions & {
    /** Only return matches where one of these teams plays, at home or away. */
    teamIds?: TeamIds;
};

/** The competitions a season can have, in the order their schedules are fetched. */
const SEASON_LEAGUES = [League.EIHL, League.CHALLENGE_CUP, League.PLAYOFFS];

/** Swap each match's API status key for its GameStatus display string. */
function mapGameStatuses(schedule: Schedule): Schedule {
    if (!Array.isArray(schedule?.matches)) return schedule;

    for (const match of schedule.matches) {
        match.status = toGameStatus(match.status);
    }

    return schedule;
}

/** Check team IDs and return them as numbers. Throws a `RangeError` naming `teamIds`. */
function teamIdSet(teamIds: TeamIds): Set<number> {
    const ids = Array.isArray(teamIds) ? teamIds : [teamIds];

    if (ids.length === 0) throw new RangeError('Invalid teamIds: []');

    return new Set(ids.map((id) => Number(pathSegment('teamIds', id))));
}

function playsIn(match: ScheduleGame, teams: Set<number>): boolean {
    return teams.has(Number(match.home?.id)) || teams.has(Number(match.guest?.id));
}

export class ScheduleRequest extends Client {
    /**
     * Every match of a competition's season, or with `options.teamIds` only those teams'
     * matches.
     */
    async getLeagueSchedule(
        league: League,
        year: number | string,
        options?: ScheduleOptions,
    ): Promise<Schedule> {
        const { teamIds, ...requestOptions } = options ?? {};
        const teams = teamIds === undefined ? null : teamIdSet(teamIds);
        const path = `/league-matches/${pathSegment('year', year)}/${pathSegment('league', league)}.json`;
        const schedule = mapGameStatuses(
            await this.makeRequest<Schedule>('get', path, undefined, requestOptions),
        );

        if (teams && Array.isArray(schedule?.matches)) {
            schedule.matches = schedule.matches.filter((match) => playsIn(match, teams));
        }

        return schedule;
    }

    /**
     * One team's matches in a competition's season. Reads the competition's file and keeps the
     * team's matches, as `getLeagueSchedule(league, year, { teamIds: [team] })` does: the API's
     * own team files can hold stale entries.
     */
    async getTeamSchedule(
        league: League,
        year: number | string,
        team: string | number,
        options?: RequestOptions,
    ): Promise<Schedule> {
        pathSegment('team', team);

        return this.getLeagueSchedule(league, year, { ...options, teamIds: [team] });
    }

    /**
     * The teams' matches in every competition of a season (league, Challenge Cup and playoffs),
     * sorted by start time. A competition with no schedule yet, such as the playoffs early in a
     * season, adds no matches; the request only rejects with a 404 when none has a schedule.
     * Each match's `league_id` says which competition it's in.
     */
    async getTeamSeasonSchedule(
        year: number | string,
        teamIds: TeamIds,
        options?: Omit<RequestOptions, 'ifNoneMatch'>,
    ): Promise<Schedule> {
        pathSegment('year', year);
        const teams = teamIdSet(teamIds);
        const { signal, onResponse } = options ?? {};

        const schedules = await Promise.all(
            SEASON_LEAGUES.map(async (league) => {
                let status = 0;

                try {
                    return await this.getLeagueSchedule(league, year, {
                        signal,
                        onResponse: (response) => {
                            status = response.status;
                            onResponse?.(response);
                        },
                    });
                } catch (error) {
                    if (status === 404) return error as Error;
                    throw error;
                }
            }),
        );

        const found = schedules.filter((schedule): schedule is Schedule => 'matches' in schedule);
        if (found.length === 0) throw schedules[0];

        const matches = found
            .flatMap((schedule) => schedule.matches ?? [])
            .filter((match) => playsIn(match, teams))
            .sort(
                (a, b) =>
                    String(a.start_date).localeCompare(String(b.start_date)) ||
                    Number(a.id) - Number(b.id),
            );

        return { matches };
    }
}
