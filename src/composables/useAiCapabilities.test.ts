// The switches are read fresh on every refresh (never a startup snapshot), and an unreadable answer reads as off.
import { beforeEach, describe, expect, it, vi } from 'vitest'

const h = vi.hoisted(() => ({ answer: vi.fn() }))

vi.mock('@/composables/factory-control-api', () => ({ siteCall: h.answer }))
vi.mock('@/stores/vdb-auth', () => ({ useVdbAuthStore: () => ({}) }))

describe('useAiCapabilities', () => {
    beforeEach(async () => {
        h.answer.mockReset()
        ;(await import('./useAiCapabilities')).resetAiCapabilities()
    })

    it('reads GET /ai/capabilities on every refresh, not once', async () => {
        const { useAiCapabilities } = await import('./useAiCapabilities')
        const ai = useAiCapabilities()

        h.answer.mockResolvedValueOnce({ data: { cloudflareAi: true, typesafeAi: true } })
        expect(await ai.refresh()).toEqual({ cloudflareAi: true, typesafeAi: true })
        h.answer.mockResolvedValueOnce({ data: { cloudflareAi: false, typesafeAi: true } })
        expect(await ai.refresh()).toEqual({ cloudflareAi: false, typesafeAi: true })
        expect(h.answer).toHaveBeenCalledTimes(2)
        expect(h.answer.mock.calls[0][2]).toBe(`/ai/capabilities`)
        expect(ai.caps.value.cloudflareAi).toBe(false)
    })

    it('reads a failed answer as off, and an API that has no switches as on', async () => {
        const { useAiCapabilities } = await import('./useAiCapabilities')
        const ai = useAiCapabilities()

        h.answer.mockResolvedValueOnce({ error: `boom` })
        expect(await ai.refresh()).toEqual({ cloudflareAi: false, typesafeAi: false })
        expect(ai.failed.value).toBe(true)
        h.answer.mockResolvedValueOnce({ error: `HTTP 404`, notFound: true })
        expect(await ai.refresh()).toEqual({ cloudflareAi: true, typesafeAi: true })
        expect(ai.failed.value).toBe(false)
    })
})
