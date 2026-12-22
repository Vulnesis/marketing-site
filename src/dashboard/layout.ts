// Pure layout reconciliation for the dashboard grid.
//
// Kept free of Vue/Pinia/localStorage so it can be unit-tested directly: the
// interesting behaviour here is what happens when the persisted layout and the
// live registry disagree, which is every single deploy that adds or removes a
// widget.

import type { SectionId, WidgetDef, WidgetMode } from './types'

export const SCHEMA_VERSION = 1

/**
 * Retired widget id -> current id. Renaming a widget without an entry here
 * silently discards that widget's saved position and visibility for every user.
 */
export const WIDGET_ALIASES: Record<string, string> = {}

export interface ModeLayout {

    /** User-chosen order, per section. Sections absent = registry order. */
    order: Partial<Record<SectionId, string[]>>

    /**
     * ONLY ids the user explicitly toggled. An id absent from this map falls back
     * to the registry's `defaultVisible`, which is what lets newly shipped
     * widgets appear for existing users instead of being suppressed by a stale
     * "hidden" list.
     */
    visibility: Record<string, boolean>
}

export interface PersistedLayout {
    v: number
    org: ModeLayout
    repo: ModeLayout
}

export function emptyModeLayout(): ModeLayout {
    return { order: {}, visibility: {} }
}

export function emptyLayout(): PersistedLayout {
    return { v: SCHEMA_VERSION, org: emptyModeLayout(), repo: emptyModeLayout() }
}

/** A widget shows in `mode` if it targets that mode or both. */
export function modeMatches(widget: WidgetDef, mode: WidgetMode): boolean {
    return widget.mode === 'both' || widget.mode === mode
}

export function resolveAlias(id: string): string {
    return WIDGET_ALIASES[id] ?? id
}

/**
 * Merge a persisted order with the live registry for one (mode, section).
 *
 * Rules:
 *  - ids no longer in the registry are dropped (widget was deleted)
 *  - ids the layout has never seen are spliced in AFTER their nearest preceding
 *    registry sibling that the user does know about, so a new widget lands where
 *    its author placed it rather than being dumped at the bottom
 *  - duplicates (possible via aliasing two ids onto one) collapse to first use
 *
 * Pure: callers persist the result only in response to a real user action, never
 * on reconcile: otherwise every registry deploy rewrites every user's storage.
 */
export function resolveSection(
    widgets: readonly WidgetDef[],
    saved: readonly string[],
    mode: WidgetMode,
    section: SectionId,
): string[] {
    const registryIds = widgets
        .filter(w => w.section === section && modeMatches(w, mode))
        .map(w => w.id)

    const registrySet = new Set(registryIds)

    // Known = what the user ordered, minus anything that no longer exists.
    const known: string[] = []
    const seen = new Set<string>()
    for (const raw of saved) {
        const id = resolveAlias(raw)
        if (!registrySet.has(id) || seen.has(id)) continue
        seen.add(id)
        known.push(id)
    }

    // Splice each unseen registry id after its nearest preceding known sibling.
    const out = [...known]
    for (let i = 0; i < registryIds.length; i++) {
        const id = registryIds[i]
        if (seen.has(id)) continue

        let anchor = -1
        for (let j = i - 1; j >= 0; j--) {
            const idx = out.indexOf(registryIds[j])
            if (idx !== -1) { anchor = idx

                break }
        }
        out.splice(anchor + 1, 0, id)
        seen.add(id)
    }

    return out
}

/** Visibility with the registry default as the fallback for untouched ids. */
export function resolveVisible(widget: WidgetDef, visibility: Record<string, boolean>): boolean {
    // A heavy widget can be turned on explicitly, but is never on by default,
    // see WidgetCost.
    const explicit = visibility[widget.id]

    return explicit ?? (widget.cost === 'heavy' ? false : widget.defaultVisible)
}

/**
 * Coerce whatever came out of localStorage into a usable layout.
 *
 * An unrecognised schema version keeps `visibility` (expensive for the user to
 * recreate) and drops `order` (cheap to re-derive from the registry).
 */
export function migrateLayout(raw: unknown): PersistedLayout {
    if (!raw || typeof raw !== 'object') return emptyLayout()

    const rec = raw as Partial<PersistedLayout>

    const mode = (m: unknown): ModeLayout => {
        if (!m || typeof m !== 'object') return emptyModeLayout()
        const mm = m as Partial<ModeLayout>
        const visibility: Record<string, boolean> = {}
        if (mm.visibility && typeof mm.visibility === 'object') {
            for (const [k, v] of Object.entries(mm.visibility)) {
                if (typeof v === 'boolean') visibility[resolveAlias(k)] = v
            }
        }

        const order: Partial<Record<SectionId, string[]>> = {}
        if (rec.v === SCHEMA_VERSION && mm.order && typeof mm.order === 'object') {
            for (const [k, v] of Object.entries(mm.order)) {
                if (Array.isArray(v)) order[k as SectionId] = v.filter((x): x is string => typeof x === 'string')
            }
        }

        return { order, visibility }
    }

    return { v: SCHEMA_VERSION, org: mode(rec.org), repo: mode(rec.repo) }
}
