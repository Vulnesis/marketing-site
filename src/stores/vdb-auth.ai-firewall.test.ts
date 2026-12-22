// The AI firewall calls of the auth store: the query each one builds and how it
// reads an answer. Every new field and endpoint here is optional on the wire, so
// each is tested both ways.
import { createPinia, setActivePinia } from 'pinia'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { AiFirewallProviderInput } from './vdb-auth'
import { useVdbAuthStore } from './vdb-auth'

const respond = (body: unknown, status = 200): Response =>
    new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } })

const fetchMock = vi.fn()

const lastUrl = (): string => String(fetchMock.mock.calls.at(-1)?.[0])
const lastInit = (): RequestInit => (fetchMock.mock.calls.at(-1)?.[1] ?? {}) as RequestInit

const INPUT: AiFirewallProviderInput = {
    slug: 'acme-llm', name: 'Acme', kind: 'openai-compatible', protocol: 'openai-chat', scheme: 'https', host: 'llm.acme.example',
    baseUrl: 'https://llm.acme.example', auth: 'bearer', models: [],
}

beforeEach(() => {
    setActivePinia(createPinia())
    fetchMock.mockReset()
    vi.stubGlobal('fetch', fetchMock)
})

afterEach(() => {
    vi.unstubAllGlobals()
})

describe('fetchAiFirewallInventory', () => {
    it('sends only the parameters it was given', async () => {
        fetchMock.mockResolvedValue(respond({ entries: [] }))

        await useVdbAuthStore().fetchAiFirewallInventory({ kind: 'tool', perPage: 1 })

        expect(lastUrl()).toBe('/api/site/v1/ai-firewall/inventory?kind=tool&per_page=1')
    })

    it('maps source, seenSince, sort and dir to the API names', async () => {
        fetchMock.mockResolvedValue(respond({ entries: [] }))

        await useVdbAuthStore().fetchAiFirewallInventory({
            kind: 'mcp_server', page: 2, perPage: 50, source: 'inferred', seenSince: 1_700_000_000_000, sort: 'observations', dir: 'desc',
        })

        const params = new URL(lastUrl(), 'https://x.test').searchParams

        expect(params.get('source')).toBe('inferred')
        expect(params.get('seen_since')).toBe('1700000000000')
        expect(params.get('sort')).toBe('observations')
        expect(params.get('dir')).toBe('desc')
        expect(params.get('per_page')).toBe('50')
        expect(params.get('page')).toBe('2')
    })
})

describe('fetchAiFirewallClients', () => {
    it('builds the query and returns the page', async () => {
        const body = { entries: [{ client: 'claude-code', versions: ['2.1.0'], tool: 1, mcp_server: 0, skill: 0, firstSeenAt: 1, lastSeenAt: 2, providers: [] }], pagination: { page: 1, perPage: 25, totalRows: 1, totalPages: 1 } }

        fetchMock.mockResolvedValue(respond(body))

        const result = await useVdbAuthStore().fetchAiFirewallClients({ page: 3, perPage: 25, search: 'cla' })

        expect(lastUrl()).toBe('/api/site/v1/ai-firewall/inventory/clients?page=3&per_page=25&search=cla')
        expect(result.data?.entries[0].client).toBe('claude-code')
        expect(result.error).toBeUndefined()
        expect(result.unavailable).toBeUndefined()
    })

    it('reports a 404 as unavailable, not as an error, so the caller can fall back', async () => {
        fetchMock.mockResolvedValue(respond({ error: 'not found' }, 404))

        const result = await useVdbAuthStore().fetchAiFirewallClients()

        expect(result.unavailable).toBe(true)
        expect(result.error).toBeUndefined()
        expect(result.data).toBeUndefined()
    })

    it('reports any other failure as an error', async () => {
        fetchMock.mockResolvedValue(respond({ error: 'boom' }, 500))

        const result = await useVdbAuthStore().fetchAiFirewallClients()

        expect(result.unavailable).toBeUndefined()
        expect(result.error).toBeTruthy()
    })
})

describe('fetchAiFirewallStats', () => {
    it('passes the optional series through when the API sends them', async () => {
        const body = {
            totalHistogram: [], blockedHistogram: [], redactedHistogram: [], flaggedHistogram: [],
            refusedPolicyHistogram: [{ week: '2026-10-05', count: 4 }],
            guardrailHits: [{ policyUuid: 'g1', name: 'Rule', action: 'block', count: 9 }],
        }

        fetchMock.mockResolvedValue(respond(body))

        const result = await useVdbAuthStore().fetchAiFirewallStats()

        expect(result.data?.refusedPolicyHistogram?.[0].count).toBe(4)
        expect(result.data?.guardrailHits?.[0].policyUuid).toBe('g1')
    })

    it('leaves them undefined when it does not', async () => {
        fetchMock.mockResolvedValue(respond({ totalHistogram: [], blockedHistogram: [], redactedHistogram: [], flaggedHistogram: [] }))

        const result = await useVdbAuthStore().fetchAiFirewallStats()

        expect(result.data?.refusedPolicyHistogram).toBeUndefined()
        expect(result.data?.guardrailHits).toBeUndefined()
    })
})

describe('custom providers', () => {
    it('returns a created provider', async () => {
        fetchMock.mockResolvedValue(respond({ uuid: 'u1', slug: 'acme-llm', custom: true }))

        const result = await useVdbAuthStore().createAiFirewallProvider(INPUT)

        expect(lastUrl()).toBe('/api/site/v1/ai-firewall/providers')
        expect(lastInit().method).toBe('POST')
        expect(result.data?.slug).toBe('acme-llm')
        expect(result.planLocked).toBeUndefined()
    })

    it('reads planLocked from a 200 body instead of treating it as a provider', async () => {
        // A fresh Response per call: a body can be read once.
        fetchMock.mockImplementation(async () => respond({ planLocked: true, feature: 'ai-firewall-custom-providers', requiredPlan: 'pro', proOnly: true }))

        const store = useVdbAuthStore()
        const created = await store.createAiFirewallProvider(INPUT)
        const tested = await store.testAiFirewallProvider(INPUT)

        for (const result of [created, tested]) {
            expect(result.planLocked).toEqual({ feature: 'ai-firewall-custom-providers', requiredPlan: 'pro' })
            expect(result.data).toBeUndefined()
            expect(result.error).toBeUndefined()
        }
    })

    it('surfaces a validation error from the API', async () => {
        fetchMock.mockResolvedValue(respond({ error: 'Kiro cannot use a custom base URL' }, 422))

        const result = await useVdbAuthStore().createAiFirewallProvider(INPUT)

        expect(result.error).toBeTruthy()
        expect(result.data).toBeUndefined()
    })

    it('deletes by uuid and reports success as an empty result', async () => {
        fetchMock.mockResolvedValue(new Response(null, { status: 204 }))

        const result = await useVdbAuthStore().deleteAiFirewallProvider('u-1/../x')

        expect(lastUrl()).toBe('/api/site/v1/ai-firewall/providers/u-1%2F..%2Fx')
        expect(lastInit().method).toBe('DELETE')
        expect(result).toEqual({})
    })

    it('reports a refused delete', async () => {
        fetchMock.mockResolvedValue(respond({ error: 'Built-in providers cannot be removed' }, 403))

        const result = await useVdbAuthStore().deleteAiFirewallProvider('u-1')

        expect(result.error).toBeTruthy()
    })
})
