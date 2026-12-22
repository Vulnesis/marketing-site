// useScannerResults: typed fetch helpers for the /resolve/scanner-results pages.
//
// Mirrors the vdb-auth store's pattern (raw fetch + Bearer JWT + envelope
// shape) and degrades gracefully: a 404 from any endpoint surfaces
// `notImplemented: true` instead of an `error`, so the page can render an
// "Endpoint pending" placeholder until the upstream site-api implements it.
//
// Every type below mirrors the camelCase field names persisted by the CLI
// (Phase 1 + 2: see vdb-api/internal/handler/cli_persist.go +
// cli_persist_sarif.go). The page renders these fields verbatim, completeness
// is intentional.

import { useVdbAuthStore } from '@/stores/vdb-auth'
import { purgeDomains } from '@/lib/dashboard-cache/invalidate'
import { SCAN_DOMAINS, TRIAGE_DOMAINS } from '@/lib/dashboard-cache/domains'
import type { InsightsRepo } from '@/composables/useInsightsGraph'
import type { PaginationMeta } from '@/composables/useMalware'
import type { PlanMarkers } from '@/composables/usePlanMarkers'
import type { AddonKind } from '@/shared/addons'

const API_BASE = '/api/site/v1'

// ─────────────────────────────────────────────────────────────────────────
// Wire types (server response shapes)
// ─────────────────────────────────────────────────────────────────────────

// The full route vocabulary: every /v2/cli.<category>-sarif endpoint a
// third-party report can be filed under. Nine of these were missing, so a
// golangci-lint, BinSkim, Prowler, Conftest, MobSF, Nessus or AFL++ run came
// back from the API with a category the page had no type, chip or label for.
export type ScanCategory =
    | 'SCA' | 'SAST' | 'SECRETS' | 'IAC' | 'OCI' | 'LICENSE' | 'MALWARE'
    | 'LINT' | 'COMPILER' | 'CLOUD' | 'COMPLIANCE' | 'PENTEST' | 'DAST'
    | 'MOBILE' | 'NETWORK' | 'FUZZING'

export interface ScannerSnapshot {
    uuid: string
    createdAt: number
    orgId: string
    scannerRunUuid: string
    category: ScanCategory
    toolName: string
    toolVersion?: string
    toolVendor?: string
    ssvcSource?: string

    // Severity-bucketed counters
    ingestedTotal: number
    ingestedSeverityCritical: number
    ingestedSeverityHigh: number
    ingestedSeverityMedium: number
    ingestedSeverityLow: number
    ingestedSeverityInformational: number
    prioritizedTotal: number
    outcomesTotal: number
    memoryReachability: number

    // Total reachability rows reported by the CLI/API. This is not necessarily
    // the number of findings that were actually assessable; rows without
    // tree-sitter queries or affected-symbol metadata must be shown as
    // unassessable rather than "not reachable".
    reachabilityChecked?: number

    // Prioritized severity breakdown
    prioritizedSeverityCritical?: number
    prioritizedSeverityHigh?: number
    prioritizedSeverityMedium?: number
    prioritizedSeverityLow?: number
    prioritizedSeverityInformational?: number

    // Outcomes severity breakdown
    outcomesSeverityCritical?: number
    outcomesSeverityHigh?: number
    outcomesSeverityMedium?: number
    outcomesSeverityLow?: number
    outcomesSeverityInformational?: number

    // SSVC decision aggregate counts
    ssvcActTotal?: number
    ssvcAttendTotal?: number
    ssvcTrackStarTotal?: number
    ssvcTrackTotal?: number

    // Processing concern counters
    fpByVersion?: number
    fpByDistribution?: number
    autoRecastScores?: number
    memoryPublicFacing?: number
    insufficientDetail?: number
    needsTriageDeveloper?: number
    needsTriageSecurity?: number
    prioritizedBySsvc?: number
    reportedResolved?: number
    disappearedResolved?: number
    resolvedByPolicy?: number
    suppressed?: number
    patchAvailable?: number
    patchPlannedInTolerance?: number
    noPatchPossibleTransitive?: number
    patchNotReported?: number
    ticketRoutedOwner?: number
    ticketRoutedSecurity?: number
    dedupByIdentifier?: number
    dedupByAsset?: number
    dedupByCategory?: number
    dedupByComponent?: number
    attributedToTestCode?: number

    // Joined ScannerRun details (denormalised by the API for list rendering)
    scannerRun?: ScannerRun
    repoName?: string
    branchName?: string

    snapshotURL?: string
}

export interface ScannerSnapshotsPage {
    entries: ScannerSnapshot[]
    pagination: { page: number; perPage: number; totalRows: number; totalPages: number }
}

// ─── Repo-grouped view (/scanner-results/groups) ─────────────────────────
// The paginated unit is a REPOSITORY. The server resolves the repo key, the
// branch, the latest commit per category, and merges same-category tools,
// none of which the browser can do without holding the whole estate in memory.

export interface SeverityCounts {
    critical: number
    high: number
    medium: number
    low: number
    informational: number
}

// One selectable branch in a group's branch toggle.
export interface BranchRef {
    name: string
    latestAt: number
    scanCount: number
}

// One collapsed row: every tool that scanned this category at the category's
// latest commit on the selected branch.
//
// `ingestedTotal` is exact: deduplicated by finding title across `tools`.
// `severity` is a plain sum of the per-snapshot counters, so a finding two
// tools both reported is counted twice there; `severityApprox` says so.
export interface CategoryRow {
    category: ScanCategory
    commitSha?: string
    createdAt: number
    tools: ScannerSnapshot[]
    merged: boolean
    ingestedTotal: number
    severity: SeverityCounts
    severityApprox: boolean
    memoryReachability: number
}

export interface RepoGroup {
    repo: string
    branches: BranchRef[]
    branch: string
    commitSha?: string
    latestAt: number
    scanCount: number          // across every branch
    rows: CategoryRow[]
}

export interface RepoGroupsPage {
    entries: RepoGroup[]
    pagination: { page: number; perPage: number; totalRows: number; totalPages: number }
}

export interface RepoGroupRows {
    repo: string
    branch: string
    commitSha?: string
    rows: CategoryRow[]
}

// One repo/snapshot that contains a given dependency, drives the Dependency
// detail page's related-repos list. Deduped to the latest snapshot per repo
// by the API. `gitRemote` is the raw remote (frontend resolves the GitHub URL).
export interface RelatedSnapshot {
    snapshotUuid: string
    createdAt: number
    repoName: string
    branchName: string
    gitRemote: string
    version: string
    isDirect: boolean
    isDev: boolean
}

// Organisation-scoped package catalog (vdb-site /v1/packages/org*).
export interface OrgPackageStats {
    totalPackages: number
    totalVersions: number
    totalMalicious: number
    ecosystems: { ecosystem: string; packages: number; versions: number }[]
    publishHistogram: { week: string; count: number }[]
}

export interface ScannerResultsStats {
    histogram: { week: string; count: number }[]
}

export interface OrgPackageRow {
    name: string
    ecosystem: string
    latestVersion: string
    versionCount: number
    publishedAt?: number | null
    isMalware?: boolean
    vulnCount?: number
    exploitCount?: number
    inCisaKev?: boolean
    scorecard?: number | null
    eol?: { isEol: boolean } | null
}

export interface OrgPackagesPage {
    packages: OrgPackageRow[]
    pagination: { page: number; perPage: number; totalRows: number; totalPages: number }

    /** Packages each signal would keep, over the set after q and ecosystem and before `signal`. Absent on an older API. */
    signalCounts?: Partial<Record<PackageSignalKey, number>>

    /** Size of that set. */
    facetTotal?: number

    /**
     * Signals the server has not counted yet (KEV and exploit facts fill in the background).
     * Their counts are absent and a filter on them is not applied. Never read them as zero.
     */
    signalsPending?: PackageSignalKey[]
}

export type PackageSignalKey = 'malware' | 'kev' | 'exploits' | 'eol' | 'vulnerable' | 'clear'

