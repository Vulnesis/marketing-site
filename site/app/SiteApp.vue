<script setup lang="ts">
// The whole page as one island: the router picks the page for the address and
// the shell around it is the one the single-page app had.
import { getCurrentInstance, onMounted } from 'vue'
import { RouterView } from 'vue-router'
import { useTheme } from 'vuetify'
import AnnouncementBanner from '@/components/AnnouncementBanner.vue'
import TimeAgoManager from '@/components/TimeAgoManager.vue'
import RateLimitNotification from '@/components/rate-limit-notification.vue'
import timeAgoUpdater from '@/plugins/time-ago-updater'
import { setupStaleChunkReload } from '@/plugins/stale-chunk-reload'
import { useAlertsStore } from '@/stores/alert-messages'
import { useVdbAuthStore } from '@/stores/vdb-auth'
import { hexToRgb } from '@layouts/utils'
import { createSiteRouter } from './router'
import { prerenderAt } from './prerender-dom.server'

// `path` is the page being prerendered. A browser reads its own address, so the
// 404 shell (no path) draws whichever page the address names.
const props = defineProps<{ path?: string }>()

if (import.meta.env.SSR && props.path) prerenderAt(props.path)

const app = getCurrentInstance()!.appContext.app
const router = createSiteRouter({ path: import.meta.env.SSR ? props.path : undefined })

app.use(router)
if (import.meta.env.SSR && props.path) await router.push(props.path)
await router.isReady()

const alertsStore = useAlertsStore()
const { global } = useTheme()

onMounted(() => {
    // Reload once when a release has replaced the chunks this tab was built against.
    setupStaleChunkReload(router)

    // The header shows "Open console" for a visitor who is signed in.
    useVdbAuthStore().initFromStorage()
    timeAgoUpdater.init()
})

const toastIcons: Record<string, string> = { error: 'mdi-alert-circle', warning: 'mdi-alert', success: 'mdi-check-circle', info: 'mdi-information' }
</script>

<template>
    <VApp :style="`--v-global-theme-primary: ${hexToRgb(global.current.value.colors.primary)}`">
        <AnnouncementBanner />
        <RouterView />
        <TimeAgoManager />
        <RateLimitNotification />
        <div class="toast-stack">
            <VSnackbar
                v-for="(toast, index) in alertsStore.toasts"
                :key="toast.id"
                model-value
                :timeout="toast.timeout || 5000"
                location="top right"
                :style="{ top: `${index * 80}px` }"
                :class="`toast-${toast.type}`"
                multi-line
                @update:model-value="!$event && alertsStore.removeToast(toast.id)"
            >
                <div class="d-flex align-center">
                    <VIcon :icon="toastIcons[toast.type] || 'mdi-information'" class="me-3" />
                    <div>
                        <div v-if="toast.title" class="font-weight-bold">{{ toast.title }}</div>
                        <div>{{ toast.message }}</div>
                    </div>
                </div>
                <template #actions>
                    <VBtn variant="text" icon="mdi-close" size="small" @click="alertsStore.removeToast(toast.id)" />
                </template>
            </VSnackbar>
        </div>
    </VApp>
</template>
<style lang="scss" scoped>
.toast-stack {
    position: fixed;
    top: 0;
    right: 0;
    z-index: 9999;
    pointer-events: none;
}

.toast-stack :deep(.v-snackbar) {
    pointer-events: auto;
}

// Error toast styling
.toast-error :deep(.v-snackbar__wrapper) {
    background-color: rgb(var(--v-theme-error)) !important;
    color: rgb(255, 255, 255) !important;
}

.toast-error :deep(.v-icon),
.toast-error :deep(.v-btn) {
    color: rgb(255, 255, 255) !important;
}

// Warning toast styling
.toast-warning :deep(.v-snackbar__wrapper) {
    background-color: rgb(var(--v-theme-warning)) !important;
    color: rgb(33, 33, 33) !important;
}

.toast-warning :deep(.v-icon),
.toast-warning :deep(.v-btn) {
    color: rgb(33, 33, 33) !important;
}

// Success toast styling
.toast-success :deep(.v-snackbar__wrapper) {
    background-color: rgb(var(--v-theme-success)) !important;
    color: rgb(255, 255, 255) !important;
}

.toast-success :deep(.v-icon),
.toast-success :deep(.v-btn) {
    color: rgb(255, 255, 255) !important;
}

// Info toast styling
.toast-info :deep(.v-snackbar__wrapper) {
    background-color: rgb(var(--v-theme-info)) !important;
    color: rgb(255, 255, 255) !important;
}

.toast-info :deep(.v-icon),
.toast-info :deep(.v-btn) {
    color: rgb(255, 255, 255) !important;
}

// Ensure all toast text is properly contrasted
.toast-stack :deep(.v-snackbar__content) {
    font-weight: 500;
}

.toast-stack :deep(.font-weight-bold) {
    font-weight: 700;
}
</style>
