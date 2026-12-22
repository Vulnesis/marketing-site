// useKevWatch: typed fetch helpers for the KEV Watch Hub pages.
// All endpoints are PUBLIC (browsable without a session), so a 401 is treated
// as "no data" rather than triggering logout.
//
// Backend contract: vdb-site/api/internal/handler/kev*.go

import { useVdbAuthStore } from '@/stores/vdb-auth'
import type { FetchResult } from '@/composables/useScannerResults'
import type { PaginationMeta } from '@/composables/useMalware'
import { isJsonObject, parsePlanMarkers } from '@/composables/usePlanMarkers'
import type { JsonValue } from '@/composables/usePlanMarkers'
import { fetchWarming } from '@/lib/utils/fetch-warming'

const API_BASE = '/api/site/v1'

// Source precedence, mirroring the backend's kevPrec: CISA > ENISA > Vulnesis >
// VulnCheck. The catalog returns one row per CVE carrying the highest-precedence
// record, and marks it authoritative when that primary is not CISA. CISA is the
// baseline the other lists are compared against, so it never earns the badge.
const SOURCE_LABELS: Record<string, string> = {
    cisa: 'CISA KEV',
    enisa: 'ENISA',
    vulnetix: 'Vulnesis',
    vulncheck: 'VulnCheck',
}

const SOURCE_COLORS: Record<string, string> = {
    cisa: 'error',
    enisa: 'info',
    vulnetix: 'secondary',
    vulncheck: 'warning',
}

export function kevSourceLabel(source: string): string {
    return SOURCE_LABELS[source?.toLowerCase()] ?? source
}

export function kevSourceColor(source: string): string {
    return SOURCE_COLORS[source?.toLowerCase()] ?? 'primary'
}

// Mirrors the backend's kevRansomware. Both CISA values, "Known" and "Unknown"
//, contain the substring "no", which is what the old substring test tripped
// over; only an explicit negative list gets this right.
const NOT_RANSOMWARE = new Set(['no', 'none', 'unknown', 'no known', 'n/a', 'false', '0'])

export function isKevRansomware(value: string | null | undefined): boolean {
    if (!value) return false

    return !NOT_RANSOMWARE.has(value.trim().toLowerCase())
}

export interface KevStats {
    totalCisa: number
    totalEnisa: number
    totalVulnetix: number
    totalVulncheck: number
    totalUnique: number

    /**
     * Each CVE once, under the highest-precedence catalogue that lists it, so the four
     * add up to totalUnique. The totals above overlap (VulnCheck carries all of CISA).
     * Optional: an older API sends only the totals.
     */
    uniqueCisa?: number
    uniqueEnisa?: number
    uniqueVulnetix?: number
    uniqueVulncheck?: number
    ransomwareCount: number
    recentCount: number
}

export interface KevEntry {
    uuid: string
    cveID: string
    vendorProject: string
    product: string
    vulnerabilityName: string
    shortDescription?: string
    requiredAction?: string
    notes?: string
    dateAdded: number | null
    dueDate: number | null
    source: string
    knownRansomwareCampaignUse: string | null
    inVulnetixKev: boolean
    vulnetixReasons?: string[]
    findingCount?: number

    // Catalog + detail only. /kev/recent and /kev/org-overlap return neither, and
    // the blurred plan samples are hand-written literals, so these stay optional.
    sources?: string[]
    primarySource?: string
    authoritative?: boolean
    primary?: boolean
    canaries?: number
}

export interface KevTrendPoint {
    week: string
    cisa: number
    enisa: number
    vulnetix: number
    vulncheck: number
}

// Lag is signed days relative to CISA: negative means this catalogue published
// FIRST. Nulls mean "nothing comparable", a source with no CISA overlap has no
// lag, which is a different statement from "same day as CISA".
export interface KevSourceLag {
    comparable: number
    fastestDays: number | null
    slowestDays: number | null
    averageDays: number | null
    medianDays: number | null
    aheadCount: number
    sameDayCount: number
    behindCount: number

    /**
     * Whether the dates behind these numbers describe publication at all.
     * A catalogue imported in one batch carries the ingest timestamp, so timing
     * it against CISA measures when it was fetched, not when it was published.
     */
    reliable: boolean

    /** Share of this catalogue's entries landing on its single busiest day. */
    bulkShare: number | null
}

export interface KevSourceComparisonEntry {
    source: string
    sourceTotal: number
    shared: number
    unique: number

    /** Share of CISA's catalogue this source also carries. */
    pctOfCisa: number

    /** Share of this source's catalogue that CISA also carries. */
    pctOfSource: number
    lag: KevSourceLag
}

export interface KevSourceComparisonResponse {
    baseline: string
    cisaTotal: number
    sources: KevSourceComparisonEntry[]
}

