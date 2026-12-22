// The platform AI switches, read fresh (GET /api/site/v1/ai/capabilities). Nothing here is a startup snapshot and
// nothing is cached in the browser: every `refresh()` is a network read, and a page calls it when it mounts and
// again before it acts on the answer (a launch, a save). The refs are shared so every selector on a page agrees
// after one read.
//
// A failed read means "off": a page that cannot learn the switches offers no platform-hosted model, the same
// side the platform itself takes when it cannot read them.
import { ref, type Ref } from 'vue'
import { siteCall } from '@/composables/factory-control-api'
import { AI_ALL_OFF, AI_ALL_ON, capabilitiesFromWire, type AiCapabilities } from '@/shared/ai-capabilities'
import { useVdbAuthStore } from '@/stores/vdb-auth'

const API = `/api/site/v1`

const caps = ref<AiCapabilities>({ ...AI_ALL_ON })
const loaded = ref(false)
const failed = ref(false)

export const useAiCapabilities = (): {
    caps: Ref<AiCapabilities>
    loaded: Ref<boolean>
    failed: Ref<boolean>
    refresh: () => Promise<AiCapabilities>
} => {
    const auth = useVdbAuthStore()

    const refresh = async (): Promise<AiCapabilities> => {
        const res = await siteCall<unknown>(API, auth, `/ai/capabilities`)

        // An API that predates the route answers 404: there are no switches, so everything is on.
        if (res.notFound) {
            caps.value = { ...AI_ALL_ON }
            failed.value = false
        } else if (res.error || !res.data) {
            caps.value = { ...AI_ALL_OFF }
            failed.value = true
        } else {
            caps.value = capabilitiesFromWire(res.data)
            failed.value = false
        }
        loaded.value = true

        return caps.value
    }

    return { caps, loaded, failed, refresh }
}

/** Test seam: forget what the shared refs hold. */
export const resetAiCapabilities = (): void => {
    caps.value = { ...AI_ALL_ON }
    loaded.value = false
    failed.value = false
}