/** One version of a package and the repositories running it, from /dependency/related. */
export interface RelatedVersionUse {
    version: string
    repos: string[]
    direct: number
    dev: number
}

export interface RelatedSnapshotsPage {
    entries: RelatedSnapshot[]

    /** One row per version in use, most-used first. Absent on an older API. */
    versionsInUse?: RelatedVersionUse[]
    repoCount?: number

    /** True when the server stopped at its 500-snapshot scan cap, so older repositories may be missing. */
    truncated?: boolean
}

export type OrgPackageSort = 'vulns' | 'published' | 'scorecard' | 'name'
export type SortDir = 'asc' | 'desc'

export interface OrgRiskPackage {
    packageName: string
    packageVersion: string
    repoName: string
    cveId: string
    severity: string
    fixVersion: string | null
    epss: number
    isMalware: boolean
    inCisaKev: boolean
    inVulnetixKev: boolean
    isEol: boolean
    scorecardScore: number | null
    score: number
    breakdown: {
        malware: number
        cisaKev: number
        vKev: number
        epss: number
        severity: number
        eol: number
        scorecard: number
    }
}

export interface OrgRiskResponse {
    packages: OrgRiskPackage[]
    pagination: PaginationMeta
    weights: Record<string, number>
}

export interface ScannerRun {
    uuid: string
    createdAt: number
    orgId: string
    category: string
    toolName: string
    toolVersion?: string
    vendor: string
    source?: string
    repoName?: string
    artifactUuid?: string
    vexArtifactUuid?: string
    findingsCreated: number
    findingsUpdated: number
}

export interface ArtifactPipeline {
    uuid: string
    orgUuid: string
    source: string
    originalFileName: string
    fileSize: number
    contentType: string
    sha256?: string
    createdAt: number
    createdByMember?: string | null
    createdByService?: string | null
    processingState: string
    artifactUuid?: string
    r2Bucket?: string
    r2Key?: string
    processedAt?: number
    errorMessage?: string
}

export interface Artifact {
    uuid: string
    type: string                  // sbom | sarif | vex | openvex
    date: number
    bomFormat: string             // CycloneDX | SARIF | OpenVEX
    r2Bucket?: string
    r2Key?: string
    fileSize?: number
    contentType?: string
    checksum?: string
    uploadSource?: string
    uploadMethod?: string
    uploadedAt?: number
    accessCount?: number
}

export interface ArtifactLink {
    id: number
    url: string                   // S3 key path, e.g., "/{orgUuid}/sarif/sast-{uuid}.sarif.json"
    contentType: string           // PLAIN_JSON | PLAIN_XML
    artifactUuid?: string
}

// ─── Finding shapes ──────────────────────────────────────────────────────

export type AnalysisState =
    | 'in_triage'
    | 'affected'
    | 'not_affected'
    | 'fixed'
    | 'false_positive'
    | 'exploitable'
    | 'resolved'
    | 'under_investigation'

export interface Triage {
    uuid: string
    findingUuid: string
    artifactUuid?: string
    createdAt: number
    triagedAt?: number
    lastObserved: number
    seen: boolean
    seenAt?: number
    cvssVector?: string
    cvssScore?: string
    cvssSource?: string
    cvssTemporalVector?: string
    cvssTemporalScore?: string
    cwssVector?: string
    cwssScore?: string
    epssPercentile?: string
    epssScore?: string
    remediation?: string
    analysisState: AnalysisState | string
    analysisJustification?: string
    analysisResponse?: string      // JSON array of VexAnalysisResponse values
    analysisDetail?: string
    triageAutomated: boolean
    memberUuid?: string
    disappearedAt?: number
}

export interface Finding {
    uuid: string
    findingId: string
    orgId: string
    repoName?: string
    repoSource?: string
    branchName?: string
    source: string
    commitSha?: string
    category: string
    createdAt: number
    modifiedAt: number
    publishedAt?: number
    detectionTitle: string
    detectionDescription?: string
    purl?: string
    cpe?: string
    databaseReviewed?: boolean
    aliases?: string                 // JSON string
    related?: string
    cwes?: string                    // JSON string
    packageName: string
    packageVersion?: string
    packageLicense?: string
    vendor?: string
    product?: string
    packageEcosystem?: string
    customCvssVector?: string
    customCvssScore?: string
    customCwssVector?: string
    customCwssScore?: string
    cessScore?: string
    cisaKevDate?: number
    advisoryUrl?: string
    exploitsJSON?: string
    exploitIntelligenceJSON?: string // JSON: { exploitCount, exploitSources[], highestMaturity, hasWeaponized, inCisaKev, inEuKev, ssvc, confirmed, fixAvailability, remediationActions[], affectedFiles[], affectedModules[] }
    knownExploitsJSON?: string
    cisaDateAdded?: number
    knownRansomwareCampaignUse?: string
    fixVersion?: string
    fixAutomatable?: boolean
    vulnerableVersionRange?: string
    affectedFunctions?: string
    malicious?: boolean
    abandoned?: boolean
    squattedPackage?: string
    referencesJSON?: string
    timelineJSON?: string
    confidenceScore?: string
    confidenceLevel?: string
    spdxId?: string
    cdxId?: string
    scannerRunUuid?: string
    artifactPipelineUuid?: string
    wizResourceUuid?: string
    containerUuid?: string
    sarifId?: string
    isTestSuite?: boolean
    testFramework?: string
    testConfidence?: string        // confirmed | high | medium | low
    testMatchedPattern?: string
    testEvidence?: string          // JSON array of evidence strings
    attackSurface?: FindingAttackSurfaceSummary
    vulnetixVerification?: VulnetixVerification
    triage?: Triage
}

// ─── Vulnesis verification ──────────────────────────────────────────────────
// GET /scanner-results/finding/{uuid} embeds this, alongside attackSurface, so
// the header chip resolves without opening a tab.
//
// These are verdicts about what WE established, derived from the enrichment
// audit trail: whether we wrote a proof-of-concept, whether we could name the
// vulnerable code surface, whether the project published a fix source at all.
// The state vocabulary and all display copy live in
// @/shared/vulnetix-verification — do not word these in a component.
//
// Note the two distinct negatives on every verdict: "we tried and could not" is
// evidence about the vulnerability, "there was nothing to try" is evidence
// about the advisory. They must never be rendered as the same thing.

export interface VulnetixVerdict {
    state: string

    /** The sentinel or skip literal that justified the verdict, verbatim. */
    reason?: string
    evaluatedAt?: number
    model?: string
}

export interface VulnetixExploitabilityVerdict extends VulnetixVerdict {

    /** A Vulnetix-authored PoC document exists and is readable. */
    pocAvailable: boolean

    /** Third-party exploits, excluding our own PoC. Decides UNPROVEN vs NOT_EXPLOITABLE. */
    otherExploitCount?: number
}

/** One enrichment pass's verdict; outcome is '' when the pass never ran. */
export interface VulnetixPassOutcome {
    activityKey: string
    outcome: string
    reason?: string
    confidence?: string
    model?: string
    evaluatedAt?: number
}

export interface VulnetixVerification {
    exploitability: VulnetixExploitabilityVerdict
    codeSurface: VulnetixVerdict
    upstreamSource: VulnetixVerdict
    passes: VulnetixPassOutcome[]
}

/** The Markdown proof-of-concept behind a VERIFIED_EXPLOITABLE verdict. */
export interface VulnetixPoCDocument {
    advisoryId: string
    title: string
    markdown: string
    bodyContentHash: string
    truncated: boolean
}

// ─── Attack surface (internet exposure) ─────────────────────────────────────
// GET /scanner-results/finding/{uuid} embeds the summary; the detail envelope
// comes from GET /scanner-results/finding/{uuid}/attack-surface. Correlation is
// by repository: cloudscan attributes CloudResource rows to a repo
// (sourceRepoFullName) and the finding carries repoName. matchStrength records
// how strong the claim is — 'package-on-resource' means the vulnerable package
// itself was observed on a publicly reachable resource, 'repo' means only the
// repository deploys to one.

