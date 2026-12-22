// useContainerCuration: typed fetch helpers for Container curation
// (the Containers lens of /resolve/safe-harbour). Backend contract:
// vdb-site/api/internal/handler/container_curation*.go and
// vdb-site/docs/container-curation.md.
//
// Every endpoint is Pro. A community org gets HTTP 200 with planLocked, which
// the pages read as the cue to show the sample, not as an error.

import type { RollingWindow } from '@/shared/safe-harbour-policies'
import { useVdbAuthStore } from '@/stores/vdb-auth'
import type { FetchResult } from '@/composables/useScannerResults'

const API_BASE = '/api/site/v1/container-curation'

export type CcRecommendation = 'change-registry' | 'change-image' | 'upgrade-base' | 'keep' | 'unresolved'
export type CcMatchType = 'same-release' | 'release-change' | 'distro-change' | 'libc-change'
export type CcPolicy = 'parity' | 'safest' | 'latest' | 'stable' | 'rolling'

/** A pick or Dockerfile key: a policy, or one of Rolling's two windows one step back. */
export type CcPickKey = CcPolicy | 'rolling-day1' | 'rolling-semver1'

/** The key a policy reads, Rolling through its window. */
export const ccPickKey = (policy: CcPolicy, window: RollingWindow = 'day0'): CcPickKey => {
    if (policy !== 'rolling' || window === 'day0') return policy

    return window === 'day1' ? 'rolling-day1' : 'rolling-semver1'
}
export type CcPreference = 'balanced' | 'safety' | 'latest' | 'provenance' | 'maintained' | 'minimal'

/**
 * Where a row came from. `image` is a recorded SBOM (`vulnesis image` or a
 * cloudscan sweep); `dockerfile` is a final-stage FROM line that `vulnetix
 * containers` uploaded, with no SBOM yet. Dockerfile rows are grouped per
 * distinct reference and carry a `src-` uuid. `catalog` is an image picked
 * from the registry catalogue to start from (`cat-` uuid): a hello world FROM
 * it with nothing installed. It never appears in the list.
 */
export type CcOrigin = 'image' | 'dockerfile' | 'catalog'

/**
 * Whether the base could be named: `resolved` when `base` is set, `untracked`
 * when the image is in the registry catalog but this tag or digest is not a
 * tracked version, `unknown` when the image is not in the catalog at all.
 */
export type CcBaseState = 'resolved' | 'untracked' | 'unknown'

/** Why a row has no equivalents: the two unresolved base states. */
export type CcAlternativesReason = Exclude<CcBaseState, 'resolved'>

/**
 * Why an unknown base is not catalogued, from what the registry crawler found
 * (vdb-site `catalogState`): `queued` for a coming crawl, `private` when an
 * anonymous read was refused (Docker Hub refuses a name that does not exist
 * the same way), `not-found` when the registry does not serve the name, and
 * `no-registry` when we crawl no registry on that host.
 */
export type CcCatalogState = 'queued' | 'private' | 'not-found' | 'no-registry'

export interface CcVulns {
    critical: number
    high: number
    medium: number
    low: number
    unknown: number
    kev: number
    total: number
}

export interface CcBase {
    versionId: string
    ref: string
    digest: string
    registry: string
    registryName: string
    resolution: string
    matchedLayers: number | null
    score: number | null
    vulns: CcVulns | null
}

export interface CcBest {
    ref: string
    digest: string
    versionId: string
    registry: string
    accessModel: string
    matchType: CcMatchType
    scoreDelta: number | null
    vulns: number | null
    kev: number | null
    sameRegistry: boolean
    sameRepository: boolean
}

export interface CcSource {
    uuid: string
    repo: string
    file: string
    line: number
    stageName?: string
    isFinal: boolean
    rawRef: string
    resolvedRef?: string
    unresolvedArgs: boolean
    commitSha?: string
}

/**
 * How an image no scan linked was paired with the Dockerfiles that built it
 * (vdb-site docs/container-curation.md, "Matching an image to the Dockerfile
 * that built it"): an OCI or Label Schema source label or the recorded source
 * URL, the image's commit, or its repository's name confirmed by the base.
 */
export type CcSourceBasis = 'label' | 'revision' | 'name'

export interface CcSourceMatch {
    basis: CcSourceBasis
    repo: string

    /** What decided it: the label's URL, the commit, or the image repository's name. */
    evidence: string
}

export interface CcWorkload {
    service: string
    resourceArn: string
    resourceType?: string
    resourceName?: string
    accountId?: string
    region?: string
    cluster?: string
    namespace?: string
    workload?: string
    imageRef?: string
    lastSeenAt: number
}

