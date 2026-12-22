import axios from '@axios'
import { useVdbConsoleStore } from '@/stores/vdb-console'
import type { VdbApiResponse, VdbApiResponseMeta, VdbCommand, TerminalLogEntry } from '@/stores/vdb-console'
import { planVdbDispatch } from '@shared/vdb-dispatch'

// All VDB API calls go through our Worker proxy (no CORS issues)
const VDB_BASE = '/api/vdb'

interface CallResult {
    response: VdbApiResponse
    logs: TerminalLogEntry[]
}

type ApiRequestBody = Record<string, unknown>
type JsonObject = Record<string, unknown>

interface NativeSearchResult {
    cveId: string
    titles: Array<{ lang: string; value: string }>
}

// Module-scope in-flight cache. While a GET to (path,params) is pending,
// subsequent callers reuse the same Promise instead of firing a duplicate
// fetch. This means multiple components asking for the same vuln data
// (e.g. timeline + remediation-plan watchers in VulnOutput.vue, and a
// re-render of the same chip) share one network round-trip. Drops the
// "context canceled" log spam in vdb-api and reduces server load on
// rapid CVE switches. POSTs and other mutating verbs never dedupe.
const inflightGets = new Map<string, Promise<CallResult>>()

function dedupKey(path: string, params?: Record<string, string>): string {
    if (!params) return path
    const sorted = Object.keys(params).sort().map(k => `${k}=${params[k]}`).join('&')

    return sorted ? `${path}?${sorted}` : path
}

