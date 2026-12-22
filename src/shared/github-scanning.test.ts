// The data behind /features/github-scanning: the rule list matches the engine's
// layer counts, every rule a vector or example cites exists and has a docs page,
// every vector has a source and a coverage entry or a stated gap, the workflow
// examples pin every action by full SHA, and no copy uses an em or en dash.
import { describe, expect, it } from 'vitest'
import docsSlugs from './docs-slugs.json'
import { DOCS, docsPath } from './docs-links'
import { GH_EXAMPLE_TERMINAL, GH_FAMILY, GH_FAQ, GH_FORK_PATH, GH_LAYERS, GH_PROVENANCE, GH_RULES, GH_RULE_COUNT, GH_USE_CASES, GH_USE_CASE_RULES, ghRule, ghRuleUrl } from './github-scanning'
import { GH_COLUMNS, GH_TOOLS, GH_VECTORS, GH_VECTOR_GROUPS } from './github-scanning-vectors'

const slugs = new Set<string>(docsSlugs as string[])

const ruleIdsIn = (text: string): string[] => {
    const ids: string[] = []

    for (const m of text.matchAll(/VNX-GH-(\d{3})((?:(?:,| and) \d{3})*)/g)) {
        ids.push(`VNX-GH-${m[1]}`)
        for (const n of m[2].matchAll(/\d{3}/g)) ids.push(`VNX-GH-${n[0]}`)
    }

    return ids
}

describe('GitHub scanning rules', () => {
    it('has the engine\'s 63 rules in four layers, with unique ids', () => {
        expect(GH_RULE_COUNT).toBe(63)
        expect(GH_LAYERS.map(l => [l.key, l.rules.length])).toEqual([['org', 9], ['settings', 22], ['workflows', 22], ['actions', 10]])
        expect(new Set(GH_RULES.map(r => r.id)).size).toBe(63)
    })

    it('features four real rules per layer', () => {
        for (const l of GH_LAYERS) {
            expect(l.featured).toHaveLength(4)
            for (const id of l.featured) expect(l.rules.some(r => r.id === id), id).toBe(true)
        }
    })

    it('links every rule to a docs page that exists', () => {
        for (const r of GH_RULES) expect(slugs.has(docsPath(ghRuleUrl(r.id))), r.id).toBe(true)
    })

    it('cites only rules that exist, in the hero, the vectors and the examples', () => {
        const texts = [
            ...GH_FORK_PATH.map(s => `${s.ruleId} ${s.fix}`),
            GH_EXAMPLE_TERMINAL,
            ...GH_VECTORS.flatMap(v => v.catches.map(c => c.text)),
            ...GH_USE_CASES.map(c => c.withheld),
            ...GH_USE_CASE_RULES,
            ...GH_FAQ.map(f => f.a),
        ]

        for (const id of texts.flatMap(ruleIdsIn)) expect(ghRule(id), id).toBeDefined()
    })
})

describe('GitHub scanning workflow examples', () => {
    it('pins every uses: line to a full commit SHA with a version comment', () => {
        for (const c of GH_USE_CASES) {
            for (const m of c.yaml.matchAll(/uses: (\S+)(.*)/g)) {
                expect(m[1], `${c.id}: ${m[1]}`).toMatch(/@[0-9a-f]{40}$/)
                expect(m[2], `${c.id}: ${m[1]}`).toMatch(/ # v\d/)
            }
        }
    })

    it('declares a permissions block and explains every scope it grants', () => {
        for (const c of GH_USE_CASES) {
            const block = c.yaml.match(/^permissions:(.*)\n((?: {2}\S.*\n?)*)/m)

            expect(block, c.id).not.toBeNull()

            const granted = [...(block?.[2] ?? '').matchAll(/^ {2}([a-z-]+):/gm)].map(m => m[1])

            for (const scope of granted) expect(c.permissions.some(p => p.scope.includes(scope)), `${c.id}: ${scope}`).toBe(true)
        }
    })

    it('passes Vulnesis credentials only from secrets', () => {
        for (const c of GH_USE_CASES) {
            for (const m of c.yaml.matchAll(/(org-id|api-key|github-token|campaigns-github-token): (.*)/g)) {
                expect(m[2], `${c.id}: ${m[1]}`).toMatch(/^\$\{\{ (secrets|steps)\./)
            }
        }
    })

    it('links docs that exist', () => {
        const keys = [
            ...GH_USE_CASES.flatMap(c => c.docs.map(d => d.key)),
            ...GH_FAMILY.map(f => f.docs),
            ...GH_PROVENANCE.flatMap(p => p.links.flatMap(l => (l.key ? [l.key] : []))),
        ]

        for (const k of keys) {
            const url = (DOCS as Record<string, string>)[k]

            expect(url, k).toBeDefined()
            expect(slugs.has(docsPath(url)), k).toBe(true)
        }
    })
})

describe('GitHub malware vectors', () => {
    it('gives every vector a group, a sourced incident, a mark per column and tool, and a gap', () => {
        const groups = new Set(GH_VECTOR_GROUPS.map(g => g.key))

        for (const v of GH_VECTORS) {
            expect(groups.has(v.group), v.name).toBe(true)
            expect(v.incidents.length, v.name).toBeGreaterThan(0)
            for (const i of v.incidents) expect(i.url, v.name).toMatch(/^https:\/\//)
            expect(v.coverage, v.name).toHaveLength(GH_COLUMNS.length)
            expect(v.tools, v.name).toHaveLength(GH_TOOLS.length)
            expect(v.gap.length, v.name).toBeGreaterThan(10)
        }
        expect(new Set(GH_VECTORS.map(v => v.name)).size).toBe(GH_VECTORS.length)
    })

    it('backs every Vulnesis mark with a catch from that column', () => {
        for (const v of GH_VECTORS) {
            GH_COLUMNS.forEach((c, i) => {
                if (v.coverage[i] > 0) expect(v.catches.some(x => x.by === c.key), `${v.name}: ${c.key}`).toBe(true)
            })
        }
    })

    it('backs every other-tool mark with a note, and no note without a mark', () => {
        for (const v of GH_VECTORS) {
            GH_TOOLS.forEach((t, i) => {
                const noted = v.toolNotes.some(n => n.tool === t.key)

                expect(noted, `${v.name}: ${t.key}`).toBe(v.tools[i] > 0)
            })
        }
    })
})

describe('GitHub scanning copy', () => {
    it('has no em or en dash and no curly quotes anywhere', () => {
        const all = JSON.stringify([GH_LAYERS, GH_FORK_PATH, GH_FAMILY, GH_EXAMPLE_TERMINAL, GH_USE_CASES, GH_USE_CASE_RULES, GH_PROVENANCE, GH_FAQ, GH_VECTORS, GH_COLUMNS, GH_TOOLS])

        expect(all).not.toMatch(/[—–‘’“”]/)
    })
})
