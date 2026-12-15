export type RequestOptions = {
    /** Cancels the request when aborted, e.g. `AbortSignal.timeout(5000)` for a timeout. */
    signal?: AbortSignal;
    /**
     * An ETag from an earlier response, sent as `If-None-Match`. If the data hasn't changed, the
     * request rejects with a `NotModifiedError` instead of downloading it again.
     */
    ifNoneMatch?: string;
    /**
     * Called with the raw response before it is read, for every response including errors, e.g.
     * to read `response.headers.get('ETag')`. Don't read the response body.
     */
    onResponse?: (response: Response) => void;
};
