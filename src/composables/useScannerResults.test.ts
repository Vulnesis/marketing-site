// call() is internal to useScannerResults(), so its response contract is
// characterised here through the public fetch helpers that wrap it.
import { afterEach, describe, expect, it, vi } from 'vitest'
import { useScannerResults } from './useScannerResults'
import { jsonResponse } from '@/test/helpers/json-response'

const auth = vi.hoisted(() => ({ authHeaders: () => ({ Authorization: 'Bearer t' }), logout: vi.fn() }))

vi.mock('@/stores/vdb-auth', () => ({ useVdbAuthStore: () => auth }))

const stubFetch = (respond: (url: string, init?: RequestInit) => Response | Promise<Response>) => {
    const mock = vi.fn(async (url: string, init?: RequestInit) => respond(url, init))

    vi.stubGlobal('fetch', mock)

    return mock
}

const sentUrl = (mock: ReturnType<typeof stubFetch>): URL =>
    new URL(mock.mock.calls[0]?.[0] ?? '', 'https://vulnetix.test')

afterEach(() => {
    vi.unstubAllGlobals()
    auth.logout.mockClear()
})

describe('call()', () => {
    it('signs the user out and reports a session expiry on a 401', async () => {
        stubFetch(() => jsonResponse({ error: 'unauthenticated' }, 401))

        expect(await useScannerResults().fetchSnapshot('u1')).toEqual({ error: 'Session expired' })
        expect(auth.logout).toHaveBeenCalled()
    })

    it('maps a 405 to the endpoint-pending placeholder', async () => {
        stubFetch(() => jsonResponse({ error: 'method not allowed' }, 405))

        expect(await useScannerResults().fetchSnapshot('u1')).toEqual({ notImplemented: true })
    })

    it('reports a record miss when a 404 carries a JSON error body', async () => {
        stubFetch(() => jsonResponse({ error: 'not found' }, 404))

        expect(await useScannerResults().fetchSnapshot('u1')).toEqual({ notFound: true, error: 'not found' })
    })

    it('maps a 404 with a blank or unparseable body to the endpoint-pending placeholder', async () => {
        stubFetch(() => new Response('', { status: 404, headers: { 'content-type': 'application/json' } }))
        expect(await useScannerResults().fetchSnapshot('u1')).toEqual({ notImplemented: true })

        stubFetch(() => new Response('<html>gone</html>', { status: 404, headers: { 'content-type': 'text/html' } }))
        expect(await useScannerResults().fetchSnapshot('u1')).toEqual({ notImplemented: true })
    })

    it('leaves the body null on a non-JSON failure and reports the status', async () => {
        stubFetch(() => new Response('Internal Server Error', { status: 500, headers: { 'content-type': 'text/plain' } }))

        expect(await useScannerResults().fetchSnapshot('u1')).toEqual({ error: 'HTTP 500' })
    })

    it('prefers the error a JSON failure body carries over the status', async () => {
        stubFetch(() => jsonResponse({ error: 'org disabled' }, 503))

        expect(await useScannerResults().fetchSnapshot('u1')).toEqual({ error: 'org disabled' })
    })

    it('returns the parsed body of a JSON response and signs the request with the auth headers', async () => {
        const mock = stubFetch(() => jsonResponse({ snapshot: { uuid: 'u1' } }))

        expect(await useScannerResults().fetchSnapshot('u1')).toEqual({ data: { snapshot: { uuid: 'u1' } } })
        expect((mock.mock.calls[0]?.[1]?.headers as Record<string, string>).Authorization).toBe('Bearer t')
    })

    it('keeps the body null when a JSON response cannot be parsed', async () => {
        stubFetch(() => new Response('{broken', { status: 200, headers: { 'content-type': 'application/json' } }))

        expect(await useScannerResults().fetchSnapshot('u1')).toEqual({ data: null })
    })

    it('treats a missing content type as non-JSON and keeps the body null', async () => {
        stubFetch(() => new Response(null, { status: 200 }))

        expect(await useScannerResults().fetchSnapshot('u1')).toEqual({ data: null })
    })

    it('reports a thrown error by its message', async () => {
        stubFetch(() => { throw new TypeError('offline') })

        expect(await useScannerResults().fetchSnapshot('u1')).toEqual({ error: 'offline' })
    })

    it('falls back to a generic message when the failure is not an Error', async () => {
        stubFetch(() => Promise.reject('socket closed'))

        expect(await useScannerResults().fetchSnapshot('u1')).toEqual({ error: 'Network error' })
    })
})

