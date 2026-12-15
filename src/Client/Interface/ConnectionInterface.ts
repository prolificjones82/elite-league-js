export interface ConnectionInterface {
    /**
     * Make an API request
     */
    makeRequest<T>(method: string, path: string, headers?: HeadersInit): Promise<T>;
}
