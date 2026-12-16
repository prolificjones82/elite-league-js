const WHOLE_NUMBER = /^\d+$/;

/**
 * Turn a request argument (an id, a year or a league) into a URL path segment, accepting only a
 * whole number or a string of digits. Anything else could change the path: `BASE_URL` is a
 * path-style S3 URL, so `..` would climb out of the bucket. Throws a `RangeError` naming the
 * argument.
 */
export function pathSegment(name: string, value: string | number): string {
    const valid =
        typeof value === 'number'
            ? Number.isSafeInteger(value) && value >= 0
            : typeof value === 'string' && WHOLE_NUMBER.test(value);

    if (!valid) {
        const shown = typeof value === 'string' ? JSON.stringify(value) : String(value);
        throw new RangeError(`Invalid ${name}: ${shown}`);
    }

    return String(value);
}
