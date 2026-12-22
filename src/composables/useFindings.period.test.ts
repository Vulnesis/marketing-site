// The period is a page-level scope (F-253): when a compliance report's evidence
// link opens the findings page for one quarter, every request the surface makes
// has to describe that quarter, or the rows say one thing and the metrics strip
// another.
import { createPinia, setActivePinia } from 'pinia'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { useFindings } from './useFindings'

const jsonResponse = () => ({
    ok: true,
    status: 200,
    headers: { get: () => 'application/json' },
    json: async () => ({}),
})

let fetchMock: ReturnType<typeof vi.fn>

const urls = (): string[] => fetchMock.mock.calls.map(c => String(c[0]))

beforeEach(() => {
    setActivePinia(createPinia())
    fetchMock = vi.fn(async () => jsonResponse())
    vi.stubGlobal('fetch', fetchMock)
})

afterEach(() => {
    vi.unstubAllGlobals()
})

describe('useFindings period scoping', () => {
    it('sends from/to on every endpoint the surface uses', async () => {
        const api = useFindings({ from: '2025-01-01', to: '2025-03-31' })

        await api.fetchMetrics('lite', 'acme/api')
        await api.fetchStats('acme/api')
        await api.fetchFindings({ page: 1, fullName: 'acme/api' })
        await api.fetchTimeline('30d', 'acme/api')

        expect(urls()).toHaveLength(4)
        for (const url of urls()) {
            expect(url).toContain('from=2025-01-01')
            expect(url).toContain('to=2025-03-31')
            // The period must not displace the scope it travels with.
            expect(url).toContain('fullName=acme%2Fapi')
        }
    })

    it('emits exactly the requests it always did when unbounded', async () => {
        const api = useFindings()

        await api.fetchStats('acme/api')
        await api.fetchFindings({ page: 2 })

        expect(urls()[0]).toBe('/api/site/v1/findings/stats?fullName=acme%2Fapi')
        expect(urls()[1]).toBe('/api/site/v1/findings?page=2&perPage=50')
    })

    it('lets one list request narrow the period to a week without touching the tiles', async () => {
        const api = useFindings({ from: '2025-01-01', to: '2025-03-31' })

        await api.fetchFindings({ page: 1, from: '2025-02-03', to: '2025-02-09' })
        await api.fetchStats()

        expect(urls()[0]).toContain('from=2025-02-03')
        expect(urls()[0]).toContain('to=2025-02-09')
        expect(urls()[1]).toContain('from=2025-01-01')
    })

    it('carries the period into an export, so it matches the page it was taken from', async () => {
        const api = useFindings({ from: '1735689600000', to: '1743465599999' })
        fetchMock.mockResolvedValue({
            ok: true,
            status: 200,
            headers: { get: (h: string) => (h === 'content-type' ? 'text/csv' : null) },
            blob: async () => new Blob(['a,b']),
        })

        await api.exportFindings({ format: 'csv', scope: 'view' })

        expect(urls()[0]).toContain('from=1735689600000')
        expect(urls()[0]).toContain('to=1743465599999')
    })
})
