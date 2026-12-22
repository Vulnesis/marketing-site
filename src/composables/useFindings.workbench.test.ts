// The requests the workbench adds to the findings API (vdb-site findings_facets.go):
// several tiles at once (`filters=`), the severity counts (`/facets`), the
// severity-stacked weeks (`/stats?by=severity`) and one bucket's detail
// (`/metric-detail`). A single tile must stay the legacy `filter=` request, so the
// page keeps working against an API that predates the new parameters.
import { createPinia, setActivePinia } from 'pinia'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { useFindings } from './useFindings'

const respond = (status: number, body: unknown = {}, headers: Record<string, string> = {}) => ({
    ok: status >= 200 && status < 300,
    status,
    headers: { get: (name: string): string | null => (name.toLowerCase() === 'content-type' ? 'application/json' : headers[name.toLowerCase()] ?? null) },
    json: async () => body,
})

let fetchMock: ReturnType<typeof vi.fn>

const urls = (): string[] => fetchMock.mock.calls.map(c => String(c[0]))
const queryOf = (url: string): URLSearchParams => new URL(url, 'http://x').searchParams

beforeEach(() => {
    setActivePinia(createPinia())
    fetchMock = vi.fn(async () => respond(200))
    vi.stubGlobal('fetch', fetchMock)
})

afterEach(() => {
    vi.unstubAllGlobals()
})

describe('combined filters on the list and the export', () => {
    it('sends one tile as the legacy filter', async () => {
        await useFindings().fetchFindings({ page: 1, filter: 'reachable' })

        expect(queryOf(urls()[0]).get('filter')).toBe('reachable')
        expect(queryOf(urls()[0]).has('filters')).toBe(false)
    })

    it('sends one entry of a set as the legacy filter too, so an older API still answers', async () => {
        await useFindings().fetchFindings({ page: 1, filters: ['reachable'] })

        expect(queryOf(urls()[0]).get('filter')).toBe('reachable')
        expect(queryOf(urls()[0]).has('filters')).toBe(false)
    })

    it('sends several tiles as filters, in order and without repeats', async () => {
        await useFindings().fetchFindings({ page: 1, filters: ['reachable', 'exploitable', 'reachable'] })

        expect(queryOf(urls()[0]).get('filters')).toBe('reachable,exploitable')
        expect(queryOf(urls()[0]).has('filter')).toBe(false)
    })

    it('sends no filter parameter when none is set', async () => {
        await useFindings().fetchFindings({ page: 1 })

        expect(queryOf(urls()[0]).has('filter')).toBe(false)
        expect(queryOf(urls()[0]).has('filters')).toBe(false)
    })

    it('exports the same set the list shows', async () => {
        fetchMock.mockResolvedValue({ ...respond(200), headers: { get: () => 'text/csv' }, blob: async () => new Blob(['x']) })

        await useFindings().exportFindings({ format: 'csv', scope: 'view', filters: ['malware', 'eol'] })

        expect(queryOf(urls()[0]).get('filters')).toBe('malware,eol')
    })
})

describe('severity counts', () => {
    it('asks /facets for the current filters and scope, never for a severity', async () => {
        await useFindings().fetchFacets({ filters: ['reachable', 'exploitable'], category: 'sca', fullName: 'acme/api', q: 'log4j', from: '2026-10-05', to: '2026-10-11' })

        const url = urls()[0]

        expect(url.startsWith('/api/site/v1/findings/facets?')).toBe(true)
        expect(queryOf(url).get('filters')).toBe('reachable,exploitable')
        expect(queryOf(url).get('category')).toBe('sca')
        expect(queryOf(url).get('fullName')).toBe('acme/api')
        expect(queryOf(url).get('q')).toBe('log4j')
        expect(queryOf(url).has('sev')).toBe(false)
    })

    it('carries the page period and the scanner scope like every other read', async () => {
        await useFindings({ from: '2025-01-01', to: '2025-03-31' }).fetchFacets({})

        expect(queryOf(urls()[0]).get('from')).toBe('2025-01-01')
        expect(queryOf(urls()[0]).get('to')).toBe('2025-03-31')
    })

    it('has no query string when nothing narrows it', async () => {
        await useFindings().fetchFacets()

        expect(urls()[0]).toBe('/api/site/v1/findings/facets')
    })

    it('reports a missing endpoint as not implemented so the lens shows no counts', async () => {
        fetchMock.mockResolvedValue(respond(404, {}))

        const res = await useFindings().fetchFacets({})

        expect(res.notImplemented).toBe(true)
        expect(res.data).toBeUndefined()
    })
})

