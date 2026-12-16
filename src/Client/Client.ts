import { BASE_URL } from '../Constants';
import { NotModifiedError } from './NotModifiedError';
import type { RequestOptions } from './RequestOptions';

export abstract class Client {
    private headers: Headers;

    constructor(headers?: HeadersInit | null) {
        this.headers = this.mergeHeaders(headers ?? {});
    }

    /**
     * Get the headers sent with every request. This is a copy: change them with `setHeaders()`.
     * @returns Headers
     */
    getHeaders(): Headers {
        return new Headers(this.headers);
    }

    /**
     * Merge headers over the current ones and use them for later requests
     * @param headers HeadersInit
     * @returns Headers, a copy of the headers now sent with every request
     */
    setHeaders(headers: HeadersInit): Headers {
        this.headers = this.mergeHeaders(this.headers, headers);

        return this.getHeaders();
    }

    /**
     * Merge multiple header arrays together
     * @param sources HeadersInit[]
     * @returns Headers
     */
    protected mergeHeaders(...sources: HeadersInit[]): Headers {
        let result = new Headers();

        for (let headersInit of sources) {
            let headers = new Headers(headersInit);

            for (let [key, value] of headers.entries()) {
                result.set(key, value);
            }
        }

        return result;
    }

    /**
     * Make API Request
     * @param method string
     * @param path string
     * @param headers HeadersInit
     * @param options RequestOptions, e.g. an AbortSignal
     * @returns T
     */
    protected async makeRequest<T>(
        method: string,
        path: string,
        headers?: HeadersInit,
        options?: RequestOptions,
    ): Promise<T> {
        const requestHeaders = this.mergeHeaders(
            this.headers,
            headers ?? {},
            options?.ifNoneMatch ? { 'If-None-Match': options.ifNoneMatch } : {},
        );
        const params: RequestInit = {
            method,
            headers: requestHeaders,
            // S3 sends no Cache-Control, so a browser would otherwise guess how long to keep a
            // feed. This makes it check with S3 each time (a cheap 304 when nothing changed)
            // without a custom header, so browser requests need no CORS preflight.
            cache: 'no-cache',
        };

        if (options?.signal) params.signal = options.signal;

        const requestPath = path.startsWith('/') ? path.slice(1) : path;
        const request = await fetch(`${BASE_URL}/${requestPath}`, params);
        options?.onResponse?.(request);

        if (request.status === 304) {
            throw new NotModifiedError(request.headers.get('ETag') ?? options?.ifNoneMatch ?? null);
        }

        const httpError = `Request failed: ${request.status} ${request.statusText}`.trim();
        let response;

        try {
            response = await request.json();
        } catch (cause) {
            // e.g. S3 answers a missing file with a 404 and an XML body
            if (!request.ok) {
                throw new Error(httpError, { cause });
            }

            throw new Error('The API returned a response that is not valid JSON.', { cause });
        }

        if (!request.ok) {
            throw new Error(response?.message || httpError);
        }

        if (response?.ok === false) {
            throw new Error(response.message || 'Unknown API Error');
        }

        return response as T;
    }
}

// Fails to compile if these become callable from outside a request class again. `keyof` leaves
// out protected members.
type Expect<T extends true> = T;
type IsInternal<K extends string> = K extends keyof Client ? false : true;
type MakeRequestIsInternal = Expect<IsInternal<'makeRequest'>>;
type MergeHeadersIsInternal = Expect<IsInternal<'mergeHeaders'>>;
