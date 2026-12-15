import { Client, type RequestOptions } from '../Client/index.js';
import {
    GameEventList,
    GameInfoResponse,
    GoalieStat,
    PlayerStat,
    TeamStat,
} from '../Response/index.js';

export class GameInfoRequest extends Client {
    async getGameInfoAndRoster(
        gameId: string | number,
        options?: RequestOptions,
    ): Promise<GameInfoResponse> {
        const path = `/matches/${String(gameId)}/game-info.json`;

        return this.makeRequest<GameInfoResponse>('get', path, undefined, options);
    }

    async getGameEvents(gameId: string | number, options?: RequestOptions): Promise<GameEventList> {
        const path = `/matches/${String(gameId)}/period-events.json`;

        return this.makeRequest<GameEventList>('get', path, undefined, options);
    }

    async getPlayerStats(
        gameId: string | number,
        teamId: string | number,
        options?: RequestOptions,
    ): Promise<PlayerStat[]> {
        const path = `/matches/${String(gameId)}/team-stats/${String(teamId)}.json`;

        return this.makeRequest<PlayerStat[]>('get', path, undefined, options);
    }

    async getGoalieStats(gameId: string | number, options?: RequestOptions): Promise<GoalieStat[]> {
        const path = `/matches/${String(gameId)}/top-goalies.json`;

        return this.makeRequest<GoalieStat[]>('get', path, undefined, options);
    }

    async getTeamStats(
        gameId: string | number,
        teamId: string | number,
        options?: RequestOptions,
    ): Promise<TeamStat> {
        const path = `/match-detail/team-stats/${String(gameId)}/${String(teamId)}.json`;

        return this.makeRequest<TeamStat>('get', path, undefined, options);
    }
}