export interface CcImage {
    uuid: string
    digest: string
    ref: string
    registry: string
    repository: string
    tag: string
    platform: string
    purlDistro: string
    libc: string
    runtimeName: string
    runtimeVersion: string
    pkgManager: string
    hasShell: boolean | null
    nonRoot: boolean | null
    lastScannedAt: number
    origin: CcOrigin
    baseState: CcBaseState

    /** Set on an unknown base when the crawler recorded why. */
    catalogState?: CcCatalogState
    base: CcBase | null
    best: CcBest | null
    recommendation: CcRecommendation
    source: CcSource | null
    sourceCount: number

    /** Set when the Dockerfiles were matched rather than linked by a scan. */
    sourceMatch?: CcSourceMatch

    /** Distinct repositories whose Dockerfiles declare this image; may be empty. */
    repos: string[]
    workloads: CcWorkload[]
    services: string[]
}

export interface CcImagesResponse {
    images: CcImage[]
    total: number
    limit: number
    offset: number
    capped: boolean
    planLocked?: boolean
}

export interface CcStats {
    images: number
    baseResolved: number
    recommendations: Partial<Record<CcRecommendation, number>>
    vulnsRemovable: number
    kevRemovable: number
    workloads: number
    services: Record<string, number>
    registries: Record<string, number>
    sources: number
    origins: Partial<Record<CcOrigin, number>>
    baseStates: Partial<Record<CcBaseState, number>>
    planLocked?: boolean
}

export interface CcInstall {
    sourceUuid: string
    line: number
    manager: string
    packages: { name: string; spec: string }[]
}

export interface CcImageDetail {
    image: CcImage
    sources: CcSource[]
    installs: CcInstall[]
    packages: { base: number; added: number; total: number }

    /**
     * False on a dockerfile row: `packages` then counts the resolved base's
     * own components (added is 0), not an SBOM of this image.
     */
    sbomRecorded?: boolean
    planLocked?: boolean
}

export interface CcVerifyCommand {
    label: string
    command: string
    note?: string
}

export interface CcAlternative {
    ref: string
    digest: string
    versionId: string
    registry: string
    registryName: string
    registryUrl?: string
    hardeningProfile: string
    accessModel: string
    confidence: string
    score: number
    scoreDelta: number | null
    safety: number
    freshness: number
    provenance: number
    maintenance: number
    attackSurface: number
    changes: string[]
    reasons: string[]
    matchType: CcMatchType
    sameRegistry: boolean
    sameRepository: boolean
    distroFamily: string
    distroRelease: string
    purlDistro: string
    vulns: number | null
    kev: number | null
    vulnIds: string[]
    claimDelta: string[]
    vendorClaimed: number | null
    vendorClaimSource?: string
    builtAt: number | null
    signature: { status: string; identity?: string; issuer?: string } | null
    slsaLevel: number | null
    tea: { componentRelease?: string; sbom?: string; vendorClaim?: string; trustAnchors: string }
    verify: CcVerifyCommand[]
}

export interface CcAlternativesResponse {
    image: CcImage
    prefer: CcPreference
    allowLibcChange?: boolean
    alternatives: CcAlternative[]

    /** Set when the list is empty because the base is not resolved. */
    reason?: CcAlternativesReason
    planLocked?: boolean
}

export interface CcTarget {
    versionId: string
    ref: string
    digest: string
    platform: string
    registry: string
    registryName: string
    host: string
    repository: string
    accessModel: string
    purlDistro: string
    hasShell: boolean
    hasPkgManager: boolean
    defaultUser: string
    devRef?: string
    purlType: string
    manager: string
}

export interface CcMigrationPackage {
    name: string
    have: string
    targetBase?: string
    layerIndex: number | null
    state: string
    picks: Partial<Record<CcPickKey, string>>
    reasons?: Record<string, string>
}

export interface CcBaseChange {
    name: string
    have?: string
    target?: string
    change: 'upgraded' | 'downgraded' | 'same' | 'removed' | 'new' | 'unordered'
}

export interface CcSetupFile {
    path: string
    language: string
    content: string
    note?: string
}

export interface CcMigration {
    image: CcImage
    target: CcTarget
    from: string

    /** The final-stage FROM lines the migration edits, linked or matched; absent from an older server. */
    sources?: CcSource[]
    installs: CcInstall[]
    packages: CcMigrationPackage[]
    baseChanges: CcBaseChange[]
    policies: CcPolicy[]
    dockerfiles: Record<CcPolicy, string> & Partial<Record<CcPickKey, string>>
    setup: { login: string; files: CcSetupFile[] }
    distro: { distro: string; arch: string; release: string | null; releaseScoped: boolean } | null
    picksError: string
    verify: CcVerifyCommand[]
    planLocked?: boolean
}

/** One tag of a catalogue image in the picker; `uuid` opens it as a picked row. */
export interface CcCatalogTag {
    tag: string
    uuid: string
    platform: string
}

