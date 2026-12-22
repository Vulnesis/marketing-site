// Behaviour of the dashboard layout as the user actually drives it: hide a
// widget, reorder it, reload the page, switch to a repo.
//
// The pure reconciliation rules are covered in dashboard/layout.test.ts; this
// exercises the store against the REAL registry and real localStorage, because
// the bugs that matter here (a layout that doesn't survive a reload, a repo
// layout bleeding into the org layout) only appear once those are wired together.

import { beforeEach, describe, expect, it } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { useDashboardLayoutStore } from './dashboard-layout'
import { WIDGETS } from '@/dashboard/registry'
import { installMemoryLocalStorage } from '@/test/helpers/storage'

const STORAGE_KEY = 'vdb/dashboard-layout'

// The test environment doesn't ship a localStorage, and the whole point of these
// tests is that layout SURVIVES a reload, so back it with a real in-memory store
// rather than a no-op mock, which would let a broken persist path pass.
installMemoryLocalStorage()

/** Re-create the store from scratch, as a page reload would. */
function reload() {
    setActivePinia(createPinia())

    return useDashboardLayoutStore()
}

describe('dashboard layout store', () => {
    beforeEach(() => {
        localStorage.clear()
        setActivePinia(createPinia())
    })

    it('defaults to org-wide', () => {
        const store = useDashboardLayoutStore()

        expect(store.selectedRepo).toBe('')
        expect(store.mode).toBe('org')
    })

    it('only shows org widgets in org mode, and repo widgets in repo mode', () => {
        const store = useDashboardLayoutStore()

        const orgSections = store.sections.map(s => s.id)

        expect(orgSections).toContain('posture')
        expect(orgSections).not.toContain('repo-scans')

        store.setRepo('acme/api')
        expect(store.mode).toBe('repo')

        const repoSections = store.sections.map(s => s.id)

        expect(repoSections).toContain('repo-scans')
        expect(repoSections).not.toContain('activity')
    })

    it('hides a widget and remembers it across a reload', () => {
        const store = useDashboardLayoutStore()
        const target = store.widgetsFor('posture')[0]

        expect(store.isVisible(target.id)).toBe(true)

        store.setVisible(target.id, false)
        expect(store.isVisible(target.id)).toBe(false)

        const reloaded = reload()

        expect(reloaded.isVisible(target.id)).toBe(false)
        expect(reloaded.widgetsFor('posture').map(w => w.id)).not.toContain(target.id)
    })

    it('reorders a widget and remembers it across a reload', () => {
        const store = useDashboardLayoutStore()
        const before = store.widgetsFor('posture').map(w => w.id)

        expect(before.length).toBeGreaterThan(2)

        store.move('posture', 0, 2)

        const after = store.widgetsFor('posture').map(w => w.id)

        expect(after[2]).toBe(before[0])
        expect(reload().widgetsFor('posture').map(w => w.id)).toEqual(after)
    })

    it('keyboard reorder (moveBy) matches drag reorder', () => {
        const store = useDashboardLayoutStore()
        const ids = store.widgetsFor('posture').map(w => w.id)

        const moved = store.moveBy(ids[1], -1)

        expect(moved).toBe(0)
        expect(store.widgetsFor('posture')[0].id).toBe(ids[1])
    })

    it('will not move a widget off either end', () => {
        const store = useDashboardLayoutStore()
        const ids = store.widgetsFor('posture').map(w => w.id)

        expect(store.moveBy(ids[0], -1)).toBeNull()
        expect(store.moveBy(ids[ids.length - 1], 1)).toBeNull()
    })

    // The user reorders what they can SEE. SortableJS reports indices into the
    // visible list, so if those were applied straight to the full order (which
    // still holds the hidden widgets), dragging would move the wrong tile for
    // anyone who has hidden anything.
    it('reorders correctly when some widgets are hidden', () => {
        const store = useDashboardLayoutStore()
        const all = store.widgetsFor('posture').map(w => w.id)

        // Hide the second widget, so visible and full orders diverge.
        store.setVisible(all[1], false)

        const visible = store.widgetsFor('posture').map(w => w.id)

        expect(visible).not.toContain(all[1])

        // Drag the first visible widget to the third visible slot.
        store.move('posture', 0, 2)

        const after = store.widgetsFor('posture').map(w => w.id)

        expect(after[2]).toBe(visible[0])
        expect(after[0]).toBe(visible[1])

        // The hidden widget is still hidden, and still there when restored.
        expect(store.isVisible(all[1])).toBe(false)
        store.setVisible(all[1], true)
        expect(store.widgetsFor('posture').map(w => w.id)).toContain(all[1])
    })

    // Org and repo modes show near-disjoint widget sets, so their layouts are
    // stored separately: hiding something in one must not hide it in the other.
    it('keeps org and repo layouts independent', () => {
        const store = useDashboardLayoutStore()
        const shared = WIDGETS.find(w => w.mode === 'both' && w.section === 'posture')!

        store.setVisible(shared.id, false)
        expect(store.isVisible(shared.id)).toBe(false)

        store.setRepo('acme/api')
        expect(store.isVisible(shared.id)).toBe(true)
    })

    it('resets a layout back to registry defaults', () => {
        const store = useDashboardLayoutStore()
        const ids = store.widgetsFor('posture').map(w => w.id)

        store.setVisible(ids[0], false)
        store.move('posture', 0, 1)

        store.resetAll()

        expect(store.isVisible(ids[0])).toBe(true)
        expect(store.widgetsFor('posture').map(w => w.id)).toEqual(ids)
    })

    // The failure mode this guards: ship a new widget, and every existing user,
    // who has a saved layout that predates it, never sees it.
    it('surfaces a newly shipped widget to a user with a saved layout', () => {
        const store = useDashboardLayoutStore()

        store.move('posture', 0, 1) // user has a saved order now

        const saved = JSON.parse(localStorage.getItem(STORAGE_KEY)!)

        // Simulate a deploy that removed a widget id the user knows, and left the
        // rest: the reconciler must still render every current registry widget.
        saved.org.order.posture = saved.org.order.posture.slice(0, 2)
        localStorage.setItem(STORAGE_KEY, JSON.stringify(saved))

        const reloaded = reload()
        const rendered = reloaded.allWidgetsFor('posture').map(w => w.id)
        const expected = WIDGETS.filter(w => w.section === 'posture' && w.mode !== 'repo').map(w => w.id)

        expect(rendered.sort()).toEqual(expected.sort())
    })

    it('survives a corrupt localStorage blob', () => {
        localStorage.setItem(STORAGE_KEY, '{"not":"a layout"')

        const store = reload()

        expect(store.widgetsFor('posture').length).toBeGreaterThan(0)
    })

    // Heavy widgets hit endpoints behind a 25s+ server guard; they must never be
    // on by default, or the dashboard is slow out of the box again.
    it('never shows a heavy widget by default', () => {
        const store = useDashboardLayoutStore()
        const heavy = WIDGETS.filter(w => w.cost === 'heavy')

        expect(heavy.length).toBeGreaterThan(0)
        for (const w of heavy) {
            expect(store.isVisible(w.id)).toBe(false)
        }
    })
})
