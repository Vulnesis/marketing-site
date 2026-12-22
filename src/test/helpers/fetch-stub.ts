import { afterEach, beforeEach, vi } from 'vitest'
import type { Mock } from 'vitest'

/**
 * A global `fetch` stub for one suite. Call it at the top of a `describe` (or
 * of the file). Before each test it clears the mock, answers every request
 * with `fallback()` when one is given, and installs the mock as the global
 * `fetch`. After each test it restores the globals, so neither the stub nor
 * its queued answers leak into the next test or file.
 *
 * Tests queue answers on the returned mock as usual
 * (`mockResolvedValueOnce(jsonResponse(...))`) and read `mock.calls`.
 */
export const stubFetch = (fallback?: () => Response): Mock => {
    const fetchMock = vi.fn()

    beforeEach(() => {
        fetchMock.mockReset()
        if (fallback) fetchMock.mockImplementation(async () => fallback())
        vi.stubGlobal('fetch', fetchMock)
    })

    afterEach(() => {
        vi.unstubAllGlobals()
    })

    return fetchMock
}
