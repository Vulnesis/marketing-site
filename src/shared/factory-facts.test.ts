import { describe, expect, it } from 'vitest'
import type { FactMatrixResponse, FactRow, FactTopResponse } from './factory-facts'
import {
    belaiLine,
    compareBelaiVersions,
    FACT_FILTER_MAX,
    FACT_GROUPS,
    FACT_KINDS,
    FACT_SURFACES,
    PRIVATE_FACT_KINDS,
    addFactChip,
    buildFriction,
    buildTouched,
    buildTouching,
    buildVersionSkew,
    compareVersions,
    eventMovesFactsKind,
    factChipLabel,
    factChipText,
    factChipsFromQuery,
    factChipsToQuery,
    factKind,
    factKindLabel,
    factKindsFor,
    factTimelines,
    isFactKind,
    isPrivateFactKind,
    matrixCellTitle,
    mergeKinds,
    parseBy,
    parseFactChip,
    rangeSince,
    removeFactChip,
    repoLabel,
    shapeMatrix,
    shortPath,
} from './factory-facts'
import { vulnLink } from './factory-vuln'

const cell = (row: string, col: string, sessions: number, lastAt = 1000) => ({ row, col, sessions, lastAt })

const matrix = (rows: string, cols: string, cells: ReturnType<typeof cell>[], truncated = false): FactMatrixResponse => ({ rows, cols, cells, truncated })

describe('the kind catalogue', () => {
    it('is the fixture vdb-site pins its Go catalogue to', () => {
        // import.meta.glob reads the JSON without a default import, which tsc refuses for this repo's config.
        const fixtures = import.meta.glob('./factory-facts-kinds.json', { eager: true, import: 'default' })
        const fixture = Object.values(fixtures)[0]

        expect(fixture).toBeTruthy()
        expect(FACT_KINDS).toEqual(fixture)
        expect(new Set(FACT_KINDS.map(k => k.kind)).size).toBe(FACT_KINDS.length)
        for (const k of FACT_KINDS) {
            expect(k.label && k.group && k.icon).toBeTruthy()
            expect(k.surfaces.length).toBeGreaterThan(0)
            for (const s of k.surfaces) expect(FACT_SURFACES).toContain(s)
        }
    })

    it('keeps the private kinds off the event and audit pages', () => {
        expect([...PRIVATE_FACT_KINDS].sort()).toEqual([
            'agent.mention',
            'client.browser',
            'client.city',
            'client.country',
            'client.device',
            'client.ip',
            'client.locale',
            'client.os',
            'client.region',
            'command',
            'command.line',
            'file.read',
            'file.write',
            'filename',
        ])
        for (const surface of ['events', 'audit'] as const) {
            for (const kind of factKindsFor(surface)) expect(isPrivateFactKind(kind)).toBe(false)
        }
        expect(factKindsFor('events')).toContain('vuln')
        expect(factKindsFor('events')).not.toContain('file.write')
        expect(factKindsFor('cockpit')).toContain('file.write')
        expect(factKindsFor('session')).toContain('command.line')
    })

    it('labels a kind, and falls back to the kind for one it does not know', () => {
        expect(factKindLabel('vuln')).toBe('Vulnerability')
        expect(factKindLabel('belai.version')).toBe('Belai version')
        expect(factKindLabel('brand.new')).toBe('brand.new')
        expect(factKind('model')?.group).toBe('Models, modes and agents')
        expect(isFactKind('nope')).toBe(false)
        expect(FACT_GROUPS[0]).toBe('Vulnerabilities and supply chain')
    })

    it('lets a response add or replace a kind', () => {
        const merged = mergeKinds([{ kind: 'brand.new', label: 'Brand new', group: 'X', icon: 'star', surfaces: ['session'] }, { kind: 'model', label: 'LLM', group: 'G', icon: 'cpu', surfaces: ['session'] }])

        expect(merged.get('brand.new')?.label).toBe('Brand new')
        expect(merged.get('model')?.label).toBe('LLM')
        expect(merged.get('vuln')?.label).toBe('Vulnerability')
        expect(factKindLabel('brand.new', [{ kind: 'brand.new', label: 'Brand new', group: 'X', icon: 'star', surfaces: [] }])).toBe('Brand new')
    })
})