describe('severity-stacked weeks', () => {
    it('keeps the two-argument request exactly as before for every other caller', async () => {
        await useFindings().fetchStats('acme/api', 'sca')

        expect(urls()[0].startsWith('/api/site/v1/findings/stats?')).toBe(true)
        expect(queryOf(urls()[0]).has('by')).toBe(false)
        expect(queryOf(urls()[0]).get('fullName')).toBe('acme/api')
        expect(queryOf(urls()[0]).get('category')).toBe('sca')
    })

    it('asks for by=severity under the same filters when the workbench passes options', async () => {
        await useFindings().fetchStats('acme/api', 'sca', undefined, { filters: ['malware', 'reachable'], sev: 'high', q: 'x', states: ['open'] })

        const q = queryOf(urls()[0])

        expect(q.get('by')).toBe('severity')
        expect(q.get('filters')).toBe('malware,reachable')
        expect(q.get('sev')).toBe('high')
        expect(q.get('q')).toBe('x')
        expect(q.get('states')).toBe('open')
        expect(q.get('category')).toBe('sca')
        expect(q.get('fullName')).toBe('acme/api')
    })

    it('does not send the picked week: the chart keeps the year around it', async () => {
        await useFindings().fetchStats(undefined, undefined, undefined, { filter: 'open' })

        expect(queryOf(urls()[0]).has('from')).toBe(false)
        expect(queryOf(urls()[0]).has('to')).toBe(false)
    })
})

describe('one bucket for the dashboard panel', () => {
    it('asks for the bucket and a limit under the repository scope', async () => {
        await useFindings().fetchMetricDetail('exploitable', { fullName: 'acme/api', limit: 8 })

        const url = urls()[0]

        expect(url.startsWith('/api/site/v1/findings/metric-detail?')).toBe(true)
        expect(queryOf(url).get('metric')).toBe('exploitable')
        expect(queryOf(url).get('limit')).toBe('8')
        expect(queryOf(url).get('fullName')).toBe('acme/api')
    })

    it('returns the items and the trend', async () => {
        fetchMock.mockResolvedValue(respond(200, { metric: 'malware', total: 2, items: [], trend: [{ week: '2026-10-05', count: 1 }] }))

        const res = await useFindings().fetchMetricDetail('malware')

        expect(res.data?.total).toBe(2)
        expect(res.data?.trend).toHaveLength(1)
    })

    it('reports an unknown metric as the 400 the API sent, not as an empty queue', async () => {
        fetchMock.mockResolvedValue(respond(400, { error: 'unknown metric' }))

        const res = await useFindings().fetchMetricDetail('malware')

        expect(res.error).toBe('unknown metric')
    })

    it('retries a warming 503 and then reports it as a warming error', async () => {
        vi.useFakeTimers()
        fetchMock.mockResolvedValue(respond(503, {}, { 'retry-after': '1' }))

        const pending = useFindings().fetchMetricDetail('fixable')

        await vi.advanceTimersByTimeAsync(10_000)
        const res = await pending

        vi.useRealTimers()
        expect(res.error).toBe('HTTP 503')
        expect(fetchMock.mock.calls.length).toBeGreaterThan(1)
    })
})