export type AttackSurfaceMatchStrength = 'package-on-resource' | 'repo' | 'none'

export interface FindingAttackSurfaceSummary {
    internetExposed: boolean
    matchStrength: AttackSurfaceMatchStrength
    resourceCount: number
    exposedCount: number
    topExposure?: {
        resourceName: string
        service: string
        resourceType: string
        arn: string
        ingressKind: string
        publicIp: string
        publicHostname: string
        determinedBy: string
    }
}

export interface AttackSurfaceExposurePath {
    uuid: string
    cloudResourceUuid: string
    ingressKind: string
    ingressArn?: string | null
    hops?: string | null           // JSON array of ARNs
    publicIp?: string | null
    publicHostname?: string | null
    ports?: string | null
    protocol?: string | null
    determinedBy?: string | null
    observedAt?: number | null
}

export interface AttackSurfacePackageMatch {
    cloudResourceUuid: string
    layer?: string | null
    packageName?: string | null
    packageVersion?: string | null
    purl?: string | null
    matchedBy: 'purl' | 'name'
}

export interface AttackSurfaceResource {
    uuid: string
    arn: string
    accountId?: string | null
    region?: string | null
    service: string
    resourceType?: string | null
    name?: string | null
    publiclyReachable: boolean
    sourceRepoFullName?: string | null
    sourceRepoUrl?: string | null
    provenanceMethod?: string | null
    provenanceConfidence?: string | null
    iacTool?: string | null
    stackName?: string | null
    firstSeenAt?: number | null
    lastSeenAt?: number | null
    exposurePaths: AttackSurfaceExposurePath[]
    packageMatches: AttackSurfacePackageMatch[]
    cloudFindings: { uuid: string; findingId: string }[]
}

export interface AttackSurfaceMaintainer {
    id: string
    name?: string
    email?: string
    login?: string
    isBot: boolean
    commits: number
    commitsInWindow: number
    lastSeenAt?: number | null
}

export interface AttackSurfaceEnvelope {
    repoName: string
    internetExposed: boolean
    matchStrength: AttackSurfaceMatchStrength
    cloudEntitled: boolean
    counts: { resources: number; exposed: number; packageMatches: number }
    resources: AttackSurfaceResource[]
    domains: {
        egress: { host: string; firstPath?: string; properties?: string }[]
        public: { host: string; resourceArn: string }[]
    }
    maintainers: AttackSurfaceMaintainer[]

    // The InsightsRepo entry for the repo's latest analyze run, absent when the
    // repo was never analyzed. This is what the graph embed takes as repos[0].
    insights: { repo?: InsightsRepo }

    // The routes this finding sits on, with their exposure. null below the
    // Business plan (apiGate names the feature then); an older server omits it.
    api?: { routes: AttackSurfaceRoute[] } | null
    apiGate?: string

    // The add-on the routes need when `api` is null because of it (Guardian Intel+), so the tab can offer it.
    apiAddon?: AddonKind | ''

    // For an IaC finding: the IaC resource it sits in and the cloud resource that
    // resource deploys. Absent below Business and from an older server.
    declared?: AttackSurfaceDeclared[]

    // For each route, the hosts it is served on and the cloud resources in front of
    // each. Absent below Business and from an older server.
    chain?: AttackSurfaceChainEntry[]

    // The routes' traffic rolled up, or null when none has any.
    traffic?: AttackSurfaceTraffic | null
}

export interface AttackSurfaceTraffic {
    hits: number
    distinctIps: number
    wafBlocks: number
    lastSeenAt: number
    routes?: number
}

export interface AttackSurfaceDeclared {
    iacKey: string
    label: string
    file: string
    line: number
    basis: string
    confidence: string
    cloud?: {
        elementKey: string
        label: string
        kind: string
        kindLabel?: string
        exposure: string
        wafCovered: boolean | null
        wafAttachable?: boolean
    }
}

export interface AttackSurfaceEdgeItem {
    elementKey: string
    label: string
    kind: string
    kindLabel: string
    exposure: string
    wafCovered: boolean | null
    wafAttachable: boolean
}

export interface AttackSurfaceChainEntry {
    routeKey: string
    label: string
    hosts: Array<{ host: string, exposure: string, edge: AttackSurfaceEdgeItem[] }>
}

export interface AttackSurfaceRoute {
    elementKey: string
    basis: string
    confidence: string
    linkKind: string
    exposure: string
    authState: string
    method: string
    pathTemplate: string
    label: string
    traffic?: Omit<AttackSurfaceTraffic, 'routes'> | null
}

export interface FindingsPage {
    entries: Finding[]
    pagination: { page: number; perPage: number; totalRows: number; totalPages: number }
}

// ─── SCA-side extras ─────────────────────────────────────────────────────

export interface CycloneDXInfo {
    cdxId: string
    source: string
    orgId: string
    artifactUuid: string
    cdxVersion: string
    serialNumber?: string
    name?: string
    version?: string
    createdAt: number
    toolName?: string
    mainComponentType?: string
    mainComponentRef?: string
    mainComponentName?: string
    mainComponentVer?: string
    mainComponentPurl?: string
    authors?: string
    manufacturer?: string
    supplier?: string
    bomLicenses?: string
    toolsJSON?: string          // JSON array of tool entries
    detectedCategory?: string
    categoryReason?: string
    declarations?: string       // JSON
    definitions?: string        // JSON
    attestations?: string       // JSON
    formulation?: string        // JSON
}

export interface Dependency {
    key: string
    name: string
    version: string
    license?: string
    packageEcosystem?: string
    isDev: boolean
    isDirect: boolean
    isIndirect: boolean
    isTransitive: boolean
    isShared: boolean
    isPeer: boolean
    childOfKey?: string
    parentKeysJSON?: string     // JSON array of parent dep keys
    spdxId?: string
    cdxId?: string
    bomRef?: string
    spdxElementId?: string
    purl?: string
    cpe?: string
    componentType?: string
    author?: string
    manufacturer?: string
    supplier?: string
    publisher?: string
    scope?: string
    group?: string
    description?: string
    checksums?: string          // JSON array
    copyrightText?: string
    mimeType?: string
    externalRefs?: string       // JSON array
    properties?: string         // JSON
    releaseDate?: number
    builtDate?: number
    validUntilDate?: number
    reviewStatus?: string
    reviewedAt?: number
    reviewedBy?: string
    reviewNotes?: string
    publishedAt?: number
    registryUrl?: string        // from DependencyRegistry JOIN
}

export interface DependencyRegistry {
    id: number
    dependencyKey: string
    registryUrl: string
    createdAt: number
}

export interface SBOMLicense {
    uuid: string
    spdxId?: string
    name: string
    url?: string
    isOsiApproved: boolean
    isFsfLibre: boolean
    isDeprecated: boolean
    licenseText?: string
}

export interface CycloneDXBundle {
    cyclonedx: CycloneDXInfo
    dependencies: Dependency[]
    licenses: SBOMLicense[]
    packageManagers?: PackageManagerDetection[]
    sbomTools?: SBOMToolMetadata[]
    registries?: DependencyRegistry[]
    manifests?: CliManifest[]
}

export interface PackageManagerDetection {
    uuid: string
    orgId: string
    source: string
    status: string
    detectedAt: number
    packageManagerName?: string
    ecosystem?: string
    language?: string
    matchedFilePath?: string
    fileType?: string
    fileSize?: number
    confidence?: number
    capabilities?: PackageManagerCapability[]
}

export interface PackageManagerCapability {
    uuid: string
    detectionId: string
    capabilityName: string
    supported: boolean
    detected: boolean
    confidence?: number
    evidence?: string
    filePath?: string
    binary?: string
    binaryPath?: string
    version?: string
    versionCommand?: string
    authoritative?: boolean        // true when a lockfile narrowed to this binary
}

