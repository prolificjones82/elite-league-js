import { GameStatus, League } from '../Enums';
import { ApiDateTime } from './Dates';
import { GameTimeAlias, Result } from './Game';
import { Team } from './Team';

export type Schedule = {
    matches: ScheduleGame[];
};

export type ScheduleGame = {
    id: number;
    /** UK local date and time, e.g. "2025-09-17 19:30:00". Use `toDate()` to get a `Date`. */
    start_date: ApiDateTime;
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
    actual_time_alias: GameTimeAlias;
    last_event_time: number;
    arena: string;
};
