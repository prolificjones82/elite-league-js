import type { RequestOptions } from '../RequestOptions.js';

export interface ConnectionInterface {
    /**
     * Make an API request
     */
    makeRequest<T>(
        method: string,
        path: string,
        headers?: HeadersInit,
        options?: RequestOptions,
    ): Promise<T>;
}
