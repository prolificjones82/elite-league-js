import { Client, type RequestOptions } from '../Client';
import { pathSegment } from '../Utils/pathSegment';
import {
    GameEventList,
    GameInfoResponse,
    GoalieStat,
    PlayerStat,
    ShotsResponse,
    TeamStat,
} from '../Response';
import { toGameStatus } from '../Utils/gameStatus';

export class GameInfoRequest extends Client {
    async getGameInfoAndRoster(
        gameId: string | number,
        options?: RequestOptions,
    ): Promise<GameInfoResponse> {
        const path = `/matches/${pathSegment('gameId', gameId)}/game-info.json`;

        return this.makeRequest<GameInfoResponse>('get', path, undefined, options);
    }

    async getGameEvents(gameId: string | number, options?: RequestOptions): Promise<GameEventList> {
        const path = `/matches/${pathSegment('gameId', gameId)}/period-events.json`;

        return this.makeRequest<GameEventList>('get', path, undefined, options);
    }

    async getPlayerStats(
        gameId: string | number,
        teamId: string | number,
        options?: RequestOptions,
    ): Promise<PlayerStat[]> {
        const path = `/matches/${pathSegment('gameId', gameId)}/team-stats/${pathSegment('teamId', teamId)}.json`;

        return this.makeRequest<PlayerStat[]>('get', path, undefined, options);
    }

    async getGoalieStats(gameId: string | number, options?: RequestOptions): Promise<GoalieStat[]> {
        const path = `/matches/${pathSegment('gameId', gameId)}/top-goalies.json`;

        return this.makeRequest<GoalieStat[]>('get', path, undefined, options);
    }

    async getTeamStats(
        gameId: string | number,
        teamId: string | number,
        options?: RequestOptions,
    ): Promise<TeamStat> {
        const path = `/match-detail/team-stats/${pathSegment('gameId', gameId)}/${pathSegment('teamId', teamId)}.json`;

        return this.makeRequest<TeamStat>('get', path, undefined, options);
    }

    /** Every shot in the match with its location and expected goals, plus faceoff and xG summaries. */
    async getShots(gameId: string | number, options?: RequestOptions): Promise<ShotsResponse> {
        const path = `/visualization/shots/${pathSegment('gameId', gameId)}.json`;
        const shots = await this.makeRequest<ShotsResponse>('get', path, undefined, options);

        if (shots?.match) shots.match.status = toGameStatus(shots.match.status);

        return shots;
    }
}
