export type Standings = StandingsGroup[];

export type StandingsGroup = {
    groupId?: number | null;
    groupName?: string;
    complete: boolean;
    clubs: StandingsTeam[];
};

export type StandingsTeam = {
    /** The team's ID, the same as a match's `home.id` or `guest.id` and the `teamId` arguments. */
    id: number;
    /**
     * The team's entry in this competition and season, so it changes each season: not the team ID
     * (Belfast Giants are `id` 91, with `partTeamId` 515 in the 2025 league and 516 in its cup).
     */
    partTeamId: number;
    name: string;
    teamOriginal: string;
    shortcut: string;
    position: number;
    points: number;
    games: number;
    wins: number;
    winsOt: number;
    winsReg: number;
    ties: number;
    lostsOt: number;
    losts: number;
    score1: number;
    score2: number;
    goalsAway: number;
    last10?: string;
    onlyOTwins: number;
    onlySOwins: number;
    onlyOTlosts: number;
    onlySOlosts: number;
    qualified: boolean;
    ppg: number;
};
