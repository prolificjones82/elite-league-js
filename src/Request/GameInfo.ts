import { Client } from '../Client/index.js';
import {
    GameEventList,
    GameInfoResponse,
    GoalieStatList,
    PlayerStat,
    TeamStat,
} from '../Response/index.js';

export class GameInfoRequest extends Client {
    async getGameInfoAndRoster(gameId: string | number): Promise<GameInfoResponse> {
        const path = `/matches/${String(gameId)}/game-info.json`;

        return this.makeRequest<GameInfoResponse>('get', path);
    }

    async getGameEvents(gameId: string | number): Promise<GameEventList> {
        const path = `/matches/${String(gameId)}/period-events.json`;

        return this.makeRequest<GameEventList>('get', path);
    }

    async getPlayerStats(gameId: string | number, teamId: string | number): Promise<PlayerStat[]> {
        const path = `/matches/${String(gameId)}/team-stats/${String(teamId)}.json`;

        return this.makeRequest<PlayerStat[]>('get', path);
    }

    async getGoalieStats(gameId: string | number): Promise<GoalieStatList> {
        const path = `/matches/${String(gameId)}/top-goalies.json`;

        return this.makeRequest<GoalieStatList>('get', path);
    }

    async getTeamStats(gameId: string | number, teamId: string | number): Promise<TeamStat> {
        const path = `/match-detail/team-stats/${String(gameId)}/${String(teamId)}.json`;

        return this.makeRequest<TeamStat>('get', path);
    }
}
