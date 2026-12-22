// Safe Harbour: thin client composable.
//
// The API (vdb-api/internal/handler/safe_harbour.go) owns every business
// rule: per-version vuln aggregation, malware/exploit/EPSS/CESS/KEV/threat
// exposure scoring, recommendation picker (incl. ?currentVersion), and the
// human-readable reason string. This composable is a pass-through: it
// calls the API, normalises pagination, and returns the response shape.

import { useVdbApi } from '@/composables/useVdbApi'

export type SafeHarbourMaturity = 'NONE' | 'POC' | 'WEAPONIZED' | 'ACTIVE' | 'WIDESPREAD'

export interface SafeHarbourVersion {
    vulnerabilityCount: number
    safeHarbourScore: number
    isMajorRelease: boolean
    maxSeverity: 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW' | null
    isMalware: boolean
    exploitCount: number
    maxExploitMaturity?: SafeHarbourMaturity | null
    maxCvssScore?: number | null
    maxEpssScore?: number | null
    maxCessScore?: number | null
    inKev: boolean
    maxThreatExposure?: number | null
    cveIds?: string[]
    daysSinceRelease?: number | null
}

export interface SafeHarbourVersionRow {
    version: string
    ecosystem?: string
    sources?: string[]
    safeHarbour?: SafeHarbourVersion
    publishedAt?: string | null
    daysSinceRelease?: number | null
}

export interface SafeHarbourRecommendation {
    version: string
    reason: string
}

export interface SafeHarbourSummary {
    recommendedVersions: string[]
    highestScore: number
    recommendation?: SafeHarbourRecommendation | null
}

export interface SafeHarbourResult {
    packageName: string
    total: number
    versions: SafeHarbourVersionRow[]
    safeHarbour?: SafeHarbourSummary | null
    withheld?: boolean
}

// The Identity tab summary, the Remediation tab picker and the Investigation tab all
// ask for the same package versions. Share one request per (package, ecosystem,
// currentVersion) for a short window so the later consumers, mounted when their tab
// is first opened, are free. Only successful lookups are kept; a failure is retried.
const VERSIONS_TTL_MS = 5 * 60 * 1000
const versionsCache = new Map<string, { at: number; pending: Promise<SafeHarbourResult | null> }>()

export const clearSafeHarbourVersionsCache = (): void => versionsCache.clear()

export function useSafeHarbour() {
    const api = useVdbApi()

    const fetchVersions = async (
        packageName: string,
        opts: { ecosystem?: string; currentVersion?: string },
    ): Promise<SafeHarbourResult | null> => {
        const result = await api.getPackageVersions(packageName, {
            withVulnIntel: true,
            currentVersion: opts.currentVersion,
            ecosystem: opts.ecosystem,
        })

        const body = result?.response?.data as any
        if (!body || body.error) return null

        return {
            packageName: String(body.packageName || packageName),
            total: Number(body.total || (Array.isArray(body.versions) ? body.versions.length : 0)),
            versions: Array.isArray(body.versions) ? body.versions as SafeHarbourVersionRow[] : [],
            safeHarbour: body.safeHarbour ?? null,
            // Below Pro vdb-api nulls the safeHarbour fields and says so in
            // `_entitlements`; a null there is withheld, not "no safe version".
            withheld: Array.isArray(body._entitlements?.gated) && body._entitlements.gated.length > 0,
        }
    }

    async function loadVersions(
        packageName: string,
        opts: { ecosystem?: string; currentVersion?: string } = {},
    ): Promise<SafeHarbourResult | null> {
        if (!packageName) return null

        const key = JSON.stringify([packageName, opts.ecosystem ?? ``, opts.currentVersion ?? ``])
        const hit = versionsCache.get(key)
        if (hit && Date.now() - hit.at < VERSIONS_TTL_MS) return hit.pending

        const pending = fetchVersions(packageName, opts).then(
            (r: SafeHarbourResult | null) => {
                if (!r) versionsCache.delete(key)

                return r
            },
            (e: Error) => {
                versionsCache.delete(key)
                throw e
            },
        )

        versionsCache.set(key, { at: Date.now(), pending })

        return pending
    }

    return { loadVersions }
}

// Pure rendering helpers: used by SafeHarbourPicker to colour-code chips
// without owning any decision logic.
export function classifyVersion(v: SafeHarbourVersion | undefined | null): 'safe' | 'malware' | 'mixed' | 'vulnerable' | 'unknown' {
    if (!v) return 'unknown'
    if (v.isMalware) return 'malware'
    if (v.vulnerabilityCount === 0 && v.exploitCount === 0) return 'safe'
    if (v.exploitCount > 0) return 'mixed'

    return 'vulnerable'
}
