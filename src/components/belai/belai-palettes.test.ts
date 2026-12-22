import { describe, expect, it } from 'vitest'
import { NEUTRAL_RING, PALETTES, SHADE_STEPS, colourDistance, deriveShades, lightness, paletteFor, resolvePalette, shiftLightness, validPalette } from './belai-palettes'

describe('the fourteen palettes', () => {
    it('offers fourteen distinct pairs of valid colours', () => {
        expect(PALETTES).toHaveLength(14)
        expect(new Set(PALETTES.map(p => p.key)).size).toBe(14)
        expect(new Set(PALETTES.map(p => `${p.primary}${p.secondary}`)).size).toBe(14)
        for (const p of PALETTES) {
            expect(validPalette([p.primary, p.secondary, p.primary, p.secondary]), p.key).toBe(true)
            expect(p.name.length).toBeGreaterThan(5)
        }
    })

    it('keeps the two hues of a pair clearly apart', () => {
        for (const p of PALETTES) expect(colourDistance(p.primary, p.secondary), p.key).toBeGreaterThan(0.12)
    })
})

describe('shades', () => {
    it('go lighter in the dark theme and darker in the light theme, by the stated steps or as far as the range allows', () => {
        // Lightness is held between 0.2 and 0.97, so a pale colour cannot step up the whole way.
        const up = (hex: string, step: number): number => Math.min(step, 0.97 - lightness(hex))
        const down = (hex: string, step: number): number => Math.min(step, lightness(hex) - 0.2)

        for (const p of PALETTES) {
            const [d1, d2] = deriveShades(p.primary, p.secondary, true)
            const [l1, l2] = deriveShades(p.primary, p.secondary, false)

            expect(lightness(d1) - lightness(p.primary), `${p.key} dark 1`).toBeGreaterThan(up(p.primary, SHADE_STEPS[0]) - 0.03)
            expect(lightness(d2) - lightness(p.secondary), `${p.key} dark 2`).toBeGreaterThan(up(p.secondary, SHADE_STEPS[1]) - 0.03)
            expect(lightness(p.primary) - lightness(l1), `${p.key} light 1`).toBeGreaterThan(down(p.primary, SHADE_STEPS[0]) - 0.03)
            expect(lightness(p.secondary) - lightness(l2), `${p.key} light 2`).toBeGreaterThan(down(p.secondary, SHADE_STEPS[1]) - 0.03)
            // And every shade really moved: it is not the colour it came from.
            expect(d1, p.key).not.toBe(p.primary)
            expect(l2, p.key).not.toBe(p.secondary)
        }
    })

    it('keep the hue family of the colour they come from', () => {
        // Teal stays teal: its shade is closer to teal than to the amber beside it.
        const [teal, amber] = [PALETTES[0].primary, PALETTES[0].secondary]
        const [shade] = deriveShades(teal, amber, true)

        expect(colourDistance(shade, teal)).toBeLessThan(colourDistance(shade, amber))
    })

    it('are always valid colours, even at the ends of the lightness range', () => {
        for (const hex of ['#000000', '#ffffff', '#ff0000', '#00ff00', '#0000ff', '#808080', '#fffb00']) {
            for (const dark of [true, false]) {
                for (const s of deriveShades(hex, hex, dark)) expect(s, `${hex} ${dark}`).toMatch(/^#[0-9a-f]{6}$/)
            }
        }
        // Anything that is not a colour is handed back, not turned into one.
        expect(shiftLightness('teal', 0.1)).toBe('teal')
    })
})

describe('resolvePalette', () => {
    it('gives the four ring colours: primary, secondary, then the two shades', () => {
        for (const p of PALETTES) {
            for (const dark of [true, false]) {
                const ring = resolvePalette(p, dark)

                expect(validPalette(ring), p.key).toBe(true)
                expect(ring.slice(0, 2)).toEqual([p.primary, p.secondary])
                expect(ring.slice(2)).toEqual(deriveShades(p.primary, p.secondary, dark))
            }
        }
    })

    it('makes four segments that can be told apart', () => {
        for (const p of PALETTES) {
            for (const dark of [true, false]) {
                const ring = resolvePalette(p, dark)

                for (let i = 0; i < 4; i++) {
                    for (let j = i + 1; j < 4; j++) expect(colourDistance(ring[i], ring[j]), `${p.key} ${dark ? 'dark' : 'light'} ${i}/${j}`).toBeGreaterThan(0.05)
                }
            }
        }
    })

    it('can be traced back to the pair it came from', () => {
        const ring = resolvePalette(PALETTES[3], false)

        expect(paletteFor(ring)?.key).toBe('crimson-slate')
        expect(paletteFor(['#111111', '#222222', '#333333', '#444444'])).toBeNull()
    })
})

describe('validPalette', () => {
    it('accepts exactly four lowercase #rrggbb strings', () => {
        expect(validPalette(NEUTRAL_RING)).toBe(true)
        for (const bad of [null, undefined, 'x', [], ['#000000'], ['#000000', '#000000', '#000000'], ['#000000', '#000000', '#000000', 'red'], ['#00000G', '#000000', '#000000', '#000000'], ['#FFFFFF', '#000000', '#000000', '#000000'], [1, 2, 3, 4]]) {
            expect(validPalette(bad), JSON.stringify(bad)).toBe(false)
        }
    })
})