// One raw manifest/lockfile parsed by the CLI during a scan (1:N per run).
export interface CliManifest {
    uuid: string
    path: string
    ecosystem?: string
    isLock?: boolean
    fileType?: string
    contentType?: string
    fileSize?: number
    sha256?: string
    provider?: string
    registryUrl?: string
    declaredLicense?: string
    rawArtifactUuid?: string
    rawDownloadUrl?: string         // resolved S3 link to the raw manifest body
}

// Local-machine environment captured by the CLI (1:1 per scan run).
export interface CliScanEnvironment {
    uuid: string
    orgId: string
    createdAt: number
    cliVersion?: string
    commit?: string
    buildDate?: string
    platform?: string
    arch?: string
    os?: string
    hostname?: string
    shell?: string
    gitBranch?: string
    gitCommit?: string
    gitAuthor?: string
    gitRepoRoot?: string
    gitDirty?: boolean
    gitRemotes?: string             // JSON array
    memoryPath?: string

    // Block-build finalization (POST /v2/cli.finalize).
    exitCode?: number
    breakBuild?: boolean
    gateResults?: string            // JSON: [{ gate, count, message }, ...]
    controlFlags?: string           // JSON: [{ flag, value }, ...], every control flag in effect
    finalizedAt?: number
}

// Test-runner configuration file detected in the repo by the CLI (metadata only).
export interface CliTestConfig {
    path: string
    framework?: string
    language?: string
    contentType?: string
    fileSize?: number
    sha256?: string
    createdAt?: number
}

export interface SBOMToolMetadata {
    uuid: string
    orgId: string
    sbomType: string
    sbomVersion: string
    toolName?: string
    toolVersion?: string
    toolVendor?: string
    toolHash?: string
    inferredPackageManager?: string
    inferredEcosystem?: string
    inferenceConfidence?: number
}

export interface FindingIntroducedVia {
    uuid: string
    findingUuid: string
    pathIndex: number
    pathLength: number
    packageManager: string
    manifestFile: string
    dependencyPath: string
    dependencyKeys: string         // JSON string
    createdAt: number
    computationSource: string

    // Discovery-source provenance (nullable on older rows): canonical ecosystem,
    // whether the package was declared in a manifest ('manifest') or only found in
    // an install dir ('installed'), and the root-relative install location.
    ecosystem?: string
    sourceType?: string
    installedPath?: string
}

export type ReachabilitySource = 'TREE_SITTER' | 'SEMANTIC_GREP' | 'SYMBOL_FALLBACK' | 'RUNTIME'
export type ReachabilityVerdict = 'DIRECT' | 'TRANSITIVE' | 'SEMANTIC' | 'UNREACHABLE'

export interface CliReachabilityResult {
    uuid: string
    orgId: string
    ingestionSnapshotUuid: string
    scannerRunUuid: string
    findingUuid?: string
    cveId: string
    packageName: string
    packageVersion?: string
    purl?: string
    language?: string
    ecosystem?: string
    source: ReachabilitySource
    verdict: ReachabilityVerdict
    treeSitterQueryUuid?: string
    queryHash?: string
    matchedFile?: string
    matchedRoutine?: string
    matchedModule?: string
    matchStartLine?: number
    matchEndLine?: number
    evidenceJSON?: string
    createdAt: number
}

// ─── Reachability "surface", the tree-sitter detection patterns + affected
//     symbol surface used to assess reachability, returned per CVE so the UI can
//     always show "what is affected" even when the verdict is UNREACHABLE. ────

export interface ReachabilityCapture {
    name: string
    kind?: string
}

export interface ReachabilityPredicate {
    kind: string                   // "predicate" (#eq?, #match?…) | "directive" (#set!…)
    name: string
    negated: boolean
    args?: unknown                 // JSON array of arg strings
}

export interface ReachabilityQueryDef {
    source: string
    language: string
    name: string
    description?: string
    queryText: string
    queryHash: string
    derivedBy: string
    createdAt?: number
    ecosystems: string[]
    captures: ReachabilityCapture[]
    predicates: ReachabilityPredicate[]
    directives?: ReachabilityPredicate[]
}

export interface ReachabilityCveSurface {
    cveId: string
    queries: ReachabilityQueryDef[]
    affectedRoutines: string[]
    affectedFiles: string[]
    affectedModules: string[]
}

export interface ReachabilitySurfaceBundle {
    results: CliReachabilityResult[]
    definitions: ReachabilityCveSurface[]
}

// ─── Callers, who reaches the matched code, from the insights graph. The join
//     from a scan-relative matchedFile to a repo-relative graph path is
//     heuristic, so `confidence` says which kind of match produced the row and
//     the UI renders a basename match as the weaker claim it is. ────────────

export interface ReachabilityCallerNode {
    nodeId: string
    name: string
    path: string
    kind: string
}

export interface ReachabilityCallerGroup {
    targetNodeId: string
    targetName: string
    targetPath: string
    matchedFile: string
    matchedRoutine: string
    confidence: 'exact' | 'basename'
    callers: ReachabilityCallerNode[]
}

export interface FindingReachabilityBundle {
    results: CliReachabilityResult[]
    definitions: ReachabilityCveSurface[]
    callers: ReachabilityCallerGroup[]
}

// ─── SARIF-side extras ───────────────────────────────────────────────────

export interface SARIFInfo {
    reportId: string
    sarifId: string
    fullName?: string
    orgId: string
    source: string
    artifactUuid: string
    commitSha?: string
    ref?: string
    createdAt: number
    resultsCount: number
    rulesCount: number
    toolName?: string
    toolVersion?: string
    analysisKey?: string
    warning?: string
}

export interface SarifResult {
    guid: string
    reportId: string
    messageText: string
    ruleId: string
    locations?: string             // JSON
    automationDetailsId?: string
    rulesetName?: string
    level?: string                 // error | warning | note
    description?: string
    helpMarkdown?: string
    securitySeverity?: string
    precision?: string
    tags?: string                  // JSON
    scannerRunUuid?: string
    isTestSuite?: boolean
    testFramework?: string
    testConfidence?: string
    testMatchedPattern?: string
    testEvidence?: string
    reviewStatus?: string
    reviewedAt?: number
    reviewedBy?: string
    reviewNotes?: string
    codeSnippet?: string           // captured source context (file+line findings)
    snippetStartLine?: number      // first line number in codeSnippet
    snippetEndLine?: number        // last line number in codeSnippet
}

export interface SarifBundle {
    sarif: SARIFInfo
    results: SarifResult[]
    pagination: { page: number; perPage: number; totalRows: number; totalPages: number }
}

export interface Suppression {
    uuid: string
    orgId: string
    findingUuid?: string
    sonarqubeFindingUuid?: string
    githubBranchName?: string
    githubRepositoryId?: number
    suppressionType: string
    ruleId?: string
    category?: string
    reason?: string
    createdAt: number
    createdBy?: string
    reviewDate?: number
    ignoreDays?: number
    expiresAt?: number
    configFilePath?: string
    configFileContent?: string
    repositoryFullName?: string
    branchName?: string
    // Inventory anchor (category 'crypto' | 'ai'): the component identity the
    // rule names, where a finding rule would carry ruleId or findingUuid.
    targetValue?: string
    filePath?: string
    lineNumber?: number
    lineRange?: string
    isActive: boolean
    deactivatedAt?: number
    deactivatedBy?: string
    deactivatedReason?: string

    // Provenance (.repo/suppression-provenance.md). Every field is absent on an
    // older server, so a reader treats a missing one as "not recorded".
    sourceKind?: string
    matchBasis?: string

    /** A VEX rule's anchor: the vulnerability and the product it names. */
    vulnerabilityId?: string
    productPurl?: string
    productPurlBase?: string
    sourceOpenVexUuid?: string
    sourceArtifactUuid?: string

    /** The VEX document's own id: untrusted text from the document. */
    sourceDocumentId?: string
    sourceStatementRef?: string

    /** When the statement was made, unix seconds. A newer statement supersedes an older one. */
    statementTimestamp?: number
    scannerRunUuid?: string
    gitCommit?: string

