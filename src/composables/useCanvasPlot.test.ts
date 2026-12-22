import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { placeTooltip, resolveThemeColourList, resolveThemeColours, themeColourCache } from './useCanvasPlot'

describe(`resolveThemeColours`, () => {
    let sheet: HTMLStyleElement

    beforeEach(() => {
        sheet = document.createElement(`style`)
        sheet.textContent = `:root, .v-theme--light { --vx-raised: #FFFFFF; --v-theme-error: 179,18,30; }
.v-theme--dark { --vx-raised: #0F1722; --v-theme-error: 255,107,115; }`
        document.head.appendChild(sheet)
    })
    afterEach(() => sheet.remove())

    it(`reads the tokens of the theme asked for`, () => {
        expect(resolveThemeColours({ a: `var(--vx-raised)`, b: `rgb(var(--v-theme-error))` }, `dark`))
            .toEqual({ a: `#0F1722`, b: `rgb(255,107,115)` })
        expect(resolveThemeColours({ a: `var(--vx-raised)` }, `light`)).toEqual({ a: `#FFFFFF` })
    })

    it(`keeps an alpha written around a token and passes plain colours through`, () => {
        expect(resolveThemeColourList([`rgba(var(--v-theme-error), 0.1)`, `red`], `dark`))
            .toEqual([`rgba(255,107,115, 0.1)`, `red`])
    })

    it(`falls back for a token the page does not define`, () => {
        expect(resolveThemeColours({ a: `var(--vx-missing)` }, `light`, `gray`)).toEqual({ a: `gray` })
        expect(resolveThemeColours({ a: `var(--vx-missing)` }, `light`, { a: `white` })).toEqual({ a: `white` })
    })

    it(`leaves no probe behind`, () => {
        const before = document.body.children.length

        resolveThemeColours({ a: `var(--vx-raised)` }, `dark`)
        expect(document.body.children.length).toBe(before)
    })

    it(`caches until reset`, () => {
        let theme: `light` | `dark` = `dark`
        const cache = themeColourCache(() => theme)

        expect(cache.get(`var(--vx-raised)`)).toBe(`#0F1722`)
        theme = `light`
        expect(cache.get(`var(--vx-raised)`)).toBe(`#0F1722`)
        cache.reset()
        expect(cache.get(`var(--vx-raised)`)).toBe(`#FFFFFF`)
    })
})

const size = { w: 600, h: 200 }
const box = { w: 120, h: 50 }

describe(`placeTooltip`, () => {
    it(`centres the box over the anchor and puts it above`, () => {
        expect(placeTooltip(size, { x: 300, y: 120 }, box)).toEqual({ x: 240, y: 62 })
    })

    it(`keeps the box inside the left and right edges`, () => {
        expect(placeTooltip(size, { x: 5, y: 120 }, box).x).toBe(4)
        expect(placeTooltip(size, { x: 598, y: 120 }, box).x).toBe(size.w - box.w - 4)
    })

    it(`drops below the anchor when there is no room above`, () => {
        expect(placeTooltip(size, { x: 300, y: 30 }, box).y).toBe(38)
    })

    it(`never leaves the bottom edge`, () => {
        expect(placeTooltip(size, { x: 300, y: 10 }, { w: 120, h: 190 }).y).toBeLessThanOrEqual(size.h - 190 - 2 + 0)
    })
})