describe('the query-string builders', () => {
    it('pages snapshots at twenty per page by default and omits every unused filter', async () => {
        const mock = stubFetch(() => jsonResponse({ entries: [], pagination: { page: 1, perPage: 20, totalRows: 0, totalPages: 0 } }))

        await useScannerResults().fetchSnapshots({})

        expect(mock.mock.calls[0]?.[0]).toBe('/api/site/v1/scanner-results?page=1&perPage=20')
    })

    it('joins the categories with commas and carries every snapshot filter it is given', async () => {
        const mock = stubFetch(() => jsonResponse({ entries: [], pagination: { page: 3, perPage: 50, totalRows: 0, totalPages: 0 } }))

        await useScannerResults().fetchSnapshots({
            page: 3,
            perPage: 50,
            category: ['SCA', 'SAST'],
            search: 'log4j',
            since: 1_000,
            until: 2_000,
            from: '2026-01-01',
            to: '2026-01-31',
        })

        const q = sentUrl(mock).searchParams

        expect(q.get('page')).toBe('3')
        expect(q.get('perPage')).toBe('50')
        expect(q.get('category')).toBe('SCA,SAST')
        expect(q.get('search')).toBe('log4j')
        expect(q.get('since')).toBe('1000')
        expect(q.get('until')).toBe('2000')
        expect(q.get('from')).toBe('2026-01-01')
        expect(q.get('to')).toBe('2026-01-31')
    })

    it('pages repo groups at ten per page by default', async () => {
        const mock = stubFetch(() => jsonResponse({ entries: [], pagination: { page: 1, perPage: 10, totalRows: 0, totalPages: 0 } }))

        await useScannerResults().fetchGroups({})

        expect(mock.mock.calls[0]?.[0]).toBe('/api/site/v1/scanner-results/groups?page=1&perPage=10')
    })

    it('keeps a repo name with a slash whole as a query param on the branch view', async () => {
        const mock = stubFetch(() => jsonResponse({ repo: 'acme/app', branch: 'main', rows: [] }))

        await useScannerResults().fetchGroupRows('acme/app', 'main', ['LINT'], 'todo')

        const u = sentUrl(mock)

        expect(u.pathname).toBe('/api/site/v1/scanner-results/groups/rows')
        expect(u.searchParams.get('repo')).toBe('acme/app')
        expect(u.searchParams.get('branch')).toBe('main')
        expect(u.searchParams.get('category')).toBe('LINT')
        expect(u.searchParams.get('search')).toBe('todo')
    })

    it('pages a repo history at twenty-five per page inside the group', async () => {
        const mock = stubFetch(() => jsonResponse({ entries: [], pagination: { page: 1, perPage: 25, totalRows: 0, totalPages: 0 } }))

        await useScannerResults().fetchGroupHistory({ repo: 'acme/app' })

        const u = sentUrl(mock)

        expect(u.pathname).toBe('/api/site/v1/scanner-results/groups/history')
        expect(u.searchParams.get('repo')).toBe('acme/app')
        expect(u.searchParams.get('page')).toBe('1')
        expect(u.searchParams.get('perPage')).toBe('25')
        expect(u.searchParams.has('branch')).toBe(false)
        expect(u.searchParams.has('category')).toBe(false)
    })

    it('narrows a repo history by branch, category and search when given', async () => {
        const mock = stubFetch(() => jsonResponse({ entries: [], pagination: { page: 2, perPage: 5, totalRows: 0, totalPages: 0 } }))

        await useScannerResults().fetchGroupHistory({ repo: 'acme/app', branch: 'main', page: 2, perPage: 5, category: ['SECRETS'], search: 'aws key' })

        const q = sentUrl(mock).searchParams

        expect(q.get('branch')).toBe('main')
        expect(q.get('page')).toBe('2')
        expect(q.get('perPage')).toBe('5')
        expect(q.get('category')).toBe('SECRETS')
        expect(q.get('search')).toBe('aws key')
    })
})
