import { afterEach, describe, expect, it, vi } from 'vitest'
import { asSource, factoryCall, readFactoryError, writeErrorMessage } from './factory-control-api'
import { jsonResponse } from '@/test/helpers/json-response'

const auth = { authHeaders: () => ({ Authorization: 'Bearer t' }), logout: vi.fn() }

describe('factoryCall', () => {
    afterEach(() => { vi.unstubAllGlobals(); auth.logout.mockClear() })

    it('sends the auth header to the factory base path and returns the data', async () => {
        const fetchMock = vi.fn(async () => jsonResponse({ ok: 1 }))

        vi.stubGlobal('fetch', fetchMock)
        expect(await factoryCall(auth, '/state')).toEqual({ data: { ok: 1 }, status: 200 })

        const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit]

        expect(url).toBe('/api/site/v1/factory/state')
        expect((init.headers as Record<string, string>).Authorization).toBe('Bearer t')
    })

    it('signs out on 401', async () => {
        vi.stubGlobal('fetch', vi.fn(async () => jsonResponse({ error: 'not authenticated' }, 401)))
        expect(await factoryCall(auth, '/state')).toEqual({ error: 'Session expired', status: 401 })
        expect(auth.logout).toHaveBeenCalled()
    })

    it('keeps the code, issues, current copy and reset time of an error', async () => {
        vi.stubGlobal('fetch', vi.fn(async () => jsonResponse({ error: 'stale', code: 'revision_conflict', current: { revision: 5 } }, 409)))

        const r = await factoryCall(auth, '/settings', { method: 'PUT' })

        expect(r).toMatchObject({ error: 'stale', status: 409, code: 'revision_conflict', current: { revision: 5 } })
    })

    it('reports a network failure and rethrows an abort', async () => {
        vi.stubGlobal('fetch', vi.fn(async () => { throw new TypeError('offline') }))
        expect(await factoryCall(auth, '/x')).toEqual({ error: 'offline' })

        const abort = new DOMException('aborted', 'AbortError')

        vi.stubGlobal('fetch', vi.fn(async () => { throw abort }))
        await expect(factoryCall(auth, '/x')).rejects.toBe(abort)
    })
})

describe('readFactoryError', () => {
    it('falls back to the status when there is no body', () => {
        expect(readFactoryError(500, null)).toEqual({ error: 'HTTP 500', notFound: false, status: 500 })
        expect(readFactoryError(404, null).notFound).toBe(true)
        expect(readFactoryError(429, { resetAt: 5, code: 'github_rate_limited' })).toMatchObject({ resetAt: 5, code: 'github_rate_limited' })
    })
})

describe('asSource', () => {
    it('maps a missing route to notImplemented', () => {
        expect(asSource({ error: 'x', notFound: true, status: 404 })).toEqual({ error: 'x', notFound: true, notImplemented: true })
        expect(asSource({ error: 'x', status: 501 }).notImplemented).toBe(true)
        expect(asSource({ error: 'boom', status: 500 }).notImplemented).toBe(false)
        expect(asSource({ data: { a: 1 } })).toEqual({ data: { a: 1 } })
    })
})

describe('writeErrorMessage', () => {
    it('says what a person can do about each failure', () => {
        expect(writeErrorMessage({ error: 'x', status: 403, code: 'forbidden' })).toBe('Only an owner or admin can change this.')
        expect(writeErrorMessage({ error: 'x', status: 403, code: 'locked' })).toBe('That setting is locked.')
        expect(writeErrorMessage({ error: 'x', status: 409, code: 'revision_conflict' })).toMatch(/Your edits are kept/)
        expect(writeErrorMessage({ error: 'x', status: 409, code: 'factory_stopped' })).toMatch(/Resume it/)
        expect(writeErrorMessage({ error: 'already', status: 409, code: 'bad_state' })).toBe('already')
        expect(writeErrorMessage({ error: 'x', status: 422, code: 'grant_missing' })).toMatch(/Secrets Vault/)
        expect(writeErrorMessage({ error: 'x', status: 422, code: 'limit_exceeds_parent' })).toMatch(/above the budget/)
        expect(writeErrorMessage({ error: 'x', status: 422, issues: [{ path: 'a', code: 'c', message: 'One.' }, { path: 'b', code: 'c', message: 'Two.' }] })).toBe('One. Two.')
        expect(writeErrorMessage({ error: 'x', status: 429, code: 'github_share_exhausted', resetAt: Date.UTC(2026, 9, 22, 9, 58) })).toBe('The factory share of the GitHub quota is used up. Try again after 09:58 UTC.')
        expect(writeErrorMessage({ error: 'x', status: 429, code: 'github_rate_limited' })).toBe('GitHub is rate limiting this installation.')
        expect(writeErrorMessage({ error: undefined, status: 500 })).toBe('The change was not saved.')
    })
})

describe('factoryCall caching', () => {
    afterEach(() => vi.unstubAllGlobals())

    const sentInit = (m: ReturnType<typeof vi.fn>): RequestInit => (m.mock.calls[0] as unknown as [string, RequestInit])[1]

    it('revalidates a GET by ETag, so a reload after a write is not answered from the old copy', async () => {
        const m = vi.fn(async () => jsonResponse({ ok: 1 }))

        vi.stubGlobal('fetch', m)
        await factoryCall(auth, '/budgets')
        expect(sentInit(m).cache).toBe('no-cache')
    })

    it('leaves a write alone and lets the caller choose no-store', async () => {
        const w = vi.fn(async () => jsonResponse({ ok: 1 }))

        vi.stubGlobal('fetch', w)
        await factoryCall(auth, '/budgets', { method: 'PUT', body: '{}' })
        expect(sentInit(w).cache).toBeUndefined()

        const s = vi.fn(async () => jsonResponse({ ok: 1 }))

        vi.stubGlobal('fetch', s)
        await factoryCall(auth, '/state', { cache: 'no-store' })
        expect(sentInit(s).cache).toBe('no-store')
    })
})
