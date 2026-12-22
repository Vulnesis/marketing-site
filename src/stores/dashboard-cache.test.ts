import { createPinia, setActivePinia } from 'pinia'
import { nextTick, ref } from 'vue'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { entries } from '@/lib/dashboard-cache/memory'
import { MemoryDashboardCache, __setDashboardCacheStorage } from '@/lib/dashboard-cache/storage'
import { setDashboardClock } from '@/lib/dashboard-cache/clock'
import type { CacheEntry } from '@/lib/dashboard-cache/memory'
import type { CacheDomain } from '@/lib/dashboard-cache/domains'
import type { PersistedEntry } from '@/lib/dashboard-cache/types'
import { installMemoryLocalStorage } from '@/test/helpers/storage'

const orgId = ref<string | null>('org-1')

vi.mock('@/stores/vdb-auth', () => ({
    useVdbAuthStore: () => ({ get orgId() { return orgId.value } }),
}))

const store = installMemoryLocalStorage()

const T0 = 1_700_000_000_000

const row = (k: string, o: string, s = '', d: CacheDomain = 'findings'): PersistedEntry => ({
    k, o, s, d, v: { value: 1 }, at: T0 - 1_000, u: T0 - 1_000, b: 16,
})

const entry = (at = T0, domain: CacheDomain = 'findings'): CacheEntry => ({
    value: { value: 1 }, domain, at, usedAt: at, scope: '', bytes: 0, persisted: false,
})

// Imported after the auth mock is registered.
const { useDashboardCacheStore } = await import('./dashboard-cache')

let storage: MemoryDashboardCache

