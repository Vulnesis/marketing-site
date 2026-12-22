import axios from '@axios'
import { beforeEach, describe, expect, it } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { useVdbApi } from './useVdbApi'
import { useVdbConsoleStore } from '@/stores/vdb-console'
import { useVdbAuthStore } from '@/stores/vdb-auth'
import type { VdbCommand } from '@/stores/vdb-console'
import type { AxiosAdapter, AxiosResponse, InternalAxiosRequestConfig } from 'axios'

// A signed-in session token that decodeVdbJwtPayload accepts; every VDB request carries the visitor's own.
const TEST_ORG = '11111111-2222-3333-4444-555555555555'
const b64u = (v: string): string => btoa(v).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '')
const TEST_TOKEN = `${b64u(JSON.stringify({ alg: 'HS512', typ: 'JWT' }))}.${b64u(JSON.stringify({ iss: 'urn:vulnetix:vdb', sub: `urn:uuid:${TEST_ORG}`, orgId: TEST_ORG, exp: 4102444800 }))}.signature`

const sortedParams = (config: InternalAxiosRequestConfig): Record<string, string> =>
    Object.fromEntries(
        Object.entries((config.params as Record<string, string>) ?? {}).sort(([a], [b]) => a.localeCompare(b)),
    )

describe('useVdbApi search', () => {
    const requests: InternalAxiosRequestConfig[] = []

    const vulnSearchResponses: Record<string, Record<string, unknown>> = {
        log4shell: {
            query: 'log4shell',
            limit: 10,
            offset: 0,
            hasMore: false,
            data: [
                {
                    cveId: 'CVE-2021-44228',
                    title: 'Apache Log4j remote code execution (Log4Shell)',
                    titles: [{ lang: 'en', value: 'Apache Log4j remote code execution (Log4Shell)' }],
                    matchFields: ['title', 'description'],
                    score: 91,
                    sources: ['cveorg'],
                    aliases: [],
                    _links: [],
                },
            ],
        },
        'Dirty Frag': {
            query: 'Dirty Frag',
            limit: 10,
            offset: 0,
            hasMore: false,
            data: [
                {
                    cveId: 'CVE-2026-43284',
                    title: 'Dirty Frag vulnerability',
                    titles: [{ lang: 'en', value: 'Dirty Frag vulnerability' }],
                    matchFields: ['title'],
                    score: 86,
                    sources: ['cert-it'],
                    aliases: [],
                    _links: [],
                },
            ],
        },
    }

    const packageSearchResponses: Record<string, Record<string, unknown>> = {
        'Dirty Frag': {
            query: 'Dirty Frag',
            total: 1,
            packages: [
                {
                    packageName: 'dirty frag',
                    product: 'Dirty Frag',
                    vendor: 'Dirty',
                    vulnerabilities: [
                        { cveId: 'CVE-2026-43284', source: 'cert-it' },
                        { cveId: 'CVE-2026-43500', source: 'cert-it' },
                    ],
                    versions: [
                        { cveIds: ['CVE-2026-43284', 'CVE-2026-43500'] },
                    ],
                },
            ],
        },
    }

    beforeEach(() => {
        setActivePinia(createPinia())
        requests.length = 0

        const store = useVdbConsoleStore()

        useVdbAuthStore().jwt = TEST_TOKEN

        axios.defaults.adapter = ((config: InternalAxiosRequestConfig): Promise<AxiosResponse> => {
            requests.push(config)

            const params = config.params as Record<string, string> | undefined
            const query = params?.q ?? ''

            let data: Record<string, unknown> = { success: true }
            if (config.url === '/api/vdb/v2/search/vulns') {
                data = vulnSearchResponses[query] ?? { query, limit: 10, offset: 0, hasMore: false, data: [] }
            }
            if (config.url === '/api/vdb/v2/packages/search') {
                data = packageSearchResponses[query] ?? { query, total: 0, packages: [] }
            }

            return Promise.resolve({
                data,
                status: 200,
                statusText: 'OK',
                headers: {},
                config,
            })
        }) as AxiosAdapter
    })

    it('resolves Log4Shell through native vulnerability text search', async () => {
        const api = useVdbApi()
        const result = await api.searchVulns('log4shell')

        expect(requests).toHaveLength(1)
        expect(requests[0].url).toBe('/api/vdb/v2/search/vulns')
        expect(result.response.data).toMatchObject({
            query: 'log4shell',
            resolvedMode: 'vuln-search',
            total: 1,
            results: [
                {
                    cveId: 'CVE-2021-44228',
                    titles: [{ lang: 'en', value: 'Apache Log4j remote code execution (Log4Shell)' }],
                },
            ],
        })
    })

    it('resolves Dirty Frag with spaces through native vulnerability text search', async () => {
        const api = useVdbApi()
        const result = await api.searchVulns('Dirty Frag')

        expect(requests).toHaveLength(1)
        expect(requests[0].url).toBe('/api/vdb/v2/search/vulns')
        expect(result.response.data).toMatchObject({
            query: 'Dirty Frag',
            resolvedMode: 'vuln-search',
            total: 1,
            results: [
                {
                    cveId: 'CVE-2026-43284',
                    titles: [{ lang: 'en', value: 'Dirty Frag vulnerability' }],
                },
            ],
        })
    })

    it('falls back to package search when vulnerability text search has no linked CVEs', async () => {
        const api = useVdbApi()
        const result = await api.searchVulns('openssl remote code execution')

        expect(requests).toHaveLength(2)
        expect(requests[0].url).toBe('/api/vdb/v2/search/vulns')
        expect(requests[1].url).toBe('/api/vdb/v2/packages/search')
        expect(result.response.data).toMatchObject({
            query: 'openssl remote code execution',
            resolvedMode: 'package-search',
            total: 0,
            results: [],
        })
    })

    it('looks up a PURL via the enrichment route', async () => {
        const api = useVdbApi()

        await api.lookupPurl('pkg:npm/%40scope/name@1.2.3')

        expect(requests).toHaveLength(1)
        expect(requests[0].method).toBe('get')
        expect(requests[0].url).toBe('/api/vdb/v2/packages/enrichment')
        expect(requests[0].params).toEqual({ purl: 'pkg:npm/%40scope/name@1.2.3' })
    })

    it('posts Safe-Harbour batch requests', async () => {
        const api = useVdbApi()

        await api.postSafeHarbourBatch([{ name: 'lodash', ecosystem: 'npm', currentVersion: '4.17.11' }])

        expect(requests).toHaveLength(1)
        expect(requests[0].method).toBe('post')
        expect(requests[0].url).toBe('/api/vdb/v1/packages/safe-harbour-batch')
        expect(requests[0].data).toBe(JSON.stringify({
            packages: [{ name: 'lodash', ecosystem: 'npm', currentVersion: '4.17.11' }],
        }))
    })

    it('looks up a CVE through the v1 vuln endpoint', async () => {
        const api = useVdbApi()

        await api.lookupVuln('CVE-2024-3094')

        expect(requests).toHaveLength(1)
        expect(requests[0].method).toBe('get')
        expect(requests[0].url).toBe('/api/vdb/v1/vuln/CVE-2024-3094')
    })

    // lookupPurl forwards the raw PURL to the enrichment route; the API derives
    // name, ecosystem, version, qualifiers and subpath server-side. These tests
    // pin that contract so a regression to client-side splitting (namespace vs
    // name, qualifiers, subpath) or to a now-unrouted /v1/package call is caught.

    it.each([
        ['a bare npm PURL, without splitting type, name or version', 'pkg:npm/lodash@4.17.21'],
        ['a namespaced golang PURL, leaving namespace and name joined', 'pkg:golang/github.com/x/y@v1.2.3'],
        ['qualifiers and subpath inside the PURL, not as separate query params', 'pkg:npm/a@1?os=linux#sub'],
    ])('forwards %s to the enrichment route whole', async (_name, purl) => {
        const api = useVdbApi()

        await api.lookupPurl(purl)

        expect(requests).toHaveLength(1)
        expect(requests[0].method).toBe('get')
        expect(requests[0].url).toBe('/api/vdb/v2/packages/enrichment')
        expect(requests[0].params).toEqual({ purl })
    })

    it('percent-encodes identifiers with reserved characters in the vuln path', async () => {
        const api = useVdbApi()

        // vdb-api reads the {identifier} segment through decodePathParam.
        await api.lookupVuln('RHSA-2024:1234')

        expect(requests).toHaveLength(1)
        expect(requests[0].url).toBe('/api/vdb/v1/vuln/RHSA-2024%3A1234')
    })

    it('percent-encodes a scoped package name in the versions path', async () => {
        const api = useVdbApi()

        await api.getPackageVersions('@babel/core')

        expect(requests).toHaveLength(1)
        expect(requests[0].url).toBe('/api/vdb/v1/%40babel%2Fcore/versions')
        expect(sortedParams(requests[0])).toEqual({})
    })

    it('routes a scorecard lookup by vuln ID', async () => {
        const api = useVdbApi()

        await api.lookupScorecard('CVE-2024-3094')

        expect(requests).toHaveLength(1)
        expect(requests[0].method).toBe('get')
        expect(requests[0].url).toBe('/api/vdb/v2/vuln/CVE-2024-3094/scorecard')
    })

    it('routes a scorecard search by repo query', async () => {
        const api = useVdbApi()

        await api.searchScorecards('org/repo')

        expect(requests).toHaveLength(1)
        expect(requests[0].method).toBe('get')
        expect(requests[0].url).toBe('/api/vdb/v2/scorecard/search')
        expect(sortedParams(requests[0])).toEqual({ q: 'org/repo' })
    })

    it('lists package versions with safe-harbour intel flags', async () => {
        const api = useVdbApi()

        await api.getPackageVersions('lodash', { withVulnIntel: true, currentVersion: '4.17.11', ecosystem: 'npm' })

        expect(requests).toHaveLength(1)
        expect(requests[0].method).toBe('get')
        expect(requests[0].url).toBe('/api/vdb/v1/lodash/versions')
        expect(sortedParams(requests[0])).toEqual({
            currentVersion: '4.17.11',
            ecosystem: 'npm',
            withVulnIntel: '1',
        })
    })
})

