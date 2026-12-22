// Strix Assistant is hidden when Cloudflare AI is off: canCall needs a host to call about AND the switch on.
import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { nextTick } from 'vue'

const h = vi.hoisted(() => ({ hosts: [{ sandbox: { id: 's1' }, rcOnline: true }] as unknown[], caps: { cloudflareAi: true, typesafeAi: true } }))

vi.mock('@/composables/useBelaiSessions', () => ({ belaiCall: async () => ({ data: { hosts: h.hosts } }) }))
vi.mock('@/composables/useAiCapabilities', async () => {
    const { ref: r } = await import('vue')
    const caps = r(h.caps)

    return { useAiCapabilities: () => ({ caps, refresh: async () => { caps.value = { ...h.caps }; return caps.value } }) }
})
vi.mock('@/stores/vdb-auth', () => ({ useVdbAuthStore: () => ({ isAuthenticated: true, account: { name: 'a' } }) }))

describe('useCallAccess', () => {
    beforeEach(() => {
        setActivePinia(createPinia())
        vi.resetModules()
    })

    it('offers the call when there is a host and Cloudflare AI is on', async () => {
        h.caps = { cloudflareAi: true, typesafeAi: true }

        const { useCallAccess } = await import('./useCallAccess')
        const { canCall } = useCallAccess()

        await new Promise(resolve => setTimeout(resolve, 0))
        await nextTick()
        expect(canCall.value).toBe(true)
    })

    it('hides it, with a host, when Cloudflare AI is off', async () => {
        h.caps = { cloudflareAi: false, typesafeAi: true }

        const { useCallAccess } = await import('./useCallAccess')
        const { canCall } = useCallAccess()

        await new Promise(resolve => setTimeout(resolve, 0))
        await nextTick()
        expect(canCall.value).toBe(false)
    })
})
