import { ApiDate } from './Dates.js';

export interface Player {
    name: string;
    surname: string;
    jersey: number;
    position: string;
}

/** The player fields shared by skaters and goalkeepers in a match's player stats. */
export type PlayerDetails = {
    id: number;
    name: string;
    firstname: string;
    surname: string;
    birthdate: ApiDate;
    active: boolean;
    stick: string;
    weight: number;
    height: number;
    jersey: number;
    birthCountry: string;
    nationality: string;
    nationalityShort: string;
};

export type SkaterStatistics = {
    teamShortcut: string;
    games: number;
    goals: PlayerStatPoint;
    assists: PlayerStatPoint;
    points: PlayerStatPoint;
    penaltyMinutes: number;
    positive: number;
    negative: number;
    pointsPerGame: number;
    shotEfficiency: number;
    penaltyMinutesPerGame: number;
    ppGoals: number;
    shGoals: number;
    gwGoals: number;
    shotsAttempts: number;
    shotsOnGoal: PlayerStatPoint;
    shotsMissed: number;
    shotsBlocked: number;
    blockedShotsByPlayer: number;
    faceoffsWin: number;
    faceoffsLosses: number;
    faceoffsCount: number;
    timeonice: number;
    timeoniceEQ: number;
    timeonicePP: number;
    timeoniceSH: number;
    hits: number;
};

export type GoalkeeperStatistics = {
    teamId: number;
    matches: number;
    wonMatches: number;
    lostMatches: number;
    saves: number;
    goalsAgainst: number;
    savesPercent: number;
    average: number;
    zeros: number;
    timeOnIce: number;
    secondsPerGame: number;
    minutesInPlay: number;
    visibleGames: boolean;
    visibleShutouts: boolean;
    visibleWins: boolean;
    starsGames: number;
    starsShutouts: number;
    starsWins: number;
    milestoneGames: number;
    milestoneShutouts: number;
    milestoneWins: number;
};

export type SkaterStat = PlayerDetails & {
    /** Centre, defence, forward. The docs also list FO (forward). */
    position: 'CE' | 'DE' | 'FW' | 'FO';
    statistics: SkaterStatistics;
};

export type GoalkeeperStat = PlayerDetails & {
    position: 'GK';
    statistics: GoalkeeperStatistics;
};

/** A player in a match's player stats. Check `position === 'GK'` to tell which `statistics` it has. */
export type PlayerStat = SkaterStat | GoalkeeperStat;

export type PlayerStatPoint = {
    home: number;
    away: number;
};

export type GoalieStat = GoalkeeperStatistics & {
    playerId: number;
    name: string;
    surname: string;
    jersey: number;
    birthdate: ApiDate;
    teamName: string;
    teamShortcut: string;
};