    /** A VEX rule read only from prose starts `pending` and waits for a person. */
    reviewState?: SuppressionReviewState
    supersededBy?: string
    actorKind?: string
    actorId?: string
    actorLabel?: string
    actorEmail?: string
    actorVerified?: boolean

    /** How many findings the rule has been recorded as hiding. */
    applicationCount?: number
    evidence?: SuppressionEvidence[]
}

/** Values of Suppression.sourceKind and .matchBasis the console has words for; a newer server may send others. */
export type SuppressionSourceKind = 'console' | 'cli' | 'cli_ignore' | 'nosec' | 'vex' | 'bulk'
export type SuppressionMatchBasis = 'console' | 'cli' | 'nosec' | 'structured' | 'text' | 'marker'
export type SuppressionReviewState = 'pending' | 'approved' | 'rejected'

/** One rung of the identity ladder (vexrules.Evidence). */
export interface SuppressionEvidence {
    kind: string
    id?: string
    label?: string
    email?: string
    verified: boolean
    source?: string
    detail?: Record<string, string>
}

export interface FindingSastBundle {
    sarif?: SARIFInfo | null
    results: SarifResult[]
    suppressions: Suppression[]
}

export interface WizResource {
    uuid: string
    orgId: string
    resourceExternalId: string
    resourceType: string
    resourceName: string
    resourceRegion?: string
    resourceStatus?: string
    resourcePlatform: string
    resourceOs?: string
    resourceVertexId?: string
    providerId?: string
    subscriptionId?: string
    subscriptionName?: string
    kubernetesCluster?: string
    kubernetesNamespace?: string
    containerService?: string
    resourceOriginalJson?: string
    resourceTags?: string
    cloudProviderUrl?: string
    createdAt: number
    lastSeenAt: number
    lastUpdatedAt: number
}

export interface WizIssue {
    issueId: string
    orgId: string
    wizResourceUuid?: string
    findingUuid?: string
    wizUrl: string
    title: string
    severity: string
    status: string
    description?: string
    controlId?: string
    projectIds?: string
    projectNames?: string
    createdAt: number | string
    updatedAt?: number | string
    statusChangedAt?: number | string
    resolvedTime?: number | string
    dueAt?: number | string
    resolution?: string
    remediationRecommendation?: string
    risks?: string
    threats?: string
    securityFrameworks?: string
    securityCategories?: string
    ticketUrls?: string
    ticketNames?: string
    ticketExternalIds?: string
    assigneeName?: string
    note?: string
    evidence?: string
    artifactPipelineUuid?: string
    scannerRunUuid?: string
    importedAt: number
    importedBy?: string
    reviewStatus?: string
    containerUuid?: string
}

/**
 * One Wiz vulnerability finding: a CVE against a package on a resource.
 *
 * A separate shape from WizIssue because the two are different things. An issue
 * is a control verdict keyed by a control id; this is (resource, package,
 * version, CVE), which is what a version comparison can be computed from.
 */
export interface WizVulnerabilityFinding {
    uuid: string
    wizFindingId: string
    resourceExternalId: string
    resourceType?: string
    resourceRegion?: string
    cveId: string
    name?: string
    description?: string
    severity: string
    status: string
    wizUrl?: string
    packageName?: string
    packageVersion?: string
    fixedVersion?: string
    remediation?: string
    cvssScore?: string
    epssScore?: string
    hasExploit?: boolean
    hasCisaKevExploit?: boolean
    validatedInRuntime?: boolean
    firstDetectedAt?: number
    lastDetectedAt?: number
    resolvedAt?: number
    importedAt: number
}

/**
 * What the Vulnesis probe found when it checked the vendor's claim against the
 * live AWS account.
 *
 * Kept as its own record rather than folded into the Wiz rows above: the value
 * of the integration is being able to say which side said what, and a merged
 * shape is the one place that distinction could quietly be lost.
 */
export interface WizVerification {
    uuid: string
    subjectKind: 'issue' | 'vulnerability_finding'
    subjectId: string
    runId: string
    probeVersion?: string

    /** What Wiz said at the time the check ran, kept verbatim beside the
     *  verdict, a vendor status can change, and a stale comparison is worse
     *  than none. */
    wizVerdict: string

    /** confirmed | false_positive | not_affected | unverifiable | resource_absent */
    vulnetixVerdict: string

    reason: string
    detail?: string

    /** What the probe read, both sides of the comparison, as JSON. */
    observedJson?: string

    verifiedAt: number

    // Joined from the CloudResource the probe actually looked at.
    arn?: string
    observedRegion?: string
    observedService?: string
    observedVersion?: string
    observedEngine?: string
    publiclyReachable?: boolean
}

export interface FindingWizBundle {
    resource?: WizResource | null
    issue?: WizIssue | null
    vulnFinding?: WizVulnerabilityFinding | null
    verification?: WizVerification | null
}

// ─── VEX shapes ──────────────────────────────────────────────────────────

export interface OpenVex {
    uuid: string
    orgId: string
    context: string
    documentId: string
    author: string
    authorRole?: string
    timestamp: number
    lastUpdated?: number
    version: number
    tooling?: string
    documentJSON: string
    createdAt: number
}

export interface OpenVexStatement {
    uuid: string
    openVexUuid: string
    statementId?: string
    statementVersion?: number
    timestamp: number
    lastUpdated?: number
    vulnerabilityId: string
    vulnerabilityName: string
    vulnerabilityDescription?: string
    vulnerabilityAliases?: string
    productsJSON: string
    status: AnalysisState | string
    supplier?: string
    statusNotes?: string
    justification?: string
    impactStatement?: string
    actionStatement?: string
    actionStatementTimestamp?: number
}

export interface VexAnalysis {
    uuid: string
    findingUuid: string
    openVexUuid: string
    statementIndex: number
    status: AnalysisState | string
    justification?: string
    impactStatement?: string
    actionStatement?: string
    actionStatementTimestamp?: number
    timestamp: number
}

export interface VexBundle {
    openVex?: OpenVex
    statements: OpenVexStatement[]
    analyses: VexAnalysis[]
    cdxAnalysis?: Record<string, unknown>  // from CycloneDX-VEX vulnerabilities[].analysis
}

// ─── VEX versions (immutable audit history) ──────────────────────────────
// One normalized statement, parsed server-side from either a CycloneDX-VEX
// (vulnerabilities[].analysis) or OpenVEX (statements[]) document. `state`
// uses the CycloneDX analysis.state vocabulary (not_affected | exploitable |
// resolved | under_investigation) regardless of source format.
export interface VexNormStatement {
    vulnerabilityId: string
    vulnerabilityName?: string
    state: string
    justification?: string
    detail?: string
    response?: string
    productsJSON?: string
    timestamp?: number
}

// One immutable VEX file minted for a scan (CLI original or a website edit).
export interface VexVersion {
    artifactUuid: string
    date: number
    isLatest: boolean
    uploadSource?: string
    uploadMethod?: string
    checksum?: string
    fileSize?: number
    contentType?: string
    bomFormat?: string
    format?: 'cyclonedx' | 'openvex'
    provenance?: {
        editedByMember?: string
        reason?: string
        baseArtifactUuid?: string
        gitCommit?: string
        gitBranch?: string
        cliVersion?: string
        scannerRunToolName?: string
        scannerRunToolVersion?: string
        scannerRunVendor?: string
        scannerRunCreatedAt?: number
    }
    statements: VexNormStatement[]
    parseError?: string

    /** False when the version was minted with no commit to tie it to. Absent on an older server. */
    grounded?: boolean
}

// Audit-trail anchor events returned alongside the VEX versions (server-deduped):
// the originating scan, the reachability leg, and build finalization.
export interface VexVersionsBundle {
    versions: VexVersion[]
    scan?: { toolName?: string; toolVersion?: string; vendor?: string; createdAt?: number }
    reachability?: {
        assessedAt?: number
        total?: number
        reachable?: number
        assessed?: number
        notReachable?: number
        notAssessable?: number
    }
    buildFinalizedAt?: number
}

