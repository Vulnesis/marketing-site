<script setup lang="ts">
import { useRateLimitStore } from '@/stores/rate-limit'

const rateLimitStore = useRateLimitStore()
const countdown = ref(0)
const autoRefreshCountdown = ref(0)
let countdownInterval: number | null = null
let autoRefreshInterval: number | null = null

const updateCountdown = () => {
    // Decrement countdown directly
    if (countdown.value > 0) {
        countdown.value--
    }

    // When countdown reaches 0, start auto-refresh countdown
    if (countdown.value === 0 && rateLimitStore.isRateLimited && !autoRefreshCountdown.value) {
        startAutoRefresh()
    }
}

const startAutoRefresh = () => {
    rateLimitStore.startAutoRefreshCountdown()
    autoRefreshCountdown.value = 3

    autoRefreshInterval = window.setInterval(() => {
        autoRefreshCountdown.value--

        if (autoRefreshCountdown.value <= 0) {
            refreshPage()
        }
    }, 1000)
}

const refreshPage = () => {
    stopIntervals()
    rateLimitStore.clearRateLimit()
    window.location.reload()
}

const stopIntervals = () => {
    if (countdownInterval) {
        clearInterval(countdownInterval)
        countdownInterval = null
    }
    if (autoRefreshInterval) {
        clearInterval(autoRefreshInterval)
        autoRefreshInterval = null
    }
}

const handleRefresh = () => {
    refreshPage()
}

// Watch for rate limit changes
watch(() => rateLimitStore.isRateLimited, isRateLimited => {
    if (isRateLimited) {
        countdown.value = rateLimitStore.secondsRemaining
        countdownInterval = window.setInterval(updateCountdown, 1000)
    } else {
        stopIntervals()
        countdown.value = 0
        autoRefreshCountdown.value = 0
    }
}, { immediate: true })

// Cleanup on unmount
onUnmounted(() => {
    stopIntervals()
})
</script>

<template>
    <VDialog
        :model-value="rateLimitStore.isRateLimited"
        persistent
        max-width="500"
    >
        <VCard>
            <VCardTitle class="text-h5 text-warning">
                <VIcon icon="mdi-timer-sand" class="me-2" />
                Daily Limit Reached
            </VCardTitle>

            <VCardText>
                <div class="text-body-1 mb-4">
                    You've reached your daily API request limit. Your quota resets at midnight UTC.
                </div>

                <VAlert
                    v-if="countdown > 0"
                    color="warning"
                    variant="tonal"
                    class="mb-4"
                >
                    <div class="d-flex align-center justify-space-between">
                        <span class="text-h6">Resets in:</span>
                        <span class="text-h4 font-weight-bold">{{ countdown }}s</span>
                    </div>
                    <div v-if="rateLimitStore.limit" class="text-caption mt-2">
                        Daily limit: {{ rateLimitStore.limit }} requests
                    </div>
                </VAlert>

                <VAlert
                    v-else-if="autoRefreshCountdown > 0"
                    color="success"
                    variant="tonal"
                    class="mb-4"
                >
                    <div class="d-flex align-center justify-space-between">
                        <span class="text-body-1">Refreshing in:</span>
                        <span class="text-h4 font-weight-bold">{{ autoRefreshCountdown }}</span>
                    </div>
                </VAlert>
            </VCardText>

            <VCardActions>
                <VSpacer />
                <VBtn
                    color="primary"
                    variant="flat"
                    @click="handleRefresh"
                    :disabled="countdown > 0"
                >
                    <VIcon icon="mdi-refresh" class="me-2" />
                    Refresh Now
                </VBtn>
            </VCardActions>
        </VCard>
    </VDialog>
</template>

<style lang="scss" scoped>
// Add any custom styles here if needed
</style>
