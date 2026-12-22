// An agent's colours as CSS variables: what reads on the page, what reads on a
// filled button, and nothing at all for an agent with no palette of its own.
import { describe, expect, it } from 'vitest'
import { MIN_CONTRAST, SURFACE, agentTheme, contrast, readableInk, readableOn } from './belai-agent-theme'
import { PALETTES, resolvePalette } from './belai-palettes'

describe('contrast', () => {
    it('is 21 for black on white and 1 for a colour on itself', () => {
        expect(contrast('#000000', '#ffffff')).toBeCloseTo(21, 1)
        expect(contrast('#6366f1', '#6366f1')).toBeCloseTo(1, 5)
    })
})

describe('readableOn', () => {
    it('picks white on a dark fill and near black on a light one', () => {
        expect(readableOn('#5b2d91')).toBe('#ffffff')
        expect(readableOn('#f2c12e')).not.toBe('#ffffff')
    })

    it('always reaches the minimum on every curated primary and secondary', () => {
        for (const p of PALETTES) {
            for (const bg of [p.primary, p.secondary]) expect(contrast(bg, readableOn(bg)), `${p.key} ${bg}`).toBeGreaterThanOrEqual(3)
        }
    })
})

describe('readableInk', () => {
    it('reads on the page surface for every curated palette in both themes', () => {
        for (const p of PALETTES) {
            for (const dark of [false, true]) {
                const colours = resolvePalette(p, dark)
                const ink = readableInk(colours, dark)

                expect(contrast(ink, dark ? SURFACE.dark : SURFACE.light), `${p.key} ${dark ? 'dark' : 'light'}`).toBeGreaterThanOrEqual(MIN_CONTRAST)
            }
        }
    })

    it('keeps the agent\'s own colour when it already reads, and moves a dark one up on a dark page', () => {
        expect(readableInk(['#8a5300', '#d19a00', '#9a6a1a', '#ffc400'], false)).toBe('#8a5300')
        const moved = readableInk(['#2d1b4e', '#3a2a5a', '#40306a', '#4a3a7a'], true)

        expect(contrast(moved, SURFACE.dark)).toBeGreaterThanOrEqual(MIN_CONTRAST)
    })
})

describe('agentTheme', () => {
    const RING = ['#6366f1', '#ff7a59', '#8f92f5', '#ffa28a']

    it('sets the four colours, what reads on the first two and the ink', () => {
        const t = agentTheme(RING, true)

        expect([t['--ag-1'], t['--ag-2'], t['--ag-3'], t['--ag-4']]).toEqual(RING)
        expect(t['--ag-on-1']).toMatch(/^#[0-9a-f]{6}$/)
        expect(t['--ag-on-2']).toMatch(/^#[0-9a-f]{6}$/)
        expect(contrast(t['--ag-ink'], SURFACE.dark)).toBeGreaterThanOrEqual(MIN_CONTRAST)
    })

    it('sets nothing for an agent with no palette, so every rule falls back to the console\'s colours', () => {
        for (const bad of [undefined, [], ['#6366f1'], ['red', 'a', 'b', 'c'], ['#6366F1', '#ff7a59', '#8f92f5', '#ffa28a']]) expect(agentTheme(bad, false)).toEqual({})
    })
})