describe('the fact chip', () => {
    it('parses kind:value and refuses what the API would', () => {
        expect(parseFactChip('vuln:CVE-2021-44228')).toEqual({ kind: 'vuln', value: 'CVE-2021-44228' })
        expect(parseFactChip('  repo : github.com/acme/api ')).toEqual({ kind: 'repo', value: 'github.com/acme/api' })
        expect(parseFactChip('command.line:kubectl delete ns staging')).toEqual({ kind: 'command.line', value: 'kubectl delete ns staging' })
        expect(parseFactChip('nope:x')).toBeNull()
        expect(parseFactChip('vuln')).toBeNull()
        expect(parseFactChip(':x')).toBeNull()
        expect(parseFactChip('vuln:')).toBeNull()
        expect(parseFactChip('file.read:a,b')).toBeNull()
        expect(parseFactChip(`model:${'x'.repeat(257)}`)).toBeNull()
    })

    it('refuses a private kind on the event and audit pages only', () => {
        for (const kind of PRIVATE_FACT_KINDS) {
            expect(parseFactChip(`${kind}:x`, { feed: true })).toBeNull()
            expect(parseFactChip(`${kind}:x`)).not.toBeNull()
        }
        expect(parseFactChip('vuln:GO-2026-4918', { feed: true })).not.toBeNull()
    })

    it('reads a page query, comma list or repeated key, and keeps the valid, distinct few', () => {
        expect(factChipsFromQuery('vuln:CVE-2021-44228,model:m1')).toEqual([{ kind: 'vuln', value: 'CVE-2021-44228' }, { kind: 'model', value: 'm1' }])
        expect(factChipsFromQuery(['vuln:CVE-2021-44228', 'vuln:CVE-2021-44228,host:h1', null])).toEqual([{ kind: 'vuln', value: 'CVE-2021-44228' }, { kind: 'host', value: 'h1' }])
        expect(factChipsFromQuery(undefined)).toEqual([])
        expect(factChipsFromQuery('bad,vuln:CVE-2021-44228')).toHaveLength(1)
        expect(factChipsFromQuery('file.read:a.go', { feed: true })).toEqual([])

        const many = Array.from({ length: 9 }, (_, i) => `host:h${i}`).join(',')

        expect(factChipsFromQuery(many)).toHaveLength(FACT_FILTER_MAX)
    })

    it('round-trips through the URL', () => {
        const chips = [{ kind: 'vuln', value: 'CVE-2021-44228' }, { kind: 'model', value: 'm1' }]

        expect(factChipsToQuery(chips)).toBe('vuln:CVE-2021-44228,model:m1')
        expect(factChipsFromQuery(factChipsToQuery(chips))).toEqual(chips)
        expect(factChipsToQuery([])).toBe('')
        expect(factChipText(chips[0])).toBe('vuln:CVE-2021-44228')
        expect(factChipLabel(chips[0])).toBe('Vulnerability CVE-2021-44228')
    })

    it('adds and removes without repeats and stops at the limit', () => {
        let chips = addFactChip([], { kind: 'vuln', value: 'CVE-2021-44228' })

        chips = addFactChip(chips, { kind: 'vuln', value: 'CVE-2021-44228' })
        expect(chips).toHaveLength(1)
        expect(removeFactChip(chips, { kind: 'vuln', value: 'CVE-2021-44228' })).toEqual([])
        for (let i = 0; i < 9; i++) chips = addFactChip(chips, { kind: 'host', value: `h${i}` })
        expect(chips).toHaveLength(FACT_FILTER_MAX)
    })
})

