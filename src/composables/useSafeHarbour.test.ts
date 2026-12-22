import { beforeEach, describe, expect, it, vi } from 'vitest'

const getPackageVersions = vi.hoisted(() => vi.fn())

vi.mock('@/composables/useVdbApi', () => ({ useVdbApi: () => ({ getPackageVersions }) }))

const { clearSafeHarbourVersionsCache, useSafeHarbour } = await import('./useSafeHarbour')

const versionsBody = { response: { data: { packageName: 'left-pad', total: 1, versions: [{ version: '1.0.0' }], safeHarbour: null } } }

describe('useSafeHarbour.loadVersions', () => {
    beforeEach(() => {
        clearSafeHarbourVersionsCache()
        getPackageVersions.mockReset()
        getPackageVersions.mockResolvedValue(versionsBody)
    })

    // The Identity-tab summary mounts with the page and the Remediation-tab picker mounts
    // when its tab is first opened. Both ask for the same package: 2 vdb-api calls became 1.
    it('shares one request between consumers of the same package', async () => {
        const first = await useSafeHarbour().loadVersions('left-pad', { ecosystem: 'npm', currentVersion: '1.0.0' })
        const second = await useSafeHarbour().loadVersions('left-pad', { ecosystem: 'npm', currentVersion: '1.0.0' })

        expect(getPackageVersions).toHaveBeenCalledTimes(1)
        expect(second).toEqual(first)
    })

    it('joins a request that is still in flight', async () => {
        const api = useSafeHarbour()

        await Promise.all([
            api.loadVersions('left-pad', { ecosystem: 'npm' }),
            api.loadVersions('left-pad', { ecosystem: 'npm' }),
        ])

        expect(getPackageVersions).toHaveBeenCalledTimes(1)
    })

    it('keeps different packages, ecosystems and versions apart', async () => {
        const api = useSafeHarbour()

        await api.loadVersions('left-pad', { ecosystem: 'npm', currentVersion: '1.0.0' })
        await api.loadVersions('left-pad', { ecosystem: 'npm', currentVersion: '2.0.0' })
        await api.loadVersions('left-pad', { ecosystem: 'pypi', currentVersion: '1.0.0' })
        await api.loadVersions('right-pad', { ecosystem: 'npm', currentVersion: '1.0.0' })

        expect(getPackageVersions).toHaveBeenCalledTimes(4)
    })

    it('does not keep a failed lookup', async () => {
        getPackageVersions.mockResolvedValueOnce({ response: { data: { error: 'boom' } } })

        const api = useSafeHarbour()

        expect(await api.loadVersions('left-pad', { ecosystem: 'npm' })).toBeNull()
        expect(await api.loadVersions('left-pad', { ecosystem: 'npm' })).not.toBeNull()
        expect(getPackageVersions).toHaveBeenCalledTimes(2)
    })
})
