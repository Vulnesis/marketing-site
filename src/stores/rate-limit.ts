import { defineStore } from 'pinia'
import { ref, computed } from 'vue'

export const useRateLimitStore = defineStore('rate-limit', () => {
    const isRateLimited = ref(false)
    const secondsRemaining = ref(0)
    const limit = ref(0)
    const remaining = ref(0)
    const autoRefreshStarted = ref(false)

    function setRateLimit(seconds: number, limitValue: number, remainingValue: number) {
        isRateLimited.value = true
        secondsRemaining.value = seconds
        limit.value = limitValue
        remaining.value = remainingValue
        autoRefreshStarted.value = false
    }

    function clearRateLimit() {
        isRateLimited.value = false
        secondsRemaining.value = 0
        limit.value = 0
        remaining.value = 0
        autoRefreshStarted.value = false
    }

    function startAutoRefreshCountdown() {
        autoRefreshStarted.value = true
    }

    return {
        isRateLimited,
        secondsRemaining,
        limit,
        remaining,
        autoRefreshStarted,
        setRateLimit,
        clearRateLimit,
        startAutoRefreshCountdown,
    }
})
