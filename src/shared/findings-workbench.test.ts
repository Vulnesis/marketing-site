import { describe, expect, it } from 'vitest'
import type { FindingRowEntry } from '@/composables/useFindings'
import {
    activeChips,
    copyleftFamilyOf,
    describeFindingsView,
    FINDINGS_LENS,
    findingFacts,
    findingSignals,
    filterQueryPair,
    histogramState,
    impossibleCombination,
    plainPoints,
    readFiltersParam,
    severityCounts,
    stackedPoints,
    toggleFilter,
    writeFiltersParam,
    lensEntry,
    lensQuery,
    NO_FILTER,
    readFilterParam,
    readOpenParam,
    readSevParam,
    readWeekParam,
    rowNicheLine,
    secretFileOf,
    secretTypeOf,
    weekBounds,
    writeFilterParam,
    type FindingsViewSummary,
} from './findings-workbench'

const row = (over: Partial<FindingRowEntry>): FindingRowEntry => ({
    uuid: 'u-1',
    findingId: 'CVE-2021-44228',
    orgId: 'o',
    source: 'vulnetix',
    category: 'sca',
    createdAt: Date.UTC(2026, 0, 5),
    modifiedAt: 0,
    detectionTitle: 'Remote code execution',
    packageName: 'log4j-core',
    ...over,
})

const view = (over: Partial<FindingsViewSummary> = {}): FindingsViewSummary => ({
    lens: 'all', filters: [], sev: '', week: '', q: '', cwe: '', fullName: '', tools: [], ...over,
})

describe('category lens', () => {
    it('lists the six findings categories and containers, in the sidebar order', () => {
        expect(FINDINGS_LENS.map(l => l.key)).toEqual(['all', 'sca', 'sast', 'secrets', 'iac', 'license', 'containers'])
    })

    it('marks containers as its own API, not a findings category', () => {
        expect(lensEntry('containers').apiCategory).toBeNull()
        expect(lensEntry('license').apiCategory).toBe('license')
        expect(lensEntry('all').apiCategory).toBe('')
    })

    it('carries the search and the repository between findings lenses only', () => {
        const current = { q: ' log4j ', fullName: 'acme/api', page: '3', filter: 'malware', open: 'u-1' }

        expect(lensQuery(current, lensEntry('sca'))).toEqual({ q: 'log4j', fullName: 'acme/api' })
        expect(lensQuery(current, lensEntry('containers'))).toEqual({})
        expect(lensQuery({ q: '' }, lensEntry('sast'))).toEqual({})
    })
})

describe('address bar fields', () => {
    it('reads ?filter= against the page default', () => {
        expect(readFilterParam(undefined, 'open')).toBe('open')
        expect(readFilterParam(NO_FILTER, 'open')).toBeNull()
        expect(readFilterParam('malware', 'open')).toBe('malware')
        expect(readFilterParam('bogus', null)).toBeNull()
    })

    it('writes nothing for the default and none for a cleared default', () => {
        expect(writeFilterParam('open', 'open')).toBeUndefined()
        expect(writeFilterParam(null, 'open')).toBe(NO_FILTER)
        expect(writeFilterParam(null, null)).toBeUndefined()
        expect(writeFilterParam('eol', null)).toBe('eol')
    })

    it('accepts only known severities, real days and uuid-shaped row ids', () => {
        expect(readSevParam('critical')).toBe('critical')
        expect(readSevParam('unknown')).toBe('')
        expect(readWeekParam('2026-10-05')).toBe('2026-10-05')
        expect(readWeekParam('2026-13-45')).toBe('')
        expect(readWeekParam('last week')).toBe('')
        expect(readOpenParam('3f2a1c9e-1b2c-4d5e-8f90-123456789abc')).toBe('3f2a1c9e-1b2c-4d5e-8f90-123456789abc')
        expect(readOpenParam('<script>')).toBe('')
    })

    it('turns a week into an inclusive seven day period', () => {
        expect(weekBounds('2026-10-05')).toEqual({ from: '2026-10-05', to: '2026-10-11' })
        expect(weekBounds('2026-12-28')).toEqual({ from: '2026-12-28', to: '2027-01-03' })
        expect(weekBounds('')).toBeNull()
    })
})

