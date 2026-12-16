import { Client } from '../Client';
import { pathSegment } from '../Utils/pathSegment';
import { splitTeamOptions, type TeamOptions } from '../Utils/teamIds';
import { League } from '../Enums';
import { Standings } from '../Response';

export class StandingsRequest extends Client {
    /**
     * The league table. With `options.teamIds`, each group keeps only those teams' rows, which
     * keep their real `position`.
     */
    async getStandings(
        league: League,
        year: string | number,
        options?: TeamOptions,
    ): Promise<Standings> {
        const { teams, requestOptions } = splitTeamOptions(options);
        const path = `/table/${pathSegment('year', year)}/${pathSegment('league', league)}.json`;
        const standings = await this.makeRequest<Standings>('get', path, undefined, requestOptions);

        if (teams && Array.isArray(standings)) {
            for (const group of standings) {
                if (Array.isArray(group?.clubs)) {
                    group.clubs = group.clubs.filter((club) => teams.has(Number(club.id)));
                }
            }
        }

        return standings;
    }
}
