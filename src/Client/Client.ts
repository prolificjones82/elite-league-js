import { BASE_URL, CONTENT_TYPE } from '../Constants.js';
import { EliteLeagueRequest } from '../Request/EliteLeagueRequest.js';
import { ConnectionInterface } from './Interface/ConnectionInterface.js';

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

    getFetchParams(body?: EliteLeagueRequest): RequestInit {
        const params = {
            method: 'get',
            headers: this.getHeaders(),
        } as RequestInit;

        if (body) params.body = JSON.stringify(body);

        return params;
    }

    /**
     * Make API Request
     * @param method string
     * @param path string
     * @param data EliteLeagueRequest | null
     * @param headers HeadersInit
     * @returns T
     */
    async makeRequest<T>(
        method: string,
        path: string,
        req?: EliteLeagueRequest | null,
        headers?: HeadersInit,
    ): Promise<T> {
        const requestHeaders = this.mergeHeaders(this.headers, headers ?? {});
        const params: RequestInit = {
            method,
            headers: requestHeaders,
        };

        if (req) params.body = JSON.stringify(req);

        const requestPath = path.startsWith('/') ? path.slice(1) : path;
        const request = await fetch(`${BASE_URL}/${requestPath}`, params);
        let response;

        try {
            response = await request.json();
        } catch (cause) {
            // e.g. S3 answers a missing file with a 404 and an XML body
            if (!request.ok) {
                throw new Error(`Request failed: ${request.status} ${request.statusText}`.trim(), {
                    cause,
                });
            }

            throw new Error('The API returned a response that is not valid JSON.', { cause });
        }

        if (!request.ok || response?.ok === false) {
            throw new Error(response.message || 'Unknown API Error');
        }

        return response as T;
    }
}
