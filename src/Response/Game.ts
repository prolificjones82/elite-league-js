import type { PenaltyType } from '../Enums/index.js';
import { ApiDateTime } from './Dates.js';
import { PlayerPosition } from './Player.js';
import { Team } from './Team.js';

/**
 * Where a game is up to: `0` before the game, `1`/`2`/`3` a period, `10`/`20`/`30` an
 * intermission, `P` overtime, `N` shootout, `K` ended, `KP` ended after overtime, `KN` ended after
 * shootout, `NE` unfinished. Other values can arrive.
 */
export type GameTimeAlias =
    | '0'
    | '1'
    | '10'
    | '2'
    | '20'
    | '3'
    | '30'
    | 'P'
    | 'N'
    | 'K'
    | 'KP'
    | 'KN'
    | 'NE'
    | (string & {});

/**
 * The strength a goal was scored at: `EQ` even, `PP1`/`PP2` power play, `SH1`/`SH2` short-handed,
 * `PS` penalty shot, `GWS` game-winning shootout goal. Other values can arrive.
 */
export type GoalBalance = 'EQ' | 'PP1' | 'PP2' | 'SH1' | 'SH2' | 'PS' | 'GWS' | (string & {});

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
    actualTimeAlias: GameTimeAlias;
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
    position: PlayerPosition;
    startingSix: boolean;
    /**
     * Roster code: position group (1 goalkeeper, 2 defence, 3 forward), line, then place in the
     * line. `101` is the starting goalkeeper and `102` the backup. The group doesn't always match
     * `position`.
     */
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

export type EventTeam = 'home' | 'visitor';

/** A player as named in a match event. */
export type EventPlayer = {
    playerId: number;
    matchPlayerId: number;
    jersey: number;
    name: string;
    surname: string;
};

export type GameEventList = {
    '1': PeriodEvent[];
    '2': PeriodEvent[];
    '3': PeriodEvent[];
    overtime: PeriodEvent[];
    /** Shootout attempts, plus the goal and any penalty recorded with them. */
    shootout: (ShootoutEvent | GoalEvent | PenaltyEvent)[];
    last_event_time: number;
};

/** An event during play. Check `type` to tell which `data` it has. */
export type PeriodEvent =
    | GoalEvent
    | PenaltyEvent
    | GoalkeeperChangeEvent
    | TimeoutEvent
    | VideoReviewEvent
    | PenaltyShotEvent;

export type GoalEvent = {
    /** Seconds into the game. */
    time: number;
    type: 'goal';
    data: {
        id: number;
        team: EventTeam;
        currentScore: string;
        /** UK local time, e.g. "2025-09-17 19:46:59". */
        realTime: ApiDateTime;
        scoreboardTime: number;
        balance: GoalBalance;
        ea: boolean;
        en: boolean;
        shooting: boolean;
        technical: boolean;
        scorer: EventPlayer;
        assistants: EventPlayer[];
        attendants: {
            positive: EventPlayer[];
            negative: EventPlayer[];
        };
    };
};

export type PenaltyEvent = {
    /** Seconds into the game. */
    time: number;
    type: 'penalty';
    data: {
        id: number;
        team: EventTeam;
        createTime: number;
        /** `null` for a bench penalty. */
        disciplinedPlayer: EventPlayer | null;
        replacedPlayer: EventPlayer | null;
        fouledPlayer: EventPlayer | null;
        time: {
            from: PenaltyTime;
            to: PenaltyTime;
        };
        /** Seconds. */
        duration: number;
        shooting: boolean;
        disciplined_functionary: boolean;
        disciplined_bm: boolean;
        /**
         * The penalty code, e.g. "SLASH". Codes not in `PenaltyType` can still arrive, so check
         * `codename in PenaltyType` before looking up its name.
         */
        codename: keyof typeof PenaltyType | (string & {});
    };
};

export type PenaltyTime = {
    /** UK local time, e.g. "2025-09-17 19:46:59". Sometimes empty in `to`. */
    realTime: ApiDateTime | '';
    scoreboardTime: number;
};

export type GoalkeeperChangeEvent = {
    /** Seconds into the game. */
    time: number;
    type: 'goalkeeperChange';
    data: {
        id: number;
        team: EventTeam;
        time: number;
        /** The goalkeeper coming on, or `null` when the net is left empty. */
        player: EventPlayer | null;
        /** The goalkeeper going off, or `null` when the net was empty (as at the start of the game). */
        outgoingGoalkeeper: EventPlayer | null;
    };
};

export type TimeoutEvent = {
    /** Seconds into the game. */
    time: number;
    type: 'timeout';
    data: {
        id: number;
        team: EventTeam;
    };
};

export type VideoReviewEvent = {
    /** Seconds into the game. */
    time: number;
    type: 'videoReview';
    data: {
        id: number;
        team: EventTeam;
        teamId: number;
        teamShortcut: string;
        /** UK local time, e.g. "2025-09-17 19:46:59". */
        realTime: ApiDateTime;
        scoreboardTime: number;
        /** Who asked for the review, e.g. "Initiated by referees". */
        goalReview: string;
        /** "Goal" or "No goal". */
        onIceDecision: string;
        reasonForReview: string;
        /** "Goal" or "No goal". */
        decisionAfterReview: string;
    };
};

/** A penalty shot awarded during play (the API's `penaltyShootout`), not the game's shootout. */
export type PenaltyShotEvent = {
    /** Seconds into the game. */
    time: number;
    type: 'penaltyShootout';
    data: {
        id: number;
        team: EventTeam;
        shooter: EventPlayer;
        goalkeeper: EventPlayer;
        disciplinedPlayer: EventPlayer;
        /** Missing on some penalty shots. */
        isGoal?: boolean;
    };
};

/** One attempt in the shootout. Unlike other events, it has no `time`. */
export type ShootoutEvent = {
    type: 'shootout';
    data: {
        id: number;
        team: EventTeam;
        scorer: EventPlayer;
        goalkeeper: EventPlayer;
        order: number;
        scored: boolean;
        currentScore: string;
    };
};
