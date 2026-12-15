import type { RequestOptions } from '../RequestOptions';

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
