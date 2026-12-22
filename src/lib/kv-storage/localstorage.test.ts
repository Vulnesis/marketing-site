import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { LocalStorageStorage } from './localstorage'
import type { KernelMeta } from './types'
import { createMemoryStorage } from '@/test/helpers/storage'


const META: KernelMeta = {
    cwd: '~/projects/my-app',
    home: '~/projects/my-app',
    fileCount: 0,
    MAX_FILES: 10,
    lastAccessed: {},
    createdAt: {},
}

describe('LocalStorageStorage', () => {
    beforeAll(() => {
        vi.stubGlobal('localStorage', createMemoryStorage())
    })

    beforeEach(() => {
        localStorage.clear()
        vi.restoreAllMocks()
    })

    it('reports the localstorage tier', () => {
        expect(new LocalStorageStorage().storageTier).toBe('localstorage')
    })

    it('round-trips state', async () => {
        const s = new LocalStorageStorage()

        expect(await s.readState()).toBeNull()
        await s.writeState({ ...META, fileCount: 3 })
        expect((await s.readState())?.fileCount).toBe(3)
    })

    it('round-trips files: write, read, list, delete', async () => {
        const s = new LocalStorageStorage()
        const p = '~/projects/my-app/vuln.json'

        expect(await s.readFile(p)).toBeNull()
        expect(await s.writeFile(p, '{"cveId":"CVE-1"}')).toEqual({ ok: true })
        expect(await s.readFile(p)).toBe('{"cveId":"CVE-1"}')
        expect(await s.listFiles()).toEqual([p])

        await s.deleteFile(p)
        expect(await s.readFile(p)).toBeNull()
        expect(await s.listFiles()).toEqual([])
    })

    it('deleteAll wipes state and files', async () => {
        const s = new LocalStorageStorage()

        await s.writeState(META)
        await s.writeFile('~/a.json', 'x')
        await s.deleteAll()
        expect(await s.readState()).toBeNull()
        expect(await s.listFiles()).toEqual([])
    })

    it('returns { ok: false } on QuotaExceededError and does not persist', async () => {
        const s = new LocalStorageStorage()
        const quota = new DOMException('quota', 'QuotaExceededError')


        // Throw only on the files write so readFiles() still works.
        const spy = vi.spyOn(localStorage, 'setItem').mockImplementation((key: string) => {
            if (key === 'vdb_kernel_files') throw quota
        })

        const result = await s.writeFile('~/big.json', 'x'.repeat(100))

        expect(result.ok).toBe(false)
        expect(result.error).toBe('QuotaExceededError')

        spy.mockRestore()

        // Nothing was persisted.
        expect(await s.readFile('~/big.json')).toBeNull()
    })

    it('is always available', async () => {
        expect(await LocalStorageStorage.isAvailable()).toBe(true)
    })
})
