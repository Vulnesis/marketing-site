// The Software Factory diagrams: each draws an SVG with a role and a label, takes its
// choices from real buttons that carry aria-pressed, answers with the rules in
// @shared/software-factory, writes no em dash, and moves only when the visitor allows it.
// The screenshot slot draws nothing until an image loads.
import { CHECKPOINT_KINDS } from '@/shared/factory-checkpoint-kinds'
import { flushPromises, mount, type VueWrapper } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createTestApp } from '@/test/vuetify'
import { FACTORY_STATIONS, FACTORY_TEMPLATES, LEDGER_SEED, SF_SHOTS } from '@shared/software-factory'
import { SH_SHOTS } from '@shared/safe-harbour-marketing'
import SfAuditChain from './sf-audit-chain.vue'
import SfAutonomyLadder from './sf-autonomy-ladder.vue'
import SfBudgetNest from './sf-budget-nest.vue'
import SfCheckpointQueue from './sf-checkpoint-queue.vue'
import SfConflictAttempts from './sf-conflict-attempts.vue'
import SfCrewBoard from './sf-crew-board.vue'
import SfDecisionScale from './sf-decision-scale.vue'
import SfFloorDiagram from './sf-floor-diagram.vue'
import SfHeroLine from './sf-hero-line.vue'
import SfShots from './sf-shots.vue'
import SfTemplatePicker from './sf-template-picker.vue'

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

const pressed = (w: VueWrapper, text: string): string | undefined => w.findAll(`button`).find(b => b.text().includes(text))?.attributes(`aria-pressed`)

const click = async (w: VueWrapper, text: string): Promise<void> => {
    await w.findAll(`button`).find(b => b.text().includes(text))?.trigger(`click`)
}

