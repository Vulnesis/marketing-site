import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { setDashboardClock } from './clock'
import { installMemoryLocalStorage } from '@/test/helpers/storage'
import {
    canRefresh,
    clearRefreshStamps,
    nextRefreshAt,
    pruneStamps,
    readRefreshStamps,
    REFRESH_COOLDOWN_MS,
    REFRESH_STAMPS_KEY,
    stampScope,
    stampsForOrg,
} from './refresh-throttle'

// A real in-memory store rather than a no-op stub: a broken persist path has to
// fail the test, not pass it silently (same reasoning as dashboard-layout.test.ts).
const store = installMemoryLocalStorage()

const T0 = 1_700_000_000_000

describe('refresh throttle', () => {
    beforeEach(() => {
        store.clear()
        setDashboardClock(() => T0)
    })

    afterEach(() => setDashboardClock(null))

    it('allows the first refresh and denies a second within the hour', () => {
        expect(canRefresh(stampsForOrg('org-1'), '', T0)).toBe(true)

        const stamps = stampScope('org-1', '', T0)

        expect(canRefresh(stamps, '', T0 + 60_000)).toBe(false)
        expect(canRefresh(stamps, '', T0 + REFRESH_COOLDOWN_MS - 1)).toBe(false)
    })

    it('allows it again exactly one hour later', () => {
        const stamps = stampScope('org-1', '', T0)

        expect(canRefresh(stamps, '', T0 + REFRESH_COOLDOWN_MS)).toBe(true)
        expect(nextRefreshAt(stamps, '')).toBe(T0 + REFRESH_COOLDOWN_MS)
    })

    it('holds an independent token per scope', () => {
        stampScope('org-1', '', T0)

        const stamps = stampsForOrg('org-1')

        expect(canRefresh(stamps, '', T0)).toBe(false)
        expect(canRefresh(stamps, 'acme/api', T0)).toBe(true)
    })

    it('does not let one org spend another org token', () => {
        stampScope('org-1', '', T0)

        expect(canRefresh(stampsForOrg('org-1'), '', T0)).toBe(false)
        expect(canRefresh(stampsForOrg('org-2'), '', T0)).toBe(true)
    })

    it('clears one org, or every org', () => {
        stampScope('org-1', '', T0)
        stampScope('org-2', '', T0)

        clearRefreshStamps('org-1')
        expect(stampsForOrg('org-1')).toEqual({})
        expect(stampsForOrg('org-2')).toEqual({ '': T0 })

        clearRefreshStamps()
        expect(readRefreshStamps()).toEqual({})
        expect(store.getItem(REFRESH_STAMPS_KEY)).toBeNull()
    })

    it('degrades to an empty record on a corrupt value', () => {
        store.setItem(REFRESH_STAMPS_KEY, '{not json')

        expect(readRefreshStamps()).toEqual({})
        expect(canRefresh(stampsForOrg('org-1'), '', T0)).toBe(true)
    })

    it('prunes stamps older than a day so the record cannot grow', () => {
        const raw = { 'org-1': { '': T0 - 90_000_000, 'acme/api': T0 - 1_000 } }

        expect(pruneStamps(raw, T0)).toEqual({ 'org-1': { 'acme/api': T0 - 1_000 } })
        expect(pruneStamps({ 'org-1': { '': T0 - 90_000_000 } }, T0)).toEqual({})
    })
})