/** A catalogue image the picker found. `baseOnly`: crawled because an org builds FROM it. */
export interface CcCatalogHit {
    fullName: string
    registry: string
    registryName: string
    hardeningProfile: string
    baseOnly: boolean
    tags: CcCatalogTag[]
}

/** `GET /catalog?q=`: `exact` when a typed reference resolved to a version. */
export interface CcCatalogResponse {
    query: string
    exact: { ref: string; uuid: string; platform: string } | null
    images: CcCatalogHit[]
    planLocked?: boolean
}

export interface CcListParams {
    q?: string
    recommendation?: CcRecommendation | ''
    origin?: CcOrigin | ''
    service?: string
    registry?: string
    limit?: number
    offset?: number
}

/** The query string `listImages` sends, empty when every filter is off. */
export const ccListQuery = (params: CcListParams = {}): string => {
    const qs = new URLSearchParams()
    if (params.q) qs.set('q', params.q)
    if (params.recommendation) qs.set('recommendation', params.recommendation)
    if (params.origin) qs.set('origin', params.origin)
    if (params.service) qs.set('service', params.service)
    if (params.registry) qs.set('registry', params.registry)
    if (params.limit) qs.set('limit', String(params.limit))
    if (params.offset) qs.set('offset', String(params.offset))

    return qs.toString() ? `?${qs.toString()}` : ''
}

export function useContainerCuration() {
    const auth = useVdbAuthStore()

    async function call<T>(path: string, signal?: AbortSignal): Promise<FetchResult<T>> {
        const controller = new AbortController()
        if (signal) {
            if (signal.aborted) controller.abort()
            else signal.addEventListener('abort', () => controller.abort(), { once: true })
        }

        // The migration plan asks vdb-api for picks, so it gets longer than a list.
        const timer = setTimeout(() => controller.abort(), 50_000)
        try {
            const resp = await fetch(`${API_BASE}${path}`, {
                signal: controller.signal,
                headers: { ...auth.authHeaders() },
            })

            if (resp.status === 401) {
                auth.logout()

                return { error: 'Session expired' }
            }
            let body: unknown = null
            if ((resp.headers.get('content-type') ?? '').includes('json')) {
                try { body = await resp.json() } catch { body = null }
            }
            if (resp.status === 404) return { notFound: true, error: 'Not found' }
            if (!resp.ok) {
                const msg = (body && typeof body === 'object' && 'error' in body)
                    ? String((body as Record<string, unknown>).error)
                    : `HTTP ${resp.status}`

                return { error: msg }
            }

            return { data: body as T }
        } catch (e) {
            if (e instanceof DOMException && e.name === 'AbortError') return { error: 'Request timed out' }

            return { error: e instanceof Error ? e.message : 'Network error' }
        } finally {
            clearTimeout(timer)
        }
    }

    function listImages(params: CcListParams = {}, signal?: AbortSignal) {
        return call<CcImagesResponse>(`/images${ccListQuery(params)}`, signal)
    }

    function searchCatalog(q: string, signal?: AbortSignal) {
        return call<CcCatalogResponse>(`/catalog?q=${encodeURIComponent(q)}`, signal)
    }

    function fetchStats(signal?: AbortSignal) {
        return call<CcStats>('/stats', signal)
    }

    function fetchImage(uuid: string, signal?: AbortSignal) {
        return call<CcImageDetail>(`/images/${encodeURIComponent(uuid)}`, signal)
    }

    function fetchAlternatives(uuid: string, prefer: CcPreference, allowLibcChange: boolean, signal?: AbortSignal) {
        const qs = new URLSearchParams({ prefer })
        if (allowLibcChange) qs.set('allowLibcChange', 'true')

        return call<CcAlternativesResponse>(`/images/${encodeURIComponent(uuid)}/alternatives?${qs.toString()}`, signal)
    }

    function fetchMigration(uuid: string, target: string, signal?: AbortSignal) {
        const qs = target ? `?target=${encodeURIComponent(target)}` : ''

        return call<CcMigration>(`/images/${encodeURIComponent(uuid)}/migration${qs}`, signal)
    }

    return { listImages, searchCatalog, fetchStats, fetchImage, fetchAlternatives, fetchMigration }
}

/** The label and pill tone each recommendation is shown with. */
export const ccRecommendationLabels: Record<CcRecommendation, { label: string; tone: 'ok' | 'warn' | 'err' | 'muted' | 'wait' }> = {
    'change-registry': { label: 'Change registry', tone: 'warn' },
    'change-image': { label: 'Change image', tone: 'warn' },
    'upgrade-base': { label: 'Upgrade base', tone: 'wait' },
    keep: { label: 'Keep', tone: 'ok' },
    unresolved: { label: 'Base unknown', tone: 'muted' },
}

