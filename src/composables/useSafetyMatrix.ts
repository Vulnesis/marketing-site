// Shared Safe Harbour matrix logic, the single source of truth for fetching a
// package's safety matrix, version comparison, and the Latest/Safest/Stable/
// Rolling picks. Used by both the full VersionSafetyMatrix and the compact
// SafeHarbourMini so the two never drift.
import { reactive } from 'vue'
import {
    fetchSafetyMatrix,
    fetchSafetyMatrixBulk,
    type SafeHarbourPicks,
    type SafeHarbourRef,
    type SafeHarbourSummary,
    type SafetyMatrix,
    type SafetyMatrixVersion,
} from '@/composables/useVdbPublicApi'

export type SafeHarbourRole = 'latest' | 'safest' | 'stable' | 'rolling'
export type MatrixState = 'loading' | 'error' | 'none-tracked' | 'no-safe-harbour' | 'ok'

export const ROLE_META: Record<SafeHarbourRole, { icon: string, label: string }> = {
    latest: { icon: 'mdi-rocket-launch-outline', label: 'Latest' },
    safest: { icon: 'mdi-shield-lock-outline', label: 'Safest' },
    stable: { icon: 'mdi-pillar', label: 'Stable' },
    rolling: { icon: 'mdi-sync', label: 'Rolling' },
}

// ── version comparison (tolerant across npm / pypi / go) ─────────────────────
function num(s: string | undefined): number {
    const n = parseInt(s ?? '0', 10)

    return Number.isFinite(n) ? n : 0
}

export function parts(v: string): number[] {
    const base = String(v).trim().replace(/^v/i, '').split('+')[0].split('-')[0].split('.')

    return [num(base[0]), num(base[1]), num(base[2])]
}

export function cmpVer(a: string, b: string): number {
    const pa = parts(a)
    const pb = parts(b)
    for (let i = 0; i < 3; i++) {
        if (pa[i] !== pb[i]) return pa[i] - pb[i]
    }

    // A release outranks a pre-release of the same core version.
    const preA = a.includes('-')
    const preB = b.includes('-')
    if (preA !== preB) return preA ? -1 : 1

    return 0
}

export function distance(a: string, b: string): number {
    const pa = parts(a)
    const pb = parts(b)

    return Math.abs(pa[0] - pb[0]) * 1e6 + Math.abs(pa[1] - pb[1]) * 1e3 + Math.abs(pa[2] - pb[2])
}

export function fmtDate(ms: number | null | undefined): string {
    if (!ms) return ''
    try {
        return new Date(ms).toLocaleDateString('en-GB', { year: 'numeric', month: 'short', day: 'numeric' })
    }
    catch {
        return ''
    }
}

export interface Recommendations {
    latest?: string
    safest?: string
    stable?: string

    // Every non-malware version of the release day of the highest version (UTC; the most recent day when versions cannot be ordered), highest first.
    rolling?: string[]
    rollingDate?: string

    // The rolling member closest to the running version, the one a fix applies.
    rollingTarget?: string
}

// Orders two versions: positive when `a` ranks above `b`.
type Order = (a: string, b: string) => number

// Sort comparator for "closest to `selected`" by major, then minor, then patch
// distance, ties to the higher-ranked version.
function closer(selected: string, a: string, b: string, order: Order): number {
    const ps = parts(selected)
    const pa = parts(a)
    const pb = parts(b)
    for (let i = 0; i < 3; i++) {
        const d = Math.abs(pa[i] - ps[i]) - Math.abs(pb[i] - ps[i])
        if (d !== 0) return d
    }

    return order(b, a)
}

function utcDay(ms: number): string {
    return new Date(ms).toISOString().slice(0, 10)
}

// The non-malware versions published on the most recent UTC day, highest first.
// A pre-release counts, and so does a version with a known vulnerability:
// rolling is about what shipped last, not what is clean or stable. This is the
// fallback for a server that sends no picks, so it has no scheme to order by:
// it uses the most recent day. The server picks the release day of the highest
// version, as latest does.
function rollingOf(live: SafetyMatrixVersion[], order: Order): { rolling: string[], rollingDate?: string } {
    let newest = ''
    const byDay = new Map<string, string[]>()
    for (const v of live) {
        if (v.publishedAt == null) continue
        const day = utcDay(v.publishedAt)
        const list = byDay.get(day) ?? []
        if (!list.includes(v.version)) list.push(v.version)
        byDay.set(day, list)
        if (day > newest) newest = day
    }
    if (!newest) return { rolling: [] }

    return { rolling: [...(byDay.get(newest) ?? [])].sort((a, b) => order(b, a)), rollingDate: newest }
}

