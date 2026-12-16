import type { RequestOptions } from '../Client';
import { pathSegment } from './pathSegment';

/** One team ID or several, each a whole number or a string of digits. */
export type TeamIds = string | number | readonly (string | number)[];

/** Request options for a method that can keep only some teams' entries. */
export type TeamOptions = RequestOptions & {
    /** Only return entries for these teams. */
    teamIds?: TeamIds;
};

/** Check team IDs and return them as numbers. Throws a `RangeError` naming `teamIds`. */
export function teamIdSet(teamIds: TeamIds): Set<number> {
    const ids = Array.isArray(teamIds) ? teamIds : [teamIds];

    if (ids.length === 0) throw new RangeError('Invalid teamIds: []');

    return new Set(ids.map((id) => Number(pathSegment('teamIds', id))));
}

/**
 * Split `teamIds` from the request options and check it. Returns the IDs as a set of numbers, or
 * `null` when no filter was asked for. Throws a `RangeError` naming `teamIds` for an invalid ID or
 * an empty list.
 */
export function splitTeamOptions(options: TeamOptions | undefined): {
    teams: Set<number> | null;
    requestOptions: RequestOptions;
} {
    const { teamIds, ...requestOptions } = options ?? {};

    return { teams: teamIds === undefined ? null : teamIdSet(teamIds), requestOptions };
}
