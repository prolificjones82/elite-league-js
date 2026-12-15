import { GameStatus } from '../Enums';

/**
 * The API sends a status as an enum key (e.g. "AFTER_MATCH"). Swap it for the GameStatus
 * display string (e.g. "Result"). Unknown values are left as they are.
 */
export function toGameStatus(status: string): GameStatus {
    if (Object.hasOwn(GameStatus, status)) {
        return GameStatus[status as keyof typeof GameStatus];
    }

    return status as GameStatus;
}