describe('the vulnerability link', () => {
    it('builds /vuln/:id only for an id', () => {
        expect(vulnLink('CVE-2021-44228')).toEqual({ path: '/vuln/CVE-2021-44228', query: {} })
        expect(vulnLink('CVE-2021-44228', 'sessions')).toEqual({ path: '/vuln/CVE-2021-44228', query: {}, hash: '#sessions' })
        expect(vulnLink('not an id', 'sessions')).toBeNull()
        expect(vulnLink('GHSA-jfh8-c2jp-5v3q')?.path).toBe('/vuln/GHSA-jfh8-c2jp-5v3q')
        expect(vulnLink('RHSA-2024:1234')?.path).toBe('/vuln/RHSA-2024%3A1234')
        expect(vulnLink('GO-2026-4918')).not.toBeNull()
        expect(vulnLink('cve-2021-44228')).toBeNull()
        expect(vulnLink('not an id')).toBeNull()
        expect(vulnLink('CVE-2021-44228/../../x')).toBeNull()
        expect(vulnLink('')).toBeNull()
    })
})

describe('the range as a since', () => {
    it('is stable within the hour (or day) so a read is cached', () => {
        const t = Date.UTC(2026, 9, 23, 5, 41, 12)

        expect(rangeSince('24h', t)).toBe(Date.UTC(2026, 9, 22, 5, 0, 0))
        expect(rangeSince('24h', t + 600_000)).toBe(rangeSince('24h', t))
        expect(rangeSince('7d', t)).toBe(Date.UTC(2026, 9, 16, 0, 0, 0))
        expect(rangeSince('30d', t)).toBe(Date.UTC(2026, 8, 23, 0, 0, 0))
        expect(rangeSince('', t)).toBe(rangeSince('24h', t))
    })
})

describe('shaping a cross-tab', () => {
    const resp = matrix('model', 'host', [
        cell('m1', 'laptop', 4, 5000), cell('m1', 'build', 1, 4000), cell('m2', 'laptop', 1, 3000), cell('m2', 'build', 8, 9000), cell('m3', 'build', 2, 100),
    ])

    it('orders rows and columns by the sessions they hold and shades by share of the largest', () => {
        const v = shapeMatrix(resp)

        expect(v.rows.map(r => r.key)).toEqual(['m2', 'm1', 'm3'])
        expect(v.cols.map(c => c.key)).toEqual(['build', 'laptop'])
        expect(v.rows[0].total).toBe(9)
        expect(v.rows[0].cells.map(c => c?.sessions)).toEqual([8, 1])
        expect(v.rows[0].cells[0]?.level).toBe(4)
        expect(v.rows[0].cells[1]?.level).toBe(1)
        expect(v.rows[2].cells[1]).toBeNull()
        expect(v.max).toBe(8)
        expect(v.empty).toBe(false)
        expect(v.rows[1].lastAt).toBe(5000)
    })

    it('cuts to the busiest rows and columns and counts the rest', () => {
        const v = shapeMatrix(resp, { maxRows: 2, maxCols: 1 })

        expect(v.rows).toHaveLength(2)
        expect(v.cols).toHaveLength(1)
        expect(v.hiddenRows).toBe(1)
        expect(v.hiddenCols).toBe(1)
        expect(v.rows[0].cells).toHaveLength(1)
    })

    it('labels axes through the callers', () => {
        const v = shapeMatrix(resp, { colLabel: h => h.toUpperCase(), rowLabel: m => `model ${m}` })

        expect(v.cols[0].label).toBe('BUILD')
        expect(v.rows[0].label).toBe('model m2')
    })

    it('reads an empty or missing response as empty', () => {
        expect(shapeMatrix(null)).toMatchObject({ empty: true, rows: [], cols: [], max: 0 })
        expect(shapeMatrix(matrix('a', 'b', [], true))).toMatchObject({ empty: true, truncated: true })
        expect(shapeMatrix(matrix('a', 'b', [cell('x', 'y', 0)])).rows[0].cells[0]).toBeNull()
    })

    it('words a cell', () => {
        const c = shapeMatrix(resp).rows[0].cells[0]

        expect(c && matrixCellTitle('m2', 'build', c, '3m ago')).toBe('m2 on build: 8 sessions, last seen 3m ago')
        expect(matrixCellTitle('a', 'b', { col: 'b', sessions: 1, lastAt: 0, level: 1 }, 'now')).toContain('1 session,')
    })

    it('reads ?by=', () => {
        expect(parseBy('mode')).toBe('mode')
        expect(parseBy(['effort', 'x'])).toBe('effort')
        expect(parseBy('host')).toBe('model')
        expect(parseBy(undefined)).toBe('model')
    })
})

