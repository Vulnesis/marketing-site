// The API answers 503 + Retry-After while it is still computing an aggregate it keeps working on
// after the request gives up. The findings client treats that as "ask again": it retries GETs a
// few times before showing an error, and a user navigating away cancels the wait.
import { createPinia, setActivePinia } from 'pinia'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { useFindings } from './useFindings'

const respond = (status: number, retryAfter?: string, body: unknown = {}) => ({
    ok: status >= 200 && status < 300,
    status,
    headers: {
        get: (name: string) => {
            if (name.toLowerCase() === 'content-type') return 'application/json'
            if (name.toLowerCase() === 'retry-after') return retryAfter ?? null

            return null
        },
    },
    json: async () => body,
})

let fetchMock: ReturnType<typeof vi.fn>

beforeEach(() => {
    vi.useFakeTimers()
    setActivePinia(createPinia())
    fetchMock = vi.fn()
    vi.stubGlobal('fetch', fetchMock)
})

afterEach(() => {
    vi.useRealTimers()
    vi.unstubAllGlobals()
})

describe('useFindings warming retries', () => {
    it('retries a 503 with Retry-After and returns the warmed result', async () => {
        fetchMock
            .mockResolvedValueOnce(respond(503, '2', { error: 'dashboard aggregate is being prepared' }))
            .mockResolvedValueOnce(respond(503, '2'))
            .mockResolvedValueOnce(respond(200, undefined, { total: 12 }))

        const pending = useFindings().fetchMetrics('lite')
        await vi.advanceTimersByTimeAsync(2000)
        await vi.advanceTimersByTimeAsync(2000)

        expect(await pending).toEqual({ data: { total: 12 } })
        expect(fetchMock).toHaveBeenCalledTimes(3)
    })

    it('gives up after the retry budget and reports the server message', async () => {
        fetchMock.mockResolvedValue(respond(503, '1', { error: 'dashboard aggregate is being prepared' }))

        const pending = useFindings().fetchMetrics()
        await vi.advanceTimersByTimeAsync(10_000)

        expect(await pending).toEqual({ error: 'dashboard aggregate is being prepared' })
        // First attempt plus three retries, never an unbounded loop.
        expect(fetchMock).toHaveBeenCalledTimes(4)
    })

    it('caps a hostile Retry-After so the page cannot hang', async () => {
        fetchMock
            .mockResolvedValueOnce(respond(503, '3600'))
            .mockResolvedValueOnce(respond(200, undefined, { total: 1 }))

        const pending = useFindings().fetchMetrics()
        await vi.advanceTimersByTimeAsync(6000)

        expect(await pending).toEqual({ data: { total: 1 } })
    })

    it('stops waiting when the request is aborted', async () => {
        fetchMock.mockResolvedValue(respond(503, '5'))
        const controller = new AbortController()

        const pending = useFindings().fetchMetrics(undefined, undefined, undefined, controller.signal)
        await vi.advanceTimersByTimeAsync(100)
        controller.abort()

        expect(await pending).toEqual({ error: 'Request cancelled' })
        expect(fetchMock).toHaveBeenCalledTimes(1)
    })

    it('never retries a write', async () => {
        fetchMock.mockResolvedValue(respond(503, '1', { error: 'busy' }))

        const result = await useFindings().updateTriage('f-1', { analysisState: 'resolved' } as never)

        expect(fetchMock).toHaveBeenCalledTimes(1)
        expect(result).toEqual({ error: 'busy' })
    })

    it('does not retry other statuses', async () => {
        fetchMock.mockResolvedValue(respond(500, undefined, { error: 'query failed' }))

        expect(await useFindings().fetchMetrics()).toEqual({ error: 'query failed' })
        expect(fetchMock).toHaveBeenCalledTimes(1)
    })
})
