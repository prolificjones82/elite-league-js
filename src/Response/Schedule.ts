import { GameStatus, League } from '../Enums/index.js';
import { Result } from './Game.js';
import { Team } from './Team.js';

export type Schedule = {
    matches: ScheduleGame[];
};

export type ScheduleGame = {
    id: number;
    /** Local date and time as sent by the API, e.g. "2025-09-17 19:30:00" (no time zone). */
    start_date: string;
    league_id: League;
    league: string;
    /** The season's start year as a string, e.g. "2025". */
    season: string;
    round?: string;
    group: string | null;
    home: Team;
    guest: Team;
    status: GameStatus;
    overtimeCount: number | null;
    results: Result;
    actual_time_name: string;
    actual_time_alias: string;
    last_event_time: number;
    arena: string;
};