// computeRecommendations picks Latest/Safest/Stable from the clean (Safe Harbour)
// versions and Rolling from every version that is not malware. Stable and the rolling target are relative to `selected`
// and so recompute as it changes. The server decides stability and order (per-row
// isStable and rank, plus `picks`); only an older server without them falls back
// to the number-and-date heuristics below.
export function computeRecommendations(versions: SafetyMatrixVersion[], selected?: string, picks?: SafeHarbourPicks | null): Recommendations {
    const clean = versions.filter(v => v.isSafeHarbour)
    const live = versions.filter(v => !v.isMalware)
    const ranked = versions.some(v => v.rank != null || v.isStable != null)
    const out: Recommendations = {}

    if (!picks && !ranked) {
        const day = rollingOf(live, cmpVer)
        if (day.rolling.length > 0) {
            out.rolling = day.rolling
            out.rollingDate = day.rollingDate
            if (selected) out.rollingTarget = [...day.rolling].sort((a, b) => closer(selected, a, b, cmpVer))[0]
        }
        if (clean.length === 0) return out
        const dated = clean.filter(v => v.publishedAt != null)
        const byNumber = [...clean].sort((a, b) => cmpVer(b.version, a.version))

        out.latest = dated.length > 0
            ? dated.reduce((a, b) => ((b.publishedAt ?? 0) > (a.publishedAt ?? 0) ? b : a)).version
            : byNumber[0].version
        out.safest = byNumber[0].version

        if (selected) {
            out.stable = [...clean].sort((a, b) => {
                const d = distance(selected, a.version) - distance(selected, b.version)

                return d !== 0 ? d : cmpVer(b.version, a.version)
            })[0].version
        }

        return out
    }

    const rankByVersion = new Map(versions.map(v => [v.version, v.rank ?? -1]))
    const order: Order = (a, b) => {
        const ra = rankByVersion.get(a) ?? -1
        const rb = rankByVersion.get(b) ?? -1

        return ra >= 0 && rb >= 0 ? ra - rb : cmpVer(a, b)
    }
    const stableClean = clean.filter(v => v.isStable !== false)
    const highest = [...stableClean].sort((a, b) => order(b.version, a.version))[0]?.version

    out.latest = picks ? picks.latest : highest
    out.safest = picks ? picks.safest : highest

    if (selected && stableClean.length > 0) {
        out.stable = [...stableClean].sort((a, b) => closer(selected, a.version, b.version, order))[0].version
    }
    else {
        out.stable = picks?.stable
    }

    if (picks?.rolling?.length) {
        out.rolling = [...picks.rolling]
        out.rollingDate = picks.rollingDate
    }
    else if (!picks) {
        const day = rollingOf(live, order)
        if (day.rolling.length > 0) {
            out.rolling = day.rolling
            out.rollingDate = day.rollingDate
        }
    }
    if (out.rolling) {
        // The server knows the scheme, so its target wins over the numeric-core estimate.
        out.rollingTarget = picks?.rollingTarget
            ?? (selected ? [...out.rolling].sort((a, b) => closer(selected, a, b, order))[0] : out.rolling[0])
    }

    return out
}

export function rolesFor(version: string, recs: Recommendations): SafeHarbourRole[] {
    const roles: SafeHarbourRole[] = []
    if (recs.latest === version) roles.push('latest')
    if (recs.safest === version) roles.push('safest')
    if (recs.stable === version) roles.push('stable')
    if (recs.rolling?.includes(version)) roles.push('rolling')

    return roles
}

// roleReason is the human "why" shown in the badge popover.
export function roleReason(
    role: SafeHarbourRole,
    ctx: { version: string, publishedAt?: number | null, selected?: string, rollingDate?: string },
): string {
    switch (role) {
    case 'latest': {
        const when = ctx.publishedAt ? ` (published ${fmtDate(ctx.publishedAt)})` : ''

        return `The highest stable release, pre-releases skipped${when}.`
    }
    case 'safest':
        return 'The highest stable release with no known vulnerability, exploit or malware report.'
    case 'stable':
        return `The stable release closest to your ${ctx.selected || 'version'}, so the upgrade is as small as possible.`
    case 'rolling': {
        const day = ctx.rollingDate ? ` (${ctx.rollingDate})` : ''

        return `Published on the release day of the highest version${day}; pre-releases and versions with known vulnerabilities count, malware does not. As a fix strategy, the one closest to your version.`
    }
    default:
        return ''
    }
}

