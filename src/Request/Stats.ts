import { Client, type RequestOptions } from '../Client';
import { pathSegment } from '../Utils/pathSegment';
import { League } from '../Enums';
import { GoalieStat, PlayerStat, TopScorer } from '../Response';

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

    /** The league's scorers for the season, sorted by points. */
    async getTopScorers(
        league: League,
        year: number | string,
        options?: RequestOptions,
    ): Promise<TopScorer[]> {
        const path = `/league-top-scorers/${pathSegment('year', year)}/${pathSegment('league', league)}.json`;

        return this.makeRequest<TopScorer[]>('get', path, undefined, options);
    }

    /** The league's goalkeepers for the season. */
    async getTopGoalies(
        league: League,
        year: number | string,
        options?: RequestOptions,
    ): Promise<GoalieStat[]> {
        const path = `/league-top-goalies/${pathSegment('year', year)}/${pathSegment('league', league)}.json`;

        return this.makeRequest<GoalieStat[]>('get', path, undefined, options);
    }
}