// Payload for minting a new immutable VEX version.
export interface VexMintPayload {
    statements: VexNormStatement[]
    reason?: string
    editedByMember?: string
}

// ─── VDB enrichment shapes (used by the Finding detail page) ─────────────

export interface CVEAlias {
    cveId: string
    aliasId: string
    source: string
}

export interface CVEMetadata {
    cveId: string
    source: string
    state?: string
    title?: string
    description?: string
    datePublished?: number
    dateUpdated?: number
    withdrawn?: boolean
    language?: string
}

export interface CVEProblemType {
    cveId: string
    cweId: string
    description?: string
}

export interface CVEMetadataReference {
    cveId: string
    url: string
    referenceSource?: string
    tags?: string
    exploitDbId?: string
    exploitDbType?: string
    exploitDbVerified?: number
    exploitDbDate?: number
    exploitDbAuthor?: string
    exploitDbPlatform?: string
    exploitDbPort?: number
}

export interface CVEAffected {
    cveId: string
    vendor?: string
    product?: string
    packageName?: string
    collectionURL?: string
    versions?: string
    defaultStatus?: string
    cpes?: string
}

export interface CveEnvelope {
    cve: CVEMetadata
    aliases: CVEAlias[]
    problemTypes: CVEProblemType[]
    references: CVEMetadataReference[]
    affected: CVEAffected[]
}

export interface CVEMetric {
    cveId: string
    metricType: string
    vectorString?: string
    baseScore?: number
    baseSeverity?: string
    impactScore?: number
    exploitabilityScore?: number
    source?: string
    dateAdded?: number
}

export interface EpssScoreRow {
    cve: string
    score: number
    percentile: number
    dateString: string
}

export interface CessScoreRow {
    cve: string
    score: number
    dateString: string
}

export interface ScoresEnvelope {
    metrics: CVEMetric[]
    epss: EpssScoreRow[]
    cess: CessScoreRow[]
}

export interface ExploitRow {
    uuid: string
    cveId: string
    source: string
    type?: string
    verified?: boolean
    dateAdded?: number
    author?: string
    platform?: string
    port?: number
    description?: string
    link?: string
    snippet?: string
    language?: string
}

export interface VulnCheckKEVRow {
    cveId: string
    dateAdded?: number
    dueDate?: number
    requiredAction?: string
    knownRansomwareCampaignUse?: string
    notes?: string
}

// The "Kev" table spells its key column "cveID"; the handler aliases it to
// "cveId" so this contract holds. shortDescription is CISA's own summary and is
// the field their catalogue actually populates — notes is usually empty.
export interface KevRow {
    cveId: string
    dateAdded: number
    dueDate?: number
    requiredAction?: string
    knownRansomwareCampaignUse?: string
    shortDescription?: string
    notes?: string
    vendorProject?: string
    product?: string
    vulnerabilityName?: string
}

export interface VulnCheckXDBRow {
    cveId: string
    xdbId: string
    source: string
    url?: string
    dateAdded?: number
    title?: string
}

export interface BugBountySubmissionRow {
    uuid: string
    cveIds: string
    reporterUsername?: string
    teamName?: string
    state?: string
    bountyAmount?: string
    disclosedAt?: number
    reportUrl?: string
    weaknessName?: string
    severity?: string
    title?: string
    source?: string
}

export interface CrowdSecSightingRow {
    cveId: string
    firstSeen?: number
    lastSeen?: number
    sightings: number
    asnList?: string
    countries?: string
    ips?: number
}

export interface ExploitationEnvelope {
    exploits: ExploitRow[]
    vulnCheckKev: VulnCheckKEVRow[]
    kev: KevRow[]
    vulnCheckXdb: VulnCheckXDBRow[]
    bugBountySubmissions: BugBountySubmissionRow[]
    crowdSecSightings: CrowdSecSightingRow[]
}

export interface AccessLogEntry {
    id: number
    orgId: string
    method: string
    path: string
    statusCode: number
    userAgent?: string
    createdAt: number
    duration?: number
}

// One monitored SCA scan (ScannerRunMonitor). Counts come from the source scan.
export interface MonitoredScanEntry {
    snapshotUuid: string
    scannerRunUuid: string
    monitoredAt: number
    createdAt: number
    category: string
    toolName: string
    repoName: string
    appName: string
    appVersion: string
    findingCount: number
    distinctVulnCount: number
    componentCount: number
}

// ─── Container binary analysis (vulnesis containers ELF pass) ────────────
// Lossless per-binary records produced by the CLI's internal ELF scan and
// persisted via POST /v2/cli.analyze. Powers the Binaries tab on
// resolve/scanner-result.vue. Each file hash (sha256/md5/sha1) deeplinks to
// MalShare; ssdeep/tlsh are shown for record (no deeplink).

export interface ContainerBinaryHashes {
    sha256?: string
    md5?: string
    sha1?: string
    ssdeep?: string
    tlsh?: string
    sha256Raw?: string
    md5Raw?: string
    sha1Raw?: string
}

export interface ContainerBinary {
    uuid: string
    path: string
    size: number
    elfType?: string
    elfArch?: string
    elfOSABI?: string
    hashes: ContainerBinaryHashes
    weaknesses?: string[] | null
    capabilities?: string[] | null
    strings?: string[] | null

    // Free-form metadata blob: buildID, interpreter, neededLibs, soname,
    // rpath/runpath, compiler, stripped, notes, and trailing/overlay data.
    exif?: Record<string, unknown> | null

    // Raw CIRCL hashlookup response (NSRL-style keys) when the SHA-1 matched.
    hashlookupResponse?: Record<string, unknown> | null
    packageName?: string
    packageVersion?: string
    malwareBazaarMalicious: boolean
    malwareBazaarFileName?: string
    createdAt: number
}

export interface ContainerBinariesBundle {
    scannerRunUuid: string
    binaries: ContainerBinary[]
    total: number
}

// ─── Generic result tuple shape ──────────────────────────────────────────

export interface FetchResult<T> {
    data?: T
    error?: string
    notImplemented?: boolean       // 404 blank body / 405 means endpoint not built yet
    notFound?: boolean             // 404 {"error":"not found"} means record deleted or absent
    detail?: string                // a 4xx body's "detail": the first validation message (Belai library items)
    code?: string                  // a 4xx body's machine "code", when the API names the reason (no_contract)
    markers?: PlanMarkers
    status?: number                // the HTTP status of a refusal, so a caller can tell a 402 from the rest
}

// ─────────────────────────────────────────────────────────────────────────
// The composable
// ─────────────────────────────────────────────────────────────────────────

