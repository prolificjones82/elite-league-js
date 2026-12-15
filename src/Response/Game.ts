import { EventType, PenaltyType } from '../Enums/index.js';
import { ApiDateTime } from './Dates.js';
import { Player } from './Player.js';
import { Team } from './Team.js';

export type Result = {
    extra_time: boolean;
    shooting: boolean;
    contumacy: boolean;
    score: GamePeriods;
};

export type GamePeriods = {
    final: GamePeriodScore;
    first_period: GamePeriodScore;
    second_period: GamePeriodScore;
    third_period: GamePeriodScore;
    overtime?: GamePeriodScore;
    shootout?: GamePeriodScore;
};

export type GamePeriodScore = {
    score_home: number;
    score_guest: number;
};

export type GameInfo = {
    actualTimeName: string;
    actualTimeAlias: string;
    stadium: string;
    numberOfViewers: number;
    referees: {
        headReferee1?: string;
        headReferee2?: string;
        lineReferee1?: string;
        lineReferee2?: string;
    };
    teamInfo: {
        home: Team;
        visitor: Team;
    };
    trainers: {
        homeHeadCoach?: string;
        visitorHeadCoach?: string;
    };
    teamBilance: {
        homeWin: number;
        visitorWin: number;
    };
    results: {
        extra_time: boolean;
        shooting: boolean;
        contumacy: boolean;
        score: GamePeriods;
    };
};

export type RosterPlayer = {
    playerId: number;
    matchPlayerId: number;
    name: string;
    surname: string;
    jersey: number;
    position: string;
    startingSix: boolean;
    /** Roster code, e.g. "101" for the starting goalkeeper. */
    roster: string;
};

/** A team's match roster, keyed by roster code ("101", "211", ...). */
export type GameRoster = Record<string, RosterPlayer>;

export type GameInfoResponse = {
    gameInfo: GameInfo;
    roster: {
        home: GameRoster;
        visitor: GameRoster;
    };
};

export interface GamePlayer extends Player {
    playerId: number;
    matchPlayerId: number;
    roster: string;
}

export type GameEventList = {
    '1': PeriodEvent[];
    '2': PeriodEvent[];
    '3': PeriodEvent[];
    overtime: PeriodEvent[];
    shootout: ShootoutEvent[];
    last_event_time: number;
};

export interface BaseEvent {
    time: number;
    type: EventType;
}

export interface GoalkeeperChangeEvent extends BaseEvent {
    data: {
        id: number;
        team: string;
        time: number;
        player: GamePlayer;
        outgoingGoalkeeper?: GamePlayer;
    };
}

export interface GoalEvent extends BaseEvent {
    data: {
        id: number;
        team: string;
        currentScore: string;
        /** UK local time, e.g. "2025-09-17 19:46:59". */
        realTime: ApiDateTime;
        scoreboardTime: number;
        balance: string;
        ea: boolean;
        en: boolean;
        shooting: boolean;
        technical: boolean;
        scorer: GamePlayer;
        assistants: GamePlayer[];
        attendants: {
            positive: GamePlayer[];
            negative: GamePlayer[];
        };
    };
}

export interface PenaltyEvent extends BaseEvent {
    data: {
        id: number;
        team: string;
        createTime: number;
        disciplinedPlayer: GamePlayer;
        replacedPlayer?: GamePlayer;
        fouledPlayer?: GamePlayer;
        from?: PenaltyTime;
        to?: PenaltyTime;
        duration: number;
        shooting: boolean;
        disciplined_functionary: boolean;
        disciplined_bm: boolean;
        codename: PenaltyType;
    };
}

export type PenaltyTime = {
    /** UK local time, e.g. "2025-09-17 19:46:59". */
    realTime: ApiDateTime;
    scoreboardTime: number;
};

export interface ShootoutEvent extends BaseEvent {
    data: {
        id: number;
        team: string;
        scorer: GamePlayer;
        goalkeeper: GamePlayer;
        order: number;
        scored: boolean;
        currentScore: string;
    };
}

export type PeriodEvent = GoalkeeperChangeEvent | GoalEvent | PenaltyEvent;
