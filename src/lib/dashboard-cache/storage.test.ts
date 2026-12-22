import { beforeEach, describe, expect, it } from 'vitest'
import { createDashboardCacheStorage, MemoryDashboardCache, __setDashboardCacheStorage } from './storage'
import type { PersistedEntry } from './types'
import type { CacheDomain } from './domains'

// happy-dom provides no IndexedDB, so these exercise the memory adapter and the
// tier selection. The IndexedDB adapter is covered by the manual pass (open
// Application -> IndexedDB -> vdb-dashboard-cache after a dashboard visit).

const row = (k: string, o: string, s = '', d: CacheDomain = 'findings'): PersistedEntry => ({
    k, o, s, d, v: { n: 1 }, at: 1_000, u: 1_000, b: 8,
})

describe('MemoryDashboardCache', () => {
    let storage: MemoryDashboardCache

    beforeEach(async () => {
        storage = new MemoryDashboardCache()
        await storage.putMany([
            row('org-1:metrics', 'org-1'),
            row('org-1:activity', 'org-1', 'acme/api'),
            row('org-2:metrics', 'org-2'),
        ])
    })

    it('reads back only the requested org range', async () => {
        const rows = await storage.getByPrefix('org-1:')

        expect(rows.map(r => r.k).sort()).toEqual(['org-1:activity', 'org-1:metrics'])
    })

    it('upserts by key rather than duplicating', async () => {
        await storage.putMany([{ ...row('org-1:metrics', 'org-1'), at: 2_000 }])

        const rows = await storage.getByPrefix('org-1:metrics')

        expect(rows).toHaveLength(1)
        expect(rows[0].at).toBe(2_000)
    })

    it('deletes a prefix without touching another org', async () => {
        await storage.deleteByPrefix('org-1:')

        expect(await storage.getByPrefix('org-1:')).toEqual([])
        expect(await storage.getByPrefix('org-2:')).toHaveLength(1)
    })

    it('deletes one org domain without touching another org or domain', async () => {
        await storage.putMany([
            row('org-1:containers/list', 'org-1', '', 'containers'),
            row('org-2:findings/list', 'org-2', '', 'findings'),
        ])

        await storage.deleteByDomains('org-1', ['findings'])

        expect((await storage.getByPrefix('org-1:')).map(r => r.k)).toEqual(['org-1:containers/list'])
        expect(await storage.getByPrefix('org-2:')).toHaveLength(2)
    })

    it('deletes several domains at once, and no-ops on an unused one', async () => {
        await storage.putMany([row('org-1:containers/list', 'org-1', '', 'containers')])

        await storage.deleteByDomains('org-1', ['findings', 'containers', 'cloud'])
        expect(await storage.getByPrefix('org-1:')).toEqual([])

        await expect(storage.deleteByDomains('org-1', ['scans'])).resolves.toBeUndefined()
    })

    it('deletes selected keys', async () => {
        await storage.deleteMany(['org-1:metrics'])

        expect((await storage.getByPrefix('org-1:')).map(r => r.k)).toEqual(['org-1:activity'])
    })
})

describe('createDashboardCacheStorage', () => {
    it('falls back to memory when IndexedDB is unavailable', () => {
        __setDashboardCacheStorage(null)

        expect(typeof indexedDB).toBe('undefined')
        expect(createDashboardCacheStorage().tier).toBe('memory')

        __setDashboardCacheStorage(null)
    })
})
