// A 503/504 that carries Retry-After means "still computing, ask again"; anything else is final.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { fetchWarming, warmingDelayMs } from './fetch-warming'

const resp = (status: number, retryAfter?: string): Response => new Response('{}', {
    status,
    headers: retryAfter === undefined ? {} : { 'Retry-After': retryAfter },
})

let fetchMock: ReturnType<typeof vi.fn>

beforeEach(() => {
    vi.useFakeTimers()
    fetchMock = vi.fn()
    vi.stubGlobal('fetch', fetchMock)
})

afterEach(() => {
    vi.useRealTimers()
    vi.unstubAllGlobals()
})

describe('fetchWarming', () => {
    it('retries 504 with Retry-After until the warmed answer arrives', async () => {
        fetchMock.mockResolvedValueOnce(resp(504, '5')).mockResolvedValueOnce(resp(504, '5')).mockResolvedValueOnce(resp(200))
        const pending = fetchWarming('/x')
        await vi.advanceTimersByTimeAsync(5000)
        await vi.advanceTimersByTimeAsync(5000)

        expect((await pending).status).toBe(200)
        expect(fetchMock).toHaveBeenCalledTimes(3)
    })

    it('does not retry a 504 without Retry-After (an infrastructure timeout is final)', async () => {
        fetchMock.mockResolvedValue(resp(504))

        expect((await fetchWarming('/x')).status).toBe(504)
        expect(fetchMock).toHaveBeenCalledTimes(1)
    })

    it('never retries a write', async () => {
        fetchMock.mockResolvedValue(resp(503, '1'))

        expect((await fetchWarming('/x', { method: 'POST' })).status).toBe(503)
        expect(fetchMock).toHaveBeenCalledTimes(1)
    })

    it('gives up after the retry budget and hands back the last response', async () => {
        fetchMock.mockResolvedValue(resp(503, '1'))
        const pending = fetchWarming('/x', undefined, 2)
        await vi.advanceTimersByTimeAsync(5000)

        expect((await pending).status).toBe(503)
        expect(fetchMock).toHaveBeenCalledTimes(3)
    })

    it('stops waiting when aborted', async () => {
        fetchMock.mockResolvedValue(resp(503, '5'))
        const controller = new AbortController()
        const pending = fetchWarming('/x', { signal: controller.signal })
        await vi.advanceTimersByTimeAsync(100)
        controller.abort()

        expect((await pending).status).toBe(503)
        expect(fetchMock).toHaveBeenCalledTimes(1)
    })

    it('caps a hostile Retry-After', () => {
        expect(warmingDelayMs(resp(503, '3600'))).toBe(8000)
        expect(warmingDelayMs(resp(200, '5'))).toBeNull()
    })
})
