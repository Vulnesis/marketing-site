import { describe, expect, it } from 'vitest'
import type { CatalogueType } from '@/composables/useMessaging'
import {
    emptyRoute, groupCatalogue, insertToken, matchesType, renderMarkupLite, routeIsSensitive, routeProblem,
    routeUsesFindings, typePatterns, validPattern, viewPaths,
} from './messaging-model'

const ct = (type: string, category: string, sensitive = false): CatalogueType => ({
    type, category, title: type, description: ``, defaultSeverity: `info`, sensitive, producer: ``,
    defaultTemplate: ``, defaultDigest: false, fields: [],
})

describe(`type patterns`, () => {
    it(`lists what the database lists`, () => {
        expect(typePatterns(`pix.agent.worker.started`)).toEqual(
            [`pix.agent.worker.started`, `*`, `pix.*`, `pix.agent.*`, `pix.agent.worker.*`])
    })

    it(`matches exact types, families and everything`, () => {
        expect(matchesType([`pix.*`], `pix.agent.worker.started`)).toBe(true)
        expect(matchesType([`pix.agent.*`], `pix.egress.blocked`)).toBe(false)
        expect(matchesType([`*`], `scan.completed`)).toBe(true)
        expect(matchesType([`scan.completed`], `scan.completed`)).toBe(true)
        expect(matchesType([`pix.*`], `pix`)).toBe(false)
    })

    it(`validates patterns`, () => {
        for (const ok of [`*`, `scan.completed`, `pix.*`, `security.member.*`]) expect(validPattern(ok)).toBe(true)
        for (const bad of [``, `scan.`, `.scan`, `Scan.Completed`, `scan.*.x`, `**`]) expect(validPattern(bad)).toBe(false)
    })
})

describe(`routes`, () => {
    it(`knows which routes carry findings reports`, () => {
        expect(routeUsesFindings([`scan.*`])).toBe(true)
        expect(routeUsesFindings([`upload.processed`])).toBe(true)
        expect(routeUsesFindings([`pix.*`])).toBe(false)
        expect(routeUsesFindings([`*`])).toBe(true)
    })

    it(`decides sensitivity like the server`, () => {
        const types = [ct(`pix.secret.derived`, `pix_sandbox`, true), ct(`pix.egress.blocked`, `pix_sandbox`)]

        expect(routeIsSensitive([`pix.*`], types)).toBe(true)
        expect(routeIsSensitive([`pix.egress.blocked`], types)).toBe(false)
        expect(routeIsSensitive([`vault.*`], [])).toBe(true)
        expect(routeIsSensitive([`*`], [])).toBe(true)
    })

    it(`names what stops a save`, () => {
        const r = emptyRoute()

        expect(routeProblem(r)).toMatch(/Name/)
        r.name = `Scans`
        expect(routeProblem(r)).toMatch(/event type/)
        r.eventTypes = [`scan.`]
        expect(routeProblem(r)).toMatch(/not an event type/)
        r.eventTypes = [`scan.*`]
        r.digest = { mode: `daily`, hour: 9 }
        expect(routeProblem(r)).toMatch(/time zone/)
        r.digest = { mode: `daily`, hour: 9, tz: `Australia/Sydney` }
        expect(routeProblem(r)).toBe(``)
    })
})

describe(`catalogue`, () => {
    it(`groups in category order with families last`, () => {
        const groups = groupCatalogue(
            [ct(`pix.agent.*`, `pix_agent`), ct(`pix.agent.worker.started`, `pix_agent`), ct(`scan.completed`, `scans`)],
            [{ key: `scans`, title: `Scans` }, { key: `pix_agent`, title: `Agents` }, { key: `vault`, title: `Vault` }])

        expect(groups.map(g => g.key)).toEqual([`scans`, `pix_agent`])
        expect(groups[1].types.map(t => t.type)).toEqual([`pix.agent.worker.started`, `pix.agent.*`])
    })
})

describe(`markdown-lite preview`, () => {
    it(`renders the markup it knows`, () => {
        expect(renderMarkupLite(`**bold** and _it_ and \`code\``)).toBe(`<p><strong>bold</strong> and <em>it</em> and <code>code</code></p>`)
        expect(renderMarkupLite(`- one\n- two`)).toBe(`<ul><li>one</li><li>two</li></ul>`)
        expect(renderMarkupLite('```\n<b>x</b>\n```')).toBe(`<pre><code>&lt;b&gt;x&lt;/b&gt;</code></pre>`)
        expect(renderMarkupLite(`[site](https://vulnes.is/x)`)).toContain(`href="https://vulnes.is/x"`)
        expect(renderMarkupLite(`hi @{slack:U1|Jane}`)).toContain(`<span class="mention">@Jane</span>`)
    })

    it(`never lets markup through`, () => {
        const html = renderMarkupLite(`<img src=x onerror=alert(1)> [x](javascript:alert(1)) [y](http://plain.example)`)

        expect(html).not.toContain(`<img`)
        expect(html).not.toContain(`href="javascript`)
        expect(html).not.toContain(`href="http:`)
    })
})

describe(`template editing`, () => {
    it(`lists view paths`, () => {
        expect(viewPaths({ event: { title: `t`, url: `u` }, data: { repo: `r` }, mentions: [] }))
            .toEqual([`.data.repo`, `.event.title`, `.event.url`, `.mentions`])
    })

    it(`inserts a token at the cursor`, () => {
        expect(insertToken(`Hello !`, 6, `.event.title`)).toEqual({ text: `Hello {{.event.title}}!`, pos: 22 })
        expect(insertToken(`x`, 99, `.a`).text).toBe(`x{{.a}}`)
    })
})
