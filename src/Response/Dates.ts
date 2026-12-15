/** A calendar date as the API sends it, e.g. "1999-02-15". Use `toDate()` to get a `Date`. */
export type ApiDate = `${number}-${number}-${number}`;

/**
 * A UK local date and time (Europe/London, no time zone in the value) as the API sends it,
 * e.g. "2025-09-17 19:30:00". Use `toDate()` to get a `Date`.
 */
export type ApiDateTime = `${ApiDate} ${number}:${number}:${number}`;
