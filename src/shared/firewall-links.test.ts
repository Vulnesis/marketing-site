import { describe, expect, it } from 'vitest'
import type { FirewallDecision } from './firewall-links'
import { aiFirewallLink, aiFirewallTarget, boardLink, decisionParam, fromLabel, packageFirewallLink, reviewParam, safeFactoryFrom, sandboxEgressLink, sightingLinks } from './firewall-links'

interface Case {
    fn: string
    args: Record<string, string>
    want: string
}

const golden = Object.values(import.meta.glob('./__fixtures__/firewall-links.golden.json', { eager: true, import: 'default' }))[0] as { cases: Case[] }

const build = (c: Case): string => {
    // The golden file names each builder's own arguments.
    const a = c.args
    const d = (v: string | undefined): FirewallDecision | undefined => (v === `allow` || v === `deny` ? v : undefined)

    switch (c.fn) {
    case `board`: return boardLink({ card: a.card })
    case `packageFirewall`: return packageFirewallLink({ ecosystem: a.ecosystem, name: a.name, version: a.version, add: d(a.add), from: a.from })
    case `aiFirewall`: return aiFirewallLink({ kind: a.kind, identity: a.identity, client: a.client, decision: d(a.decision), from: a.from })
    case `sandboxEgress`: return sandboxEgressLink({ sandbox: a.sandbox, host: a.host, decision: d(a.decision), from: a.from })
    }
    throw new Error(`unknown builder ${c.fn}`)
}

describe(`firewall links agree with vdb-site`, () => {
    it(`has cases for every builder`, () => {
        expect(new Set(golden.cases.map(c => c.fn))).toEqual(new Set([`board`, `packageFirewall`, `aiFirewall`, `sandboxEgress`]))
    })

    it.each(golden.cases.map(c => [`${c.fn} ${c.want}`, c] as [string, Case]))(`%s`, (_n, c) => {
        expect(build(c)).toBe(c.want)
    })
})

describe(`sighting links`, () => {
    it(`builds allow, deny and manage for a package with the card to come back to`, () => {
        const l = sightingLinks({ source: `pkg`, facts: { ecosystem: `npm`, name: `left-pad`, version: `1.3.0` } }, `K-1`)

        expect(l?.allow).toContain(`add=allow`)
        expect(l?.deny).toContain(`add=deny`)
        expect(l?.manage).not.toContain(`add=`)
        expect(l?.manage).toContain(`from=%2Fresolve%2Ffactory-board%3Fcard%3DK-1`)
    })

    it(`approves an AI capability on review, never as an allow rule`, () => {
        const l = sightingLinks({ source: `ai`, facts: { kind: `mcp_server`, identity: `x/y` } })

        expect(l?.allow).toBe(`/resolve/ai-firewall-approvals?kind=mcp&identity=x%2Fy&review=approve`)
        expect(l?.deny).toBe(`/resolve/ai-firewall-approvals?kind=mcp&identity=x%2Fy&review=deny`)
        expect(l?.manage).toBe(`/resolve/ai-firewall-agents?kind=mcp&identity=x%2Fy`)
    })

    it(`is null when the facts do not name the row`, () => {
        expect(sightingLinks({ source: `egress`, facts: { host: `example.net` } })).toBeNull()
        expect(sightingLinks({ source: `pkg`, facts: { name: `x` } })).toBeNull()
        expect(sightingLinks({ source: `mail`, facts: {} })).toBeNull()
    })
})

describe(`the back link`, () => {
    it.each([
        [`/resolve/factory-board?card=K-1`, `/resolve/factory-board?card=K-1`],
        [`/resolve/factory-runs?id=r1`, `/resolve/factory-runs?id=r1`],
        [`https://evil.example/resolve/factory-board`, ``],
        [`//evil.example/resolve/factory-board`, ``],
        [`/resolve/package-firewall`, ``],
        [`/resolve/factory-board#x`, ``],
        [`/resolve/factory-board?card=a\\b`, ``],
        [42, ``],
    ])(`%s`, (from, want) => {
        expect(safeFactoryFrom(from)).toBe(want)
    })

    it(`names the run or the ticket`, () => {
        expect(fromLabel(`/resolve/factory-runs?id=1`)).toBe(`Back to the run`)
        expect(fromLabel(`/resolve/factory-board?card=K`)).toBe(`Back to the review ticket`)
    })

    it(`reads decisions from the address bar`, () => {
        expect(decisionParam(`allow`)).toBe(`allow`)
        expect(decisionParam(`yes`)).toBeNull()
        expect(reviewParam(`approve`)).toBe(`allow`)
        expect(reviewParam(`allow`)).toBeNull()
    })
})

describe(`a held capability's checkpoint`, () => {
    it(`opens the capability's row on the Agents page, asking before any decision`, () => {
        expect(aiFirewallTarget(`mcp_server:pub/db`)).toEqual({ path: `/resolve/ai-firewall-agents`, query: { kind: `mcp`, identity: `pub/db` } })
        expect(aiFirewallTarget(`model:gpt`)).toEqual({ path: `/resolve/ai-firewall-agents`, query: { identity: `gpt` } })
        expect(aiFirewallTarget(`tool:a:b`)?.query.identity).toBe(`a:b`)
        expect(aiFirewallTarget(`nocolon`)).toBeNull()
        expect(aiFirewallTarget(`tool:`)).toBeNull()
    })
})