export function useScannerResults() {
    const auth = useVdbAuthStore()

    async function call<T>(path: string, init?: RequestInit): Promise<FetchResult<T>> {
        try {
            const resp = await fetch(`${API_BASE}${path}`, {
                ...init,
                headers: { ...auth.authHeaders(), ...(init?.headers ?? {}) },
            })

            if (resp.status === 401) {
                auth.logout()

                return { error: 'Session expired' }
            }
            if (resp.status === 405) {
                return { notImplemented: true }
            }
            if (resp.status === 404) {
                // Blank body → endpoint not implemented. {"error":"not found"} → record miss.
                let body: unknown = null
                try { body = await resp.json() } catch { body = null }
                if (body && typeof body === 'object' && 'error' in body) {
                    return { notFound: true, error: String((body as Record<string, unknown>).error) }
                }

                return { notImplemented: true }
            }
            const ct = resp.headers.get('content-type') ?? ''
            let body: unknown = null
            if (ct.includes('json')) {
                try { body = await resp.json() } catch { body = null }
            }
            if (!resp.ok) {
                const msg = (body && typeof body === 'object' && 'error' in body)
                    ? String((body as Record<string, unknown>).error)
                    : `HTTP ${resp.status}`


                return { error: msg }
            }
            
            return { data: body as T }
        } catch (e) {
            return { error: e instanceof Error ? e.message : 'Network error' }
        }
    }

    // ─── Snapshot list + envelope ────────────────────────────────────────

    // Destroys a whole finding population, so everything derived goes with it.
    async function deleteSnapshot(uuid: string) {
        const res = await call<void>(`/scanner-results/${uuid}`, { method: 'DELETE' })

        if (!res.error) purgeDomains(...SCAN_DOMAINS)

        return res
    }

    // `since`/`until` are the page's own controls (epoch millis). `from`/`to` are
    // the same bounds under the vocabulary a compliance report's evidence link
    // carries, and also accept a bare YYYY-MM-DD (F-253).
    interface ScanListParams {
        page?: number
        perPage?: number
        category?: ScanCategory[] | null
        search?: string
        since?: number
        until?: number
        from?: string
        to?: string
    }

    function fetchSnapshots(params: ScanListParams) {
        const qs = new URLSearchParams()

        qs.set('page', String(params.page ?? 1))
        qs.set('perPage', String(params.perPage ?? 20))
        if (params.category?.length) qs.set('category', params.category.join(','))
        if (params.search) qs.set('search', params.search)
        if (params.since) qs.set('since', String(params.since))
        if (params.until) qs.set('until', String(params.until))
        if (params.from) qs.set('from', params.from)
        if (params.to) qs.set('to', params.to)

        return call<ScannerSnapshotsPage>(`/scanner-results?${qs.toString()}`)
    }

    // ─── Repo-grouped view ───────────────────────────────────────────────
    // One page = N repositories. Grouping, latest-per-category resolution and
    // cross-tool deduplication all happen server-side, so the page count is
    // meaningful and a per-page selector means something.
    function fetchGroups(params: ScanListParams) {
        const qs = new URLSearchParams()

        qs.set('page', String(params.page ?? 1))
        qs.set('perPage', String(params.perPage ?? 10))
        if (params.category?.length) qs.set('category', params.category.join(','))
        if (params.search) qs.set('search', params.search)
        if (params.since) qs.set('since', String(params.since))
        if (params.until) qs.set('until', String(params.until))
        if (params.from) qs.set('from', params.from)
        if (params.to) qs.set('to', params.to)

        return call<RepoGroupsPage>(`/scanner-results/groups?${qs.toString()}`)
    }

    // Collapsed rows for one repo on a specific branch, the branch toggle.
    // Repo names contain "/", so repo travels as a query param, not a segment.
    function fetchGroupRows(repo: string, branch: string, category?: ScanCategory[] | null, search?: string) {
        const qs = new URLSearchParams({ repo, branch })
        if (category?.length) qs.set('category', category.join(','))
        if (search) qs.set('search', search)

        return call<RepoGroupRows>(`/scanner-results/groups/rows?${qs.toString()}`)
    }

    // A repo's full scan history, paginated INSIDE the group so expanding one
    // repo never disturbs the outer repo pagination.
    function fetchGroupHistory(params: { repo: string; branch?: string; page?: number; perPage?: number; category?: ScanCategory[] | null; search?: string }) {
        const qs = new URLSearchParams({ repo: params.repo })
        if (params.branch) qs.set('branch', params.branch)
        qs.set('page', String(params.page ?? 1))
        qs.set('perPage', String(params.perPage ?? 25))
        if (params.category?.length) qs.set('category', params.category.join(','))
        if (params.search) qs.set('search', params.search)

        return call<ScannerSnapshotsPage>(`/scanner-results/groups/history?${qs.toString()}`)
    }

    function fetchSnapshot(uuid: string) {
        return call<{ snapshot: ScannerSnapshot; scannerRun: ScannerRun; pipeline: ArtifactPipeline; artifact?: Artifact; vexArtifact?: Artifact; links: ArtifactLink[]; environment?: CliScanEnvironment; testConfigs?: CliTestConfig[] }>(`/scanner-results/${uuid}`)
    }

    function fetchSnapshotHistory(uuid: string, page = 1, perPage = 25) {
        return call<ScannerSnapshotsPage>(`/scanner-results/${uuid}/history?page=${page}&perPage=${perPage}`)
    }

    function fetchFindings(uuid: string, page = 1, perPage = 50) {
        return call<FindingsPage>(`/scanner-results/${uuid}/findings?page=${page}&perPage=${perPage}`)
    }

    function fetchCycloneDX(uuid: string) {
        return call<CycloneDXBundle>(`/scanner-results/${uuid}/cyclonedx`)
    }

    function fetchIntroducedVia(uuid: string, findingUuid: string) {
        return call<{ paths: FindingIntroducedVia[] }>(`/scanner-results/${uuid}/introduced-via/${findingUuid}`)
    }

    function fetchReachability(uuid: string) {
        return call<ReachabilitySurfaceBundle>(`/scanner-results/${uuid}/reachability`)
    }

    function fetchSarif(uuid: string, page = 1, perPage = 100) {
        return call<SarifBundle>(`/scanner-results/${uuid}/sarif?page=${page}&perPage=${perPage}`)
    }

    function fetchVex(uuid: string) {
        return call<VexBundle>(`/scanner-results/${uuid}/vex`)
    }

    // All immutable VEX versions for a scan (newest first; isLatest flagged) plus
    // the audit-trail anchor events (scan / reachability / build finalization).
    function fetchVexVersions(uuid: string) {
        return call<VexVersionsBundle>(`/scanner-results/${uuid}/vex/versions`)
    }

    // Presigned download URL for one VEX version's immutable file.
    function fetchVexDownloadUrl(uuid: string, artifactUuid: string) {
        return call<{ url: string }>(`/scanner-results/${uuid}/vex/${artifactUuid}/download`)
    }

    // Mint a new immutable VEX version (also repoints latest + propagates to Triage).
    //
    // That propagation is why this purges the findings-side caches: one mint
    // upserts VexAnalysis and rewrites Triage for every matching finding in the
    // scan, which the scan page itself never displays.
    async function mintVexVersion(uuid: string, payload: VexMintPayload) {
        const res = await call<VexVersion>(`/scanner-results/${uuid}/vex`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload),
        })

        if (res.data) purgeDomains('scans', ...TRIAGE_DOMAINS)

        return res
    }

    function fetchArtifacts(uuid: string) {
        return call<{ artifacts: Artifact[]; links: ArtifactLink[] }>(`/scanner-results/${uuid}/artifacts`)
    }

    // Lossless ELF binary-analysis records for a scan (vulnesis containers).
    function fetchBinaries(uuid: string) {
        return call<ContainerBinariesBundle>(`/scanner-results/${uuid}/binaries`)
    }

    // ─── Per-Finding detail ──────────────────────────────────────────────

    function fetchFinding(findingUuid: string) {
        return call<{ finding: Finding; triage?: Triage; snapshot?: ScannerSnapshot; scannerRun?: ScannerRun }>(`/scanner-results/finding/${findingUuid}`)
    }

    function fetchFindingCve(findingUuid: string) {
        return call<CveEnvelope>(`/scanner-results/finding/${findingUuid}/cve`)
    }

    function fetchFindingScores(findingUuid: string) {
        return call<ScoresEnvelope>(`/scanner-results/finding/${findingUuid}/scores`)
    }

    function fetchFindingExploits(findingUuid: string) {
        return call<ExploitationEnvelope>(`/scanner-results/finding/${findingUuid}/exploits`)
    }

    function fetchFindingReachability(findingUuid: string) {
        return call<FindingReachabilityBundle>(`/scanner-results/finding/${findingUuid}/reachability`)
    }

    function fetchFindingSast(findingUuid: string) {
        return call<FindingSastBundle>(`/scanner-results/finding/${findingUuid}/sast`)
    }

    function fetchFindingWiz(findingUuid: string) {
        return call<FindingWizBundle>(`/scanner-results/finding/${findingUuid}/wiz`)
    }

    function fetchFindingVex(findingUuid: string) {
        return call<VexBundle>(`/scanner-results/finding/${findingUuid}/vex`)
    }

    function fetchFindingIntroducedVia(findingUuid: string) {
        return call<{ paths: FindingIntroducedVia[] }>(`/scanner-results/finding/${findingUuid}/introduced-via`)
    }

    function fetchFindingArtifacts(findingUuid: string) {
        return call<{ artifacts: Artifact[]; links: ArtifactLink[] }>(`/scanner-results/finding/${findingUuid}/artifacts`)
    }

    function fetchFindingHistory(findingUuid: string) {
        return call<{ events: { at: number; kind: string; detail?: string }[] }>(`/scanner-results/finding/${findingUuid}/history`)
    }

    function fetchFindingAttackSurface(findingUuid: string) {
        return call<AttackSurfaceEnvelope>(`/scanner-results/finding/${findingUuid}/attack-surface`)
    }

    // The Markdown PoC behind a VERIFIED_EXPLOITABLE verdict. Lazy: only worth
    // fetching when the reader opens it, and only ever present for the handful
    // of advisories that have one.
    function fetchFindingVulnetixPoC(findingUuid: string) {
        return call<VulnetixPoCDocument>(`/scanner-results/finding/${findingUuid}/vulnetix-poc`)
    }

    function fetchAccessLog(uuid: string, page = 1, perPage = 50) {
        return call<{ entries: AccessLogEntry[]; pagination: { page: number; perPage: number; totalRows: number; totalPages: number } }>(`/scanner-results/${uuid}/access-log?page=${page}&perPage=${perPage}`)
    }

    function fetchMonitoringStatus(snapshotUuid: string) {
        return call<{ monitored: boolean }>(
            `/scanner-results/${snapshotUuid}/monitoring`,
        )
    }

    // addMonitoring links this SCA scan's ScannerRun to the org (ScannerRunMonitor).
    // No SBOM re-processing, the monitored view reads the original scan's data.
    async function addMonitoring(snapshotUuid: string) {
        const res = await call<{ monitored: boolean }>(
            `/scanner-results/${snapshotUuid}/monitoring`,
            { method: 'POST' },
        )

        if (res.data) purgeDomains(...SCAN_DOMAINS)

        return res
    }

    // removeMonitoring deletes the ScannerRun↔org link, cancelling monitoring.
    async function removeMonitoring(snapshotUuid: string) {
        const res = await call<{ monitored: boolean }>(
            `/scanner-results/${snapshotUuid}/monitoring`,
            { method: 'DELETE' },
        )

        if (res.data) purgeDomains(...SCAN_DOMAINS)

        return res
    }

    // fetchMonitored lists the org's monitored SCA scans (counts from the source scan).
    function fetchMonitored(page = 1, perPage = 20) {
        return call<{ entries: MonitoredScanEntry[]; pagination: { page: number; perPage: number; totalRows: number; totalPages: number } }>(
            `/scanner-results/monitored?page=${page}&perPage=${perPage}`,
        )
    }

    // ─── Dependency detail ───────────────────────────────────────────────
    // Every snapshot across the org's repos that contains this package
    // (deduped to the latest snapshot per repo), powering the related-repos
    // list on the Dependency detail page.
    function fetchRelatedSnapshots(name: string, ecosystem?: string) {
        const qs = new URLSearchParams({ name })
        if (ecosystem) qs.set('ecosystem', ecosystem)

        return call<RelatedSnapshotsPage>(`/dependency/related?${qs.toString()}`)
    }

    // ─── Organisation package catalog ─────────────────────────────────────
    // Org-scoped (user-JWT) so it sees the caller's real organisation, unlike
    // the vdb-api catalog which only ever sees the anonymous community org.
    function fetchOrgPackageStats() {
        return call<OrgPackageStats>('/packages/org-stats')
    }

    // ─── Scanner-results weekly histogram (52 weeks, org-scoped) ───────────
    function fetchScannerStats() {
        return call<ScannerResultsStats>('/scanner-results/stats')
    }

    // `signal` narrows to packages carrying that signal and `facets` asks for the signal
    // counts over the whole set. The server only starts filling in KEV and exploit facts
    // (a whole-inventory query) for a request that sends one of them, so a plain list
    // never costs more than it did.
    function fetchOrgPackages(params: { q?: string; ecosystem?: string; signal?: PackageSignalKey; facets?: boolean; page?: number; perPage?: number; sort?: OrgPackageSort; dir?: SortDir } = {}) {
        const qs = new URLSearchParams()
        if (params.q) qs.set('q', params.q)
        if (params.ecosystem) qs.set('ecosystem', params.ecosystem)
        if (params.signal) qs.set('signal', params.signal)
        if (params.facets) qs.set('facets', '1')
        if (params.sort) qs.set('sort', params.sort)
        if (params.dir) qs.set('dir', params.dir)
        qs.set('page', String(params.page ?? 1))
        qs.set('perPage', String(params.perPage ?? 50))

        return call<OrgPackagesPage>(`/packages/org?${qs.toString()}`)
    }

    return {
        // repo-grouped list
        fetchGroups, fetchGroupRows, fetchGroupHistory,

        // snapshot
        deleteSnapshot, fetchSnapshots, fetchSnapshot, fetchSnapshotHistory, fetchFindings,
        fetchCycloneDX, fetchIntroducedVia, fetchReachability,
        fetchSarif, fetchVex, fetchVexVersions, fetchVexDownloadUrl, mintVexVersion,
        fetchArtifacts, fetchBinaries, fetchAccessLog, fetchMonitoringStatus, addMonitoring, removeMonitoring, fetchMonitored,

        // finding detail
        fetchFinding, fetchFindingCve, fetchFindingScores,
        fetchFindingExploits, fetchFindingReachability, fetchFindingSast, fetchFindingWiz, fetchFindingVex,
        fetchFindingIntroducedVia, fetchFindingArtifacts, fetchFindingHistory, fetchFindingAttackSurface,
        fetchFindingVulnetixPoC,

        // dependency detail
        fetchRelatedSnapshots,

        // org package catalog
        fetchOrgPackageStats, fetchOrgPackages,

        // scanner-results stats
        fetchScannerStats,
    }
}

