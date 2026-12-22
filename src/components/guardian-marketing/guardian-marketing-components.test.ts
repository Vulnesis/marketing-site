// The Guardian diagrams: each draws SVGs with a role and a label, takes its choices from
// real buttons that carry aria-pressed, answers with the rules in @shared/guardian-marketing,
// writes no em dash, and moves only when the visitor allows it. The destination marks are
// brand marks on tiles with a word each, never text chips.
import { flushPromises, mount, type VueWrapper } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { GD_ALERT_DESTINATIONS, GD_LANES, GD_TABLES, LOOP_STATIONS } from '@shared/guardian-marketing'
import GdDestinationMarks from './gd-destination-marks.vue'
import GdHeroLine from './gd-hero-line.vue'
import GdInvestigationLoop from './gd-investigation-loop.vue'

const reduceMotion = (reduced: boolean): void => {
    Object.defineProperty(window, `matchMedia`, {
        configurable: true,
        writable: true,
        value: (query: string): MediaQueryList => ({
            matches: reduced && query.includes(`prefers-reduced-motion`),
            media: query,
            onchange: null,
            addListener: () => {},
            removeListener: () => {},
            addEventListener: () => {},
            removeEventListener: () => {},
            dispatchEvent: () => false,
        }),
    })
}

const inView = (): void => {
    vi.stubGlobal(`IntersectionObserver`, class {
        constructor(private cb: IntersectionObserverCallback) {}
        observe(): void {
            this.cb([{ isIntersecting: true } as IntersectionObserverEntry], {} as IntersectionObserver)
        }
        disconnect(): void {}
    })
}

const click = async (w: VueWrapper, text: string): Promise<void> => {
    await w.findAll(`button`).find(b => b.text().includes(text))?.trigger(`click`)
}

const DIAGRAMS = [
    { name: `hero line`, component: GdHeroLine },
    { name: `investigation loop`, component: GdInvestigationLoop },
]

beforeEach(() => reduceMotion(false))
afterEach(() => {
    reduceMotion(false)
    vi.unstubAllGlobals()
})

describe.each(DIAGRAMS)(`$name diagram`, ({ component }) => {
    it(`is a labelled image in a wide and a tall layout`, () => {
        const w = mount(component)
        const svgs = w.findAll(`svg`)

        expect(svgs).toHaveLength(2)

        for (const svg of svgs) {
            expect(svg.attributes(`role`)).toBe(`img`)
            expect((svg.attributes(`aria-label`) ?? ``).length).toBeGreaterThan(40)
        }
    })

    it(`writes no em dash, en dash, curly quote or realtime`, () => {
        const w = mount(component)
        const text = w.text() + (w.find(`svg`).attributes(`aria-label`) ?? ``)

        expect(text).not.toMatch(new RegExp(`[${String.fromCharCode(0x2013, 0x2014, 0x2018, 0x2019, 0x201C, 0x201D)}]`))
        expect(text).not.toMatch(/real[- ]?time/i)
    })

    it(`has a pressed state on every choice button`, () => {
        const w = mount(component)
        const buttons = w.findAll(`button.gd-pill`)

        expect(buttons).toHaveLength(2)
        for (const b of buttons) expect([`true`, `false`], b.text()).toContain(b.attributes(`aria-pressed`))
        expect(buttons.filter(b => b.attributes(`aria-pressed`) === `true`)).toHaveLength(1)
    })

    it(`draws nothing animated and no is-live class under prefers-reduced-motion`, async () => {
        inView()
        reduceMotion(true)

        const w = mount(component)

        await flushPromises()
        expect(w.find(`animateMotion`).exists()).toBe(false)
        expect(w.find(`figure`).classes()).not.toContain(`is-live`)
    })

    it(`waits for scroll-in when the browser can observe it`, async () => {
        const seen: { cb: IntersectionObserverCallback | null } = { cb: null }

        vi.stubGlobal(`IntersectionObserver`, class {
            constructor(cb: IntersectionObserverCallback) { seen.cb = cb }
            observe(): void {}
            disconnect(): void {}
        })

        const w = mount(component)

        await flushPromises()
        expect(w.find(`animateMotion`).exists()).toBe(false)
        seen.cb?.([{ isIntersecting: true } as IntersectionObserverEntry], {} as IntersectionObserver)
        await flushPromises()
        expect(w.find(`animateMotion`).exists()).toBe(true)
        expect(w.find(`figure`).classes()).toContain(`is-live`)
    })
})

