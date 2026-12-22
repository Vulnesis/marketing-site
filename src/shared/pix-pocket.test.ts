// The Strix Personal Assistant copy states only what ships. A voice claim names the Strix Call tool
// behind it, and this test reads the CallAgent's tool table to prove each one exists and that no
// tool throws a stop the copy calls press-only. The stops diagram fits its view box, and every
// phone it shows is a published capture.
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import * as pp from './pix-pocket'
import { SF_SHOTS } from './software-factory'

const TOOLS = readFileSync(resolve(__dirname, '../test/fixtures/call-tools.txt'), 'utf8')
const toolExists = (name: string): boolean => new RegExp(`spec: fn\\(\`${name}\``).test(TOOLS)

const BANNED = /\bbeats\b|outperform|better than|industry-leading|seamless|robust|powerful|cutting-edge|game-chang|revolution|\bunlock|Moreover|Furthermore|Additionally|empower|leverage|elevate/i

const allCopy = (): string => JSON.stringify([
    pp.PIX_PA_TITLE,
    pp.PIX_PA_DESC,
    pp.PIX_PA_HERO,
    pp.PIX_PA_SECTIONS,
    pp.PIX_PA_CTA,
    pp.PIX_PHONES,
    pp.PIX_STOPS,
    pp.PIX_STOP_WHERE_LABEL,
    pp.PIX_SF_BLOCK,
    pp.PIX_AI_BAND,
    pp.PIX_RINGS,
    pp.PIX_HERO_VERBS,
    pp.PIX_HERO_CALLOUTS,
    pp.PIX_STOP_PLACE_TAG,
])

describe(`the approved design`, () => {
    it(`ends the hero chips on the stops, and lists the stops from narrowest to widest reach`, () => {
        expect(pp.PIX_HERO_VERBS.filter(v => v.stop).map(v => v.label)).toEqual([`Five stops`])
        expect(pp.PIX_HERO_VERBS[pp.PIX_HERO_VERBS.length - 1].stop).toBe(true)
        expect([...pp.PIX_STOP_REACH_ORDER].sort()).toEqual(pp.PIX_STOPS.map(s => s.id).sort())
        expect(pp.PIX_STOP_REACH_ORDER[0]).toBe(`session`)
        expect(pp.PIX_STOP_REACH_ORDER[pp.PIX_STOP_REACH_ORDER.length - 1]).toBe(`machine`)
    })

    it(`ships the social card as a 1200 by 630 PNG`, () => {
        const png = readFileSync(resolve(__dirname, `../../public${pp.PIX_PA_OG_IMAGE}`))

        expect(png.subarray(1, 4).toString()).toBe(`PNG`)
        expect(png.readUInt32BE(16)).toBe(1200)
        expect(png.readUInt32BE(20)).toBe(630)
    })
})