describe('useVdbApi wire contract', () => {
    const requests: InternalAxiosRequestConfig[] = []

    const command = (partial: Partial<VdbCommand> & Pick<VdbCommand, 'command'>): VdbCommand => ({
        subcommand: undefined,
        args: [],
        flags: {},
        raw: '',
        ...partial,
    })

    const lastRequest = (): InternalAxiosRequestConfig => requests[requests.length - 1]

    beforeEach(() => {
        setActivePinia(createPinia())
        requests.length = 0

        const store = useVdbConsoleStore()

        useVdbAuthStore().jwt = TEST_TOKEN

        axios.defaults.adapter = ((config: InternalAxiosRequestConfig): Promise<AxiosResponse> => {
            requests.push(config)

            return Promise.resolve({
                data: { success: true },
                status: 200,
                statusText: 'OK',
                headers: {},
                config,
            })
        }) as AxiosAdapter
    })

    // ── lookupVuln ────────────────────────────────────────────────────────

    it('looks up a vuln by encoded identifier on the v1 vuln route', async () => {
        const api = useVdbApi()

        const result = await api.lookupVuln('GHSA-2024/001')

        expect(requests).toHaveLength(1)
        expect(requests[0].method).toBe('get')
        expect(requests[0].url).toBe('/api/vdb/v1/vuln/GHSA-2024%2F001')
        expect(requests[0].headers.Authorization).toBe(`Bearer ${TEST_TOKEN}`)
        expect(result.response.meta).toMatchObject({ endpoint: '/v1/vuln/GHSA-2024%2F001', method: 'GET', status: 200 })
    })

    // ── lookupProduct ─────────────────────────────────────────────────────

    it('lists product versions when only a name is given', async () => {
        const api = useVdbApi()

        await api.lookupProduct('nginx')

        expect(requests).toHaveLength(1)
        expect(requests[0].method).toBe('get')
        expect(requests[0].url).toBe('/api/vdb/v1/nginx/versions')
        expect(sortedParams(requests[0])).toEqual({})
    })

    it('looks up a product version when name and version are given', async () => {
        const api = useVdbApi()

        await api.lookupProduct('nginx', '1.25.3')

        expect(requests).toHaveLength(1)
        expect(requests[0].method).toBe('get')
        expect(requests[0].url).toBe('/api/vdb/v1/nginx/1.25.3')
        expect(sortedParams(requests[0])).toEqual({})
    })

    it('looks up a product version in an ecosystem when all three are given', async () => {
        const api = useVdbApi()

        await api.lookupProduct('nginx', '1.25.3', 'rpm')

        expect(requests).toHaveLength(1)
        expect(requests[0].method).toBe('get')
        expect(requests[0].url).toBe('/api/vdb/v1/nginx/1.25.3/rpm')
        expect(sortedParams(requests[0])).toEqual({})
    })

    it('encodes product path segments with reserved characters', async () => {
        const api = useVdbApi()

        await api.lookupProduct('@scope/name', '1.0.0', '@scope/ecosystem')

        expect(requests).toHaveLength(1)
        expect(requests[0].url).toBe('/api/vdb/v1/%40scope%2Fname/1.0.0/%40scope%2Fecosystem')
    })

    // ── exploits ──────────────────────────────────────────────────────────

    it('looks up exploits for one vulnerability', async () => {
        const api = useVdbApi()

        await api.lookupExploits('CVE-2024-3094')

        expect(requests).toHaveLength(1)
        expect(requests[0].method).toBe('get')
        expect(requests[0].url).toBe('/api/vdb/v1/exploits/CVE-2024-3094')
        expect(sortedParams(requests[0])).toEqual({})
    })

    it('searches exploits with passthrough params', async () => {
        const api = useVdbApi()

        await api.searchExploits({ q: 'ssh', source: 'cisa', limit: '20' })

        expect(requests).toHaveLength(1)
        expect(requests[0].method).toBe('get')
        expect(requests[0].url).toBe('/api/vdb/v1/exploits')
        expect(sortedParams(requests[0])).toEqual({ limit: '20', q: 'ssh', source: 'cisa' })
    })

    it('lists exploit sources', async () => {
        const api = useVdbApi()

        await api.getExploitSources()

        expect(requests).toHaveLength(1)
        expect(requests[0].method).toBe('get')
        expect(requests[0].url).toBe('/api/vdb/v1/exploit-sources')
        expect(sortedParams(requests[0])).toEqual({})
    })

    it('lists exploit types', async () => {
        const api = useVdbApi()

        await api.getExploitTypes()

        expect(requests).toHaveLength(1)
        expect(requests[0].method).toBe('get')
        expect(requests[0].url).toBe('/api/vdb/v1/exploit-types')
        expect(sortedParams(requests[0])).toEqual({})
    })

    // ── GCVE ──────────────────────────────────────────────────────────────

    it('looks up the GCVE range with start and end bounds', async () => {
        const api = useVdbApi()

        await api.lookupGcve('2024-01-01', '2024-01-31')

        expect(requests).toHaveLength(1)
        expect(requests[0].method).toBe('get')
        expect(requests[0].url).toBe('/api/vdb/v1/gcve')
        expect(sortedParams(requests[0])).toEqual({ end: '2024-01-31', start: '2024-01-01' })
    })

    it('looks up the GCVE range without optional bounds', async () => {
        const api = useVdbApi()

        await api.lookupGcve()

        expect(requests).toHaveLength(1)
        expect(requests[0].method).toBe('get')
        expect(requests[0].url).toBe('/api/vdb/v1/gcve')
        expect(requests[0].params).toEqual({})
    })

    it('looks up GCVE issuances for a month with pagination', async () => {
        const api = useVdbApi()

        await api.lookupGcveIssuances('2024', '06', '25', '50')

        expect(requests).toHaveLength(1)
        expect(requests[0].method).toBe('get')
        expect(requests[0].url).toBe('/api/vdb/v1/gcve/2024/06')
        expect(sortedParams(requests[0])).toEqual({ limit: '25', offset: '50' })
    })

    it('looks up GCVE issuances without pagination params', async () => {
        const api = useVdbApi()

        await api.lookupGcveIssuances('2024', '06')

        expect(requests).toHaveLength(1)
        expect(requests[0].method).toBe('get')
        expect(requests[0].url).toBe('/api/vdb/v1/gcve/2024/06')
        expect(requests[0].params).toBeUndefined()
    })

    it('encodes GCVE issuance path segments with reserved characters', async () => {
        const api = useVdbApi()

        await api.lookupGcveIssuances('20 24', '0/6')

        expect(requests).toHaveLength(1)
        expect(requests[0].url).toBe('/api/vdb/v1/gcve/20%2024/0%2F6')
    })

    // ── vuln detail companions ────────────────────────────────────────────

    it('fetches the v2 remediation plan for a vuln', async () => {
        const api = useVdbApi()

        await api.lookupFixes('CVE-2024-3094', { ecosystem: 'npm' })

        expect(requests).toHaveLength(1)
        expect(requests[0].method).toBe('get')
        expect(requests[0].url).toBe('/api/vdb/v2/vuln/CVE-2024-3094/remediation-plan')
        expect(sortedParams(requests[0])).toEqual({ ecosystem: 'npm' })
    })

    it('fetches the v1 fixes for a vuln', async () => {
        const api = useVdbApi()

        await api.getV1Fixes('CVE-2024-3094')

        expect(requests).toHaveLength(1)
        expect(requests[0].method).toBe('get')
        expect(requests[0].url).toBe('/api/vdb/v1/vuln/CVE-2024-3094/fixes')
        expect(sortedParams(requests[0])).toEqual({})
    })

    it('fetches the advisories for a vuln', async () => {
        const api = useVdbApi()

        await api.getAdvisories('CVE-2024-3094')

        expect(requests).toHaveLength(1)
        expect(requests[0].method).toBe('get')
        expect(requests[0].url).toBe('/api/vdb/v2/vuln/CVE-2024-3094/advisories')
        expect(sortedParams(requests[0])).toEqual({})
    })

    it('fetches the timeline with filter flags', async () => {
        const api = useVdbApi()

        await api.lookupTimeline('CVE-2024-3094', {
            include: 'kev,epss',
            exclude: 'scanner',
            dates: '2024-01-01,2024-06-30',
            scores_limit: '5',
        })

        expect(requests).toHaveLength(1)
        expect(requests[0].method).toBe('get')
        expect(requests[0].url).toBe('/api/vdb/v2/vuln/CVE-2024-3094/timeline')
        expect(sortedParams(requests[0])).toEqual({
            dates: '2024-01-01,2024-06-30',
            exclude: 'scanner',
            include: 'kev,epss',
            scores_limit: '5',
        })
    })

    it('fetches the timeline without filter params when none are given', async () => {
        const api = useVdbApi()

        await api.lookupTimeline('CVE-2024-3094')

        expect(requests).toHaveLength(1)
        expect(requests[0].url).toBe('/api/vdb/v2/vuln/CVE-2024-3094/timeline')
        expect(requests[0].params).toBeUndefined()
    })

    it('fetches snort rules for a vuln', async () => {
        const api = useVdbApi()

        await api.executeBackgroundCommand(command({ command: 'snort-rules', args: ['CVE-2024-3094'] }))

        expect(requests).toHaveLength(1)
        expect(requests[0].method).toBe('get')
        expect(requests[0].url).toBe('/api/vdb/v2/vuln/CVE-2024-3094/snort-rules')
        expect(sortedParams(requests[0])).toEqual({})
    })

    it('fetches yara rules for a vuln', async () => {
        const api = useVdbApi()

        await api.executeBackgroundCommand(command({ command: 'yara-rules', args: ['CVE-2024-3094'] }))

        expect(requests).toHaveLength(1)
        expect(requests[0].method).toBe('get')
        expect(requests[0].url).toBe('/api/vdb/v2/vuln/CVE-2024-3094/yara-rules')
        expect(sortedParams(requests[0])).toEqual({})
    })

    // ── package catalog ───────────────────────────────────────────────────

    it('enriches a package by PURL', async () => {
        const api = useVdbApi()

        await api.getPackageEnrichment({ purl: 'pkg:npm/%40scope/name@1.2.3' })

        expect(requests).toHaveLength(1)
        expect(requests[0].method).toBe('get')
        expect(requests[0].url).toBe('/api/vdb/v2/packages/enrichment')
        expect(sortedParams(requests[0])).toEqual({ purl: 'pkg:npm/%40scope/name@1.2.3' })
    })

    it('enriches a package by name, ecosystem and version with filter and pagination', async () => {
        const api = useVdbApi()

        await api.getPackageEnrichment({ name: 'lodash', ecosystem: 'npm', version: '4.17.11', q: '21', page: 2, perPage: 20 })

        expect(requests).toHaveLength(1)
        expect(requests[0].method).toBe('get')
        expect(requests[0].url).toBe('/api/vdb/v2/packages/enrichment')
        expect(sortedParams(requests[0])).toEqual({
            ecosystem: 'npm',
            name: 'lodash',
            page: '2',
            perPage: '20',
            q: '21',
            version: '4.17.11',
        })
    })

    it('lists the package catalog without params when none are given', async () => {
        const api = useVdbApi()

        await api.listPackages()

        expect(requests).toHaveLength(1)
        expect(requests[0].method).toBe('get')
        expect(requests[0].url).toBe('/api/vdb/v2/packages')
        expect(requests[0].params).toBeUndefined()
    })

    it('lists the package catalog with search, ecosystem and pagination', async () => {
        const api = useVdbApi()

        await api.listPackages({ q: 'log4j', ecosystem: 'maven', page: 3, perPage: 50 })

        expect(requests).toHaveLength(1)
        expect(requests[0].method).toBe('get')
        expect(requests[0].url).toBe('/api/vdb/v2/packages')
        expect(sortedParams(requests[0])).toEqual({ ecosystem: 'maven', page: '3', perPage: '50', q: 'log4j' })
    })

    it('fetches the package catalog stats', async () => {
        const api = useVdbApi()

        await api.getPackageStats()

        expect(requests).toHaveLength(1)
        expect(requests[0].method).toBe('get')
        expect(requests[0].url).toBe('/api/vdb/v2/packages/stats')
        expect(sortedParams(requests[0])).toEqual({})
    })

    it('lists org packages with search, ecosystem and pagination', async () => {
        const api = useVdbApi()

        await api.listOrgPackages({ q: 'log4j', ecosystem: 'npm', page: 2, perPage: 25 })

        expect(requests).toHaveLength(1)
        expect(requests[0].method).toBe('get')
        expect(requests[0].url).toBe('/api/vdb/v2/packages/org')
        expect(sortedParams(requests[0])).toEqual({ ecosystem: 'npm', page: '2', perPage: '25', q: 'log4j' })
    })

    it('fetches the org package stats', async () => {
        const api = useVdbApi()

        await api.getOrgPackageStats()

        expect(requests).toHaveLength(1)
        expect(requests[0].method).toBe('get')
        expect(requests[0].url).toBe('/api/vdb/v2/packages/org-stats')
        expect(sortedParams(requests[0])).toEqual({})
    })

    it('searches packages on the v1 search route', async () => {
        const api = useVdbApi()

        await api.searchPackages('lodash', { ecosystem: 'npm', limit: '10', offset: '20' })

        expect(requests).toHaveLength(1)
        expect(requests[0].method).toBe('get')
        expect(requests[0].url).toBe('/api/vdb/v1/packages/search')
        expect(sortedParams(requests[0])).toEqual({ ecosystem: 'npm', limit: '10', offset: '20', q: 'lodash' })
    })

    it('searches packages with only the query', async () => {
        const api = useVdbApi()

        await api.searchPackages('lodash')

        expect(requests).toHaveLength(1)
        expect(requests[0].url).toBe('/api/vdb/v1/packages/search')
        expect(sortedParams(requests[0])).toEqual({ q: 'lodash' })
    })

    // ── scorecards, malware, distributions, health ────────────────────────

    it('fetches the fix distributions', async () => {
        const api = useVdbApi()

        await api.getFixDistributions()

        expect(requests).toHaveLength(1)
        expect(requests[0].method).toBe('get')
        expect(requests[0].url).toBe('/api/vdb/v1/fix-distributions')
        expect(sortedParams(requests[0])).toEqual({})
    })

    it('fetches package malware intelligence by ecosystem and name', async () => {
        const api = useVdbApi()

        await api.getPackageMalware('@scope/ecosystem', 'pkg name')

        expect(requests).toHaveLength(1)
        expect(requests[0].method).toBe('get')
        expect(requests[0].url).toBe('/api/vdb/v2/malware/%40scope%2Fecosystem/pkg%20name')
        expect(sortedParams(requests[0])).toEqual({})
    })

    it('fetches health without an auth header when there is no token', async () => {
        useVdbAuthStore().jwt = null

        const api = useVdbApi()

        const result = await api.getHealth()

        expect(requests).toHaveLength(1)
        expect(requests[0].method).toBe('get')
        expect(requests[0].url).toBe('/api/vdb/health')
        expect(sortedParams(requests[0])).toEqual({})
        expect((requests[0].headers.Authorization ?? null)).toBeNull()
        expect(result.response.data).toEqual({ success: true })
    })

    it('still sends the auth header on authenticated routes', async () => {
        const api = useVdbApi()

        await api.getExploitSources()

        expect(requests).toHaveLength(1)
        expect(requests[0].headers.Authorization).toBe(`Bearer ${TEST_TOKEN}`)
    })

    // ── dispatchCommand usage errors, driven through the exported executors ─

    it('answers an unregistered command with an error and sends nothing', async () => {
        const api = useVdbApi()
        const retired: string = 'cloud-locators'

        const result = await api.executeBackgroundCommand(command({
            command: retired as VdbCommand['command'],
            flags: { vendor: 'nginx' },
            raw: 'cloud-locators --vendor nginx',
        }))

        expect(requests).toHaveLength(0)
        expect(result.response.data.error).toBe('Unknown command: cloud-locators')
        expect(result.response.meta.status).toBe(0)
        expect(result.logs.map(log => log.type)).toContain('error')
    })

    it('dispatches a packages search with ecosystem, limit and offset flags', async () => {
        const api = useVdbApi()

        await api.executeBackgroundCommand(command({
            command: 'packages',
            args: ['lodash'],
            flags: { ecosystem: 'npm', limit: '10', offset: '20' },
        }))

        expect(requests).toHaveLength(1)
        expect(lastRequest().method).toBe('get')
        expect(lastRequest().url).toBe('/api/vdb/v1/packages/search')
        expect(sortedParams(lastRequest())).toEqual({ ecosystem: 'npm', limit: '10', offset: '20', q: 'lodash' })
    })

    it('rejects a packages command without a query', async () => {
        const api = useVdbApi()

        const result = await api.executeBackgroundCommand(command({ command: 'packages' }))

        expect(requests).toHaveLength(0)
        expect(result.response.data.error).toBe('Usage: packages search <query>')
        expect(result.response.meta.status).toBe(0)
        expect(result.logs.map(log => log.type)).toContain('error')
    })

    it('rejects a scorecard search without a query', async () => {
        const api = useVdbApi()

        const result = await api.executeBackgroundCommand(command({ command: 'scorecard', subcommand: 'search' }))

        expect(requests).toHaveLength(0)
        expect(result.response.data.error).toBe('Usage: scorecard search <query>')
        expect(result.response.meta.status).toBe(0)
        expect(result.logs.map(log => log.type)).toContain('error')
    })

    it('rejects a scorecard command without any argument', async () => {
        const api = useVdbApi()

        const result = await api.executeBackgroundCommand(command({ command: 'scorecard' }))

        expect(requests).toHaveLength(0)
        expect(result.response.data.error).toBe('Usage: scorecard <vuln-id | repo-query>')
        expect(result.response.meta.status).toBe(0)
        expect(result.logs.map(log => log.type)).toContain('error')
    })

    it('rejects an unknown command', async () => {
        const api = useVdbApi()

        const result = await api.executeBackgroundCommand(command({ command: 'nonexistent-command' }))

        expect(requests).toHaveLength(0)
        expect(result.response.data.error).toBe('Unknown command: nonexistent-command')
        expect(result.response.meta.status).toBe(0)
        expect(result.logs.map(log => log.type)).toContain('error')
    })
})