// Validated categorical palette for the four KEV catalogues, in stack order.
//
// Not the semantic chip tones: those fail a colour-vision check as a set, amber
// sits outside the usable lightness band, the ENISA blue reads as gray, and
// Vulnesis/ENISA land at ΔE 11.7, which is below the threshold where a reader
// with normal colour vision can separate them.
//
// Order is load-bearing. Blue↔purple collapses entirely for some readers, so
// CISA→ENISA→Vulnesis→VulnCheck keeps that pair non-adjacent in the stack.
//
// Vulnesis is the brand teal, CISA reddish, ENISA bluish and VulnCheck purplish, by
// request. The teal replaced a green that was validated as a set (worst adjacent
// pair ΔE 31.3); the new set was not re-run through that check, and ENISA blue
// beside Vulnesis teal is the pair to look at first. A source is therefore never
// told apart by colour alone: every bar has a legend with the mark, the name and
// the count.
export const KEV_SOURCE_ORDER = ['cisa', 'enisa', 'vulnetix', 'vulncheck'] as const

export interface KevRecentResponse {
    byCisa: KevEntry[]
    byEnisa: KevEntry[]
    byVulnetix: KevEntry[]
}

export interface KevOrgOverlapResponse {
    entries: KevEntry[]
    pagination: PaginationMeta
    summary: {
        total: number
        cisa: number
        enisa: number
        vulnetix: number

        /** Optional: an older API does not match VulnCheck against findings. */
        vulncheck?: number

        /** Each CVE once, under its highest-precedence catalogue; adds up to total. */
        unique?: { cisa: number; enisa: number; vulnetix: number; vulncheck: number }
    }
}

export interface KevDetailResponse {
    cveID: string
    kev: KevEntry[]
    sources: string[]
    primarySource: string
    authoritative: boolean
    vulnetixKev: {
        cveID: string
        source: string
        reasons: string[]
        lastEvaluatedAt: number
        createdAt: number
        updatedAt: number
    } | null
    epss: { score: number | null; percentile: number | null } | null
}

export function useKevWatch() {
    const auth = useVdbAuthStore()

    async function call<T>(path: string, signal?: AbortSignal): Promise<FetchResult<T>> {
        try {
            const resp = await fetchWarming(`${API_BASE}${path}`, {
                headers: { ...auth.authHeaders() },
                signal,
            })

            // Public endpoints: never force logout. 401/404/405 means no data.
            if (resp.status === 401 || resp.status === 404 || resp.status === 405) {
                return { notImplemented: true }
            }
            const ct = resp.headers.get('content-type') ?? ''
            let body: JsonValue | null = null
            if (ct.includes('json')) {
                try { body = await resp.json() as JsonValue } catch { body = null }
            }
            const markers = parsePlanMarkers(body)

            if (!resp.ok) {
                const msg = isJsonObject(body) && typeof body.error === 'string'
                    ? body.error
                    : `HTTP ${resp.status}`

                return { error: msg, markers }
            }

            return { data: body as T, markers }
        } catch (e) {
            return { error: e instanceof Error ? e.message : 'Network error' }
        }
    }

    function fetchKevStats(signal?: AbortSignal) {
        return call<KevStats>('/kev/stats', signal)
    }

    function fetchKevCatalog(params: {
        source?: string
        q?: string
        reason?: string
        ransomware?: boolean
        page?: number
        perPage?: number
    } = {}, signal?: AbortSignal) {
        const qs = new URLSearchParams()
        if (params.source) qs.set('source', params.source)
        if (params.q) qs.set('q', params.q)
        if (params.reason) qs.set('reason', params.reason)
        if (params.ransomware != null) qs.set('ransomware', String(params.ransomware))
        if (params.page != null) qs.set('page', String(params.page))
        if (params.perPage != null) qs.set('perPage', String(params.perPage))
        const suffix = qs.toString() ? `?${qs.toString()}` : ''

        return call<{ entries: KevEntry[]; pagination: PaginationMeta }>(`/kev/catalog${suffix}`, signal)
    }

    function fetchKevRecent(days?: 7 | 30, signal?: AbortSignal) {
        return call<KevRecentResponse>(`/kev/recent?days=${days ?? 30}`, signal)
    }

    function fetchKevTrend(weeks?: number, signal?: AbortSignal) {
        return call<{ trend: KevTrendPoint[] }>(`/kev/trend?weeks=${weeks ?? 52}`, signal)
    }

    function fetchKevSourceComparison(signal?: AbortSignal) {
        return call<KevSourceComparisonResponse>('/kev/source-comparison', signal)
    }

    function fetchKevDetail(cveId: string) {
        return call<KevDetailResponse>(`/kev/detail?cveId=${encodeURIComponent(cveId)}`)
    }

    function fetchKevOrgOverlap(params: { page?: number; perPage?: number } = {}) {
        const qs = new URLSearchParams()

        if (params.page != null) qs.set('page', String(params.page))
        if (params.perPage != null) qs.set('perPage', String(params.perPage))
        const suffix = qs.toString() ? `?${qs.toString()}` : ''

        return call<KevOrgOverlapResponse>(`/kev/org-overlap${suffix}`)
    }

    return {
        fetchKevStats,
        fetchKevCatalog,
        fetchKevRecent,
        fetchKevTrend,
        fetchKevSourceComparison,
        fetchKevDetail,
        fetchKevOrgOverlap,
    }
}