const REASON_TEXT: Record<string, string> = {
    'only-prerelease': 'Only pre-releases are published.',
    'no-running-version': 'Choose the version you run to see this.',
    'no-dates': 'No release dates are tracked for this package.',
    'no-candidates': 'No clean stable release qualifies.',
}

// pickReason words why the server left a pick out, '' when it gave no reason.
export function pickReason(picks: SafeHarbourPicks | null | undefined, role: SafeHarbourRole): string {
    const code = picks?.reasons?.[role]

    return code ? (REASON_TEXT[code] ?? '') : ''
}

export function matrixState(matrix: SafetyMatrix | null | undefined): MatrixState {
    if (!matrix) return 'error'
    if (!matrix.versions || matrix.versions.length === 0) return 'none-tracked'

    return matrix.versions.some(v => v.isSafeHarbour) ? 'ok' : 'no-safe-harbour'
}

// ── shared cached/lazy fetch (mirrors useSafeHarbourBatch dedupe pattern) ─────
export interface MatrixCacheEntry {
    loading: boolean
    matrix?: SafetyMatrix | null
    error?: boolean
}

const cache = reactive<Record<string, MatrixCacheEntry>>({})
const inflight = new Map<string, Promise<void>>()

function cacheKey(name: string, ecosystem: string, live: boolean): string {
    return `${(ecosystem || '').toLowerCase()}:${(name || '').toLowerCase()}:${live ? 1 : 0}`
}

export function useSafetyMatrix() {
    function get(name: string, ecosystem: string, live = true): MatrixCacheEntry {
        return cache[cacheKey(name, ecosystem, live)] ?? { loading: false }
    }

    // load fetches once per (name, ecosystem, live) and caches the result. Safe
    // to call from many rows: duplicates coalesce on the in-flight promise.
    async function load(name: string, ecosystem: string, opts: { version?: string, live?: boolean } = {}): Promise<void> {
        if (!name || !ecosystem) return
        const live = opts.live ?? true
        const k = cacheKey(name, ecosystem, live)
        const existing = cache[k]
        if (existing && (existing.loading || existing.matrix !== undefined || existing.error)) return
        const flying = inflight.get(k)
        if (flying) return flying

        cache[k] = { loading: true }

        const promise = fetchSafetyMatrix(name, ecosystem, { version: opts.version, live })
            .then(m => {
                cache[k] = { loading: false, matrix: m, error: m === null }
            })
            .catch(() => {
                cache[k] = { loading: false, error: true }
            })
            .finally(() => {
                inflight.delete(k)
            })

        inflight.set(k, promise)

        return promise
    }

    return { load, get, cache }
}

// ── bulk Safe Harbour for list pages ─────────────────────────────────────────
//
// A list row does not need the per-version matrix, only the verdict and the
// three picks. Fetching those per row meant one HTTP request per visible row
// (50 on the packages page), each one an independent multi-query package
// analysis in vdb-api. useSafeHarbourBulk asks for the whole page at once.
//
// The cache is keyed the same way as the single-package cache, so a page can
// prime rows in bulk and a detail view can still deepen one of them later
// without the two fighting.

export type BulkState = 'idle' | 'loading' | 'ready' | 'error'

const bulkCache = reactive<Record<string, SafeHarbourSummary>>({})
const bulkState = reactive<{ value: BulkState }>({ value: 'idle' })

function summaryKey(name: string, ecosystem: string): string {
    return `${(ecosystem || '').toLowerCase()}:${(name || '').toLowerCase()}`
}

export function useSafeHarbourBulk() {
    function summaryFor(name: string, ecosystem: string): SafeHarbourSummary | undefined {
        return bulkCache[summaryKey(name, ecosystem)]
    }

    // prime fetches every ref that isn't already cached. Refs missing a name or
    // an ecosystem are dropped: attribution needs both.
    async function prime(refs: SafeHarbourRef[]): Promise<void> {
        const wanted = refs.filter(r => r.name && r.ecosystem && !bulkCache[summaryKey(r.name, r.ecosystem)])
        if (wanted.length === 0) {
            if (bulkState.value === 'idle') bulkState.value = 'ready'

            return
        }

        bulkState.value = 'loading'

        const rows = await fetchSafetyMatrixBulk(wanted)
        if (rows === null) {
            bulkState.value = 'error'

            return
        }
        for (const row of rows) {
            bulkCache[summaryKey(row.name, row.ecosystem)] = row
        }
        bulkState.value = 'ready'
    }

    return { prime, summaryFor, state: bulkState }
}