describe('read-back', () => {
    it('says what the queue holds in one sentence', () => {
        expect(describeFindingsView(view({ lens: 'sca', filters: ['exploitable'], sev: 'critical', fullName: 'acme/api' })))
            .toBe('Exploitable supply chain findings, critical severity only, in acme/api.')
        expect(describeFindingsView(view())).toBe('All findings.')
        expect(describeFindingsView(view({ lens: 'secrets', filters: ['open'], week: '2026-10-05', q: 'aws' })))
            .toBe('Open secrets, last observed in the week of 5 Oct 2026, matching "aws".')
        expect(describeFindingsView(view({ lens: 'secrets', states: ['open'] }))).toBe('Open secrets.')
        expect(describeFindingsView(view({ lens: 'sast', states: ['resolved', 'notAffected'] }))).toBe('Resolved or not-affected static analysis findings.')
        expect(describeFindingsView(view({ cwe: 'CWE-79', tools: ['grype', 'trivy'] })))
            .toBe('All findings, with weakness CWE-79, reported by grype or trivy.')
    })

    it('offers a chip for each choice the reader made, never for the page default', () => {
        expect(activeChips(view({ filters: ['open'] }), ['open'])).toEqual([])
        expect(activeChips(view({ filters: ['malware'], sev: 'high', week: '2026-10-05', cwe: '79', q: 'x' }), ['open']).map(c => c.key))
            .toEqual(['filter', 'sev', 'week', 'cwe', 'q'])
        expect(activeChips(view({ sev: 'high' }), [])[0].label).toBe('High only')
    })
})

describe('category facts', () => {
    it('names the kind of a secret from its rule', () => {
        expect(secretTypeOf({ detectionTitle: 'AWS Access Key ID', findingId: 'x' })).toBe('AWS key')
        expect(secretTypeOf({ detectionTitle: 'token', findingId: 'ghp_abc' })).toBe('GitHub token')
        expect(secretTypeOf({ detectionTitle: 'High entropy string', findingId: 'x' })).toBe('Secret')
    })

    it('prefers the recorded file over the package slot for a secret', () => {
        expect(secretFileOf({ exploitIntelligenceJSON: '{"affectedFiles":["deploy/prod.env"]}', packageName: 'pkg' })).toBe('deploy/prod.env')
        expect(secretFileOf({ exploitIntelligenceJSON: 'not json', packageName: 'src/a.ts' })).toBe('src/a.ts')
    })

    it('classes licenses by copyleft family, version suffix included', () => {
        expect(copyleftFamilyOf('GPL-3.0-only')).toBe('strong')
        expect(copyleftFamilyOf('LGPL-2.1')).toBe('weak')
        expect(copyleftFamilyOf('Apache-2.0')).toBe('permissive')
        expect(copyleftFamilyOf('')).toBe('unknown')
    })

    it('names the GitHub App as the source of a GitHub alert', () => {
        const gh = findingFacts(row({ source: 'github-app' }))
        expect(gh.find(f => f.label === 'Reported by')?.value).toBe('GitHub alerts (through the Vulnesis GitHub App)')
        expect(findingFacts(row({ source: 'some-scanner' })).find(f => f.label === 'Reported by')?.value).toBe('some-scanner')
    })

    it('lists the facts that matter for each category, leaving blanks out', () => {
        const sca = findingFacts(row({ packageVersion: '2.14.1', packageEcosystem: 'maven', repoName: 'acme/api' }))
        expect(sca.map(f => f.label)).toEqual(['Package', 'Ecosystem', 'Repository', 'First seen', 'Reported by'])
        expect(sca[0].value).toBe('log4j-core@2.14.1')

        const iac = findingFacts(row({ category: 'iac', detectionTitle: 'S3 bucket allows public read', resourceType: 'aws_s3_bucket', resourceRegion: 'ap-southeast-2' }))
        expect(iac.map(f => f.label)).toContain('Resource')
        expect(iac.find(f => f.label === 'Region')?.value).toBe('ap-southeast-2')

        const lic = findingFacts(row({ category: 'license', packageLicense: 'GPL-3.0-only', isOsiApproved: true }))
        expect(lic.find(f => f.label === 'Family')?.value).toBe('Strong copyleft')
        expect(lic.find(f => f.label === 'OSI approved')?.value).toBe('Yes')
        expect(lic.find(f => f.label === 'FSF libre')?.value).toBe('Not recorded')

        const sec = findingFacts(row({ category: 'secrets', detectionTitle: 'AWS key', packageName: 'deploy/prod.env' }))
        expect(sec.slice(0, 2).map(f => f.value)).toEqual(['AWS key', 'deploy/prod.env'])
    })

    it('keeps the category columns of the old pages as one line under the row', () => {
        expect(rowNicheLine(row({ category: 'secrets', detectionTitle: 'Slack token' }))).toBe('Slack token')
        expect(rowNicheLine(row({ category: 'iac', detectionTitle: 'S3 bucket allows public read', resourceType: 'aws_s3_bucket', resourcePlatform: 'AWS' })))
            .toContain('aws_s3_bucket · AWS')
        expect(rowNicheLine(row({ category: 'license', packageLicense: 'MIT', isOsiApproved: true }))).toBe('MIT · Permissive · OSI approved')
        expect(rowNicheLine(row({}))).toBe('')
    })

    it('spells out a row’s signals so state is never colour alone', () => {
        expect(findingSignals(row({ malicious: true, cisaKevDate: 1, isReachable: true, isFixable: true })))
            .toEqual(['Malware', 'Known exploited', 'Reachable', 'Fix available'])
    })
})