export function useVdbApi() {
    const store = useVdbConsoleStore()

    function makeLog(type: TerminalLogEntry['type'], message: string, details?: Record<string, unknown>): TerminalLogEntry {
        return { timestamp: Date.now(), type, message, details }
    }

    function packageDisplayName(packageRecord: JsonObject, fallback: string): string {
        const product = stringField(packageRecord, ['product'])
        const packageName = stringField(packageRecord, ['packageName'])
        const vendor = stringField(packageRecord, ['vendor'])

        if (product && vendor && !product.toLowerCase().includes(vendor.toLowerCase())) {
            return `${vendor} ${product}`
        }

        return product || packageName || fallback
    }

    function nativeSearchResultsFromPackages(query: string, data: JsonObject): NativeSearchResult[] {
        const packagesValue = data.packages
        if (!Array.isArray(packagesValue)) return []

        const results = new Map<string, NativeSearchResult>()

        for (const packageValue of packagesValue) {
            if (!isJsonObject(packageValue)) continue

            const displayName = packageDisplayName(packageValue, query)
            const vulnerabilities = packageValue.vulnerabilities
            if (Array.isArray(vulnerabilities)) {
                for (const vulnerability of vulnerabilities) {
                    if (!isJsonObject(vulnerability)) continue

                    const cveId = stringField(vulnerability, ['cveId', 'id', 'identifier'])
                    if (!cveId) continue

                    const source = stringField(vulnerability, ['source'])

                    const title = source
                        ? `${displayName} vulnerability reported by ${source}`
                        : `${displayName} vulnerability`

                    results.set(cveId, { cveId, titles: [{ lang: 'en', value: title }] })
                }
            }

            const versions = packageValue.versions
            if (Array.isArray(versions)) {
                for (const version of versions) {
                    if (!isJsonObject(version)) continue

                    for (const cveId of stringListField(version, ['cveIds'])) {
                        if (results.has(cveId)) continue

                        results.set(cveId, {
                            cveId,
                            titles: [{ lang: 'en', value: `${displayName} affected package match` }],
                        })
                    }
                }
            }
        }

        return [...results.values()].slice(0, 10)
    }

    function nativeSearchResultsFromVulnSearch(data: JsonObject): NativeSearchResult[] {
        const dataValue = data.data
        if (!Array.isArray(dataValue)) return []

        const results: NativeSearchResult[] = []
        for (const resultValue of dataValue) {
            if (!isJsonObject(resultValue)) continue

            const cveId = stringField(resultValue, ['cveId', 'id', 'identifier'])
            if (!cveId) continue

            const titles: Array<{ lang: string; value: string }> = []
            const titlesValue = resultValue.titles
            if (Array.isArray(titlesValue)) {
                for (const titleValue of titlesValue) {
                    if (!isJsonObject(titleValue)) continue

                    const value = stringField(titleValue, ['value', 'title'])
                    if (!value) continue

                    titles.push({
                        lang: stringField(titleValue, ['lang', 'language']) || 'en',
                        value,
                    })
                }
            }

            const title = stringField(resultValue, ['title'])
            if (title && titles.every(candidate => candidate.value !== title)) {
                titles.unshift({ lang: 'en', value: title })
            }

            results.push({
                cveId,
                titles: titles.length > 0 ? titles : [{ lang: 'en', value: cveId }],
            })
        }

        return results.slice(0, 10)
    }

    function buildVulnSearchData(query: string, vulnSearchData: JsonObject): JsonObject {
        const results = nativeSearchResultsFromVulnSearch(vulnSearchData)

        return {
            ...vulnSearchData,
            query,
            resolvedMode: 'vuln-search',
            resolvedNames: results.map(result => result.cveId),
            total: numberField(vulnSearchData, ['total']) ?? results.length,
            limit: numberField(vulnSearchData, ['limit']) ?? 10,
            offset: numberField(vulnSearchData, ['offset']) ?? 0,
            results,
        }
    }

    function buildNativeSearchData(query: string, packageSearchData: JsonObject): JsonObject {
        const results = nativeSearchResultsFromPackages(query, packageSearchData)
        const total = numberField(packageSearchData, ['total']) ?? results.length

        return {
            query,
            resolvedMode: 'package-search',
            resolvedNames: [],
            total: results.length,
            limit: 10,
            offset: 0,
            results,
            packageMatchTotal: total,
        }
    }

    function browserSearchLang(): string {
        if (typeof navigator === 'undefined') return 'en'

        return navigator.language || 'en'
    }

    async function callApi(method: string, path: string, params?: Record<string, string>, requiresAuth = true, isRetry = false, body?: ApiRequestBody): Promise<CallResult> {
        // In-flight dedup: only GET, only first attempt (the 401 retry path
        // re-enters with isRetry=true and bypasses the cache so a stale
        // token doesn't sticky-pin a rejected promise).
        const isGet = method.toUpperCase() === 'GET'
        if (isGet && !isRetry) {
            const key = dedupKey(path, params)
            const pending = inflightGets.get(key)
            if (pending) return pending

            const p = runCallApi(method, path, params, requiresAuth, isRetry, body)
                .finally(() => { inflightGets.delete(key) })

            inflightGets.set(key, p)

            return p
        }

        return runCallApi(method, path, params, requiresAuth, isRetry, body)
    }

    async function runCallApi(method: string, path: string, params?: Record<string, string>, requiresAuth = true, isRetry = false, body?: ApiRequestBody): Promise<CallResult> {
        const logs: TerminalLogEntry[] = []
        const url = `${VDB_BASE}${path}`

        const fullUrl = params
            ? `${url}?${new URLSearchParams(params).toString()}`
            : url

        // Block authenticated calls when no token is available
        if (requiresAuth && !store.token) {
            logs.push(makeLog('error', 'Sign in to query the Vulnesis VDB. A free account is enough.'))
            
            return {
                response: {
                    data: { error: 'Create a free account, or sign in, to search the Vulnesis VDB.' },
                    meta: { endpoint: path, method, status: 0, timing: { start: 0, end: 0, duration: 0 }, headers: {}, cached: false },
                },
                logs,
            }
        }

        // Auth log
        if (store.token) {
            try {
                const payload = JSON.parse(atob(store.token.split('.')[1]))

                logs.push(makeLog('auth', `Bearer JWT kid=${payload.kid || 'n/a'} exp=${new Date((payload.exp || 0) * 1000).toISOString()} sub=${payload.sub || 'n/a'}`))
            }
            catch {
                logs.push(makeLog('auth', 'Bearer JWT (could not decode payload)'))
            }
        }

        // Request log
        logs.push(makeLog('request', `${method} ${fullUrl}`))

        const start = performance.now()
        try {
            const resp = await axios({
                method: method.toLowerCase(),
                url,
                params,
                headers: store.token
                    ? { 'Authorization': `Bearer ${store.token}` }
                    : undefined,
                data: body,
                validateStatus: () => true, // Don't throw on non-2xx
            })

            // ── 401 (and 2xx soft-expired) auto-retry: refresh token and replay ──
            //
            // The VDB API returns 401 for missing/malformed tokens, but for
            // expired JWTs some endpoints return 200 with `{success:false,
            // error:"Token has expired…"}`. Treat both as auth failures and
            // refresh the token once before replaying.

            const looksLikeExpiredBody = requiresAuth
                && !isRetry
                && resp.status >= 200 && resp.status < 300
                && resp.data
                && typeof resp.data === 'object'
                && resp.data.success === false
                && typeof resp.data.error === 'string'
                && /token .*expired|expired.*token|invalid claims/i.test(resp.data.error)

            if ((resp.status === 401 && requiresAuth && !isRetry) || looksLikeExpiredBody) {
                logs.push(makeLog('auth', 'Token expired, re-authenticating...'))

                const refreshed = await store.fetchToken()
                if (refreshed && store.token) {
                    return callApi(method, path, params, requiresAuth, true, body)
                }
            }

            const end = performance.now()
            const duration = Math.round(end - start)

            // Response headers we care about
            const cacheHeader = resp.headers['x-cache'] || resp.headers['cf-cache-status'] || ''
            const contentType = String(resp.headers['content-type'] || '')
            const contentLength = String(resp.headers['content-length'] || '')

            logs.push(makeLog('response', `${resp.status} ${resp.statusText} (${duration}ms)`, {
                'Content-Type': contentType,
                'Content-Length': contentLength,
                'Cache': cacheHeader,
            }))

            const meta: VdbApiResponseMeta = {
                endpoint: path,
                method,
                status: resp.status,
                timing: { start, end, duration },
                headers: {
                    'content-type': contentType,
                    'content-length': contentLength,
                    'x-cache': cacheHeader,
                },
                cached: cacheHeader.toUpperCase() === 'HIT',
            }

            const data = typeof resp.data === 'object' ? resp.data : { raw: resp.data }

            return { response: { data, meta }, logs }
        }
        catch (e) {
            const end = performance.now()
            const duration = Math.round(end - start)
            const errorMsg = e instanceof Error ? e.message : String(e)

            logs.push(makeLog('error', `Request failed after ${duration}ms: ${errorMsg}`))

            return {
                response: {
                    data: { error: errorMsg },
                    meta: {
                        endpoint: path,
                        method,
                        status: 0,
                        timing: { start, end, duration },
                        headers: {},
                        cached: false,
                    },
                },
                logs,
            }
        }
    }

    // ── Command Dispatchers ────────────────────────────────────────────────

    function isJsonObject(value: unknown): value is JsonObject {
        return typeof value === 'object' && value !== null && !Array.isArray(value)
    }

    function fieldValue(source: JsonObject | null, keys: string[]): unknown {
        if (!source) return undefined

        for (const key of keys) {
            const value = source[key]
            if (value !== undefined && value !== null && value !== '') return value
        }

        return undefined
    }

    function stringField(source: JsonObject | null, keys: string[]): string | undefined {
        const value = fieldValue(source, keys)

        return typeof value === 'string' ? value : undefined
    }

    function numberField(source: JsonObject | null, keys: string[]): number | undefined {
        const value = fieldValue(source, keys)

        return typeof value === 'number' ? value : undefined
    }

    function booleanField(source: JsonObject | null, keys: string[]): boolean | undefined {
        const value = fieldValue(source, keys)

        return typeof value === 'boolean' ? value : undefined
    }

    function stringListField(source: JsonObject | null, keys: string[]): string[] {
        const value = fieldValue(source, keys)
        if (!Array.isArray(value)) return []

        return value.filter((item): item is string => typeof item === 'string')
    }

    function buildEagerVulnPreviewData(identifier: string, rawData: JsonObject): JsonObject {
        const cliData = isJsonObject(rawData.data) ? rawData.data : rawData
        const envelope = isJsonObject(cliData.envelope) ? cliData.envelope : null
        const vulnsValue = cliData.vulns
        const firstVuln = Array.isArray(vulnsValue) && isJsonObject(vulnsValue[0]) ? vulnsValue[0] : null

        const cveId = stringField(firstVuln, ['CveID', 'cveID', 'cveId', 'id'])
            || stringField(envelope, ['CveID', 'cveID', 'cveId', 'id'])
            || stringField(cliData, ['identifier'])
            || identifier

        const title = stringField(firstVuln, ['Title', 'title'])
            || stringField(envelope, ['Title', 'title'])
            || `Loading full vulnerability detail for ${cveId}`

        const state = stringField(firstVuln, ['State', 'state'])
            || stringField(envelope, ['State', 'state'])

        const source = stringField(firstVuln, ['Source', 'source', 'sourceIdentifier'])
        const published = fieldValue(firstVuln, ['Published', 'published', 'datePublished'])
        const cvssScore = numberField(firstVuln, ['CvssScore', 'cvssScore', 'baseScore'])
        const cvssSeverity = stringField(firstVuln, ['CvssSeverity', 'cvssSeverity', 'severity'])
        const cvssVector = stringField(firstVuln, ['CvssVector', 'cvssVector', 'vectorString'])
        const epssScore = numberField(firstVuln, ['EpssScore', 'epssScore'])
        const epssPercentile = numberField(firstVuln, ['EpssPercentile', 'epssPercentile'])

        const preview: JsonObject = {
            id: cveId,
            cveId,
            vulnId: cveId,
            title,
            description: title,
            state,
            source,
            datePublished: published,
            aliases: stringListField(firstVuln, ['Aliases', 'aliases']),
            cwes: stringListField(firstVuln, ['Cwes', 'cwes']),
            cisaKev: booleanField(firstVuln, ['IsKev', 'isKev', 'kev']) || false,
            isMalware: booleanField(firstVuln, ['IsMalware', 'isMalware']) || false,
            preview: true,
            previewMessage: 'Loading full VDB detail...',
        }

        if (cvssScore !== undefined && cvssScore > 0) {
            preview.cvss = [{
                baseScore: cvssScore,
                baseSeverity: cvssSeverity,
                vectorString: cvssVector,
                version: 'CVSS',
            }]
        }

        if (epssScore !== undefined && epssScore > 0) {
            preview.epss = {
                score: epssScore,
                percentile: epssPercentile,
            }
        }

        return preview
    }

    async function lookupVuln(id: string): Promise<CallResult> {
        return callApi('GET', `/v1/vuln/${encodeURIComponent(id)}`)
    }

    async function searchVulns(query: string): Promise<CallResult> {
        const vulnResult = await callApi('GET', '/v2/search/vulns', { q: query, limit: '10', lang: browserSearchLang() })
        const vulnSearchData = buildVulnSearchData(query, vulnResult.response.data)
        const vulnResults = nativeSearchResultsFromVulnSearch(vulnResult.response.data)
        if (vulnResults.length > 0) {
            return {
                logs: vulnResult.logs,
                response: {
                    data: vulnSearchData,
                    meta: vulnResult.response.meta,
                },
            }
        }

        const packageResult = await callApi('GET', '/v2/packages/search', { q: query, limit: '10' })
        const nativeSearchData = buildNativeSearchData(query, packageResult.response.data)

        return {
            logs: [...vulnResult.logs, ...packageResult.logs],
            response: {
                data: nativeSearchData,
                meta: packageResult.response.meta,
            },
        }
    }

    async function lookupVulnPreview(id: string): Promise<CallResult> {
        const result = await callApi('POST', '/v2/cli.vuln', undefined, true, false, {
            payload: { identifier: id },
        })

        return {
            logs: result.logs,
            response: {
                data: buildEagerVulnPreviewData(id, result.response.data),
                meta: {
                    ...result.response.meta,
                    endpoint: '/v2/cli.vuln',
                },
            },
        }
    }

    async function lookupProduct(name: string, version?: string, ecosystem?: string): Promise<CallResult> {
        if (version && ecosystem) {
            return callApi('GET', `/v1/${encodeURIComponent(name)}/${encodeURIComponent(version)}/${encodeURIComponent(ecosystem)}`)
        }
        if (version) {
            return callApi('GET', `/v1/${encodeURIComponent(name)}/${encodeURIComponent(version)}`)
        }
        
        return callApi('GET', `/v1/${encodeURIComponent(name)}/versions`)
    }

    async function lookupExploits(id: string): Promise<CallResult> {
        return callApi('GET', `/v1/exploits/${encodeURIComponent(id)}`)
    }

    async function searchExploits(params: Record<string, string>): Promise<CallResult> {
        return callApi('GET', '/v1/exploits', params)
    }

    async function getExploitSources(): Promise<CallResult> {
        return callApi('GET', '/v1/exploit-sources')
    }

    async function getExploitTypes(): Promise<CallResult> {
        return callApi('GET', '/v1/exploit-types')
    }

    async function lookupPurl(purl: string): Promise<CallResult> {
        // vdb-api has no /v1/package route; the enrichment route takes the PURL
        // whole and derives name, ecosystem and version server-side.
        return callApi('GET', '/v2/packages/enrichment', { purl })
    }

    async function lookupGcve(start?: string, end?: string): Promise<CallResult> {
        const params: Record<string, string> = {}
        if (start) params.start = start
        if (end) params.end = end
        
        return callApi('GET', '/v1/gcve', params)
    }

    async function lookupGcveIssuances(year: string, month: string, limit?: string, offset?: string): Promise<CallResult> {
        const params: Record<string, string> = {}
        if (limit) params.limit = limit
        if (offset) params.offset = offset
        
        return callApi('GET', `/v1/gcve/${encodeURIComponent(year)}/${encodeURIComponent(month)}`, Object.keys(params).length ? params : undefined)
    }

    async function lookupFixes(id: string, params?: Record<string, string>): Promise<CallResult> {
        return callApi('GET', `/v2/vuln/${encodeURIComponent(id)}/remediation-plan`, params)
    }

    // Safe Harbour: package version listing with per-version vuln intel.
    // The API returns versions[] (each with `safeHarbour` block) and a
    // package-level `safeHarbour` summary including the canonical
    // recommendation. The frontend renders the response verbatim.
    async function getPackageVersions(packageName: string, opts: { withVulnIntel?: boolean; currentVersion?: string; ecosystem?: string } = {}): Promise<CallResult> {
        const params: Record<string, string> = {}
        if (opts.withVulnIntel) params.withVulnIntel = '1'
        if (opts.currentVersion) params.currentVersion = opts.currentVersion
        if (opts.ecosystem) params.ecosystem = opts.ecosystem

        return callApi('GET', `/v1/${encodeURIComponent(packageName)}/versions`, Object.keys(params).length ? params : undefined)
    }

    // Safe-Harbour enrichment for a single dependency, by name(+ecosystem,
    // +version) or PURL. The per-version list is filterable (`q`) and paginated
    // (`page`/`perPage`); the package-level recommendation, OSSF scorecard and
    // EOL status are always returned (computed across the full version history).
    async function getPackageEnrichment(opts: { purl?: string; name?: string; ecosystem?: string; version?: string; q?: string; page?: number; perPage?: number } = {}): Promise<CallResult> {
        const params: Record<string, string> = {}
        if (opts.purl) params.purl = opts.purl
        if (opts.name) params.name = opts.name
        if (opts.ecosystem) params.ecosystem = opts.ecosystem
        if (opts.version) params.version = opts.version
        if (opts.q) params.q = opts.q
        if (opts.page) params.page = String(opts.page)
        if (opts.perPage) params.perPage = String(opts.perPage)

        return callApi('GET', '/v2/packages/enrichment', Object.keys(params).length ? params : undefined)
    }

    // Packages catalog list: recent (no q) or trigram search (q>=3),
    // paginated 50/page with a total count, each row enriched + inOrg flagged.
    async function listPackages(opts: { q?: string; ecosystem?: string; page?: number; perPage?: number } = {}): Promise<CallResult> {
        const params: Record<string, string> = {}
        if (opts.q) params.q = opts.q
        if (opts.ecosystem) params.ecosystem = opts.ecosystem
        if (opts.page) params.page = String(opts.page)
        if (opts.perPage) params.perPage = String(opts.perPage)

        return callApi('GET', '/v2/packages', Object.keys(params).length ? params : undefined)
    }

    // Precomputed catalog metrics ribbon + 12-month weekly publish histogram.
    async function getPackageStats(): Promise<CallResult> {
        return callApi('GET', '/v2/packages/stats')
    }

    // Organisation-scoped (live) package inventory list + stats for the
    // logged-in org. Same response shapes as the catalog variants above.
    async function listOrgPackages(opts: { q?: string; ecosystem?: string; page?: number; perPage?: number } = {}): Promise<CallResult> {
        const params: Record<string, string> = {}
        if (opts.q) params.q = opts.q
        if (opts.ecosystem) params.ecosystem = opts.ecosystem
        if (opts.page) params.page = String(opts.page)
        if (opts.perPage) params.perPage = String(opts.perPage)

        return callApi('GET', '/v2/packages/org', Object.keys(params).length ? params : undefined)
    }

    async function getOrgPackageStats(): Promise<CallResult> {
        return callApi('GET', '/v2/packages/org-stats')
    }

    async function postSafeHarbourBatch(packages: Array<{ name: string; ecosystem: string; currentVersion?: string }>): Promise<CallResult> {
        return callApi('POST', '/v1/packages/safe-harbour-batch', undefined, true, false, { packages })
    }

    async function getV1Fixes(id: string): Promise<CallResult> {
        return callApi('GET', `/v1/vuln/${encodeURIComponent(id)}/fixes`)
    }

    async function getAdvisories(id: string): Promise<CallResult> {
        return callApi('GET', `/v2/vuln/${encodeURIComponent(id)}/advisories`)
    }

    async function lookupTimeline(id: string, params?: Record<string, string>): Promise<CallResult> {
        return callApi('GET', `/v2/vuln/${encodeURIComponent(id)}/timeline`, params)
    }

    async function lookupSnortRules(id: string): Promise<CallResult> {
        return callApi('GET', `/v2/vuln/${encodeURIComponent(id)}/snort-rules`)
    }

    async function lookupYaraRules(id: string): Promise<CallResult> {
        return callApi('GET', `/v2/vuln/${encodeURIComponent(id)}/yara-rules`)
    }

    async function getFixDistributions(): Promise<CallResult> {
        return callApi('GET', '/v1/fix-distributions')
    }

    async function searchPackages(query: string, params?: Record<string, string>): Promise<CallResult> {
        const searchParams: Record<string, string> = { q: query, ...params }

        return callApi('GET', '/v1/packages/search', searchParams)
    }

    async function lookupScorecard(id: string): Promise<CallResult> {
        return callApi('GET', `/v2/vuln/${encodeURIComponent(id)}/scorecard`)
    }

    async function searchScorecards(query: string): Promise<CallResult> {
        return callApi('GET', '/v2/scorecard/search', { q: query })
    }

    // Malware + threat-actor intelligence for one package, keyed exactly by
    // (ecosystem, name). threatActors / iocs / impersonationTrap are Pro-gated;
    // Community callers get the counts.
    async function getPackageMalware(ecosystem: string, packageName: string): Promise<CallResult> {
        return callApi('GET', `/v2/malware/${encodeURIComponent(ecosystem)}/${encodeURIComponent(packageName)}`)
    }

    async function getHealth(): Promise<CallResult> {
        return callApi('GET', '/health', undefined, false)
    }

    // ── Command Dispatcher (shared by executeCommand and executeBackgroundCommand) ─

    function usageError(error: string, message: string): CallResult {
        return {
            response: {
                data: { error },
                meta: { endpoint: '', method: '', status: 0, timing: { start: 0, end: 0, duration: 0 }, headers: {}, cached: false },
            },
            logs: [makeLog('error', message)],
        }
    }

    // Which endpoint a command calls is decided by planVdbDispatch
    // (src/shared/vdb-dispatch.ts), where it is tested against VDB_COMMANDS.
    async function dispatchCommand(command: VdbCommand): Promise<CallResult> {
        const plan = planVdbDispatch(command)
        switch (plan.kind) {
        case 'search':
            return searchVulns(plan.query)
        case 'request':
            return callApi(plan.method, plan.path, plan.params)
        case 'usage':
            return usageError(plan.error, plan.message)
        case 'unknown':
            return usageError(plan.error, plan.error)
        }
    }

    // ── Primary Command Executor (user-initiated, replaces console state) ──────

    function startEagerVulnPreview(command: VdbCommand): void {
        const vulnId = command.args[0]
        if (command.command !== 'vuln' || !vulnId) return

        const nonce = store.currentBgNonce()

        lookupVulnPreview(vulnId).then(result => {
            const status = result.response.meta.status
            if (status >= 200 && status < 400) {
                store.setEagerVulnPreview(command, result.response, nonce)
            }
        }).catch(() => {
            // Preview data is best-effort; the primary vuln query owns errors and logs.
        })
    }

    async function executeCommand(command: VdbCommand): Promise<void> {
        store.isExecuting = true
        store.clearLogs()
        store.clearBackgroundPending()
        store.currentCommand = command
        store.currentResponse = null
        store.hasSubmitted = true
        store.activeTab = 'console'

        // Boot sequence logs
        const version = store.cliVersion || 'latest'
        const apiStatus = store.healthData ? 'healthy' : 'unknown'

        store.addLog('system', `$ brew tap vulnesis/tap`)
        store.addLog('system', `==> Tapping vulnesis/tap...`)
        store.addLog('system', `$ brew install vulnesis`)
        store.addLog('system', `==> Installing vulnesis from vulnesis/tap...`)
        store.addLog('system', `$ vulnesis update`)
        store.addLog('system', `Updating CLI to latest...`)
        store.addLog('system', `$ vulnesis version`)
        store.addLog('system', `vulnesis ${version} (api: ${apiStatus})`)
        store.addLog('system', `$ vulnesis auth login`)
        store.addLog('system', `==> Opening browser for SSO sign-in...`)
        store.addLog('system', `Signed in as ${store.token ? 'vdb-console-user' : 'anonymous (community)'}`)
        store.addLog('system', `$ vulnesis auth status`)
        store.addLog('system', `Token: ${store.token ? 'present' : 'community session'} · Expires: ${store.tokenExpiresAt ? new Date(store.tokenExpiresAt * 1000).toISOString() : 'n/a'}`)
        store.addLog('info', `~/projects/my-app (main) vulnesis ${version} [api: ${apiStatus}]`)
        store.addLog('info', `$ vulnesis vdb ${command.raw}`)
        startEagerVulnPreview(command)

        let result: CallResult
        try {
            result = await dispatchCommand(command)
        }
        catch (e) {
            const errorMsg = e instanceof Error ? e.message : String(e)

            result = {
                response: {
                    data: { error: errorMsg },
                    meta: { endpoint: '', method: '', status: 0, timing: { start: 0, end: 0, duration: 0 }, headers: {}, cached: false },
                },
                logs: [makeLog('error', errorMsg)],
            }
        }

        result.logs.forEach(log => store.addLog(log.type, log.message, log.details))
        if (result.response.meta.timing.duration) {
            store.addLog('info', `\nreal    0m${(result.response.meta.timing.duration / 1000).toFixed(3)}s`)
        }

        store.clearEagerVulnPreview()
        store.currentResponse = result.response
        store.updateJsonResponse(command.command, result.response)

        const success = result.response.meta.status >= 200 && result.response.meta.status < 400

        store.addHistoryItem(command, result.response, store.terminalLogs, success)
        store.isExecuting = false

        // Let the terminal kernel own files + command history for this run too,
        // so a search-bar lookup writes <command>.json and is recallable at the
        // prompt, not just commands typed into the terminal. Lazy import avoids
        // eager coupling / import cycles. Best-effort: never block the main path.
        void import('@/stores/vdb-kernel')
            .then(({ useVdbKernelStore }) => useVdbKernelStore().recordExecution(command, result.response))
            .catch(() => { /* kernel persistence is best-effort */ })

        if (success) {
            store.activeTab = 'output'
        }

        // After a successful vuln lookup, auto-fetch companion data in the background.
        // Results are held in backgroundPending and only flushed into terminal+JSON
        // when the user selects that sub-tab in the JSON viewer.
        // After a successful fixes lookup, auto-fetch snort rules in the background
        if (success && command.command === 'fixes' && command.args[0]) {
            const fixVulnId = command.args[0]
            const fixNonce = store.currentBgNonce()

            store.startBackgroundFetch('snort-rules')
            store.addLog('info', `$ vulnesis vdb traffic-filter ${fixVulnId}`)

            const snortCmd: VdbCommand = { command: 'snort-rules', args: [fixVulnId], flags: {}, raw: `traffic-filter ${fixVulnId}` }

            dispatchCommand(snortCmd).then(r => {
                // Push logs to console immediately, store result with empty logs to prevent double-flush
                r.logs.forEach(log => store.addLog(log.type, log.message, log.details))
                store.setBackgroundResult('snort-rules', [], r.response, fixNonce)
            }).catch((e: unknown) => {
                const msg = e instanceof Error ? e.message : String(e)

                store.addLog('error', msg)
                store.setBackgroundResult('snort-rules', [], {
                    data: { error: msg },
                    meta: { endpoint: '', method: '', status: 0, timing: { start: 0, end: 0, duration: 0 }, headers: {}, cached: false },
                }, fixNonce)
            })
        }

        if (success && command.command === 'vuln' && command.args[0]) {
            const vulnId = command.args[0]
            const nonce = store.currentBgNonce()
            for (const bgCmd of ['fixes', 'exploits', 'timeline', 'snort-rules'] as const) {
                store.startBackgroundFetch(bgCmd)

                const cliAlias = bgCmd === 'snort-rules' ? 'traffic-filter' : bgCmd

                const bgCommand: VdbCommand = {
                    command: bgCmd,
                    args: [vulnId],
                    flags: {},
                    raw: `${cliAlias} ${vulnId}`,
                }

                // Log CLI simulation to console immediately for snort-rules
                if (bgCmd === 'snort-rules') {
                    store.addLog('info', `$ vulnesis vdb traffic-filter ${vulnId}`)
                }

                dispatchCommand(bgCommand).then(r => {
                    if (bgCmd === 'snort-rules') {
                        // Push logs to console immediately, store with empty logs to prevent double-flush
                        r.logs.forEach(log => store.addLog(log.type, log.message, log.details))
                        store.setBackgroundResult(bgCmd, [], r.response, nonce)
                    }
                    else {
                        store.setBackgroundResult(bgCmd, r.logs, r.response, nonce)
                    }
                }).catch((e: unknown) => {
                    const msg = e instanceof Error ? e.message : String(e)

                    store.setBackgroundResult(bgCmd, [makeLog('error', msg)], {
                        data: { error: msg },
                        meta: { endpoint: '', method: '', status: 0, timing: { start: 0, end: 0, duration: 0 }, headers: {}, cached: false },
                    }, nonce)
                })
            }
        }
    }

    // ── Background Command Executor (tab-triggered, appends to console) ────────
    //
    // Same dispatch logic but does NOT clear/replace the current console state.
    // Logs are appended to the existing terminal, and a separate history entry
    // is created so the call is visible in both the Console tab and History panel.

    async function executeBackgroundCommand(command: VdbCommand): Promise<CallResult> {
        const bgLogs: TerminalLogEntry[] = []

        bgLogs.push(makeLog('info', `$ vulnesis vdb ${command.raw}`))

        let result: CallResult
        try {
            result = await dispatchCommand(command)
        }
        catch (e) {
            const errorMsg = e instanceof Error ? e.message : String(e)

            result = {
                response: {
                    data: { error: errorMsg },
                    meta: { endpoint: '', method: '', status: 0, timing: { start: 0, end: 0, duration: 0 }, headers: {}, cached: false },
                },
                logs: [makeLog('error', errorMsg)],
            }
        }

        bgLogs.push(...result.logs)
        if (result.response.meta.timing.duration) {
            bgLogs.push(makeLog('info', `\nreal    0m${(result.response.meta.timing.duration / 1000).toFixed(3)}s`))
        }

        // Append to existing console without clearing
        bgLogs.forEach(log => store.addLog(log.type, log.message, log.details))

        // Update JSON responses tab
        store.updateJsonResponse(command.command, result.response)

        // Store as separate history entry
        const success = result.response.meta.status >= 200 && result.response.meta.status < 400

        store.addHistoryItem(command, result.response, bgLogs, success)

        return result
    }

    async function startCheckout(plan: string): Promise<{ checkoutUrl?: string; error?: string }> {
        const url = `${VDB_BASE}/v1/checkout`

        try {
            const resp = await axios.post(url, { plan }, {
                headers: store.token
                    ? { 'Authorization': `Bearer ${store.token}` }
                    : undefined,
                validateStatus: () => true,
            })

            if (resp.status === 401) {
                return { error: 'auth_required' }
            }

            if (resp.data?.checkout_url) {
                return { checkoutUrl: resp.data.checkout_url }
            }

            return { error: resp.data?.error || 'Checkout unavailable' }
        }
        catch (e) {
            return { error: e instanceof Error ? e.message : String(e) }
        }
    }

    return {
        executeCommand,
        executeBackgroundCommand,
        startCheckout,
        searchVulns,
        lookupVuln,
        lookupProduct,
        lookupExploits,
        searchExploits,
        getExploitSources,
        getExploitTypes,
        lookupPurl,
        lookupGcve,
        lookupGcveIssuances,
        lookupFixes,
        getV1Fixes,
        getAdvisories,
        getPackageVersions,
        getPackageEnrichment,
        listPackages,
        getPackageStats,
        listOrgPackages,
        getOrgPackageStats,
        postSafeHarbourBatch,
        searchPackages,
        searchScorecards,
        lookupScorecard,
        getPackageMalware,
        getFixDistributions,
        lookupTimeline,
        getHealth,
    }
}