/**
 * The label and pill tone each origin is shown with. A Dockerfile row waits
 * for its SBOM, so it takes the clock glyph; an image row has one; a picked
 * image has neither and needs none.
 */
export const ccOriginLabels: Record<CcOrigin, { label: string; tone: 'ok' | 'wait' | 'muted' }> = {
    image: { label: 'Image', tone: 'ok' },
    dockerfile: { label: 'Dockerfile', tone: 'wait' },
    catalog: { label: 'Picked image', tone: 'muted' },
}

/** The command that records a row's SBOM, so the package diff can be shown. */
export const ccRecordCommand = (img: Pick<CcImage, 'ref' | 'digest'>): string =>
    `vulnesis image ${img.ref || img.digest}`

/**
 * What to say in place of a base when none is resolved. Untracked names the
 * tag, since the fix is a tracked tag or a recorded SBOM; unknown names the
 * image without its tag, since no tag of it is catalogued, and says why when
 * the crawler recorded it. Unknown is about the image, never the registry:
 * docker.io is catalogued, but not every image on it.
 */
export const ccBaseStateCopy = (img: Pick<CcImage, 'baseState' | 'ref' | 'digest' | 'registry' | 'repository' | 'catalogState'>): string => {
    switch (img.baseState) {
    case 'resolved': return ''
    case 'untracked': return `We do not track this tag yet: ${img.ref || img.digest}`
    default: return ccUnknownBaseCopy(img)
    }
}

const ccUnknownBaseCopy = (img: Pick<CcImage, 'ref' | 'digest' | 'registry' | 'repository' | 'catalogState'>): string => {
    const name = (img.registry && img.repository ? `${img.registry}/${img.repository}` : img.ref || img.digest) || 'this image'

    switch (img.catalogState) {
    case 'queued': return `We will catalogue ${name} on a coming crawl (they run every 6 hours)`
    case 'private': return `${name} is not public, or does not exist, so we cannot catalogue it`
    case 'not-found': return `The registry does not serve ${name}`
    case 'no-registry': return `We do not crawl ${img.registry || 'this registry'}`
    default: return `We have not catalogued ${name} yet`
    }
}

/** Why a row has no equivalents, when the server gives a reason. */
export const ccAlternativesReasonCopy: Record<CcAlternativesReason, string> = {
    untracked: 'No equivalents to rank: this tag is not a version we track, so there is no base to compare. Record the image with vulnesis image, or move to a tracked tag.',
    unknown: 'No equivalents to rank yet: we have not catalogued this image, so there is no base to compare. Record the image with vulnesis image to see its packages.',
}

/** The reason for an unknown base when the crawler recorded why it is not catalogued. */
export const ccCatalogStateReasonCopy: Record<CcCatalogState, string> = {
    'queued': 'No equivalents to rank yet: we will catalogue this image on a coming crawl (they run every 6 hours) and rank its equivalents once it is scored.',
    'private': 'No equivalents to rank: this image is not public, or does not exist, so we cannot catalogue it. Record it with vulnesis image to see its packages.',
    'not-found': 'No equivalents to rank: the registry does not serve this image. Check the FROM line.',
    'no-registry': 'No equivalents to rank: we do not crawl this registry. Record the image with vulnesis image to see its packages.',
}

/** The sentence for a row with no equivalents: the crawler's reason when it gave one. */
export const ccAlternativesReasonText = (reason: CcAlternativesReason, img: Pick<CcImage, 'catalogState'>): string =>
    reason === 'unknown' && img.catalogState
        ? ccCatalogStateReasonCopy[img.catalogState]
        : ccAlternativesReasonCopy[reason]

export const ccMatchTypeLabels: Record<CcMatchType, string> = {
    'same-release': 'Same release',
    'release-change': 'Release change',
    'distro-change': 'Distribution change',
    'libc-change': 'libc change',
}

export const ccPolicyLabels: Record<CcPolicy, { label: string; description: string }> = {
    parity: { label: 'Parity', description: 'Each package at the version nearest the one running now, so behaviour changes least.' },
    safest: { label: 'Safest', description: 'The version with the fewest known vulnerabilities the release ships.' },
    latest: { label: 'Latest', description: 'The newest version the release ships.' },
    stable: { label: 'Stable', description: 'The newest clean version on the line you run now.' },
    rolling: { label: 'Rolling', description: 'The most recent release date\'s version, for images rebuilt often.' },
}

/** Display name for a placement service. */
export const ccServiceLabels: Record<string, string> = {
    eks: 'EKS',
    ecs: 'ECS',
    ecr: 'ECR',
    lambda: 'Lambda',
    'ec2-asg': 'EC2',
    'emr-containers': 'EMR on EKS',
}