describe('comparing belai versions', () => {
    it('compares numerically, not as strings', () => {
        expect(compareVersions('0.158.0', '0.99.9')).toBe(1)
        expect(compareVersions('0.99.9', '0.158.0')).toBe(-1)
        expect(compareVersions('1.0', '1.0.0')).toBe(0)
        expect(compareVersions('v1.2.3', '1.2.3')).toBe(0)
        expect(compareVersions('1.2.10', '1.2.9')).toBe(1)
    })

    it('puts a pre-release below its release', () => {
        expect(compareVersions('0.158.0-rc1', '0.158.0')).toBe(-1)
        expect(compareVersions('0.158.0', '0.158.0-rc1')).toBe(1)
        expect(compareVersions('0.158.0-rc1', '0.158.0-rc2')).toBe(-1)
        expect(compareVersions('0.158.0-rc1', '0.158.0-rc1')).toBe(0)
    })

    it('has a stable order for what does not parse', () => {
        expect(compareVersions('dev', 'dev')).toBe(0)
        expect(compareVersions('a', 'b')).toBe(-1)
        expect(compareVersions('dev', '1.0.0')).toBe(1)
    })
})

describe('version skew', () => {
    const versions = matrix('host', 'belai.version', [
        cell('h-old', '0.150.0', 5, 1000),
        cell('h-new', '0.158.0', 9, 5000),
        cell('h-mixed', '0.150.0', 2, 1000),
        cell('h-mixed', '0.158.0', 3, 6000),
        cell('h-reverted', '0.158.0', 1, 1000),
        cell('h-reverted', '0.150.0', 4, 7000),
    ])

    const os = matrix('host', 'os', [cell('h-old', 'linux', 5), cell('h-new', 'darwin', 9), cell('h-mixed', 'linux', 5), cell('h-mixed', 'darwin', 1)])
    const names: Record<string, string> = { 'h-old': 'build-box', 'h-new': 'laptop', 'h-mixed': 'ci', 'h-reverted': 'edge' }

    it('measures against the newest version in the fleet', () => {
        const s = buildVersionSkew(versions, os, h => names[h] ?? h)

        expect(s.newest).toBe('0.158.0')
        expect(s.behind).toBe(2)
        expect(s.rows.map(r => [r.label, r.behind, r.mixed, r.current])).toEqual([
            ['edge', true, true, '0.150.0'],
            ['build-box', true, false, '0.150.0'],
            ['ci', false, true, '0.158.0'],
            ['laptop', false, false, '0.158.0'],
        ])
    })

    it('takes the current version from the newest session, and lists the versions newest first', () => {
        const row = buildVersionSkew(versions, os).rows.find(r => r.host === 'h-reverted')

        expect(row?.current).toBe('0.150.0')
        expect(row?.versions.map(v => v.version)).toEqual(['0.158.0', '0.150.0'])
        expect(row?.lastAt).toBe(7000)
    })

    it('adds the OS each host ran under', () => {
        const s = buildVersionSkew(versions, os)

        expect(s.rows.find(r => r.host === 'h-mixed')?.os).toEqual(['darwin', 'linux'])
        expect(s.rows.find(r => r.host === 'h-reverted')?.os).toEqual([])
    })

    it('is empty without data', () => {
        expect(buildVersionSkew(null, null)).toEqual({ newest: '', rows: [], behind: 0 })
    })
})

