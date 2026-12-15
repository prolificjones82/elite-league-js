/**
 * Display text for a penalty, keyed by the code the API sends as `codename`, e.g.
 * `PenaltyType.SLASH` is "Slashing". Codes not listed here can still arrive, so check first:
 * `code in PenaltyType ? PenaltyType[code as keyof typeof PenaltyType] : code`.
 *
 * Names come from the IOC/IIHF penalty code list where the code appears there. `TOO-M`, `DIVE`
 * and `UNSP` use the names of their listed equivalents (`TOO-P`, `EMBEL`, `UN-SP`). The `DELAY-*`
 * and `FIGHT-*` variants, `DG-SHO` and `PS-INT` aren't in any published list, so they use the
 * name of their penalty family until the data provider confirms what they mean.
 */
export enum PenaltyType {
    ABUSE = 'Abuse of Officials',
    BOARD = 'Boarding',
    'CHE-H' = 'Illegal Check to the Head or Neck',
    CROSS = 'Cross-Checking',
    'DELAY-CHA' = 'Delaying the Game',
    'DELAY-EQ' = 'Delaying the Game',
    'DELAY-FO' = 'Delaying the Game',
    'DELAY-FR' = 'Delaying the Game',
    'DELAY-LUP' = 'Delaying the Game',
    'DELAY-THR' = 'Delaying the Game',
    /** Unconfirmed: "DG" is delay of game on game sheets. */
    'DG-SHO' = 'Delaying the Game',
    DIVE = 'Diving or Embellishment',
    ELBOW = 'Elbowing',
    FIGHT = 'Fighting',
    'FIGHT-AGR' = 'Fighting',
    'FIGHT-INST' = 'Fighting',
    'FIGHT-JER' = 'Fighting',
    'FIGHT-SEC' = 'Fighting',
    'GK-INT' = 'Interference on a Goalkeeper',
    'HI-ST' = 'High Sticking',
    'HO-ST' = 'Holding the Stick',
    HOLD = 'Holding an Opponent',
    HOOK = 'Hooking',
    INTRF = 'Interference',
    KNEE = 'Kneeing',
    /** Unconfirmed: sent with no penalty time and a penalty shot awarded. */
    'PS-INT' = 'Penalty Shot',
    ROUGH = 'Roughing',
    SLASH = 'Slashing',
    'TOO-M' = 'Too Many Men',
    TRIP = 'Tripping',
    UNSP = 'Unsportsmanlike Conduct',
}
