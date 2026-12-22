import { defineStore } from 'pinia'
import { computed, ref, watch } from 'vue'
import {
    emptyLayout,
    migrateLayout,
    modeMatches,
    resolveSection,
    resolveVisible,
    type PersistedLayout,
} from '@/dashboard/layout'
import { SECTIONS, WIDGETS, WIDGET_BY_ID } from '@/dashboard/registry'
import type { SectionId, WidgetDef, WidgetMode } from '@/dashboard/types'

// Which dashboard widgets the user sees, and in what order. Persisted to
// localStorage so the layout survives a reload; same hand-rolled readInitial() +
// watch() pattern as stores/pqc-targets.ts (there is no pinia-persist plugin).
const STORAGE_KEY = 'vdb/dashboard-layout'

// The last repo the user looked at, so returning to the dashboard from another
// console page restores context. The route query is still the source of truth.
const LAST_REPO_KEY = 'vdb/dashboard-repo'

function readInitial(): PersistedLayout {
    try {
        const raw = localStorage.getItem(STORAGE_KEY)
        if (raw) return migrateLayout(JSON.parse(raw))
    }
    catch { /* SSR / restricted storage / corrupt value */ }

    return emptyLayout()
}

function readLastRepo(): string {
    try {
        return localStorage.getItem(LAST_REPO_KEY) ?? ''
    }
    catch { /* noop */ }

    return ''
}

export const useDashboardLayoutStore = defineStore('dashboard-layout', () => {
    const layout = ref<PersistedLayout>(readInitial())

    // '' = Org-wide.
    const selectedRepo = ref<string>('')

    const mode = computed<WidgetMode>(() => (selectedRepo.value ? 'repo' : 'org'))

    // Persist only real user actions. Reconciliation deliberately does NOT write
    // back, otherwise shipping a new widget would rewrite every user's storage.
    function persist() {
        try { localStorage.setItem(STORAGE_KEY, JSON.stringify(layout.value)) }
        catch { /* quota / disabled; ignore */ }
    }

    watch(selectedRepo, val => {
        try { localStorage.setItem(LAST_REPO_KEY, val) }
        catch { /* noop */ }
    })

    function current() {
        return mode.value === 'repo' ? layout.value.repo : layout.value.org
    }

    /** Sections that have at least one widget in the active mode. */
    const sections = computed(() => SECTIONS.filter(s => s.mode === mode.value)
        .filter(s => WIDGETS.some(w => w.section === s.id && modeMatches(w, mode.value))))

    /** Ordered ids for a section, reconciled against the live registry. */
    function orderFor(section: SectionId): string[] {
        return resolveSection(WIDGETS, current().order[section] ?? [], mode.value, section)
    }

    /** Ordered, visible widgets for a section, what the grid renders. */
    function widgetsFor(section: SectionId): WidgetDef[] {
        return orderFor(section)
            .map(id => WIDGET_BY_ID.get(id))
            .filter((w): w is WidgetDef => Boolean(w))
            .filter(w => resolveVisible(w, current().visibility))
    }

    /** Every widget for a section regardless of visibility, for the Customize panel. */
    function allWidgetsFor(section: SectionId): WidgetDef[] {
        return orderFor(section)
            .map(id => WIDGET_BY_ID.get(id))
            .filter((w): w is WidgetDef => Boolean(w))
    }

    function isVisible(id: string): boolean {
        const w = WIDGET_BY_ID.get(id)

        return w ? resolveVisible(w, current().visibility) : false
    }

    function setVisible(id: string, visible: boolean) {
        current().visibility[id] = visible
        persist()
    }

    function toggle(id: string) {
        setVisible(id, !isVisible(id))
    }

    /**
     * Reorder within a section.
     *
     * `from`/`to` index the VISIBLE widgets, because that is what the user is
     * looking at and what SortableJS reports. They are translated back onto the
     * full order (which still contains the hidden widgets) before persisting,
     * applying visible indices directly to the full order would scramble the
     * layout for anyone who has hidden anything.
     */
    function move(section: SectionId, from: number, to: number) {
        const visible = widgetsFor(section).map(w => w.id)
        if (from < 0 || to < 0 || from >= visible.length || to >= visible.length || from === to) return

        const movedId = visible[from]
        const targetId = visible[to]

        const order = orderFor(section)
        const fromFull = order.indexOf(movedId)
        const toFull = order.indexOf(targetId)
        if (fromFull === -1 || toFull === -1) return

        order.splice(fromFull, 1)
        order.splice(order.indexOf(targetId) + (toFull > fromFull ? 1 : 0), 0, movedId)

        current().order[section] = order
        persist()
    }

    /**
     * Keyboard reorder: shift one widget by ±1 among the visible widgets of its
     * section. Returns its new visible index, for the screen-reader announcement.
     */
    function moveBy(id: string, delta: number): number | null {
        const w = WIDGET_BY_ID.get(id)
        if (!w) return null

        const visible = widgetsFor(w.section).map(x => x.id)
        const from = visible.indexOf(id)
        const to = from + delta
        if (from === -1 || to < 0 || to >= visible.length) return null

        move(w.section, from, to)

        return to
    }

    const hiddenCount = computed(() => WIDGETS
        .filter(w => modeMatches(w, mode.value))
        .filter(w => !resolveVisible(w, current().visibility)).length)

    function resetSection(section: SectionId) {
        delete current().order[section]
        for (const w of WIDGETS) {
            if (w.section === section) delete current().visibility[w.id]
        }
        persist()
    }

    function resetAll() {
        if (mode.value === 'repo') layout.value.repo = { order: {}, visibility: {} }
        else layout.value.org = { order: {}, visibility: {} }
        persist()
    }

    function setRepo(fullName: string) {
        selectedRepo.value = fullName
    }

    return {
        layout,
        selectedRepo,
        mode,
        sections,
        lastRepo: readLastRepo,
        orderFor,
        widgetsFor,
        allWidgetsFor,
        isVisible,
        setVisible,
        toggle,
        move,
        moveBy,
        hiddenCount,
        resetSection,
        resetAll,
        setRepo,
    }
})
