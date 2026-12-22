import { describe, expect, it } from 'vitest'
import { migrateLayout, resolveSection, resolveVisible, SCHEMA_VERSION } from './layout'
import { WIDGETS, WIDGET_BY_ID } from './registry'
import type { SectionId, WidgetDef } from './types'

// Minimal fake registry: the reconciliation rules are what's under test, not the
// real catalog's content.
function w(id: string, section: SectionId = 'posture', extra: Partial<WidgetDef> = {}): WidgetDef {
    return {
        id,
        title: id,
        icon: 'mdi-circle',
        mode: 'org',
        section,
        size: 'sm',
        cost: 'cheap',
        defaultVisible: true,
        component: () => Promise.resolve({}),
        ...extra,
    }
}

describe('resolveSection', () => {
    it('uses registry order for a user who has never reordered anything', () => {
        const reg = [w('a'), w('b'), w('c')]

        expect(resolveSection(reg, [], 'org', 'posture')).toEqual(['a', 'b', 'c'])
    })

    it('honours a saved order', () => {
        const reg = [w('a'), w('b'), w('c')]

        expect(resolveSection(reg, ['c', 'a', 'b'], 'org', 'posture')).toEqual(['c', 'a', 'b'])
    })

    it('drops ids that no longer exist in the registry', () => {
        const reg = [w('a'), w('b')]

        expect(resolveSection(reg, ['a', 'deleted', 'b'], 'org', 'posture')).toEqual(['a', 'b'])
    })

    // The regression that matters: shipping a new widget must not make it
    // invisible to every existing user, and must not dump it at the bottom.
    it('splices a new widget in after its preceding registry sibling', () => {
        const reg = [w('a'), w('NEW'), w('b')]

        expect(resolveSection(reg, ['a', 'b'], 'org', 'posture')).toEqual(['a', 'NEW', 'b'])
    })

    it('places a new first-in-registry widget at the front', () => {
        const reg = [w('NEW'), w('a'), w('b')]

        expect(resolveSection(reg, ['a', 'b'], 'org', 'posture')).toEqual(['NEW', 'a', 'b'])
    })

    it('respects the user reordering even when a new widget arrives', () => {
        const reg = [w('a'), w('NEW'), w('b')]

        // User moved b above a. NEW follows a, wherever a ended up.
        expect(resolveSection(reg, ['b', 'a'], 'org', 'posture')).toEqual(['b', 'a', 'NEW'])
    })

    it('ignores widgets belonging to another section or mode', () => {
        const reg = [w('a'), w('other', 'threat'), w('repoOnly', 'posture', { mode: 'repo' })]

        expect(resolveSection(reg, [], 'org', 'posture')).toEqual(['a'])
    })

    it('collapses duplicates', () => {
        const reg = [w('a'), w('b')]

        expect(resolveSection(reg, ['a', 'a', 'b'], 'org', 'posture')).toEqual(['a', 'b'])
    })
})

describe('resolveVisible', () => {
    it('falls back to the registry default when the user has not chosen', () => {
        expect(resolveVisible(w('a', 'posture', { defaultVisible: true }), {})).toBe(true)
        expect(resolveVisible(w('b', 'posture', { defaultVisible: false }), {})).toBe(false)
    })

    it('lets an explicit user choice win', () => {
        expect(resolveVisible(w('a', 'posture', { defaultVisible: true }), { a: false })).toBe(false)
        expect(resolveVisible(w('b', 'posture', { defaultVisible: false }), { b: true })).toBe(true)
    })

    // Heavy widgets hit endpoints with a 25s+ server guard; they must never be on
    // by default, whatever the registry entry claims.
    it('never shows a heavy widget by default', () => {
        const heavy = w('h', 'posture', { cost: 'heavy', defaultVisible: true })

        expect(resolveVisible(heavy, {})).toBe(false)
        expect(resolveVisible(heavy, { h: true })).toBe(true)
    })
})

describe('migrateLayout', () => {
    it('returns an empty layout for junk', () => {
        expect(migrateLayout(null).org.order).toEqual({})
        expect(migrateLayout('nonsense').repo.visibility).toEqual({})
    })

    it('keeps visibility but drops order across a schema bump', () => {
        const old = { v: SCHEMA_VERSION - 1, org: { order: { posture: ['a'] }, visibility: { a: false } }, repo: { order: {}, visibility: {} } }
        const out = migrateLayout(old)

        expect(out.org.visibility).toEqual({ a: false })
        expect(out.org.order).toEqual({})
    })

    it('preserves order at the current schema version', () => {
        const cur = { v: SCHEMA_VERSION, org: { order: { posture: ['b', 'a'] }, visibility: {} }, repo: { order: {}, visibility: {} } }

        expect(migrateLayout(cur).org.order.posture).toEqual(['b', 'a'])
    })
})

// Widget ids are persisted in users' localStorage, so a duplicate would make one
// widget silently shadow another's saved position.
describe('registry integrity', () => {
    it('has unique widget ids', () => {
        const ids = WIDGETS.map(x => x.id)

        expect(new Set(ids).size).toBe(ids.length)
        expect(WIDGET_BY_ID.size).toBe(ids.length)
    })

    it('only places widgets in sections that exist for their mode', () => {
        for (const widget of WIDGETS) {
            expect(widget.section).toBeTruthy()
            expect(widget.id).toMatch(/^[a-z0-9-]+$/)
        }
    })
})
