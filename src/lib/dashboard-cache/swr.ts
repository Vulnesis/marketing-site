// The two pieces every cached source must share, whichever composable drives it.
//
// The concurrency budget is one budget on purpose: FindingsAnalysis fires 16
// datasets while its page's list fires two, and a per-composable semaphore would
// put 20 requests in flight against a browser's six-per-host connection limit.
//
// The freshness rule is here for the same reason: two copies of
// `at >= stamp && now - at < maxAge` would drift, and the drift would show up as
// a page that silently ignores the force-refresh button.

import { now } from './clock'
import { ERROR_TTL_MS, TWELVE_HOURS_MS } from './types'
import type { CacheEntry } from './memory'
import type { CacheDomain } from './domains'

const MAX_CONCURRENT = 4

let active = 0
const queue: QueueEntry[] = []

interface QueueEntry {
    resolve: () => void
    reject: (reason: Error) => void
    signal: AbortSignal
    abort: () => void
}

export const abortError = (): Error => {
    const error = new Error('Dashboard request cancelled')

    error.name = 'AbortError'

    return error
}

export const acquire = (signal: AbortSignal): Promise<void> => {
    if (signal.aborted) return Promise.reject(abortError())
    if (active < MAX_CONCURRENT) {
        active++

        return Promise.resolve()
    }

    return new Promise<void>((resolve, reject) => {
        const entry: QueueEntry = {
            resolve,
            reject,
            signal,
            abort: () => {
                const index = queue.indexOf(entry)
                if (index >= 0) queue.splice(index, 1)
                reject(abortError())
            },
        }

        signal.addEventListener('abort', entry.abort, { once: true })
        queue.push(entry)
    })
}

export const release = (): void => {
    active = Math.max(0, active - 1)

    while (queue.length) {
        const next = queue.shift()
        if (!next) return
        next.signal.removeEventListener('abort', next.abort)
        if (next.signal.aborted) continue
        active++
        next.resolve()

        return
    }
}

/**
 * May this entry be painted without asking the server again?
 *
 * Two independent clocks. `maxAge` is age: 0 means "never current", so a
 * worklist paints its cached rows and refreshes behind them. `stamp` is the
 * scope's last forced refresh, which retires every entry fetched before it
 * without having to enumerate a single key.
 */
export const isFresh = (entry: CacheEntry, maxAge: number, stamp: number): boolean => {
    const ttl = entry.error ? ERROR_TTL_MS : maxAge

    return now() - entry.at < ttl && entry.at >= stamp
}

export const DEFAULT_MAX_AGE = TWELVE_HOURS_MS

/** A settled response, ready for the cache. Sizing happens later, off this path. */
export const makeEntry = (
    fields: Partial<CacheEntry>,
    domain: CacheDomain,
    scope: string,
    at: number = now(),
): CacheEntry => ({
    ...fields,
    domain,
    at,
    usedAt: at,
    scope,
    bytes: 0,
    persisted: false,
})