describe('several tiles at once', () => {
    it('reads ?filter= as a set, dropping unknown names one by one', () => {
        expect(readFiltersParam(undefined, ['open'])).toEqual(['open'])
        expect(readFiltersParam('reachable,exploitable', ['open'])).toEqual(['reachable', 'exploitable'])
        expect(readFiltersParam('reachable,bogus,reachable', [])).toEqual(['reachable'])
        expect(readFiltersParam('bogus', ['open'])).toEqual(['open'])
        expect(readFiltersParam(NO_FILTER, ['open'])).toEqual([])
    })

    it('keeps a single-name link working exactly as before', () => {
        expect(readFiltersParam('malware', ['open'])).toEqual(['malware'])
        expect(writeFiltersParam(['malware'], [])).toBe('malware')
    })

    it('writes nothing for the default set and none for a cleared default', () => {
        expect(writeFiltersParam(['open'], ['open'])).toBeUndefined()
        expect(writeFiltersParam([], ['open'])).toBe(NO_FILTER)
        expect(writeFiltersParam([], [])).toBeUndefined()
        expect(writeFiltersParam(['reachable', 'exploitable'], [])).toBe('reachable,exploitable')
        expect(writeFiltersParam(['exploitable', 'reachable'], ['reachable', 'exploitable'])).toBeUndefined()
    })

    it('toggles a tile in and out, in the order chosen', () => {
        expect(toggleFilter([], 'reachable')).toEqual(['reachable'])
        expect(toggleFilter(['reachable'], 'exploitable')).toEqual(['reachable', 'exploitable'])
        expect(toggleFilter(['reachable', 'exploitable'], 'reachable')).toEqual(['exploitable'])
    })

    it('asks the API for one bucket as the legacy filter and several as filters', () => {
        expect(filterQueryPair(null, null)).toBeNull()
        expect(filterQueryPair('malware', null)).toEqual(['filter', 'malware'])
        expect(filterQueryPair(null, ['malware'])).toEqual(['filter', 'malware'])
        expect(filterQueryPair('open', ['reachable', 'exploitable', 'reachable'])).toEqual(['filters', 'reachable,exploitable'])
    })

    it('names the first pair of tiles that can never both hold', () => {
        expect(impossibleCombination(['reachable', 'exploitable'])).toBeNull()
        expect(impossibleCombination(['open', 'resolved'])).toBe('Open and resolved cannot both be true of one finding')
        expect(impossibleCombination(['open', 'suppressed'])).toContain('Open and suppressed')
        expect(impossibleCombination(['fixable', 'unfixable'])).toContain('Fixable and no fix yet')
        expect(impossibleCombination(['notAffected', 'falsePositive'])).toContain('Not affected and false positive')
    })

    it('says every tile in one sentence and gives each its own chip', () => {
        expect(describeFindingsView(view({ lens: 'sca', filters: ['reachable', 'exploitable'] })))
            .toBe('Reachable and exploitable supply chain findings.')

        const chips = activeChips(view({ filters: ['open', 'reachable', 'exploitable'] }), ['open'])

        expect(chips.map(c => c.value)).toEqual(['reachable', 'exploitable'])
        expect(chips.every(c => c.key === 'filter')).toBe(true)
    })
})

