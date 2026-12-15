/**
 * Thrown when the API answers 304 Not Modified to a request sent with `ifNoneMatch`: the data
 * hasn't changed since the response with that ETag, so reuse the copy you saved.
 */
export class NotModifiedError extends Error {
    /** The ETag of the unchanged data. */
    readonly etag: string | null;

    constructor(etag: string | null) {
        super('Not modified');
        this.name = 'NotModifiedError';
        this.etag = etag;
    }
}
