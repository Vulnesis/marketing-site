import { describe, expect, it } from 'vitest'
import {
    containersListKey,
    factoryApprovalsKey,
    factoryAuditKey,
    factoryBudgetsKey,
    factoryBudgetUsageKey,
    factoryEventsListKey,
    factoryEventsStatsKey,
    factoryFleetKey,
    factoryAdaptersKey,
    factoryMirroringKey,
    factoryOrgsKey,
    factoryPaletteKey,
    factoryQuotaKey,
    factoryReposKey,
    factoryRepoKey,
    factoryRunKey,
    factoryRunsKey,
    factorySchedulesKey,
    factorySessionsKey,
    factorySettingsKey,
    factorySummaryKey,
    factoryDefaultsKey,
    factoryModelsKey,
    factoryTemplatesKey,
    factoryTrustKey,
    factoryWorkflowKey,
    factoryWorkflowsKey,
    findingsAnalysisKey,
    findingsFacetsKey,
    findingsListKey,
    findingsMetricsKey,
    findingsStatsKey,
    malwareListKey,
    qsKey,
} from './keys'

describe('qsKey', () => {
    it('is order independent', () => {
        expect(qsKey({ b: 2, a: 1 })).toBe(qsKey({ a: 1, b: 2 }))
    })

    it('omits empty, false and undefined values', () => {
        expect(qsKey({ a: 1, b: '', c: undefined, d: null, e: false, f: [] })).toBe('a=1')
    })

    it('keeps zero, which is a real page/threshold value', () => {
        expect(qsKey({ page: 0 })).toBe('page=0')
    })

    it('sorts array values, so one request is not cached twice', () => {
        expect(qsKey({ states: ['resolved', 'open'] })).toBe(qsKey({ states: ['open', 'resolved'] }))
    })
})

describe('findingsListKey', () => {
    it('separates pages, filters and sorts', () => {
        const base = { page: 1, perPage: 50, category: 'sca' }

        expect(findingsListKey(base).key).not.toBe(findingsListKey({ ...base, page: 2 }).key)
        expect(findingsListKey(base).key).not.toBe(findingsListKey({ ...base, filter: 'exploitable' }).key)
        expect(findingsListKey(base).key).not.toBe(findingsListKey({ ...base, sort: 'priority' }).key)
        expect(findingsListKey(base).key).not.toBe(findingsListKey({ ...base, cwe: 'CWE-79' }).key)
    })

    it('separates repo scopes and categories', () => {
        expect(findingsListKey({ page: 1 }).key).not.toBe(findingsListKey({ page: 1, fullName: 'acme/api' }).key)
        expect(findingsListKey({ page: 1 }).key).not.toBe(findingsListKey({ page: 1, category: 'sast' }).key)
    })

    it('keeps a period out of an unbounded entry', () => {
        // A compliance evidence link carries from/to. Sharing a key with the
        // unbounded view would show today's estate for last quarter's control.
        const unbounded = findingsListKey({ page: 1 }).key
        const period = findingsListKey({ page: 1, from: '2026-01-01', to: '2026-03-31' }).key

        expect(period).not.toBe(unbounded)
        expect(period).toContain('from=2026-01-01')
        expect(period).toContain('to=2026-03-31')
    })

    it('treats state order as the same request', () => {
        expect(findingsListKey({ states: ['open', 'resolved'] }).key)
            .toBe(findingsListKey({ states: ['resolved', 'open'] }).key)
    })

    it('keeps free-text search out of storage', () => {
        expect(findingsListKey({ page: 1 }).persist).toBe(true)
        expect(findingsListKey({ page: 1, q: '' }).persist).toBe(true)
        expect(findingsListKey({ page: 1, q: 'log4j' }).persist).toBe(false)
    })
})

describe('the other list builders', () => {
    it('applies the same search rule', () => {
        expect(containersListKey({ q: 'nginx' }).persist).toBe(false)
        expect(containersListKey({ severity: 'high' }).persist).toBe(true)
        expect(malwareListKey({ q: 'left-pad' }).persist).toBe(false)
        expect(malwareListKey({ ecosystem: 'npm' }).persist).toBe(true)
    })

    it('separates malware sort direction', () => {
        expect(malwareListKey({ sort: 'firstSeen', dir: 'desc' }).key)
            .not.toBe(malwareListKey({ sort: 'firstSeen', dir: 'asc' }).key)
    })

    it('separates the two metrics passes and each analysis dataset', () => {
        expect(findingsMetricsKey('lite', {}).key).not.toBe(findingsMetricsKey('full', {}).key)
        expect(findingsAnalysisKey('timeline', {}).key).not.toBe(findingsAnalysisKey('mttr', {}).key)
        expect(findingsAnalysisKey('timeline', { window: '30d' }).key)
            .not.toBe(findingsAnalysisKey('timeline', { window: '90d' }).key)
    })
})