describe(`claims`, () => {
    it(`names only Strix Call tools that exist`, () => {
        for (const [area, tools] of Object.entries(pp.PIX_VOICE_TOOLS)) for (const t of tools) expect(toolExists(t), `${area}: ${t}`).toBe(true)
        for (const s of pp.PIX_STOPS) for (const t of s.tools) expect(toolExists(t), `${s.id}: ${t}`).toBe(true)
    })

    it(`says the only voice stop is a session, and no call tool throws a console stop`, () => {
        expect(pp.PIX_STOPS.filter(s => s.where === `voice`).map(s => s.id)).toEqual([`session`])
        for (const s of pp.PIX_STOPS) if (s.where !== `voice`) expect(s.tools, s.id).toEqual([])
        expect(TOOLS).not.toMatch(/spec: fn\(`[a-z_]*(blackout|kill|pause_factory|stop_factory|stop_machine|destroy)[a-z_]*`/)
    })

    it(`keeps the words of each console stop in step with its confirm`, () => {
        const stop = (id: pp.PixStopId): pp.PixStop | undefined => pp.PIX_STOPS.find(s => s.id === id)

        expect(stop(`pause`)?.stops).toContain(`no new step starts`)
        expect(stop(`pause`)?.keeps).toContain(`Interactive Belai sessions are not touched`)
        expect(stop(`kill`)?.stops).toContain(`forge tokens revoked`)
        expect(stop(`kill`)?.keeps).toContain(`Interactive Belai sessions keep working`)
        expect(stop(`machine`)?.stops).toContain(`container is destroyed`)
        expect(stop(`machine`)?.stops).toContain(`uncommitted work`)
        expect(stop(`a2a`)?.keeps).toContain(`Memory notes are not part of the blackout`)
    })

    it(`promises no zero for a missing figure, and no figure of Strix's own`, () => {
        const limits = JSON.stringify(pp.PIX_PA_SECTIONS.find(s => s.id === `limits`))

        expect(limits).toContain(`not recorded yet`)
        expect(limits).toContain(`never from the model adding things up`)
    })
})

describe(`copy`, () => {
    it(`has no dash, curly quote or banned word, and names no model vendor`, () => {
        expect(allCopy()).not.toMatch(/[–—‘’“”]/)
        expect(allCopy()).not.toMatch(BANNED)
        expect(allCopy()).not.toMatch(/deepgram|deepseek|aura|flux|PixCommander/i)
    })

    it(`keeps the meta description between 120 and 165 characters`, () => {
        expect(pp.PIX_PA_DESC.length).toBeGreaterThanOrEqual(120)
        expect(pp.PIX_PA_DESC.length).toBeLessThanOrEqual(165)
    })

    it(`gives every section a unique id and a sentence case heading`, () => {
        const ids = pp.PIX_PA_SECTIONS.map(s => s.id)

        expect(new Set(ids).size).toBe(ids.length)

        const names = new Set([`Strix`, `Keleustes`, `Vulnesis`, `Belai`, `Software`, `Factory`])

        for (const s of pp.PIX_PA_SECTIONS) expect(s.h2.split(` `).slice(1).filter(w => /^[A-Z][a-z]/.test(w) && !names.has(w)), s.id).toEqual([])
    })
})

describe(`phones`, () => {
    it(`uses only published phone-width captures`, () => {
        for (const p of Object.values(pp.PIX_PHONES)) {
            const spec = SF_SHOTS.find(s => s.stem === p.stem)

            expect(spec, p.stem).toBeDefined()
            expect(spec?.width ?? 0, p.stem).toBeLessThanOrEqual(1000)
            expect(spec?.frame, p.stem).toBe(`bare`)
        }
        expect(pp.PIX_PHONE_STRIP.map(p => p.stem)).toEqual([`strix-call-readback`, `strix-phone-controls`, `strix-phone-delivery`, `strix-phone-savings`])
    })
})

describe(`stops diagram`, () => {
    it(`orders the rings outward and keeps them inside the view box`, () => {
        const D = pp.PIX_DIAGRAM

        expect(pp.PIX_RINGS.map(r => r.ring)).toEqual([1, 2, 3, 4])
        for (let i = 1; i < pp.PIX_RINGS.length; i++) expect(pp.PIX_RINGS[i].r).toBeGreaterThan(pp.PIX_RINGS[i - 1].r)
        const outer = pp.PIX_RINGS[pp.PIX_RINGS.length - 1].r

        expect(D.cx - outer).toBeGreaterThanOrEqual(0)
        expect(D.cy - outer).toBeGreaterThanOrEqual(0)
        expect(D.cy + outer).toBeLessThanOrEqual(D.height)
        expect(D.hostX + D.hostR).toBeLessThanOrEqual(D.width)
        expect(D.hostX - D.hostR).toBeGreaterThan(D.cx + outer + 60)
        expect(D.labelSize).toBeGreaterThanOrEqual(16)
    })

    it(`puts each ring's label inside its own band, with room for it`, () => {
        const D = pp.PIX_DIAGRAM

        for (const r of pp.PIX_RINGS) {
            const y = pp.ringLabelY(r)
            const inner = pp.PIX_RINGS.find(x => x.ring === r.ring - 1)
            const dy = D.cy - y

            if (inner) {
                expect(dy, r.label).toBeGreaterThan(inner.r)
                expect(dy + D.labelSize, r.label).toBeLessThan(r.r)
            }

            // About 0.55 units of width per unit of size for Geist at this weight.
            expect(r.label.length * D.labelSize * 0.55, r.label).toBeLessThan(2 * pp.halfChord(r.r, dy + D.labelSize / 2))
        }
    })

    it(`halts the rings each stop reaches and cuts the relay only for the blackout and the machine`, () => {
        expect(pp.haltedRings(`session`)).toEqual([1])
        expect(pp.haltedRings(`pause`)).toEqual([2])
        expect(pp.haltedRings(`kill`)).toEqual([2, 3])
        expect(pp.haltedRings(`machine`)).toEqual([1, 2, 3, 4])
        expect(pp.haltedRings(`a2a`)).toEqual([])
        expect(pp.PIX_STOPS.filter(s => !pp.relayRuns(s.id)).map(s => s.id).sort()).toEqual([`a2a`, `machine`])
        for (const s of pp.PIX_STOPS) if (s.ring) expect(pp.haltedRings(s.id), s.id).toContain(s.ring)
    })
})
