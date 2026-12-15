import { GameStatus } from '../Enums';
import { ApiDate } from './Dates';

/** A value for each team. */
export type HomeVisitor<T> = {
    home: T;
    visitor: T;
};

/** A shot's result: `1` saved, `2` missed, `3` blocked, `4` goal. Other values can arrive. */
export type ShotResult = 1 | 2 | 3 | 4 | (number & {});

/** How dangerous a shot was: `LD` low, `MD` medium, `HD` high. Other values can arrive. */
export type ShotDanger = 'LD' | 'MD' | 'HD' | (string & {});

/** Where a faceoff was taken. Other values can arrive. */
export type FaceoffSpot =
    | 'BULY_CENTRAL'
    | 'BULY_HOME_DEFENSE_LEFT'
    | 'BULY_HOME_DEFENSE_RIGHT'
    | 'BULY_HOME_BLUE_LEFT'
    | 'BULY_HOME_BLUE_RIGHT'
    | 'BULY_AWAY_DEFENSE_LEFT'
    | 'BULY_AWAY_DEFENSE_RIGHT'
    | 'BULY_AWAY_BLUE_LEFT'
    | 'BULY_AWAY_BLUE_RIGHT'
    | (string & {});

export type Shot = {
    id: number;
    player_id: number;
    jersey: number;
    first_name: string;
    last_name: string;
    team_id: number;
    /** The shot's result. The API spells the key this way. */
    match_shot_resutl_id: ShotResult;
    /** Seconds into the game. */
    time: number;
    coordinate_x: number;
    coordinate_y: number;
    /**
     * Central European time (Europe/Prague), an hour ahead of UK time, unlike the API's other
     * times. Use `toDate(real_date, { timeZone: 'Europe/Prague' })`.
     */
    real_date: string;
    /** Expected goals: the chance this shot becomes a goal, from 0 to 1. */
    xG: number;
    xG_type: ShotDanger;
};

/** A point in a team's running expected goals. */
export type XGPoint = {
    /** Seconds into the game. */
    time: number;
    /** The team's expected goals so far. */
    value: number;
};

/** A goal and the expected goals of the shot that scored it. */
export type XGGoal = {
    /** Seconds into the game. */
    time: number;
    xG: number;
};

export type ShotsMatch = {
    id: string;
    date: ApiDate;
    home_id: number;
    home_name: string;
    home_shortcut: string;
    visitor_id: number;
    visitor_name: string;
    visitor_shortcut: string;
    /** A display-friendly `GameStatus`, mapped from the API's key as in the schedule. */
    status: GameStatus;
    shots: Shot[];
    /** Faceoffs won by each team at each spot. */
    faceoffs_count: Record<FaceoffSpot, HomeVisitor<number>>;
    /** The percentage of faceoffs each team won at each spot. */
    faceoffs_percent: Record<FaceoffSpot, HomeVisitor<number>>;
    /** The percentage of faceoffs each team won in each regulation period. */
    faceoffs: HomeVisitor<number[]>;
    deserve2win: {
        /** The final score, e.g. "3:2". */
        score: string;
        /** The percentage chance the home team deserved to win. */
        homeD2W: number;
        /** The percentage chance the visiting team deserved to win. */
        awayD2W: number;
        homeExGoals: number;
        visitorExGoals: number;
        /** The home team's top players by expected goals. */
        homeStats: { playerName: string; value: number }[];
        /** The visiting team's top players by expected goals. */
        visitorStats: { playerName: string; value: number }[];
    };
    xGStory: {
        /** Expected goals in each period: `'1'`, `'2'` and `'3'`, and `'4'` for overtime. */
        xGPeriod: Record<string, HomeVisitor<number>>;
        xGDataHome: XGPoint[];
        xGDataVisitor: XGPoint[];
        goalsHome: XGGoal[];
        goalsVisitor: XGGoal[];
        /** The home team's expected chance of winning, from 0 to 1. */
        xWHome: number;
        /** The visiting team's expected chance of winning, from 0 to 1. */
        xWVisitor: number;
    };
};

export type ShotsResponse = {
    match: ShotsMatch;
};
