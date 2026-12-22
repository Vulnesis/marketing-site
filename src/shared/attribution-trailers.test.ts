import { describe, expect, it } from 'vitest'
import cases from './attribution-cases.json'
import { appendTrailers, buildTrailers } from './attribution-trailers'
import type { AttributionContext } from './attribution-trailers'
import { factorySession, factoryUrl } from './factory-links'

interface TrailerCase {
    name: string
    ctx: AttributionContext
    lines: string[]
}

interface AppendCase {
    name: string
    ctx: AttributionContext
    markdown: boolean
    text: string
    want: string
}

describe(`attribution trailers`, () => {
    for (const c of cases.trailers as TrailerCase[]) {
        it(c.name, () => {
            expect(buildTrailers(c.ctx)).toEqual(c.lines)
        })
    }

    for (const c of cases.appends as AppendCase[]) {
        it(c.name, () => {
            expect(appendTrailers(c.text, c.ctx, { markdown: c.markdown })).toBe(c.want)
        })
    }

    it(`link a session the way the factory pages do`, () => {
        const [, , session] = buildTrailers({ bot: `pix`, sessionId: `ses_123` })

        expect(session).toBe(`Session: https://www.vulnes.is${factoryUrl(factorySession({ id: `ses_123` }))}`)
    })

    it(`are stable when run over their own output`, () => {
        const ctx: AttributionContext = { bot: `pix`, human: { name: `Ada Lovelace`, email: `ada@example.com` }, vulnIds: [`CVE-2021-44228`] }
        const once = appendTrailers(`fix: x\n\nRefs: #1`, ctx)

        expect(appendTrailers(once, ctx)).toBe(once)
    })

    it(`carry no em or en dash`, () => {
        expect(JSON.stringify(cases)).not.toMatch(/[–—]/)
    })
})
