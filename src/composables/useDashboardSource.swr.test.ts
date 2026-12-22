import { createPinia, setActivePinia } from 'pinia'
import { effectScope, nextTick, ref } from 'vue'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { factoryRunsKey, factorySummaryKey } from '@/lib/dashboard-cache/keys'
import { entries } from '@/lib/dashboard-cache/memory'
import { MemoryDashboardCache, __setDashboardCacheStorage } from '@/lib/dashboard-cache/storage'
import { setDashboardClock } from '@/lib/dashboard-cache/clock'
import { TWELVE_HOURS_MS } from '@/lib/dashboard-cache/types'
import type { CacheEntry } from '@/lib/dashboard-cache/memory'
import type { DashboardCacheStorage, PersistedEntry } from '@/lib/dashboard-cache/types'
import { installMemoryLocalStorage } from '@/test/helpers/storage'

// Stale-while-revalidate behaviour, which needs Pinia. The original
// useDashboardSource.test.ts stays deliberately Pinia-free: it covers the
// dedup/cancellation machinery in isolation.

const orgId = ref<string | null>('org-1')

vi.mock('@/stores/vdb-auth', () => ({
    useVdbAuthStore: () => ({ get orgId() { return orgId.value } }),
}))

const localStore = installMemoryLocalStorage()

const { useDashboardSource } = await import('./useDashboardSource')
const { useDashboardCacheStore } = await import('@/stores/dashboard-cache')

interface TestPayload { value: number }

const T0 = 1_700_000_000_000

let clock = T0

const flush = async (): Promise<void> => {
    for (let i = 0; i < 6; i++) {
        await Promise.resolve()
        await nextTick()
    }
}

const seed = (key: string, at: number, value = 1): CacheEntry => {
    const entry: CacheEntry = {
        value: { value } as TestPayload,
        domain: 'findings',
        at,
        usedAt: at,
        scope: '',
        bytes: 8,
        persisted: true,
    }

    entries.set(key, entry)

    return entry
}

const ok = (value: number) => vi.fn(async (): Promise<{ data: TestPayload }> => ({ data: { value } }))

let storage: MemoryDashboardCache