describe(`the hero line`, () => {
    it(`draws every lane and every table, with the Vulnesis lanes lit before a log is connected`, async () => {
        inView()

        const w = mount(GdHeroLine)

        await flushPromises()

        const wide = w.find(`svg.gdh__svg--wide`)

        expect(wide.findAll(`.gdh__lane`)).toHaveLength(GD_LANES.length)
        expect(wide.findAll(`.gdh__table`)).toHaveLength(GD_TABLES.length)
        expect(wide.text()).toContain(`about every two minutes`)
        for (const t of GD_TABLES) expect(wide.text()).toContain(t.name)

        const customer = GD_LANES.filter(l => l.kind === `aws` || l.kind === `cloudflare`).length
        const vulnetix = GD_LANES.length - customer

        expect(wide.findAll(`.gdh__lane.is-dashed`)).toHaveLength(customer)
        expect(wide.findAll(`animateMotion`)).toHaveLength(vulnetix)

        await click(w, `After`)
        expect(w.find(`figure`).classes()).toContain(`is-connected`)
        expect(w.find(`svg.gdh__svg--wide`).findAll(`.gdh__lane.is-dashed`)).toHaveLength(0)
        expect(w.find(`svg.gdh__svg--wide`).findAll(`animateMotion`)).toHaveLength(GD_LANES.length)
        expect(w.emitted(`interact`)?.[0]).toEqual([`hero_state`, `after`])
    })

    it(`still changes the drawn state under reduced motion`, async () => {
        inView()
        reduceMotion(true)

        const w = mount(GdHeroLine)

        await flushPromises()
        expect(w.find(`svg.gdh__svg--wide`).findAll(`.gdh__lane.is-dashed`).length).toBeGreaterThan(0)
        await click(w, `After`)
        expect(w.find(`svg.gdh__svg--wide`).findAll(`.gdh__lane.is-dashed`)).toHaveLength(0)
        expect(w.find(`animateMotion`).exists()).toBe(false)
    })
})

describe(`the investigation loop`, () => {
    it(`draws every station, lights the remediate route by default and re-routes on no change`, async () => {
        inView()

        const w = mount(GdInvestigationLoop)

        await flushPromises()

        const wide = w.find(`svg.gdl__svg--wide`)

        expect(wide.findAll(`.gdl__stn`)).toHaveLength(LOOP_STATIONS.length)
        expect(wide.findAll(`.gdl__stn.is-on`)).toHaveLength(LOOP_STATIONS.length)
        expect(wide.text()).toContain(`needs_remediation`)
        expect(wide.text()).toContain(`product_events`)
        expect(w.find(`.gd-readout h3`).text()).toBe(`Remediate`)
        expect(w.find(`.gd-readout`).text()).toContain(`draft pull request`)

        await click(w, `No change`)

        const after = w.find(`svg.gdl__svg--wide`)

        expect(after.findAll(`.gdl__stn.is-on`)).toHaveLength(7)
        expect(after.find(`.gdl__stn--person`).classes()).not.toContain(`is-on`)
        expect(w.find(`.gd-readout`).text()).toContain(`skips the approval and the remediation`)
        expect(w.emitted(`interact`)?.[0]).toEqual([`loop_outcome`, `no_change`])
        expect(after.find(`animateMotion`).attributes(`keyPoints`)?.split(`;`)).toHaveLength(4)
    })

    it(`pauses the packet at the counter gate and at the person's gate on the remediate route`, async () => {
        inView()

        const w = mount(GdInvestigationLoop)

        await flushPromises()

        const motion = w.find(`svg.gdl__svg--wide animateMotion`)

        expect(motion.attributes(`keyPoints`)?.split(`;`)).toHaveLength(6)
        expect(motion.attributes(`keyTimes`)?.split(`;`)).toHaveLength(6)
    })
})

describe(`the destination marks`, () => {
    it(`draws a brand mark or a glyph tile for every destination, each with its word and never a text chip`, () => {
        const w = mount(GdDestinationMarks)
        const items = w.findAll(`.gdd__item`)

        expect(items.map(i => i.find(`.gdd__label`).text())).toEqual(GD_ALERT_DESTINATIONS.map(d => d.label))
        expect(w.findAll(`.gdd__tile`)).toHaveLength(GD_ALERT_DESTINATIONS.length)
        expect(w.findAll(`.gdd__tile--brand`)).toHaveLength(6)
        expect(w.findAll(`.gdd__tile--glyph`)).toHaveLength(2)
        expect(w.findAll(`.gdd__tile svg path`).length).toBeGreaterThanOrEqual(GD_ALERT_DESTINATIONS.length)
        expect(w.find(`.mpm`).exists()).toBe(false)
        expect(w.find(`.v-chip`).exists()).toBe(false)
    })
})
