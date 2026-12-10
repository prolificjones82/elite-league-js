import { Client } from '../Client/index.js';
import { League } from '../Enums/index.js';
import { Standings } from '../Response/index.js';

export class StandingsRequest extends Client {
    async getStandings(league: League, year: string | number): Promise<Standings> {
        const path = `/table/${String(year)}/${String(league)}.json`;

        return this.makeRequest<Standings>('get', path);
    }
}
