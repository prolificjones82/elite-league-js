import { Client, type RequestOptions } from '../Client/index.js';
import { League } from '../Enums/index.js';
import { Standings } from '../Response/index.js';

export class StandingsRequest extends Client {
    async getStandings(
        league: League,
        year: string | number,
        options?: RequestOptions,
    ): Promise<Standings> {
        const path = `/table/${String(year)}/${String(league)}.json`;

        return this.makeRequest<Standings>('get', path, undefined, options);
    }
}