const mountShots = async (stems: string[], fallback?: string): Promise<VueWrapper> => {
    const app = await createTestApp()

    return mount(SfShots, {
        props: { stems },
        slots: fallback ? { default: fallback } : {},
        global: { plugins: [app.vuetify], directives: { zoomImage: {} } },
        attachTo: document.body,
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

const DIAGRAMS = [
    { name: `floor`, component: SfFloorDiagram },
    { name: `hero line`, component: SfHeroLine },
    { name: `decision scale`, component: SfDecisionScale },
    { name: `templates`, component: SfTemplatePicker },
    { name: `crew board`, component: SfCrewBoard },
    { name: `budgets`, component: SfBudgetNest },
    { name: `audit chain`, component: SfAuditChain },
    { name: `autonomy`, component: SfAutonomyLadder },
    { name: `checkpoint queue`, component: SfCheckpointQueue },
    { name: `conflict attempts`, component: SfConflictAttempts },
]

beforeEach(() => reduceMotion(false))
afterEach(() => {
    reduceMotion(false)
    vi.unstubAllGlobals()
})

describe.each(DIAGRAMS)(`$name diagram`, ({ component }) => {
    it(`is one labelled image`, () => {
        const w = mount(component)
        const svgs = w.findAll(`svg`)

        expect(svgs.length).toBeGreaterThan(0)

        for (const svg of svgs) {
            expect(svg.attributes(`role`)).toBe(`img`)
            expect((svg.attributes(`aria-label`) ?? ``).length).toBeGreaterThan(40)
        }
    })

    it(`writes no em dash, en dash or curly quote`, () => {
        const w = mount(component)

        expect(w.text() + (w.find(`svg`).attributes(`aria-label`) ?? ``)).not.toMatch(/[–—‘’“”]/)
    })

    it(`has a pressed state on every choice button`, () => {
        const w = mount(component)

        for (const b of w.findAll(`button.sf-pill`)) expect([`true`, `false`], b.text()).toContain(b.attributes(`aria-pressed`))
    })
})

describe(`motion`, () => {
    it(`draws the packet and the belt animation once the diagram is in view`, async () => {
        inView()

        const w = mount(SfFloorDiagram)

        await flushPromises()

        expect(w.find(`animateMotion`).exists()).toBe(true)
        expect(w.find(`figure`).classes()).toContain(`is-live`)
    })

    it(`draws no animated element under prefers-reduced-motion`, async () => {
        inView()
        reduceMotion(true)

        for (const { component } of DIAGRAMS) {
            const w = mount(component)

            await flushPromises()
            expect(w.find(`animateMotion`).exists()).toBe(false)
            expect(w.find(`figure`).classes()).not.toContain(`is-live`)
        }
    })

    it(`waits for scroll-in when the browser can observe it`, async () => {
        const seen: { cb: IntersectionObserverCallback | null } = { cb: null }

        vi.stubGlobal(`IntersectionObserver`, class {
            constructor(cb: IntersectionObserverCallback) { seen.cb = cb }
            observe(): void {}
            disconnect(): void {}
        })

        const w = mount(SfFloorDiagram, { attachTo: document.body })

        expect(w.find(`animateMotion`).exists()).toBe(false)
        seen.cb?.([{ isIntersecting: true } as IntersectionObserverEntry], {} as IntersectionObserver)
        await flushPromises()
        expect(w.find(`animateMotion`).exists()).toBe(true)
        w.unmount()
        vi.unstubAllGlobals()
    })
})

describe(`factory floor`, () => {
    it(`has a button for every station and starts on the decision switch`, () => {
        const w = mount(SfFloorDiagram)

        expect(w.findAll(`button.sf-pill`)).toHaveLength(FACTORY_STATIONS.length)
        expect(pressed(w, `Decide`)).toBe(`true`)
        expect(w.find(`.sf-readout`).text()).toContain(`This is a switch`)
    })

    it(`shows another station and reports the interaction`, async () => {
        const w = mount(SfFloorDiagram)

        await click(w, `Output`)
        expect(pressed(w, `Output`)).toBe(`true`)
        expect(pressed(w, `Decide`)).toBe(`false`)
        expect(w.find(`.sf-readout`).text()).toContain(`Draft PR`)
        expect(w.find(`.sf-readout`).text()).not.toContain(`This is a switch`)
        expect(w.emitted(`interact`)?.at(-1)).toEqual([`floor_station`, `output`])
    })
})

describe(`decision scale`, () => {
    it(`starts at 80% with three decisions following their outcome`, () => {
        const w = mount(SfDecisionScale)

        expect(w.find(`strong`).text()).toBe(`80%`)
        expect(w.find(`.sf-readout h3`).text()).toBe(`3 follow their outcome, 2 fall below the minimum, 1 abstained`)
    })

    it(`moves decisions across the line as the threshold changes`, async () => {
        const w = mount(SfDecisionScale)
        const range = w.find(`input[type="range"]`)

        await range.setValue(`95`)
        expect(w.find(`.sf-readout h3`).text()).toBe(`1 follow their outcome, 4 fall below the minimum, 1 abstained`)
        expect(w.find(`strong`).text()).toBe(`95%`)

        await range.setValue(`50`)
        expect(w.find(`.sf-readout h3`).text()).toBe(`5 follow their outcome, 0 fall below the minimum, 1 abstained`)
    })

    it(`changes the result text with the below-threshold action`, async () => {
        const w = mount(SfDecisionScale)

        expect(w.find(`.sf-readout`).text()).toContain(`a person decides`)
        await click(w, `Take the safest outcome`)
        expect(pressed(w, `Take the safest outcome`)).toBe(`true`)
        expect(w.find(`.sf-readout`).text()).toContain(`marked safest`)
    })

    it(`names the model as the default from the Strix allocation and never a model family`, () => {
        const w = mount(SfDecisionScale)

        expect(w.text()).toContain(`default System One model from your Strix allocation`)
        expect(w.text()).not.toMatch(/jev|clef/i)
    })
})

describe(`template picker`, () => {
    it(`offers all eleven templates and draws the chosen flow`, async () => {
        const w = mount(SfTemplatePicker)

        expect(w.findAll(`button.sf-pill`)).toHaveLength(FACTORY_TEMPLATES.length)
        expect(w.find(`svg`).attributes(`aria-label`)).toContain(`Security patch train`)

        await click(w, `Malware response`)
        expect(pressed(w, `Malware response`)).toBe(`true`)
        expect(w.find(`svg`).attributes(`aria-label`)).toContain(`Release jail`)
        expect(w.find(`.sf-readout`).text()).toContain(`3 switches`)
        expect(w.emitted(`interact`)?.at(-1)).toEqual([`template`, `malware-response`])
    })

    it(`lights only the stations a template uses`, async () => {
        const w = mount(SfTemplatePicker)

        await click(w, `Kanban triage autopilot`)

        const lit = w.findAll(`.sft__floor li.is-used`).map(li => li.text().replace(/\s*\((not )?used\)/, ``))

        expect(lit).toEqual([`Trigger`, `Context`, `Decide`, `Output`])
    })
})

describe(`crew board`, () => {
    it(`lists the six crews and shows a remit`, async () => {
        const w = mount(SfCrewBoard)

        expect(w.findAll(`button.sf-pill`)).toHaveLength(6)
        expect(w.findAll(`button.sf-pill`).map(b => b.text())).toContain(`belai:maintenance`)
        expect(w.find(`svg`).attributes(`aria-label`)).toContain(`6 crews`)
        await click(w, `belai:feature`)
        expect(w.find(`.sf-readout`).text()).toContain(`approves the plan`)
    })
})

describe(`budget nest`, () => {
    it(`states what a limit does and covers`, async () => {
        const w = mount(SfBudgetNest)

        expect(w.find(`.sfn__effect`).text()).toBe(`When the run budget is reached the factory pauses the run. It covers: run, step.`)
        await click(w, `Month`)
        await click(w, `Hard stop`)
        expect(w.find(`.sfn__effect`).text()).toContain(`month budget is reached the factory stops hard`)
        expect(w.find(`.sfn__effect`).text()).toContain(`month, day, workflow, run, step`)
    })

    it(`shows the Strix allowance and the provider keys as the two sources`, () => {
        const w = mount(SfBudgetNest)

        expect(w.find(`.sfn__fund`).text()).toContain(`Strix allowance`)
        expect(w.find(`.sfn__fund`).text()).toContain(`Secrets Vault`)
    })
})

describe(`audit chain`, () => {
    it(`verifies an untouched chain`, async () => {
        const w = mount(SfAuditChain)

        expect(w.findAll(`.blk`)).toHaveLength(LEDGER_SEED.length)
        await click(w, `Verify the chain`)
        expect(w.find(`.sf-readout h3`).text()).toBe(`Chain verified`)
    })

    it(`fails at the edited entry`, async () => {
        const w = mount(SfAuditChain)

        await click(w, `Entry 3`)
        expect(pressed(w, `Entry 3`)).toBe(`true`)
        await click(w, `Verify the chain`)
        expect(w.find(`.sf-readout h3`).text()).toBe(`Chain fails at entry 3`)
        expect(w.findAll(`.blk--ok`)).toHaveLength(2)
        expect(w.findAll(`.blk--unreached`)).toHaveLength(3)
    })

    it(`fails one entry later when the edited hash is recomputed`, async () => {
        const w = mount(SfAuditChain)

        await click(w, `Recompute that entry`)
        await click(w, `Entry 2`)
        await click(w, `Verify the chain`)
        expect(w.find(`.sf-readout h3`).text()).toBe(`Chain fails at entry 3`)
    })

    it(`restores the chain on reset`, async () => {
        const w = mount(SfAuditChain)

        await click(w, `Entry 4`)
        await click(w, `Reset`)
        await click(w, `Verify the chain`)
        expect(w.find(`.sf-readout h3`).text()).toBe(`Chain verified`)
        expect(pressed(w, `Entry 4`)).toBe(`false`)
    })
})

describe(`autonomy ladder`, () => {
    it(`allows steps up to the maximum`, async () => {
        const w = mount(SfAutonomyLadder)

        expect(pressed(w, `Draft PR`)).toBe(`true`)
        expect(w.findAll(`.sfx__allows li`)).toHaveLength(3)
        await click(w, `Observe`)
        expect(w.findAll(`.sfx__allows li`)).toHaveLength(1)
        await click(w, `Approve when ready`)
        expect(w.findAll(`.sfx__allows li`)).toHaveLength(4)
    })

    it(`allows nothing once the kill switch is thrown`, async () => {
        const w = mount(SfAutonomyLadder)

        await click(w, `Throw the kill switch`)
        expect(pressed(w, `Thrown`)).toBe(`true`)
        expect(w.findAll(`.sfx__allows li`)).toHaveLength(0)
        expect(w.find(`.sf-readout`).text()).toContain(`kill switch is thrown`)
        expect(w.find(`.step.is-on`).exists()).toBe(false)
    })
})

describe(`screenshot slot`, () => {
    const loads = (ok: (url: string) => boolean): void => {
        vi.stubGlobal(`Image`, class {
            onload: (() => void) | null = null
            onerror: (() => void) | null = null
            set src(url: string) {
                queueMicrotask(() => (ok(url) ? this.onload?.() : this.onerror?.()))
            }
        })
    }

    afterEach(() => vi.unstubAllGlobals())

    it(`draws the fallback, never an image, while no capture exists`, async () => {
        loads(() => false)

        const w = await mountShots([`sf-board`], `<p class="fallback">diagram</p>`)

        await flushPromises()
        expect(w.find(`img`).exists()).toBe(false)
        expect(w.find(`.fallback`).exists()).toBe(true)
        w.unmount()
    })

    it(`looks stems up in another catalogue when one is passed, and keeps both themes switchable`, async () => {
        loads(() => true)

        const app = await createTestApp()
        const w = mount(SfShots, {
            props: { stems: [`sh-built-runs`, `sf-board`], catalog: SH_SHOTS },
            global: { plugins: [app.vuetify], directives: { zoomImage: {} } },
            attachTo: document.body,
        })

        await flushPromises()
        await flushPromises()
        expect(w.findAll(`img`)).toHaveLength(1)
        expect(w.find(`img`).attributes(`src`)).toMatch(/sh-built-runs-(light|dark)\.webp$/)
        expect(w.text()).toContain(`Dark`)
        w.unmount()
    })

    it(`draws nothing at all without a fallback slot, so there is no empty frame`, async () => {
        loads(() => false)

        const w = await mountShots([`sf-workflow-builder-v2`, `sf-templates-v2`])

        await flushPromises()
        expect(w.find(`[data-sf-shots]`).exists()).toBe(false)
        expect(w.find(`img`).exists()).toBe(false)
        w.unmount()
    })

    it(`pins a dark-only capture to dark, sized from its spec, with no theme switch`, async () => {
        loads(() => true)

        const w = await mountShots([`sf-board`], `<p class="fallback">diagram</p>`)

        await flushPromises()
        await flushPromises()
        expect(w.find(`.fallback`).exists()).toBe(false)
        expect(w.find(`img`).attributes(`src`)).toBe(`https://vulnes.is/marketing/images/sf-board-dark.webp`)
        expect(w.find(`img`).attributes(`alt`)).toContain(`Software Factory board`)
        expect(w.find(`img`).attributes(`width`)).toBe(`2400`)
        expect(w.find(`img`).attributes(`height`)).toBe(`1400`)
        expect(w.text()).not.toContain(`Light`)
        expect(w.text()).not.toContain(`Dark`)
        w.unmount()
    })

    it(`never asks for a light file the spec does not list`, async () => {
        const asked: string[] = []

        loads(url => {
            asked.push(url)

            return url.endsWith(`-light.webp`)
        })

        const w = await mountShots([`sf-budgets-v2`])

        await flushPromises()
        await flushPromises()
        expect(asked.some(u => u.endsWith(`-light.webp`))).toBe(false)
        expect(w.find(`img`).exists()).toBe(false)
        w.unmount()
    })

    it(`offers the theme switch once a spec lists both themes and both files load`, async () => {
        const board = SF_SHOTS.find(s => s.stem === `sf-board`)

        expect(board).toBeDefined()

        const before = board!.themes

        board!.themes = [`light`, `dark`]
        loads(() => true)

        try {
            const w = await mountShots([`sf-board`])

            await flushPromises()
            await flushPromises()
            expect(w.text()).toContain(`Dark`)
            expect(w.text()).toContain(`Light`)
            w.unmount()
        } finally {
            board!.themes = before
        }
    })

    it(`ignores a stem that is not in the catalogue`, async () => {
        loads(() => true)

        const w = await mountShots([`sf-nope`])

        await flushPromises()
        expect(w.find(`img`).exists()).toBe(false)
        w.unmount()
    })
})

describe(`hero line`, () => {
    it(`draws a wide and a tall layout of the same line, both labelled with the idea`, () => {
        const w = mount(SfHeroLine)
        const svgs = w.findAll(`svg`)

        expect(svgs).toHaveLength(2)
        expect(svgs.map(s => s.classes().find(c => c.startsWith(`sfh__svg--`)))).toEqual([`sfh__svg--wide`, `sfh__svg--tall`])

        for (const svg of svgs) {
            expect(svg.attributes(`role`)).toBe(`img`)
            expect(svg.attributes(`aria-label`)).toContain(`verified pull request`)
            expect(svg.attributes(`aria-label`)).toContain(`decide, fix, check and approve`)
        }
    })

    it(`names the inputs, the four stations and the output in each layout`, () => {
        const w = mount(SfHeroLine)

        for (const svg of w.findAll(`svg`)) {
            const text = svg.text()

            for (const word of [`Work arrives`, `Failing build`, `Critical CVE`, `Open issue`, `Pull request`, `Decide`, `Fix`, `Check`, `Approve`, `with evidence`]) expect(text, word).toContain(word)
            expect(text.replace(/\s+/g, ` `)).toMatch(/Verified\s*pull request/)
        }
    })

    it(`draws the approval station as a person's gate`, () => {
        const w = mount(SfHeroLine)

        expect(w.findAll(`.sfh__stn.is-person`)).toHaveLength(2)
        expect(w.findAll(`.sfh__stn`)).toHaveLength(8)
    })

    it(`uses no hard-coded colour and no font size under 16 units`, () => {
        const w = mount(SfHeroLine)

        expect(w.html()).not.toMatch(/#[0-9a-f]{3,8}\b|rgb\(/i)
        expect(w.html()).not.toMatch(/font-size/)
    })

    it(`moves the packet only after scroll-in and never under reduced motion`, async () => {
        const seen: { cb: IntersectionObserverCallback | null } = { cb: null }

        vi.stubGlobal(`IntersectionObserver`, class {
            constructor(cb: IntersectionObserverCallback) { seen.cb = cb }
            observe(): void {}
            disconnect(): void {}
        })

        const w = mount(SfHeroLine, { attachTo: document.body })

        expect(w.find(`animateMotion`).exists()).toBe(false)
        seen.cb?.([{ isIntersecting: true } as IntersectionObserverEntry], {} as IntersectionObserver)
        await flushPromises()
        expect(w.find(`animateMotion`).exists()).toBe(true)
        expect(w.find(`animateMotion`).attributes(`keyPoints`)).toMatch(/^0;[0-9.]+;[0-9.]+;1$/)
        w.unmount()
    })
})

describe(`what no diagram may say`, () => {
    it(`never names storage internals, quotas, polling or rate limits in its text or labels`, () => {
        for (const { name, component } of DIAGRAMS) {
            const w = mount(component)
            const labels = w.findAll(`svg`).map(s => s.attributes(`aria-label`) ?? ``).join(` `)

            expect(`${w.text()} ${labels}`, name).not.toMatch(/\bS3\b|Postgres|quota|polling|\brate[- ]limit|priced/i)
        }
    })
})

describe(`checkpoint queue`, () => {
    it(`has a button for each kind and lights the source of the one picked`, async () => {
        const w = mount(SfCheckpointQueue)

        expect(w.findAll(`button.sf-pill`)).toHaveLength(CHECKPOINT_KINDS.length)
        expect(w.findAll(`g.source.is-lit`)).toHaveLength(1)
        expect(w.find(`g.source.is-lit`).text()).toContain(`Factory needs`)
        await click(w, `Ready PRs`)
        expect(w.find(`g.source.is-lit`).text()).toContain(`Pull requests`)
        expect(w.find(`.sf-readout`).text()).toContain(`Pull request ready for review`)
        expect(w.find(`.sf-readout`).text()).toContain(`"Review"`)
    })

    it(`tells the parent which kind was picked`, async () => {
        const w = mount(SfCheckpointQueue)

        await click(w, `External issues`)
        expect(w.emitted(`interact`)?.at(-1)).toEqual([`checkpoint_kind`, `issue_external`])
    })
})

describe(`conflict attempts`, () => {
    it(`starts with the second attempt passing and later attempts not run`, () => {
        const w = mount(SfConflictAttempts)
        const states = w.findAll(`g.attempt`).map(g => g.classes().find(c => c.startsWith(`is-`)))

        expect(states).toEqual([`is-failed`, `is-passed`, `is-skipped`, `is-skipped`, `is-skipped`])
        expect(w.find(`.sf-readout`).text()).toContain(`pushed to the head branch as a fast-forward`)
        expect(pressed(w, `Attempt 2`)).toBe(`true`)
    })

    it(`says the card is blocked when no attempt passes`, async () => {
        const w = mount(SfConflictAttempts)

        await click(w, `None passes`)
        expect(w.findAll(`g.attempt.is-failed`)).toHaveLength(5)
        expect(w.find(`.sf-readout h3`).text()).toBe(`Blocked for a person`)
    })

    it(`posts a comment for a fork`, async () => {
        const w = mount(SfConflictAttempts)

        await click(w, `The same repository`)
        expect(w.find(`.sf-readout h3`).text()).toBe(`Posted as a comment`)
        expect(w.emitted(`interact`)?.at(-1)).toEqual([`conflict_fork`, `fork`])
    })
})
