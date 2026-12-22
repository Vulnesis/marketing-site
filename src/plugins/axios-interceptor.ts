import axios from '@axios'
import { useRateLimitStore } from '@/stores/rate-limit'

/**
 * Sets up axios response interceptor to handle rate limiting (429 status)
 * This must be called early in the application lifecycle
 */
export const setupAxiosInterceptor = (): void => {
    axios.interceptors.response.use(
        response => {
            // Pass through successful responses
            return response
        },
        error => {
            // Handle rate limiting errors (429)
            if (error.response?.status === 429) {
                const resetSeconds = parseInt(error.response.headers['ratelimit-reset'] || '60', 10)
                const limit = parseInt(error.response.headers['ratelimit-limit'] || '0', 10)
                const remaining = parseInt(error.response.headers['ratelimit-remaining'] || '0', 10)

                const rateLimitStore = useRateLimitStore()

                rateLimitStore.setRateLimit(resetSeconds, limit, remaining)

                // Re-throw with a more descriptive error message
                error.message = `Rate limit exceeded. Please wait ${resetSeconds} seconds.`
            }

            // Re-throw the error for the caller to handle
            return Promise.reject(error)
        },
    )
}
