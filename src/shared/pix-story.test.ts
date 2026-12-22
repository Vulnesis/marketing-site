// The Strix Personal Assistant story. Each chapter's call is backed by Strix Call tools that exist,
// every capture it draws is published, the figures at the top are the same ones the chapters read
// from their captures, and the launch article quotes the same results. Only stopping a session is
// told as a voice action, and the by-hand side is always an estimate.
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { PIX_STOPS } from './pix-pocket'
import { PIX_CHAPTERS, PIX_STORY_INTRO, PIX_STORY_STATS, pixStoryStems, sayLine } from './pix-story'
import { SF_ARTICLE_HERO, SF_ARTICLE_PROOF } from './sf-announcement'
import { SF_SHOTS } from './software-factory'

const TOOLS = readFileSync(resolve(__dirname, '../test/fixtures/call-tools.txt'), 'utf8')
const toolExists = (name: string): boolean => new RegExp(`spec: fn\\(\`${name}\``).test(TOOLS)

const BANNED = /\bbeats\b|outperform|better than|industry-leading|seamless|robust|powerful|cutting-edge|game-chang|revolution|\bunlock|Moreover|Furthermore|Additionally|empower|leverage|elevate/i

const proofs = PIX_CHAPTERS.map(c => c.proof ?? ``).join(` `)

describe(`chapters`, () => {
    it(`tell ten steps of a day, each with a unique id`, () => {
        expect(PIX_CHAPTERS.map(c => c.n)).toEqual([`01`, `02`, `03`, `04`, `05`, `06`, `07`, `08`, `09`, `10`])
        expect(new Set(PIX_CHAPTERS.map(c => c.id)).size).toBe(PIX_CHAPTERS.length)
    })

    it(`back every call with Strix Call tools that exist`, () => {
        for (const c of PIX_CHAPTERS) {
            expect(c.tools.length, c.id).toBeGreaterThan(0)
            for (const t of c.tools) expect(toolExists(t), `${c.id}: ${t}`).toBe(true)
        }
    })

    it(`draw only published captures, each at least once`, () => {
        for (const stem of pixStoryStems()) expect(SF_SHOTS.some(s => s.stem === stem), stem).toBe(true)
        for (const c of PIX_CHAPTERS) expect(c.phones.length + (c.desk ? 1 : 0), c.id).toBeGreaterThan(0)
    })

    it(`tell the contain chapter with the voice stop and the stops diagram`, () => {
        const contain = PIX_CHAPTERS.find(c => c.id === `contain`)
        const voiceStop = PIX_STOPS.find(s => s.where === `voice`)

        expect(contain?.stops).toBe(true)
        expect(contain?.tools).toEqual(voiceStop?.tools)
        expect(contain?.pix).toContain(`one press each in the Resolve Platform`)
        expect(contain?.factory).toContain(`A2A blackout`)
    })

    it(`call the by-hand side an estimate`, () => {
        const worth = PIX_CHAPTERS.find(c => c.id === `worth`)

        expect(worth?.pix).toContain(`estimate`)
        expect(worth?.proof).toContain(`That side is an estimate`)
        expect(worth?.factory).toMatch(/measured, derived or assumed/)
    })

    it(`draw every example line as an example`, () => {
        for (const c of PIX_CHAPTERS) expect(sayLine(c), c.id).toMatch(/^For example, you say: "/)
    })
})

describe(`figures`, () => {
    it(`show at the top only figures a chapter reads from its capture`, () => {
        for (const s of PIX_STORY_STATS.items) expect(proofs, s.label).toContain(s.figure.replace(/ h$/, ` hours`))
    })

    it(`match the results the launch article quotes`, () => {
        for (const f of [`421`, `216`, `9 hours`]) expect(SF_ARTICLE_HERO.lede, f).toContain(f)
        for (const m of SF_ARTICLE_PROOF.more) expect(proofs, m.label).toContain(m.figure.split(` of `)[0])
        expect(proofs).toContain(`$1,224`)
        expect(proofs).toContain(`$111,941`)
        expect(SF_ARTICLE_PROOF.sides.find(s => s.id === `hand`)?.basis).toBe(`Assumed`)
    })
})

describe(`copy`, () => {
    it(`has no dash, curly quote or banned word, and names no model vendor`, () => {
        const all = JSON.stringify([PIX_CHAPTERS, PIX_STORY_INTRO, PIX_STORY_STATS, SF_ARTICLE_PROOF])

        expect(all).not.toMatch(/[–—‘’“”]/)
        expect(all).not.toMatch(BANNED)
        expect(all).not.toMatch(/deepgram|deepseek|aura|flux|PixCommander/i)
    })
})
