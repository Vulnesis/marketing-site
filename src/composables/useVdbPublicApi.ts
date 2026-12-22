// VDB API access for the Safe Harbour features (safety matrix + CVE→package).
//
// Safe Harbour is a Pro plan feature, so these endpoints are gated in vdb-api.
// Requests carry the signed-in visitor's own session token (the console store);
// there is no anonymous token. vdb-api answers at the token's plan: a Community
// account gets safety-matrix only for free-demo packages, without Pro fields.
// The frontend still gates display by the visitor's plan (see useEntitlement).
import axios from '@axios'
import { useVdbConsoleStore } from '@/stores/vdb-console'

const VDB_BASE = '/api/vdb'

// Attach the console store's bearer token (refreshing it when missing or
// expired) so vdb-api authorises the request at the visitor's plan.
async function authHeaders(): Promise<Record<string, string>> {
    const store = useVdbConsoleStore()
    if (!store.token || store.isExpired) {
        await store.fetchToken()
    }

    return store.token ? { Authorization: `Bearer ${store.token}` } : {}
}

export type Severity = 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW'
export type ExploitGrade = 'POC' | 'WEAPONIZED' | 'ACTIVE' | 'WIDESPREAD'

// One published version's community-safe safety aggregates. Mirrors the
// vdb-api safety-matrix schema (schemas/vdb-package-safety-matrix-v1-schema.json).
export interface SafetyMatrixVersion {
    version: string
    publishedAt: number | null
    isSafeHarbour: boolean
    isMalware: boolean
    isEol: boolean
    eolFrom: string | null
    vulnCount: number
    maxSeverity: Severity | null
    maxCvss: number | null
    maxEpss: number | null
    exploitCount: number
    maxExploitGrade: ExploitGrade | null
    inKev: boolean
    safeHarbourScore: number

    // Server-decided, absent from an older server. isStable: not a pre-release.
    // rank: position in the version scheme's order across the rows (0 lowest).
    isStable?: boolean
    rank?: number
}

// The server's picks for one package. latest and safest are the highest stable
// release (safest also clean), stable is the stable release closest to the
// running version, rolling is every non-malware version of the release day of the highest version.
export interface SafeHarbourPicks {
    scheme: string
    orderable: boolean
    latest?: string
    safest?: string
    stable?: string
    rolling: string[]
    rollingDate?: string
    rollingTarget?: string

    // Why a pick is missing: only-prerelease, no-running-version, no-dates, no-candidates.
    reasons?: Record<string, string>
}

export interface SafetyMatrix {
    schemaVersion: string
    packageName: string
    ecosystem: string
    selectedVersion: string | null
    resolvedNames?: string[]
    resolvedMode?: string
    tier: string
    timestamp?: number
    total: number
    scorecard: number | null
    eolProduct: { productName: string, isEol: boolean } | null
    live: { merged: boolean, source: string | null, addedVersions: number }
    versions: SafetyMatrixVersion[]
    picks?: SafeHarbourPicks
}

export interface FetchSafetyMatrixOpts {
    version?: string

    // live=true merges the upstream registry version list server-side (slower,
    // authoritative). live=false is DB-only (fast), used by per-row minis.
    live?: boolean
}

// fetchSafetyMatrix calls GET /v2/packages/safety-matrix (public, community
// tier). Returns null on any failure so callers fall back to the embedded
// baseline rather than erroring the page.
export async function fetchSafetyMatrix(
    name: string,
    ecosystem: string,
    opts: FetchSafetyMatrixOpts = {},
): Promise<SafetyMatrix | null> {
    const { version, live = true } = opts
    try {
        const resp = await axios.get<SafetyMatrix>(`${VDB_BASE}/v2/packages/safety-matrix`, {
            params: {
                name,
                ecosystem,
                live: live ? '1' : '0',
                ...(version ? { version } : {}),
            },
            headers: await authHeaders(),
            timeout: 20000,
            validateStatus: () => true,
        })

        if (resp.status !== 200 || !resp.data || !Array.isArray(resp.data.versions)) {
            return null
        }

        return resp.data
    }
    catch {
        return null
    }
}

// ── bulk Safe Harbour (list pages) ───────────────────────────────────────────

// One package's Safe Harbour verdict, without the per-version matrix. This is
// everything a list row renders.
export interface SafeHarbourSummary {
    name: string
    ecosystem: string
    // plan-locked: the caller's plan does not cover this package, so it was not
    // analysed. Rendered as "—", the same as an unknown package.
    state: 'ok' | 'no-safe-harbour' | 'none-tracked' | 'plan-locked'
    latest: string | null
    safest: string | null
    stable: string | null
    rolling?: string[]
    rollingDate?: string | null
    reasons?: Record<string, string>
    versionsTracked: number
    safeVersions: number
}

export interface SafeHarbourRef {
    name: string
    ecosystem: string

    // The row's installed/selected version. Only affects the Stable pick.
    version?: string
}

// fetchSafetyMatrixBulk calls POST /v2/packages/safety-matrix/bulk, the whole
// page of rows in one request. The per-row GET it replaces cost ~15 queries per
// package; the bulk endpoint batches every stage across the name set.
// Returns null on any failure so callers can fall back to "—" rather than error.
export async function fetchSafetyMatrixBulk(packages: SafeHarbourRef[]): Promise<SafeHarbourSummary[] | null> {
    if (packages.length === 0) return []
    try {
        const resp = await axios.post<{ packages?: SafeHarbourSummary[] }>(
            `${VDB_BASE}/v2/packages/safety-matrix/bulk`,
            { packages },
            { headers: await authHeaders(), timeout: 45000, validateStatus: () => true },
        )

        if (resp.status !== 200 || !resp.data || !Array.isArray(resp.data.packages)) {
            return null
        }

        return resp.data.packages
    }
    catch {
        return null
    }
}

// One package affected by a CVE: packageName + the clean ecosystem token from
// our PackageVersion inventory.
export interface AffectedPackage {
    packageName: string
    ecosystem: string
}

// fetchAffectedPackages calls GET /v2/vuln/{cve}/affected-packages (public,
// community tier). Returns the package-manager packages a CVE affects, ordered
// language-ecosystem first. Empty array on any failure (callers degrade to "—").
export async function fetchAffectedPackages(cve: string): Promise<AffectedPackage[]> {
    try {
        const resp = await axios.get<{ packages?: AffectedPackage[] }>(
            `${VDB_BASE}/v2/vuln/${encodeURIComponent(cve)}/affected-packages`,
            { headers: await authHeaders(), timeout: 15000, validateStatus: () => true },
        )

        if (resp.status !== 200 || !resp.data || !Array.isArray(resp.data.packages)) {
            return []
        }

        return resp.data.packages.filter(p => p && p.packageName && p.ecosystem)
    }
    catch {
        return []
    }
}
