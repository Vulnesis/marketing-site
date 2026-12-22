import { defineStore } from 'pinia'
import { computed, ref, watch } from 'vue'
import { useVdbAuthStore } from '@/stores/vdb-auth'
import { now } from '@/lib/dashboard-cache/clock'
import { approxBytes, isPersistable, selectEvictions } from '@/lib/dashboard-cache/budget'
import { clearMemory, entries, type CacheEntry } from '@/lib/dashboard-cache/memory'
import {
    canRefresh,
    clearRefreshStamps,
    nextRefreshAt as nextRefreshAtFor,
    stampScope,
    stampsForOrg,
    type ScopeStamps,
} from '@/lib/dashboard-cache/refresh-throttle'
import { createDashboardCacheStorage, purgeDashboardCacheDatabase } from '@/lib/dashboard-cache/storage'
import { __setPurgeSink } from '@/lib/dashboard-cache/invalidate'
import type { CacheDomain } from '@/lib/dashboard-cache/domains'
import type { PersistedEntry } from '@/lib/dashboard-cache/types'

// Policy and metadata for the dashboard's persisted cache. The payloads
// themselves live in lib/dashboard-cache/memory.ts, deliberately outside Vue's
// reactivity (see the header there).
//
// One org at a time: there is no org-switch flow in this app (one JWT = one
// org), so a change of orgId means a whole new session, and the previous org's
// memory is dropped rather than kept alongside.

const ANONYMOUS = 'anonymous'

const WRITE_DEBOUNCE_MS = 400

const prefixFor = (orgId: string): string => `${orgId}:`

