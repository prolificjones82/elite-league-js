import { GameStatus, League } from '../Enums/index.js';
import { Result } from './Game.js';
import { Team } from './Team.js';

export type Schedule = {
    matches: ScheduleGame[];
};

export type ScheduleGame = {
    id: number;
    start_date: Date;
    league_id: League;
    league: string;
    season: number;
    round?: string;
    group?: string;
    home: Team;
    guest: Team;
    status: GameStatus;
    overtimeCount?: number;
    results: Result;
    actual_time_name: string;
    actual_time_alias: string;
    last_event_time: number;
    arena: string;
};