describe('dashboard-cache store', () => {
    beforeEach(() => {
        store.clear()
        entries.clear()
        orgId.value = 'org-1'
        storage = new MemoryDashboardCache()
        __setDashboardCacheStorage(storage)
        setDashboardClock(() => T0)
        setActivePinia(createPinia())
    })

    afterEach(() => {
        setDashboardClock(null)
        __setDashboardCacheStorage(null)
    })

    it('hydrates the signed-in org into memory and resolves ready()', async () => {
        await storage.putMany([row('org-1:metrics', 'org-1'), row('org-2:metrics', 'org-2')])

        const cache = useDashboardCacheStore()

        expect(cache.hydrating).toBe(true)
        await cache.ready()

        expect(cache.hydratedOrg).toBe('org-1')
        expect(cache.hydrating).toBe(false)
        expect(entries.has('org-1:metrics')).toBe(true)

        // Another org's rows are never read into this session.
        expect(entries.has('org-2:metrics')).toBe(false)
    })

    it('re-hydrates when the org arrives late, dropping the previous generation', async () => {
        orgId.value = null

        const cache = useDashboardCacheStore()

        await cache.ready()

        expect(cache.hydratedOrg).toBe(null)
        entries.set('anonymous:metrics', entry())

        await storage.putMany([row('org-1:metrics', 'org-1')])
        orgId.value = 'org-1'
        await nextTick()
        await cache.ready()

        expect(cache.hydratedOrg).toBe('org-1')
        expect(entries.has('anonymous:metrics')).toBe(false)
        expect(entries.has('org-1:metrics')).toBe(true)
    })

    it('persists a signed-in response but never a signed-out one', async () => {
        const cache = useDashboardCacheStore()

        await cache.ready()

        cache.put('org-1:metrics', entry())
        cache.put('anonymous:metrics', entry())
        await cache.flushWrites()

        expect((await storage.getByPrefix('org-1:')).map(r => r.k)).toEqual(['org-1:metrics'])
        expect(await storage.getByPrefix('anonymous:')).toEqual([])
    })

    it('never persists an error', async () => {
        const cache = useDashboardCacheStore()

        await cache.ready()

        cache.put('org-1:metrics', { ...entry(), error: 'boom' })
        await cache.flushWrites()

        expect(await storage.getByPrefix('org-1:')).toEqual([])
    })

    it('spends one force-refresh token per scope per hour', async () => {
        const cache = useDashboardCacheStore()

        await cache.ready()

        expect(cache.canForceRefresh('')).toBe(true)
        expect(cache.forceRefresh('')).toBe(true)
        expect(cache.scopeStamp('')).toBe(T0)

        expect(cache.forceRefresh('')).toBe(false)
        expect(cache.canForceRefresh('acme/api')).toBe(true)

        setDashboardClock(() => T0 + 3_600_000)
        expect(cache.canForceRefresh('')).toBe(true)
    })

    it('reports the oldest live entry, ignoring unregistered ones', async () => {
        const cache = useDashboardCacheStore()

        await cache.ready()

        expect(cache.oldestLiveAt).toBe(null)

        cache.markLive('org-1:a', T0)
        cache.markLive('org-1:b', T0 - 5_000)
        expect(cache.oldestLiveAt).toBe(T0 - 5_000)

        cache.clearLive('org-1:b')
        expect(cache.oldestLiveAt).toBe(T0)
    })

    it('purges a domain from disk, leaving the others alone', async () => {
        await storage.putMany([
            row('org-1:findings/list', 'org-1', '', 'findings'),
            row('org-1:malware/list', 'org-1', '', 'malware'),
        ])

        const cache = useDashboardCacheStore()

        await cache.ready()
        await cache.purgeDomains(['findings'])

        expect((await storage.getByPrefix('org-1:')).map(r => r.k)).toEqual(['org-1:malware/list'])
    })

    it('drops pending writes for a purged domain', async () => {
        const cache = useDashboardCacheStore()

        await cache.ready()

        cache.put('org-1:findings/list', entry(T0, 'findings'))
        cache.put('org-1:malware/list', entry(T0, 'malware'))

        // Purge before the debounced writer runs.
        await cache.purgeDomains(['findings'])
        await cache.flushWrites()

        expect((await storage.getByPrefix('org-1:')).map(r => r.k)).toEqual(['org-1:malware/list'])
    })

    it('does not let an in-flight flush resurrect a purged row', async () => {
        // A real write does not settle in the same microtask, so hold it open:
        // that is the window in which the purge lands.
        let releaseWrite: (() => void) | null = null
        const backing = storage
        const slow = {
            tier: 'memory' as const,
            getByPrefix: (prefix: string) => backing.getByPrefix(prefix),
            putMany: async (rows: PersistedEntry[]) => {
                await new Promise<void>(resolve => { releaseWrite = resolve })
                await backing.putMany(rows)
            },
            deleteMany: (keys: string[]) => backing.deleteMany(keys),
            deleteByPrefix: (prefix: string) => backing.deleteByPrefix(prefix),
            deleteByDomains: (org: string, domains: CacheDomain[]) => backing.deleteByDomains(org, domains),
            clear: () => backing.clear(),
        }

        __setDashboardCacheStorage(slow)
        setActivePinia(createPinia())

        const cache = useDashboardCacheStore()

        await cache.ready()

        cache.put('org-1:findings/list', entry(T0, 'findings'))

        // The writer is mid-flush, holding a pre-purge snapshot, when the purge
        // arrives. Without the flush/purge ordering the write lands after the
        // delete and the pre-write list comes back from disk on the next visit.
        const flush = cache.flushWrites()
        const purge = cache.purgeDomains(['findings'])

        await Promise.resolve()
        releaseWrite?.()

        await flush
        await purge

        expect(await backing.getByPrefix('org-1:')).toEqual([])
    })

    it('purges nothing from disk while signed out', async () => {
        orgId.value = null
        setActivePinia(createPinia())

        const cache = useDashboardCacheStore()

        await cache.ready()
        await expect(cache.purgeDomains(['findings'])).resolves.toBeUndefined()
    })

    it('purges only the current org, and then everything', async () => {
        await storage.putMany([row('org-1:metrics', 'org-1'), row('org-2:metrics', 'org-2')])

        const cache = useDashboardCacheStore()

        await cache.ready()

        await cache.purgeCurrentOrg()
        expect(await storage.getByPrefix('org-1:')).toEqual([])
        expect(await storage.getByPrefix('org-2:')).toHaveLength(1)
        expect(entries.size).toBe(0)

        cache.forceRefresh('')
        cache.purgeEverything()
        expect(cache.scopeStamp('')).toBe(0)
        expect(cache.hydratedOrg).toBe(null)
    })
})