export const useDashboardCacheStore = defineStore('dashboard-cache', () => {
    const auth = useVdbAuthStore()
    const storage = createDashboardCacheStorage()

    const hydrating = ref(false)
    const hydratedOrg = ref<string | null>(null)
    const stamps = ref<ScopeStamps>({})
    const tier = ref<'indexeddb' | 'memory'>(storage.tier)

    /** Qualified key -> fetched-at, for every source currently mounted. */
    const live = ref(new Map<string, number>())

    let hydrationGeneration = 0
    let readyPromise: Promise<void> = Promise.resolve()

    // ── persistence ───────────────────────────────────────────────────────────

    const dirty = new Map<string, CacheEntry>()
    let writeTimer: ReturnType<typeof setTimeout> | null = null

    // Tracks the flush in progress. A purge must wait for it: the debounced
    // writer holds a pre-purge snapshot of the rows, and letting it land
    // afterwards resurrects on disk exactly what the purge just deleted.
    let flushing: Promise<void> = Promise.resolve()

    const toRow = (key: string, entry: CacheEntry, org: string): PersistedEntry => ({
        k: key,
        o: org,
        s: entry.scope,
        d: entry.domain,
        ...(entry.notImplemented ? { n: true as const } : { v: entry.value }),
        at: entry.at,
        u: entry.usedAt,
        b: entry.bytes,
    })

    async function runFlush(): Promise<void> {
        if (writeTimer) { clearTimeout(writeTimer)
            writeTimer = null }

        const org = hydratedOrg.value
        if (!org || !dirty.size) { dirty.clear()

            return }

        const rows: PersistedEntry[] = []
        for (const [key, entry] of dirty) rows.push(toRow(key, entry, org))
        dirty.clear()

        await storage.putMany(rows)

        // Evict on the same idle tick, using what memory knows about this org.
        const prefix = prefixFor(org)
        const sized: { k: string; u: number; b: number }[] = []
        for (const [key, entry] of entries) {
            if (entry.persisted && key.startsWith(prefix)) sized.push({ k: key, u: entry.usedAt, b: entry.bytes })
        }

        const doomed = selectEvictions(sized)
        if (!doomed.length) return

        for (const key of doomed) {
            const entry = entries.get(key)
            if (entry) entry.persisted = false
        }
        await storage.deleteMany(doomed)
    }

    function flushWrites(): Promise<void> {
        flushing = runFlush()

        return flushing
    }

    function scheduleWrite(): void {
        if (writeTimer) return

        writeTimer = setTimeout(() => {
            writeTimer = null
            void flushWrites()
        }, WRITE_DEBOUNCE_MS)
    }

    if (typeof document !== 'undefined') {
        // A reload or a closed tab must not lose the responses this visit paid for.
        document.addEventListener('visibilitychange', () => {
            if (document.visibilityState === 'hidden') void flushWrites()
        })
        window.addEventListener('pagehide', () => { void flushWrites() })
    }

    // ── hydration ─────────────────────────────────────────────────────────────

    async function hydrate(org: string, generation: number): Promise<void> {
        const rows = await storage.getByPrefix(prefixFor(org))

        // A newer org (or a logout) started while we were reading: discard.
        if (generation !== hydrationGeneration) return

        for (const row of rows) {
            entries.set(row.k, {
                value: row.v,
                notImplemented: row.n,
                domain: row.d ?? 'other',
                at: row.at,
                usedAt: row.u,
                scope: row.s,
                bytes: row.b,
                persisted: true,
            })
        }

        hydratedOrg.value = org
        hydrating.value = false
    }

    watch(() => auth.orgId, org => {
        hydrationGeneration++
        dirty.clear()
        clearMemory()
        live.value.clear()
        stamps.value = stampsForOrg(org)
        hydratedOrg.value = null

        // Signed out: nothing is read from disk and nothing is written to it.
        if (!org) {
            hydrating.value = false
            readyPromise = Promise.resolve()

            return
        }

        hydrating.value = true
        readyPromise = hydrate(org, hydrationGeneration)
    }, { immediate: true })

    /** Resolves once this org's rows are in memory. Already resolved when signed out. */
    function ready(): Promise<void> {
        return readyPromise
    }

    // ── entries ───────────────────────────────────────────────────────────────

    function get(key: string): CacheEntry | undefined {
        return entries.get(key)
    }

    /**
     * Record a successful response. Sizing happens here, once, rather than on
     * the paint path; errors and signed-out responses are never persisted.
     */
    function put(key: string, entry: CacheEntry, persist = true): void {
        const org = hydratedOrg.value

        // `persist: false` is how a free-text search result stays in memory for
        // the session without spending the org's disk budget on a key nobody
        // will type twice.
        if (!org || entry.error || !persist) return
        if (!key.startsWith(prefixFor(org))) return

        entry.bytes = approxBytes(entry.notImplemented ? null : entry.value)
        entry.persisted = isPersistable(entry.bytes)
        if (!entry.persisted) return

        dirty.set(key, entry)
        scheduleWrite()
    }

    function drop(key: string): void {
        entries.delete(key)
        dirty.delete(key)
        live.value.delete(key)
        void storage.deleteMany([key])
    }

    /**
     * The disk half of a post-write purge. lib/dashboard-cache/invalidate.ts has
     * already swept memory synchronously by the time this runs.
     */
    async function purgeDomains(domains: readonly CacheDomain[]): Promise<void> {
        for (const [key, entry] of [...dirty]) {
            if (domains.includes(entry.domain)) dirty.delete(key)
        }

        // The live index feeds the "Updated ..." line; anything swept from
        // memory is no longer on screen.
        for (const key of [...live.value.keys()]) {
            if (!entries.has(key)) live.value.delete(key)
        }

        const org = hydratedOrg.value
        if (!org) return

        // A flush that started before the purge is holding pre-purge rows. Let
        // it land first, or it writes back exactly what we just deleted.
        await flushing
        await storage.deleteByDomains(org, domains)
    }

    __setPurgeSink(domains => { void purgeDomains(domains) })

    // ── force refresh ─────────────────────────────────────────────────────────

    function scopeStamp(scope: string): number {
        return stamps.value[scope] ?? 0
    }

    function canForceRefresh(scope: string, at: number = now()): boolean {
        return canRefresh(stamps.value, scope, at)
    }

    function nextRefreshAt(scope: string): number {
        return nextRefreshAtFor(stamps.value, scope)
    }

    /**
     * Spend this scope's hourly token. Returns false while cooling down.
     *
     * Stamping is the whole mechanism: every entry in the scope is now older
     * than the stamp, so mounted sources revalidate through their watch and
     * unmounted ones revalidate when they lazily mount. Persisted rows are
     * deliberately left in place, clearing them would blank the page into
     * skeletons, which is the regression this feature exists to remove.
     *
     * Known race: a request already in flight resolves with `at` after the
     * stamp and therefore counts as fresh, so genuinely pre-click data can
     * survive one click. Aborting everything in flight instead would trade a
     * rare staleness for guaranteed wasted requests.
     */
    function forceRefresh(scope: string): boolean {
        const at = now()
        if (!canForceRefresh(scope, at)) return false

        stamps.value = stampScope(auth.orgId, scope, at)

        return true
    }

    // ── live index (the header's "Updated ..." line) ───────────────────────────

    function markLive(key: string, at: number): void {
        live.value.set(key, at)
    }

    function clearLive(key: string): void {
        live.value.delete(key)
    }

    const oldestLiveAt = computed<number | null>(() => {
        let oldest: number | null = null
        for (const at of live.value.values()) {
            if (oldest === null || at < oldest) oldest = at
        }

        return oldest
    })

    // ── purging ───────────────────────────────────────────────────────────────

    async function purgeCurrentOrg(): Promise<void> {
        const org = hydratedOrg.value
        if (!org) return

        const prefix = prefixFor(org)

        dirty.clear()
        clearMemory(prefix)
        live.value.clear()
        await storage.deleteByPrefix(prefix)
    }

    function purgeEverything(): void {
        hydrationGeneration++
        dirty.clear()
        clearMemory()
        live.value.clear()
        stamps.value = {}
        hydratedOrg.value = null
        purgeDashboardCacheDatabase()
        clearRefreshStamps()
    }

    return {
        hydrating,
        hydratedOrg,
        stamps,
        live,
        tier,
        ready,
        get,
        put,
        drop,
        scopeStamp,
        canForceRefresh,
        nextRefreshAt,
        forceRefresh,
        markLive,
        clearLive,
        oldestLiveAt,
        flushWrites,
        purgeDomains,
        purgeCurrentOrg,
        purgeEverything,
        namespace: (): string => auth.orgId || ANONYMOUS,
    }
})
