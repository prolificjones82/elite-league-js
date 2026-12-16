import { Client, type RequestOptions } from '../Client';
import { pathSegment } from '../Utils/pathSegment';
import { League } from '../Enums';
import { Standings } from '../Response';

export class StandingsRequest extends Client {
    async getStandings(
        league: League,
        year: string | number,
        options?: RequestOptions,
    ): Promise<Standings> {
        const path = `/table/${pathSegment('year', year)}/${pathSegment('league', league)}.json`;

        return this.makeRequest<Standings>('get', path, undefined, options);
    }
}
