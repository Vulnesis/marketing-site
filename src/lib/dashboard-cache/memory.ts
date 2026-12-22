// The in-memory half of the dashboard cache: what useDashboardSource reads on
// every paint.
//
// Deliberately a plain Map rather than store state. Hydration drops ~40
// vulnerability payloads in at once, and handing those to a ref()/reactive()
// would deep-proxy every nested array on the boot path, which is the exact cost
// this feature exists to remove. The Pinia store owns the policy and the small
// reactive metadata; the payloads live here.
//
// In-flight requests are tracked separately from cached values. They used to
// share one record, but stale-while-revalidate needs the previous value to stay
// readable for the whole duration of its own refresh.

import type { CacheDomain } from './domains'

export interface CacheEntry {
    value?: unknown
    error?: string
    notImplemented?: boolean

    /** Which data model this belongs to; what a post-write purge matches on. */
    domain: CacheDomain

    /** Fetched-at, epoch ms: the freshness clock. */
    at: number

    /** Last-used, epoch ms: the LRU clock for eviction. */
    usedAt: number

    /** '' = org-wide, otherwise the repository fullName. */
    scope: string

    bytes: number

    /** False when the payload was too big, or storage rejected the write. */
    persisted: boolean
}

export interface InflightEntry {
    promise: Promise<void>
    controller: AbortController

    /**
     * Domain of the request in flight. A write landing mid-refresh has to abort
     * that refresh, or the pre-write response wins the race and repopulates the
     * cache the purge just cleared.
     */
    domain: CacheDomain

    /** Sources currently waiting on this request; empty means nobody wants it. */
    owners: Set<number>
}

/** Insertion order is LRU order: touch() re-inserts at the end. */
export const entries = new Map<string, CacheEntry>()

const inflight = new Map<string, InflightEntry>()

// Larger than the disk budget (300 entries) on purpose: the dashboard alone
// holds ~85, and nine findings pages add list/metric/stats keys plus 18 analysis
// datasets each. Memory being a superset of disk for the hydrated org is also
// what lets a domain purge sweep the store's pending-write queue completely.
export const MAX_MEMORY_ENTRIES = 512

export function getInflight(key: string): InflightEntry | undefined {
    return inflight.get(key)
}

export function trackInflight(key: string, record: InflightEntry): void {
    inflight.set(key, record)
}

/**
 * Forget a request, but only if it is still the one that owns the key.
 *
 * The identity check is the guarantee that a cancelled or superseded request
 * cannot evict, or overwrite, the result of the request that replaced it.
 */
export function untrackInflight(key: string, record: InflightEntry): boolean {
    if (inflight.get(key) !== record) return false

    inflight.delete(key)

    return true
}

export function inflightKeys(): string[] {
    return [...inflight.keys()]
}

export function touch(key: string, at: number): void {
    const entry = entries.get(key)
    if (!entry) return

    entry.usedAt = at
    entries.delete(key)
    entries.set(key, entry)
}

/** Bound memory only. Disk has its own, larger budget (see budget.ts). */
export function prune(): void {
    if (entries.size <= MAX_MEMORY_ENTRIES) return

    for (const key of entries.keys()) {
        if (entries.size <= MAX_MEMORY_ENTRIES) return
        if (!inflight.has(key)) entries.delete(key)
    }
}

/**
 * Forget cached values, and abandon the requests filling them.
 *
 * With no prefix this is a full reset (logout, account transitions); with one it
 * is scoped to a single org's `${orgId}:` namespace.
 */
export function clearMemory(prefix?: string): void {
    for (const [key, pending] of inflight) {
        if (prefix && !key.startsWith(prefix)) continue
        pending.controller.abort()
        inflight.delete(key)
    }

    if (!prefix) {
        entries.clear()

        return
    }

    for (const key of [...entries.keys()]) {
        if (key.startsWith(prefix)) entries.delete(key)
    }
}
