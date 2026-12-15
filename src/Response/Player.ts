import { ApiDate } from './Dates';

/**
 * A skater's position: forward (`FW`), centre (`CE`), left or right wing (`LW`, `RW`), defence
 * (`DE`), left or right defence (`LD`, `RD`). The docs also list `FO` (forward).
 */
export type SkaterPosition = 'FW' | 'CE' | 'LW' | 'RW' | 'DE' | 'LD' | 'RD' | 'FO';

/** A player's position: `GK` for a goalkeeper, or a skater position. */
export type PlayerPosition = 'GK' | SkaterPosition;

/** The player fields shared by skaters and goalkeepers in a match's player stats. */
export type PlayerDetails = {
    id: number;
    name: string;
    firstname: string;
    surname: string;
    birthdate: ApiDate;
    active: boolean;
    /** `null` when not recorded. */
    stick: string | null;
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
    position: SkaterPosition;
    /** `null` for a player with no statistics, e.g. an inactive player. */
    statistics: SkaterStatistics | null;
};

export type GoalkeeperStat = PlayerDetails & {
    position: 'GK';
    /** `null` for a player with no statistics, e.g. an inactive player. */
    statistics: GoalkeeperStatistics | null;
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

/** A player in the league's top scorers. */
export type TopScorer = {
    playerId: number;
    name: string;
    surname: string;
    jersey: number;
    birthdate: ApiDate;
    teamId: number;
    teamName: string;
    teamShortcut: string;
    matches: number;
    goals: number;
    assists: number;
    points: number;
    shots: number;
    positives: number;
    negatives: number;
    /** Plus/minus: `positives` minus `negatives`. */
    positivesNegatives: number;
};
