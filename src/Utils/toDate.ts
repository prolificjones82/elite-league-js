const API_DATE = /^(\d{4})-(\d{2})-(\d{2})(?: (\d{2}):(\d{2}):(\d{2}))?$/;

export type ToDateOptions = {
    /** The IANA time zone a date and time is in. Defaults to `'Europe/London'`. */
    timeZone?: string;
};

const formats = new Map<string, Intl.DateTimeFormat>();

/** A formatter for the time zone, made once. Throws a `RangeError` for an unknown time zone. */
function formatFor(timeZone: string): Intl.DateTimeFormat {
    let format = formats.get(timeZone);

    if (!format) {
        format = new Intl.DateTimeFormat('en-GB', {
            timeZone,
            hourCycle: 'h23',
            year: 'numeric',
            month: 'numeric',
            day: 'numeric',
            hour: 'numeric',
            minute: 'numeric',
            second: 'numeric',
        });
        formats.set(timeZone, format);
    }

    return format;
}

/** How far the time zone's clocks are ahead of UTC at the given moment, in milliseconds. */
function zoneOffset(timeZone: string, utcMs: number): number {
    const parts: Record<string, number> = {};

    for (const { type, value } of formatFor(timeZone).formatToParts(utcMs)) {
        parts[type] = Number(value);
    }

    const wallClock = Date.UTC(
        parts.year,
        parts.month - 1,
        parts.day,
        parts.hour,
        parts.minute,
        parts.second,
    );

    return wallClock - utcMs;
}

/**
 * Turn an API date (`ApiDate`) or date and time (`ApiDateTime`) into a `Date`.
 *
 * - A date and time ("2025-09-17 19:46:59") is UK local time, so the result is that moment in
 *   Europe/London, whatever time zone the code runs in. Pass `{ timeZone }` for a value in
 *   another zone, such as a shot's `real_date` (`'Europe/Prague'`).
 * - A date ("1999-02-15") ignores `timeZone` and becomes midnight in the time zone the code runs in, so local
 *   formatters (`toLocaleDateString()`, `Intl.DateTimeFormat` without a `timeZone`) show the
 *   same calendar day.
 *
 * Throws a `RangeError` if the value isn't in either format or isn't a real date, or if the time
 * zone is unknown.
 */
export function toDate(value: string, options?: ToDateOptions): Date {
    const match = API_DATE.exec(value);

    if (!match) {
        throw new RangeError(`Not an API date: ${JSON.stringify(value)}`);
    }

    const [year, month, day, hour, minute, second] = match.slice(1).map((part) => Number(part));
    const hasTime = match[4] !== undefined;

    // Read the fields as UTC first, just to check they make a real date and time
    const fields = new Date(Date.UTC(year, month - 1, day, hour || 0, minute || 0, second || 0));

    if (
        fields.getUTCFullYear() !== year ||
        fields.getUTCMonth() !== month - 1 ||
        fields.getUTCDate() !== day ||
        fields.getUTCHours() !== (hour || 0) ||
        fields.getUTCMinutes() !== (minute || 0) ||
        fields.getUTCSeconds() !== (second || 0)
    ) {
        throw new RangeError(`Not an API date: ${JSON.stringify(value)}`);
    }

    if (!hasTime) {
        return new Date(year, month - 1, day);
    }

    // Take off the zone's offset, looked up a second time at the first guess in case the
    // first lookup was on the other side of a clock change
    const timeZone = options?.timeZone ?? 'Europe/London';
    const wallClock = fields.getTime();
    const firstGuess = wallClock - zoneOffset(timeZone, wallClock);

    return new Date(wallClock - zoneOffset(timeZone, firstGuess));
}