describe('friction', () => {
    const input = {
        toolModel: matrix('tool.error', 'model', [cell('Bash', 'm1', 5, 100), cell('Bash', 'm2', 2, 200), cell('Edit', 'm1', 1, 50)]),
        toolHost: matrix('tool.error', 'host', [cell('Bash', 'h1', 6), cell('Edit', 'h2', 1)]),
        turnModel: matrix('turn', 'model', [cell('error', 'm1', 3, 300), cell('interrupted', 'm2', 4, 10), cell('superseded', 'm2', 50)]),
        permissionModel: matrix('permission', 'model', [cell('deny', 'm2', 2, 400), cell('allow_once', 'm2', 99)]),
    }

    it('ranks the trouble by tool, signal, model and host', () => {
        const f = buildFriction(input, h => `host ${h}`)

        expect(f.byTool.map(t => [t.key, t.total])).toEqual([['Bash', 7], ['Edit', 1]])
        expect(f.byModel.map(t => [t.key, t.total])).toEqual([['m1', 9], ['m2', 8]])
        expect(f.byHost.map(t => [t.label, t.total])).toEqual([['host h1', 6], ['host h2', 1]])
        expect(f.signals.map(s => [s.label, s.total])).toEqual([['Bash errors', 7], ['turn interrupted', 4], ['turn error', 3], ['permission denied', 2], ['Edit errors', 1]])

        // 8 tool-error pairs, 7 error or interrupted turns, 2 denied permissions; superseded and allowed are not counted.
        expect(f.total).toBe(17)
    })

    it('leaves out a superseded turn and an allowed permission', () => {
        const f = buildFriction(input)

        expect(f.signals.some(s => s.key === 'turn:superseded' || s.key.startsWith('permission:allow'))).toBe(false)
    })

    it('cuts to a limit and is empty without data', () => {
        expect(buildFriction(input, h => h, 2).signals).toHaveLength(2)
        expect(buildFriction({})).toEqual({ signals: [], byModel: [], byHost: [], byTool: [], total: 0 })
    })
})

describe('touching', () => {
    const top = (kind: string, values: [string, number][]): FactTopResponse => ({ kind, values: values.map(([value, sessions], i) => ({ value, sessions, lastAt: 1000 - i })) })

    it('lists the busiest values, linking vulnerabilities to their page', () => {
        const lists = buildTouching({
            repo: top('repo', [['github.com/acme/payments-api', 14], ['github.com/acme/web', 3]]),
            vuln: top('vuln', [['CVE-2021-44228', 9]]),
            domain: top('domain', []),
            'file.write': top('file.write', [['~/GitHub/Vulnesis/vdb-site/api/internal/handler/factory_facts.go', 2]]),
        })

        expect(lists.map(l => l.kind)).toEqual(['repo', 'vuln', 'file.write'])
        expect(lists[0].items[0]).toMatchObject({ label: 'acme/payments-api', sessions: 14, to: null })
        expect(lists[1].items[0].to).toEqual({ path: '/vuln/CVE-2021-44228', query: {} })
        expect(lists[1].items[0].sessionsTo).toEqual({ path: '/vuln/CVE-2021-44228', query: {}, hash: '#sessions' })
        expect(lists[0].items[0].sessionsTo).toBeNull()
        expect(lists[2].items[0].label.length).toBeLessThanOrEqual(52)
        expect(lists[2].title).toBe('Files written')
    })

    it('cuts a list to the limit and skips a read that has not arrived', () => {
        const lists = buildTouching({ repo: top('repo', Array.from({ length: 9 }, (_, i) => [`github.com/a/r${i}`, 9 - i] as [string, number])), vuln: null }, 3)

        expect(lists).toHaveLength(1)
        expect(lists[0].items).toHaveLength(3)
    })

    it('shortens a long path in the middle', () => {
        expect(shortPath('a/b.go')).toBe('a/b.go')
        expect(shortPath('~/GitHub/Vulnesis/vdb-site/api/internal/handler/factory_facts_db_test.go', 60)).toBe('~/GitHub/…/internal/handler/factory_facts_db_test.go')

        // When the tail alone does not fit, the end of the path is what is kept.
        expect(shortPath('~/GitHub/Vulnesis/vdb-site/api/internal/handler/factory_facts_db_test.go', 40)).toBe('…ternal/handler/factory_facts_db_test.go')
        expect(shortPath(`/${'x'.repeat(80)}`, 20)).toHaveLength(20)
        expect(repoLabel('github.com/acme/api')).toBe('acme/api')
        expect(repoLabel('lonely')).toBe('lonely')
    })
})