describe('the weekly chart state', () => {
    const stacked = { week: '2026-10-05T00:00:00Z', count: 5, critical: 1, high: 2, medium: 1, low: 1, unknown: 0 }

    it('draws stacked weeks when the API sent them', () => {
        expect(histogramState({ histogram: [], stacked: [stacked], basis: 'latest', computed: true })).toBe('ready')
        expect(stackedPoints({ histogram: [], stacked: [stacked] })[0]).toEqual({ week: '2026-10-05', count: 5, critical: 1, high: 2, medium: 1, low: 1, unknown: 0 })
    })

    it('says it is waiting, never empty, when the aggregate timed out', () => {
        expect(histogramState({ histogram: [], stacked: [], computed: false })).toBe('warming')
    })

    it('falls back to the plain histogram on an API that predates by=severity', () => {
        const old = { histogram: [{ week: '2026-10-05', count: 7 }] }

        expect(histogramState(old)).toBe('legacy')
        expect(plainPoints(old)).toEqual([{ week: '2026-10-05', count: 7 }])
    })

    it('tells nothing recorded from not loaded yet', () => {
        expect(histogramState(null)).toBe('none')
        expect(histogramState({ histogram: [], stacked: [], computed: true })).toBe('empty')
    })

    it('coerces odd counts to whole numbers instead of drawing NaN', () => {
        const p = stackedPoints({ histogram: [], stacked: [{ ...stacked, count: Number('x'), high: -3 }] })[0]

        expect(p.count).toBe(0)
        expect(p.high).toBe(0)
    })
})

describe('severity counts for the lens', () => {
    it('reads the bands and the total', () => {
        expect(severityCounts({ total: 214, severity: { critical: 9, high: 41, medium: 90, low: 60, unknown: 14 } }))
            .toEqual({ all: 214, critical: 9, high: 41, medium: 90, low: 60 })
    })

    it('shows no numbers at all when the endpoint is missing or failed', () => {
        expect(severityCounts(null)).toBeNull()
        expect(severityCounts(undefined)).toBeNull()
    })
})

describe('github posture rows', () => {
    it('say where on GitHub the misconfiguration is, not a cloud resource', () => {
        const facts = findingFacts(row({
            category: 'IAC', source: 'github-app', findingId: 'VNX-GH-101', detectionTitle: 'Action or reusable workflow not pinned to a commit SHA',
            exploitIntelligenceJSON: JSON.stringify({ githubPosture: { ruleId: 'VNX-GH-101', task: 'actions', confidence: 'high',
                location: { path: '.github/workflows/ci.yml', startLine: 12, job: 'build' } } }),
        }))
        const byLabel = Object.fromEntries(facts.map(f => [f.label, f.value]))
        expect(byLabel.Kind).toBe('GitHub action supply chain')
        expect(byLabel.Where).toBe('.github/workflows/ci.yml:12 › job build')
        expect(byLabel.Rule).toBe('VNX-GH-101')
        expect(byLabel.Resource).toBeUndefined()
        expect(byLabel['Reported by']).toContain('Vulnesis GitHub')
    })
})
