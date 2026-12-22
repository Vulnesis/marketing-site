// Shapes shared by the dashboard cache's storage adapters, budget maths and the
// Pinia store. Kept free of Vue/Pinia so the pure parts stay directly testable
// and so stores/vdb-auth.ts can import the purge helpers without a module cycle.

import type { CacheDomain } from './domains'

export const CACHE_DB_NAME = 'vdb-dashboard-cache'

/**
 * Doubles as the schema version. Bumping it drops every cached payload in
 * onupgradeneeded: unlike the dashboard layout there is nothing here that is
 * expensive for the user to recreate, so a clean drop beats a migration.
 */
export const CACHE_DB_VERSION = 2

export const CACHE_STORE = 'entries'

/**
 * Index over [org, domain], so purging a domain after a write is a keys-only
 * lookup. Reading the rows to filter them in JS would structured-clone up to
 * 8MiB of list payloads on the interaction path of every triage click.
 */
export const CACHE_INDEX_ORG_DOMAIN = 'od'

/**
 * How long a cached response is considered current. Under this, the dashboard
 * paints from cache and issues no request at all; over it, the stale value is
 * painted anyway and refreshed in the background.
 */
export const TWELVE_HOURS_MS = 43_200_000

/** A failed fetch is retryable quickly; it is also never persisted. */
export const ERROR_TTL_MS = 5_000

/**
 * One persisted response. Field names are short because they are repeated on
 * every row; values go through structured clone, never JSON.
 */
export interface PersistedEntry {

    /** Primary key: the qualified key, `${orgId}:${sourceKey}`. */
    k: string

    /** Owning org. Redundant with k's prefix, but explicit and cheap. */
    o: string

    /** '' = org-wide, otherwise the repository fullName. */
    s: string

    /**
     * Which data model this belongs to. Persisted rather than recomputed: at
     * hydration there is no source object to ask, only rows.
     */
    d: CacheDomain

    /** The payload. Absent when `n` is set. */
    v?: unknown

    /** Endpoint answered 404/405: worth persisting so we stop re-poking it. */
    n?: true

    /** Fetched-at, epoch ms. The freshness clock. */
    at: number

    /** Last-used, epoch ms. The LRU clock. */
    u: number

    /** Approximate serialised size, measured once at write time. */
    b: number
}

export interface DashboardCacheStorage {
    readonly tier: 'indexeddb' | 'memory'
    getByPrefix(prefix: string): Promise<PersistedEntry[]>
    putMany(rows: readonly PersistedEntry[]): Promise<void>
    deleteMany(keys: readonly string[]): Promise<void>
    deleteByPrefix(prefix: string): Promise<void>
    deleteByDomains(org: string, domains: readonly CacheDomain[]): Promise<void>
    clear(): Promise<void>
}