describe('useDashboardSource (stale-while-revalidate)', () => {
    beforeEach(async () => {
        localStore.clear()
        entries.clear()
        clock = T0
        orgId.value = 'org-1'
        setDashboardClock(() => clock)
        storage = new MemoryDashboardCache()
        __setDashboardCacheStorage(storage)
        setActivePinia(createPinia())
        await useDashboardCacheStore().ready()
    })

    afterEach(() => {
        setDashboardClock(null)
        __setDashboardCacheStorage(null)
        vi.restoreAllMocks()
    })

    it('paints a cached response under 12 hours without touching the network', async () => {
        // Eleven hours old: well past the 60s TTL this replaced.
        seed('org-1:metrics', T0 - TWELVE_HOURS_MS + 3_600_000, 7)

        const fetcher = ok(99)
        const scope = effectScope()
        const source = scope.run(() => useDashboardSource<TestPayload>('metrics', fetcher))

        await flush()

        expect(fetcher).not.toHaveBeenCalled()
        expect(source?.data.value).toEqual({ value: 7 })
        expect(source?.loading.value).toBe(false)
        expect(source?.revalidating.value).toBe(false)
        expect(source?.updatedAt.value).toBe(T0 - TWELVE_HOURS_MS + 3_600_000)
        scope.stop()
    })

    it('paints stale data immediately and refreshes it in the background', async () => {
        seed('org-1:metrics', T0 - TWELVE_HOURS_MS - 1, 7)
        let resolveFetch: ((v: { data: TestPayload }) => void) | null = null
        const fetcher = vi.fn(() => new Promise<{ data: TestPayload }>(resolve => { resolveFetch = resolve }))

        const scope = effectScope()
        const source = scope.run(() => useDashboardSource<TestPayload>('metrics', fetcher))

        await flush()

        // Stale value is on screen, and the frame is not blanked by a skeleton.
        expect(source?.data.value).toEqual({ value: 7 })
        expect(source?.loading.value).toBe(false)
        expect(source?.revalidating.value).toBe(true)
        expect(fetcher).toHaveBeenCalledTimes(1)

        resolveFetch?.({ data: { value: 8 } })
        await flush()

        expect(source?.data.value).toEqual({ value: 8 })
        expect(source?.revalidating.value).toBe(false)
        scope.stop()
    })

    it('shows a skeleton only when there is nothing cached', async () => {
        let resolveFetch: ((v: { data: TestPayload }) => void) | null = null
        const fetcher = vi.fn(() => new Promise<{ data: TestPayload }>(resolve => { resolveFetch = resolve }))

        const scope = effectScope()
        const source = scope.run(() => useDashboardSource<TestPayload>('metrics', fetcher))

        await flush()

        expect(source?.loading.value).toBe(true)
        expect(source?.revalidating.value).toBe(false)

        resolveFetch?.({ data: { value: 1 } })
        await flush()

        expect(source?.loading.value).toBe(false)
        scope.stop()
    })

    it('treats fresh-by-age data as stale once the scope has been force refreshed', async () => {
        seed('org-1:metrics', T0 - 1_000, 7)

        const cache = useDashboardCacheStore()
        const fetcher = ok(8)

        const scope = effectScope()
        const source = scope.run(() => useDashboardSource<TestPayload>('metrics', fetcher))

        await flush()
        expect(fetcher).not.toHaveBeenCalled()

        clock = T0 + 1
        expect(cache.forceRefresh('')).toBe(true)
        await flush()

        expect(fetcher).toHaveBeenCalledTimes(1)
        expect(source?.data.value).toEqual({ value: 8 })
        scope.stop()
    })

    it('revalidates a source that mounts after the force refresh', async () => {
        seed('org-1:metrics', T0 - 1_000, 7)

        const cache = useDashboardCacheStore()

        clock = T0 + 1
        cache.forceRefresh('')

        // The below-the-fold case: this widget only mounts after the click.
        const fetcher = ok(8)
        const scope = effectScope()
        const source = scope.run(() => useDashboardSource<TestPayload>('metrics', fetcher))

        await flush()

        expect(fetcher).toHaveBeenCalledTimes(1)
        expect(source?.data.value).toEqual({ value: 8 })
        scope.stop()
    })

    it('never background-refreshes a source with autoRevalidate false', async () => {
        seed('org-1:org-risk', T0 - TWELVE_HOURS_MS - 1, 7)

        const fetcher = ok(8)

        const scope = effectScope()

        const source = scope.run(() => useDashboardSource<TestPayload>(
            'org-risk',
            fetcher,
            { autoRevalidate: false },
        ))

        await flush()

        expect(fetcher).not.toHaveBeenCalled()
        expect(source?.data.value).toEqual({ value: 7 })
        expect(source?.revalidating.value).toBe(false)

        // The widget's own Refresh still forces it through.
        await source?.reload()
        expect(fetcher).toHaveBeenCalledTimes(1)
        scope.stop()
    })

    it('adopts a cached result for a dormant source without fetching', async () => {
        seed('org-1:org-risk', T0 - 1_000, 7)

        const fetcher = ok(8)

        const scope = effectScope()

        const source = scope.run(() => useDashboardSource<TestPayload>(
            'org-risk',
            fetcher,
            { immediate: false },
        ))

        await flush()

        // This is what lifts the Compute gate on a heavy widget after a reload.
        expect(fetcher).not.toHaveBeenCalled()
        expect(source?.loaded.value).toBe(true)
        expect(source?.data.value).toEqual({ value: 7 })
        scope.stop()
    })

    it('keeps stale data when a background refresh fails', async () => {
        const cached = seed('org-1:metrics', T0 - TWELVE_HOURS_MS - 1, 7)
        const fetcher = vi.fn(async (): Promise<{ error: string }> => ({ error: 'upstream exploded' }))

        const scope = effectScope()
        const source = scope.run(() => useDashboardSource<TestPayload>('metrics', fetcher))

        await flush()

        expect(source?.data.value).toEqual({ value: 7 })
        expect(source?.error.value).toBe(null)
        expect(source?.revalidateError.value).toBe('upstream exploded')
        expect(entries.get('org-1:metrics')?.at).toBe(cached.at)
        scope.stop()
    })

    it('still reports an error when the cold fetch fails', async () => {
        const fetcher = vi.fn(async (): Promise<{ error: string }> => ({ error: 'upstream exploded' }))

        const scope = effectScope()
        const source = scope.run(() => useDashboardSource<TestPayload>('metrics', fetcher))

        await flush()

        expect(source?.error.value).toBe('upstream exploded')
        expect(source?.data.value).toBe(null)
        scope.stop()
    })

    it('waits for hydration before deciding whether to fetch', async () => {
        // A slow read, so a naive implementation would fetch before it lands.
        let releaseRead: (() => void) | null = null
        const backing = new MemoryDashboardCache()

        const row: PersistedEntry = {
            k: 'org-1:metrics', o: 'org-1', s: '', d: 'findings', v: { value: 7 }, at: T0 - 1_000, u: T0 - 1_000, b: 8,
        }

        await backing.putMany([row])

        const slow: DashboardCacheStorage = {
            tier: 'memory',
            getByPrefix: async prefix => {
                await new Promise<void>(resolve => { releaseRead = resolve })

                return backing.getByPrefix(prefix)
            },
            putMany: rows => backing.putMany(rows),
            deleteMany: keys => backing.deleteMany(keys),
            deleteByPrefix: prefix => backing.deleteByPrefix(prefix),
            deleteByDomains: (org, domains) => backing.deleteByDomains(org, domains),
            clear: () => backing.clear(),
        }

        entries.clear()
        __setDashboardCacheStorage(slow)
        setActivePinia(createPinia())
        useDashboardCacheStore()

        const fetcher = ok(99)
        const scope = effectScope()
        const source = scope.run(() => useDashboardSource<TestPayload>('metrics', fetcher))

        await flush()
        expect(fetcher).not.toHaveBeenCalled()
        expect(source?.hydrating.value).toBe(true)

        releaseRead?.()
        await flush()

        expect(fetcher).not.toHaveBeenCalled()
        expect(source?.hydrating.value).toBe(false)
        expect(source?.data.value).toEqual({ value: 7 })
        scope.stop()
    })

    it('issues one request when many sources share a stale key', async () => {
        seed('org-1:metrics', T0 - TWELVE_HOURS_MS - 1, 7)

        const fetcher = ok(8)

        const scope = effectScope()

        const sources = scope.run(() => Array.from(
            { length: 10 },
            () => useDashboardSource<TestPayload>('metrics', fetcher),
        ))

        await flush()

        expect(fetcher).toHaveBeenCalledTimes(1)
        for (const source of sources ?? []) expect(source.data.value).toEqual({ value: 8 })
        scope.stop()
    })

    it('persists a successful response for the signed-in org', async () => {
        const cache = useDashboardCacheStore()
        const fetcher = ok(4)

        const scope = effectScope()

        scope.run(() => useDashboardSource<TestPayload>('metrics', fetcher))

        await flush()
        await cache.flushWrites()

        const rows = await storage.getByPrefix('org-1:')

        expect(rows.map(r => r.k)).toEqual(['org-1:metrics'])
        expect(rows[0].v).toEqual({ value: 4 })
        expect(entries.get('org-1:metrics')?.persisted).toBe(true)
        scope.stop()
    })

    it('does not persist anything while signed out', async () => {
        orgId.value = null
        setActivePinia(createPinia())

        const cache = useDashboardCacheStore()

        await cache.ready()

        const scope = effectScope()

        scope.run(() => useDashboardSource<TestPayload>('metrics', ok(4)))

        await flush()
        await cache.flushWrites()

        expect(await storage.getByPrefix('anonymous:')).toEqual([])
        scope.stop()
    })

    it('keeps a free-text search key in memory and never writes it to storage', async () => {
        const cache = useDashboardCacheStore()
        const scope = effectScope()

        scope.run(() => {
            useDashboardSource<TestPayload>(() => factoryRunsKey({ q: 'patch' }), ok(1))
            useDashboardSource<TestPayload>(() => factoryRunsKey({ status: 'failed' }), ok(2))
        })

        await flush()
        await cache.flushWrites()

        // Both answered, so the search is served from memory for the session ...
        expect(entries.get('org-1:factory/runs:q=patch')?.value).toEqual({ value: 1 })
        expect(entries.get('org-1:factory/runs:q=patch')?.persisted).toBe(false)

        // ... but only the key without free text reached IndexedDB.
        expect((await storage.getByPrefix('org-1:')).map(r => r.k)).toEqual(['org-1:factory/runs:status=failed'])
        scope.stop()
    })

    it('persists a plain string key and a key builder without free text', async () => {
        const cache = useDashboardCacheStore()
        const scope = effectScope()

        scope.run(() => {
            useDashboardSource<TestPayload>('metrics', ok(1))
            useDashboardSource<TestPayload>(factorySummaryKey(), ok(2))
        })

        await flush()
        await cache.flushWrites()

        expect((await storage.getByPrefix('org-1:')).map(r => r.k).sort()).toEqual(['org-1:factory/summary:', 'org-1:metrics'].sort())
        scope.stop()
    })

    it('decides persistence from the key the request was made for, not the key at settle time', async () => {
        const cache = useDashboardCacheStore()
        const q = ref('patch')
        const scope = effectScope()
        let release: (() => void) | undefined
        const slow = vi.fn(() => new Promise<{ data: TestPayload }>(resolve => { release = () => resolve({ data: { value: 9 } }) }))

        scope.run(() => useDashboardSource<TestPayload>(() => factoryRunsKey({ q: q.value }), slow))
        await nextTick()
        q.value = ''
        release?.()
        await flush()
        await cache.flushWrites()

        expect((await storage.getByPrefix('org-1:')).map(r => r.k)).not.toContain('org-1:factory/runs:q=patch')
        scope.stop()
    })
})
