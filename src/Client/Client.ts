import { BASE_URL, CONTENT_TYPE } from '../Constants.js';
import { ConnectionInterface } from './Interface/ConnectionInterface.js';
import { NotModifiedError } from './NotModifiedError.js';
import type { RequestOptions } from './RequestOptions.js';

export abstract class Client implements ConnectionInterface {
    private headers: HeadersInit;

    constructor(headers: HeadersInit | null) {
        this.headers = this.mergeHeaders(
            {
                'Cache-Control': 'no-cache',
                'Content-Type': CONTENT_TYPE,
            },
            headers ?? {},
        );
    }

    /**
     * Get value of headers
     * @returns HeadersInit
     */
    getHeaders(): HeadersInit {
        return this.headers;
    }

    /**
     * Merge headers over the current ones and use them for later requests
     * @param headers HeadersInit
     * @returns HeadersInit
     */
    setHeaders(headers: HeadersInit): HeadersInit {
        this.headers = this.mergeHeaders(this.headers, headers);

        return this.headers;
    }

    /**
     * Merge multiple header arrays together
     * @param sources HeadersInit[]
     * @returns Headers
     */
    mergeHeaders(...sources: HeadersInit[]) {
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
    async makeRequest<T>(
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
