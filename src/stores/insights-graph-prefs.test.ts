// What /resolve/graph remembers about you: which node kinds you left on, and which instant you
// were looking at. Both must survive a reload, and, the part that is easy to get wrong,
// a kind you deliberately switched OFF must stay off even though the graph still contains
// it, while a kind that ships in a later release must appear without you asking.

import { beforeEach, describe, expect, it } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { DEFAULT_NODE_KIND_ORDER, useInsightsGraphPrefsStore } from './insights-graph-prefs'
import { installMemoryLocalStorage } from '@/test/helpers/storage'

const STORAGE_KEY = 'vdb/insights-graph-prefs'

// A real in-memory localStorage, not a mock: these tests are about surviving a reload, and
// a no-op stub would let a broken persist path pass.
installMemoryLocalStorage()

const ORDER = [...DEFAULT_NODE_KIND_ORDER]

/** Re-create the store from scratch, as a page reload would. */
function reload() {
    setActivePinia(createPinia())

    return useInsightsGraphPrefsStore()
}

describe('insights graph prefs store', () => {
    beforeEach(() => {
        localStorage.clear()
        setActivePinia(createPinia())
    })

    it('starts live with the structural kinds on and security intel off', () => {
        const store = useInsightsGraphPrefsStore()

        expect(store.asOf).toBe(0)
        expect(store.isTimeShifted).toBe(false)
        expect(store.isNodeKindVisible('dependency')).toBe(true)
        expect(store.isNodeKindVisible('finding')).toBe(false)
    })

    it('remembers a toggled-off kind across a reload', () => {
        const store = useInsightsGraphPrefsStore()
        store.toggleNodeKind('function', ORDER)

        expect(store.isNodeKindVisible('function')).toBe(false)

        expect(reload().isNodeKindVisible('function')).toBe(false)
    })

    it('does not switch a deliberately hidden kind back on when the graph still has it', () => {
        const store = useInsightsGraphPrefsStore()
        store.reconcileNodeKinds(['repo', 'dependency', 'file'], ORDER)
        store.toggleNodeKind('file', ORDER)

        // The graph still contains files on every later load. That is not consent.
        store.reconcileNodeKinds(['repo', 'dependency', 'file'], ORDER)
        expect(store.isNodeKindVisible('file')).toBe(false)

        const reloaded = reload()
        reloaded.reconcileNodeKinds(['repo', 'dependency', 'file'], ORDER)
        expect(reloaded.isNodeKindVisible('file')).toBe(false)
    })

    it('turns on a structural kind seen for the first time, but not a security-intel one', () => {
        const store = useInsightsGraphPrefsStore()
        const order = [...ORDER, 'quantum_widget', 'kev']

        store.reconcileNodeKinds(['quantum_widget', 'kev'], order)

        expect(store.isNodeKindVisible('quantum_widget')).toBe(true)
        expect(store.isNodeKindVisible('kev')).toBe(false)
        // Both are now known, so a later reconcile must not resurrect the KEV opt-in.
        store.reconcileNodeKinds(['quantum_widget', 'kev'], order)
        expect(store.isNodeKindVisible('kev')).toBe(false)
    })

    it('keeps the visible list in the order the page renders', () => {
        const store = useInsightsGraphPrefsStore()
        store.setVisibleNodeKinds(['function', 'repo', 'dependency'], ORDER)

        expect(store.visibleNodeKinds).toEqual(['repo', 'dependency', 'function'])
    })

    it('does not drop a stored kind the current render order has never heard of', () => {
        const store = useInsightsGraphPrefsStore()
        store.setVisibleNodeKinds(['repo', 'kind_from_a_newer_server'], ORDER)

        expect(store.visibleNodeKinds).toContain('kind_from_a_newer_server')
    })

    it('remembers the selected snapshot across a reload, and returning to live', () => {
        const store = useInsightsGraphPrefsStore()
        store.setAsOf(1_700_000_000_000)

        expect(store.isTimeShifted).toBe(true)
        expect(reload().asOf).toBe(1_700_000_000_000)

        const back = reload()
        back.returnToLive()

        expect(back.asOf).toBe(0)
        expect(reload().asOf).toBe(0)
    })

    it('treats a nonsense instant as live rather than showing an arbitrary one', () => {
        const store = useInsightsGraphPrefsStore()

        store.setAsOf(Number.NaN)
        expect(store.asOf).toBe(0)

        store.setAsOf(-5)
        expect(store.asOf).toBe(0)
    })

    it('falls back to defaults when the stored value is corrupt', () => {
        localStorage.setItem(STORAGE_KEY, '{not json')

        const store = reload()

        expect(store.asOf).toBe(0)
        expect(store.isNodeKindVisible('dependency')).toBe(true)
    })
})
