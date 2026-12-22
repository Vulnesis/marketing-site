/**
 * ApiCache - Simple cache wrapper for API calls
 * In the frontend context, this is a pass-through implementation
 * since R2 bucket caching is only available in the backend
 */
export class ApiCache {
    private r2bucket: any

    constructor(options: { r2bucket?: any } = {}) {
        this.r2bucket = options.r2bucket
    }

    /**
     * Execute a function with caching (pass-through in frontend)
     * @param namespace - Cache namespace
     * @param key - Cache key
     * @param fn - Async function to execute
     * @returns Result of the function
     */
    async withCache<T>(
        namespace: string,
        key: string,
        fn: () => Promise<T>,
    ): Promise<T> {
        // In frontend context, just execute the function without caching
        return await fn()
    }
}