// ─────────────────────────────────────────────────────────────────────────
// Org Risk composable
// ─────────────────────────────────────────────────────────────────────────

export function useOrgRisk() {
    const auth = useVdbAuthStore()

    async function call<T>(path: string, init?: RequestInit): Promise<FetchResult<T>> {
        try {
            const resp = await fetch(`${API_BASE}${path}`, {
                ...init,
                headers: { ...auth.authHeaders(), ...(init?.headers ?? {}) },
            })

            if (resp.status === 401) {
                auth.logout()

                return { error: 'Session expired' }
            }
            if (resp.status === 405) return { notImplemented: true }
            if (resp.status === 404) {
                let body: unknown = null
                try { body = await resp.json() } catch { body = null }
                if (body && typeof body === 'object' && 'error' in body) {
                    return { notFound: true, error: String((body as Record<string, unknown>).error) }
                }

                return { notImplemented: true }
            }
            const ct = resp.headers.get('content-type') ?? ''
            let body: unknown = null
            if (ct.includes('json')) {
                try { body = await resp.json() } catch { body = null }
            }
            if (!resp.ok) {
                const msg = (body && typeof body === 'object' && 'error' in body)
                    ? String((body as Record<string, unknown>).error)
                    : `HTTP ${resp.status}`

                return { error: msg }
            }

            return { data: body as T }
        } catch (e) {
            return { error: e instanceof Error ? e.message : 'Network error' }
        }
    }

    function fetchOrgRisk(params: { page?: number; perPage?: number }) {
        const qs = new URLSearchParams()
        if (params.page) qs.set('page', String(params.page))
        if (params.perPage) qs.set('perPage', String(params.perPage))
        const suffix = qs.toString() ? `?${qs.toString()}` : ''

        return call<OrgRiskResponse>(`/packages/org-risk${suffix}`)
    }

    // Returns the URL for the CSV export endpoint. The page component should
    // fetch this URL with auth headers and write the response blob to a file
    // download (e.g. via a temporary blob URL + <a download>).
    function exportOrgRisk() {
        return `${API_BASE}/packages/org-risk/export`
    }

    return { fetchOrgRisk, exportOrgRisk }
}
