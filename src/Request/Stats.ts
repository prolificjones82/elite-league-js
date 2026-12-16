import { Client, type RequestOptions } from '../Client';
import { pathSegment } from '../Utils/pathSegment';
import { splitTeamOptions, type TeamOptions } from '../Utils/teamIds';
import { League } from '../Enums';
import { GoalieStat, PlayerStat, TopScorer } from '../Response';

/** Keep the entries of the chosen teams, or every entry when `teams` is `null`. */
function keepTeams<T extends { teamId: number }>(list: T[], teams: Set<number> | null): T[] {
    if (!teams || !Array.isArray(list)) return list;

    return list.filter((entry) => teams.has(Number(entry.teamId)));
}

export class StatsRequest extends Client {
    /** A team's players with their statistics for the season. */
    async getTeamPlayerStats(
        league: League,
        year: number | string,
        team: string | number,
        options?: RequestOptions,
    ): Promise<PlayerStat[]> {
        const path = `/league-team-stats/${pathSegment('year', year)}/${pathSegment('league', league)}/${pathSegment('team', team)}.json`;

        return this.makeRequest<PlayerStat[]>('get', path, undefined, options);
    }

    /** The league's scorers for the season, sorted by points. With `options.teamIds`, only those teams' players. */
    async getTopScorers(
        league: League,
        year: number | string,
        options?: TeamOptions,
    ): Promise<TopScorer[]> {
        const { teams, requestOptions } = splitTeamOptions(options);
        const path = `/league-top-scorers/${pathSegment('year', year)}/${pathSegment('league', league)}.json`;

        return keepTeams(
            await this.makeRequest<TopScorer[]>('get', path, undefined, requestOptions),
            teams,
        );
    }

    /** The league's goalkeepers for the season. With `options.teamIds`, only those teams' players. */
    async getTopGoalies(
        league: League,
        year: number | string,
        options?: TeamOptions,
    ): Promise<GoalieStat[]> {
        const { teams, requestOptions } = splitTeamOptions(options);
        const path = `/league-top-goalies/${pathSegment('year', year)}/${pathSegment('league', league)}.json`;

        return keepTeams(
            await this.makeRequest<GoalieStat[]>('get', path, undefined, requestOptions),
            teams,
        );
    }
}