describe('the stacked weeks and the severity counts', () => {
    it('keys the stacked chart apart from the legacy histogram', () => {
        expect(findingsStatsKey({ by: 'severity' }).key).not.toBe(findingsStatsKey({}).key)
    })

    it('keys the chart on every filter it answers to, with the set sorted', () => {
        const a = findingsStatsKey({ by: 'severity', filters: ['reachable', 'exploitable'] })
        const b = findingsStatsKey({ by: 'severity', filters: ['exploitable', 'reachable'] })

        expect(a.key).toBe(b.key)
        expect(a.key).not.toBe(findingsStatsKey({ by: 'severity', filters: ['reachable'] }).key)
        expect(a.key).not.toBe(findingsStatsKey({ by: 'severity', filters: ['reachable', 'exploitable'], sev: 'high' }).key)
    })

    it('keeps a free-text search out of the persisted cache', () => {
        expect(findingsStatsKey({ by: 'severity', q: 'log4j' }).persist).toBe(false)
        expect(findingsFacetsKey({ q: 'log4j' }).persist).toBe(false)
        expect(findingsFacetsKey({ filters: ['malware'] }).persist).toBe(true)
    })

    it('never shares a facets entry with a stats entry', () => {
        expect(findingsFacetsKey({}).key).not.toBe(findingsStatsKey({}).key)
    })
})

describe('Software Factory keys', () => {
    it('keeps every page in its own namespace', () => {
        const keys = [
            factorySummaryKey().key,
            factoryQuotaKey().key,
            factoryOrgsKey().key,
            factoryReposKey().key,
            factoryWorkflowsKey().key,
            factoryWorkflowKey('w1').key,
            factoryTemplatesKey().key,
            factoryDefaultsKey().key,
            factoryModelsKey().key,
            factoryRunsKey().key,
            factoryRunKey('r1').key,
            factoryApprovalsKey().key,
            factoryBudgetsKey().key,
            factoryBudgetUsageKey().key,
            factoryTrustKey().key,
            factoryAuditKey().key,
            factorySettingsKey().key,
            factoryEventsListKey().key,
        ]

        expect(new Set(keys).size).toBe(keys.length)
        for (const k of keys) expect(k.startsWith('factory/')).toBe(true)
    })

    it('separates pages, tabs and filters of the runs index', () => {
        const base = { tab: 'runs', page: 1, perPage: 50 }

        expect(factoryRunsKey(base).key).not.toBe(factoryRunsKey({ ...base, page: 2 }).key)
        expect(factoryRunsKey(base).key).not.toBe(factoryRunsKey({ ...base, tab: 'sessions' }).key)
        expect(factoryRunsKey(base).key).not.toBe(factoryRunsKey({ ...base, status: 'failed' }).key)
        expect(factoryRunsKey(base).key).not.toBe(factoryRunsKey({ ...base, source: 'cloud' }).key)
    })

    it('treats an absent filter and an empty one as one request', () => {
        expect(factoryRunsKey({ tab: 'runs', status: '' }).key).toBe(factoryRunsKey({ tab: 'runs' }).key)
        expect(factoryReposKey({ q: '' }).key).toBe(factoryReposKey().key)
    })

    it('keeps a free-text search out of the persisted cache', () => {
        expect(factoryReposKey({ q: 'payments' }).persist).toBe(false)
        expect(factoryRunsKey({ q: 'patch' }).persist).toBe(false)
        expect(factoryAuditKey({ q: 'deadbeef' }).persist).toBe(false)
        expect(factoryWorkflowsKey({ q: 'train' }).persist).toBe(false)
        expect(factoryTemplatesKey({ q: 'train' }).persist).toBe(false)
    })

    it('keeps the session search and a typed trust repository out of the persisted cache too', () => {
        expect(factorySessionsKey({ q: 'patch' }).persist).toBe(false)
        expect(factorySessionsKey({ source: 'worker' }).persist).toBe(true)
        expect(factoryTrustKey({ repo: 'acme/api' }).persist).toBe(false)
        expect(factoryTrustKey({ range: '30d' }).persist).toBe(true)
    })

    it('has a builder for the rest of the factory reads, so no page spells a key by hand', () => {
        expect(factoryRepoKey('acme/api').key).not.toBe(factoryRepoKey('acme/web').key)
        expect(factorySchedulesKey({ kind: 'agent' }).key).not.toBe(factorySchedulesKey({ kind: 'workflow' }).key)
        expect(factorySessionsKey({ source: 'cloud', q: '' }).key).toBe(factorySessionsKey({ source: 'cloud' }).key)
        expect(factoryRunsKey({ trigger: 'card' }).key).not.toBe(factoryRunsKey().key)
        for (const k of [factoryMirroringKey(), factoryPaletteKey(), factoryAdaptersKey(), factoryRepoKey('a/b'), factorySchedulesKey()]) {
            expect(k.key.startsWith('factory/')).toBe(true)
        }
    })

    it('persists everything that carries no free text', () => {
        expect(factoryReposKey({ org: 'acme', page: 2 }).persist).toBe(true)
        expect(factoryRunsKey({ status: 'failed' }).persist).toBe(true)
        expect(factoryRunKey('r1').persist).toBe(true)
        expect(factorySummaryKey().persist).toBe(true)
        expect(factoryEventsListKey({ run: 'r1' }).persist).toBe(true)
    })

    it('does not mix two runs, two workflows or two versions', () => {
        expect(factoryRunKey('a').key).not.toBe(factoryRunKey('b').key)
        expect(factoryWorkflowKey('a').key).not.toBe(factoryWorkflowKey('b').key)
        expect(factoryWorkflowKey('a', 1).key).not.toBe(factoryWorkflowKey('a', 2).key)
    })

    it('sorts the event kinds and sources, so one stream filter is one entry', () => {
        expect(factoryEventsListKey({ kind: ['run', 'gate'] }).key).toBe(factoryEventsListKey({ kind: ['gate', 'run'] }).key)
        expect(factoryEventsListKey({ kind: ['run'] }).key).not.toBe(factoryEventsListKey({ kind: ['gate'] }).key)
        expect(factoryEventsListKey({ run: 'r1' }).key).not.toBe(factoryEventsListKey({ card: 'r1' }).key)
        expect(factoryEventsListKey({ after: 10 }).key).not.toBe(factoryEventsListKey({ after: 11 }).key)
    })

    it('separates the settings sections and the budget ranges', () => {
        expect(factorySettingsKey('projects').key).not.toBe(factorySettingsKey('github').key)
        expect(factoryBudgetUsageKey({ range: '7d' }).key).not.toBe(factoryBudgetUsageKey({ range: '30d' }).key)
    })
})