describe('one subject\'s facts', () => {
    const row = (kind: string, value: string, firstAt: number, lastAt: number, extra: Partial<FactRow> = {}): FactRow => ({ kind, value, firstAt, lastAt, ...extra })

    it('draws a timeline per changing kind, oldest first', () => {
        const t = factTimelines([
            row('model', 'm2', 3000, 4000), row('model', 'm1', 1000, 2900), row('mode', 'agent', 1000, 5000), row('vuln', 'CVE-2021-44228', 1, 2),
        ])

        expect(t.map(x => x.kind)).toEqual(['model', 'mode'])
        expect(t[0].entries.map(e => e.value)).toEqual(['m1', 'm2'])
        expect(t[0].changed).toBe(true)
        expect(t[1].changed).toBe(false)
        expect(t[0].label).toBe('Model')
    })

    it('lists what a subject touched, newest first, with a count of the rest', () => {
        const rows = [
            ...Array.from({ length: 8 }, (_, i) => row('file.write', `f${i}.go`, 1, 100 + i)),
            row('vuln', 'CVE-2021-44228', 1, 5),
            row('command', 'git push', 1, 9),
            row('tool', 'Bash', 1, 1),
        ]

        const blocks = buildTouched(rows)

        expect(blocks.map(b => b.kind)).toEqual(['vuln', 'file.write', 'command'])
        expect(blocks[1].values[0].value).toBe('f7.go')
        expect(blocks[1].values).toHaveLength(6)
        expect(blocks[1].more).toBe(2)
        expect(blocks[0].more).toBe(0)
    })
})

describe('which events move the facts panels', () => {
    it('is a session, a run or a step', () => {
        expect(eventMovesFactsKind({ kind: 'session' })).toBe(true)
        expect(eventMovesFactsKind({ kind: 'run' })).toBe(true)
        expect(eventMovesFactsKind({ kind: 'decision', step: 'st_3' })).toBe(true)
        expect(eventMovesFactsKind({ kind: 'worker', payload: { action: 'step.queued' } })).toBe(true)
        expect(eventMovesFactsKind({ kind: 'worker', payload: { action: 'worker.started' } })).toBe(false)
        expect(eventMovesFactsKind({ kind: 'cron' })).toBe(false)
        expect(eventMovesFactsKind({ kind: 'setting' })).toBe(false)
    })
})

describe('belai release lines', () => {
    it('ranks the retired 0.1xx line below the line that restarted at 0.0.1', () => {
        expect(compareBelaiVersions('0.0.1', '0.176.3')).toBeGreaterThan(0)
        expect(compareBelaiVersions('v0.176.3', '0.0.1')).toBeLessThan(0)
        expect(compareBelaiVersions('0.2.0', '0.10.0')).toBeLessThan(0)
        expect(compareBelaiVersions('0.111.0', '0.110.9')).toBeGreaterThan(0)
        expect(compareBelaiVersions('0.0.1', '0.0.1')).toBe(0)
    })

    it('marks only 0.100.0 and above as the retired line', () => {
        expect(belaiLine('0.100.0')).toBe(0)
        expect(belaiLine('v0.176.3')).toBe(0)
        expect(belaiLine('0.99.0')).toBe(1)
        expect(belaiLine('0.0.1')).toBe(1)
        expect(belaiLine('1.2.0')).toBe(1)
        expect(belaiLine('dev')).toBe(1)
    })

    it('reports no host behind when it already runs the new line', () => {
        const versions = { cells: [{ row: 'a', col: '0.0.1', sessions: 1, lastAt: 2 }, { row: 'b', col: '0.176.3', sessions: 1, lastAt: 1 }] }
        const skew = buildVersionSkew(versions as never, null)
        const a = skew.rows.find(r => r.host === 'a')
        const b = skew.rows.find(r => r.host === 'b')
        expect(a?.behind).toBe(false)
        expect(b?.behind).toBe(true)
    })
})
