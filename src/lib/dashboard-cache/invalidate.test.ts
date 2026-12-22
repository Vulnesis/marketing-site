import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { entries, getInflight, trackInflight, type CacheEntry, type InflightEntry } from './memory'
import { purgeDomains, __setPurgeSink } from './invalidate'
import type { CacheDomain } from './domains'

const entry = (domain: CacheDomain): CacheEntry => ({
    value: { rows: [] },
    domain,
    at: 1_000,
    usedAt: 1_000,
    scope: '',
    bytes: 8,
    persisted: true,
})

const inflight = (domain: CacheDomain): InflightEntry => ({
    controller: new AbortController(),
    owners: new Set([1]),
    domain,
    promise: Promise.resolve(),
})

describe('purgeDomains', () => {
    beforeEach(() => {
        entries.clear()
        __setPurgeSink(null)
    })

    afterEach(() => __setPurgeSink(null))

    it('drops only the named domains', () => {
        entries.set('org-1:findings/list:a', entry('findings'))
        entries.set('org-1:containers/list:a', entry('containers'))
        entries.set('org-1:malware/list:a', entry('malware'))

        purgeDomains('findings', 'containers')

        expect(entries.has('org-1:findings/list:a')).toBe(false)
        expect(entries.has('org-1:containers/list:a')).toBe(false)
        expect(entries.has('org-1:malware/list:a')).toBe(true)
    })

    it('aborts a refresh in flight for a purged domain', () => {
        // Otherwise the pre-write response lands after the purge and puts the
        // stale rows straight back.
        const doomed = inflight('findings')
        const spared = inflight('malware')

        trackInflight('org-1:findings/list:a', doomed)
        trackInflight('org-1:malware/list:a', spared)

        purgeDomains('findings')

        expect(doomed.controller.signal.aborted).toBe(true)
        expect(getInflight('org-1:findings/list:a')).toBeUndefined()
        expect(spared.controller.signal.aborted).toBe(false)
        expect(getInflight('org-1:malware/list:a')).toBe(spared)
    })

    it('hands the same domains to the disk sink', () => {
        const sink = vi.fn()

        __setPurgeSink(sink)
        purgeDomains('findings', 'cloud')

        expect(sink).toHaveBeenCalledWith(['findings', 'cloud'])
    })

    it('is safe with no sink installed, which is the Pinia-free path', () => {
        entries.set('org-1:findings/list:a', entry('findings'))

        expect(() => purgeDomains('findings')).not.toThrow()
        expect(entries.size).toBe(0)
    })

    it('does nothing when handed no domains', () => {
        const sink = vi.fn()

        __setPurgeSink(sink)
        entries.set('org-1:findings/list:a', entry('findings'))
        purgeDomains()

        expect(entries.size).toBe(1)
        expect(sink).not.toHaveBeenCalled()
    })
})
