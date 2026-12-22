import { computed, ref, watch, type Ref } from 'vue'
import { useAiCapabilities } from '@/composables/useAiCapabilities'
import { useVdbAuthStore } from '@/stores/vdb-auth'
import { belaiCall } from '@/composables/useBelaiSessions'
import { canCallPix, hasActiveHost, type CallAccessHost } from '@shared/call/call-access'

// One read of the host list per sign-in, shared by every launcher on the page
// (the console header and the site menu), so opening the menu costs nothing.
// Contextual buttons that need a live host read the same answer.
const allowed = ref(false)
const active = ref(false)
let loadedFor: string | null = null

/**
 * Whether the signed-in user has a Keleustes Sandbox or an rc host to call about (`canCallPix`), and whether one is
 * online right now (`hasActiveHost`).
 */
export const useCallAccess = (): { canCall: Readonly<Ref<boolean>>, hasActiveHost: Readonly<Ref<boolean>> } => {
    const auth = useVdbAuthStore()
    const ai = useAiCapabilities()

    watch(() => auth.isAuthenticated, async signedIn => {
        if (!signedIn) {
            allowed.value = false
            active.value = false
            loadedFor = null

            return
        }
        const who = auth.account?.name ?? `signed-in`
        if (loadedFor === who) return
        loadedFor = who
        // Strix Assistant runs on the platform's Cloudflare account, so the switch is read fresh here too.
        const [res] = await Promise.all([belaiCall<{ hosts?: CallAccessHost[] }>(auth, `/hosts`), ai.refresh()])
        // A failed read leaves the launcher hidden and lets the next mount try again.
        if (res.error) loadedFor = null
        allowed.value = canCallPix(res.data?.hosts ?? [])
        active.value = hasActiveHost(res.data?.hosts ?? [])
    }, { immediate: true })

    // With Cloudflare AI switched off Strix Assistant is hidden everywhere: the launcher, the menu link and /call.
    return {
        canCall: computed(() => allowed.value && ai.caps.value.cloudflareAi),
        hasActiveHost: computed(() => active.value),
    }
}