describe('Software Factory cockpit, events and audit keys', () => {
    it('keeps the HUD of one scope and range apart from another', () => {
        expect(factorySummaryKey({ scope: 'managed', range: '24h' }).key).not.toBe(factorySummaryKey({ scope: 'managed', range: '7d' }).key)
        expect(factorySummaryKey({ scope: 'managed' }).key).not.toBe(factorySummaryKey({ scope: 'org:acme' }).key)
        expect(factorySummaryKey().key).toBe(factorySummaryKey({ scope: '', range: '' }).key)
    })

    it('keeps the fleet rows of one scope and status apart', () => {
        expect(factoryFleetKey({ scope: 'all' }).key).not.toBe(factoryFleetKey({ scope: 'managed' }).key)
        expect(factoryFleetKey({ status: 'running' }).key).not.toBe(factoryFleetKey().key)
    })

    it('puts every audit filter in the key', () => {
        const base = factoryAuditKey({}).key

        for (const p of [{ vuln: 'CVE-1' }, { card: 'K-1' }, { agent: 'patcher' }, { wf: 'patch-train' }, { sessionSource: 'cloud' }, { tmp: true }, { chain: 'factory' }]) {
            expect(factoryAuditKey(p).key).not.toBe(base)
        }
    })

    it('sorts a list filter so two orders are one request', () => {
        expect(factoryEventsListKey({ kind: ['pkg-fw', 'egress'] }).key).toBe(factoryEventsListKey({ kind: ['egress', 'pkg-fw'] }).key)
        expect(factoryEventsListKey({ around: 'sha256:ab' }).key).not.toBe(factoryEventsListKey().key)
        expect(factoryEventsStatsKey({ range: '24h' }).key).not.toBe(factoryEventsStatsKey({ range: '1h' }).key)
        expect(factoryEventsStatsKey().key).not.toBe(factoryEventsListKey().key)
    })
})
