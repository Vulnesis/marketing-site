import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import { markIntentionalSignOut } from '@/composables/useBelaiSignIn'
import { parsePlanMarkers } from '@/composables/usePlanMarkers'
import { isLocalhostAuthOrigin, takeDevLoopbackVerifier } from '@/shared/dev-loopback'
import { clearRefreshStamps } from '@/lib/dashboard-cache/refresh-throttle'
import { purgeDashboardCacheDatabase } from '@/lib/dashboard-cache/storage'
import { purgeDomains } from '@/lib/dashboard-cache/invalidate'
import { SCAN_DOMAINS } from '@/lib/dashboard-cache/domains'
import type { PlanMarkers } from '@/composables/usePlanMarkers'
import type { ForgeConnection } from '@/shared/forge-connections'
import type { RegistryConnectionView } from '@/shared/registry-connections'
import { addonWriteDenial } from '@/shared/addon-write'
import { rememberCheckoutPlan } from '@/shared/ga4-client'
import type { MdmIntegration } from '@/shared/sensor-provisioning'
import type { Connector } from '@/shared/sensor-feeds'
import type { FirewallProtocolId } from '@/shared/ai-firewall-protocols'
import type { BuiltinModelBucket, BuiltinModelPerf } from '@/shared/builtin-routing'
import type { AdminConfigAudit } from '@/shared/guardian-admin'
import type { AiSchedule, AiSchedulesResponse } from '@/shared/admin-ai-schedules'

const STORAGE_KEY = 'vdb_user_jwt'
const API_BASE = '/api/site/v1'

/** The header a customer-affecting staff write carries (vdb-site requireSupportSession). */
export const SUPPORT_SESSION_HEADER = 'X-Support-Session'

const supportHeaders = (session: string): Record<string, string> => (session ? { [SUPPORT_SESSION_HEADER]: session } : {})
const VDB_JWT_ISSUER = 'urn:vulnetix:vdb'

export interface VdbJwtPayload {
    iss: string
    sub: string
    orgId: string
    exp: number
    iat?: number
    accessKey?: string
}

interface VdbJwtPayloadCandidate {
    iss?: string
    sub?: string
    orgId?: string
    exp?: number
    iat?: number
    accessKey?: string
}

interface LocalhostSessionCandidate {
    authenticated?: boolean
    token?: string
    tokenType?: string
    createdAt?: string
    expiresAt?: string
    source?: string
}

const decodeBase64Url = (value: string): string => {
    const normalized = value.replace(/-/g, '+').replace(/_/g, '/')
    const padded = normalized.padEnd(Math.ceil(normalized.length / 4) * 4, '=')

    return atob(padded)
}

export const decodeVdbJwtPayload = (token: string): VdbJwtPayload | null => {
    const parts = token.split('.')
    if (parts.length !== 3 || !parts[1]) return null

    try {
        const payload = JSON.parse(decodeBase64Url(parts[1])) as VdbJwtPayloadCandidate

        if (
            payload.iss !== VDB_JWT_ISSUER
            || typeof payload.sub !== 'string'
            || typeof payload.orgId !== 'string'
            || typeof payload.exp !== 'number'
            || payload.sub !== `urn:uuid:${payload.orgId}`
        ) {
            return null
        }

        return {
            iss: payload.iss,
            sub: payload.sub,
            orgId: payload.orgId,
            exp: payload.exp,
            iat: payload.iat,
            accessKey: payload.accessKey,
        }
    }
    catch {
        return null
    }
}

export const isCurrentVdbJwt = (token: string): boolean => {
    const payload = decodeVdbJwtPayload(token)

    return payload !== null && payload.exp > Date.now() / 1000
}

// Defined in @/shared/dev-loopback so the import runs one way; re-exported here
// because this module was its original home.
export { isLocalhostAuthOrigin }

/**
 * The .dev-session-token file is a fallback for when there is no session, never
 * an override of one. Without this check, a leftover file would clobber a fresh
 * loopback-OIDC login on the next boot and silently sign the developer in as
 * whoever that file names.
 */
export const shouldHydrateFromLocalhostSession = (
    hasCurrentJwt: boolean,
    isDev: boolean,
    origin: string,
): boolean => isDev && !hasCurrentJwt && isLocalhostAuthOrigin(origin)

/**
 * A role someone HOLDS. `admin` is retired: it can still appear on an organisation
 * that predates the retirement, so it is displayed, but it is never assignable.
 * Owners and any remaining admins can manage members; members cannot.
 */
export type VdbOrgRole = 'owner' | 'admin' | 'developer' | 'member'

/** A role a service account may hold. The server accepts these three for a service account and never gives developer to a person. */
export type VdbServiceAccountRole = 'member' | 'developer' | 'owner'

/** A role that can be GIVEN to someone. Never `admin`; the server refuses it. */
export type VdbAssignableRoleName = 'owner' | 'developer' | 'member'

/** One entry of the list the server returns for the signed-in caller. */
export interface VdbAssignableRole {
    role: VdbAssignableRoleName
    label: string
}

/**
 * A principal of an organisation.
 *
 * `kind` is the load-bearing field. A human signs in as themselves and their
 * actions are attributable to a person. A service account is NOT a person: it has
 * no email, it cannot sign in, and it exists to hold a credential for CI. Showing
 * them the same way is how an offboarded employee's key keeps working under a name
 * that now belongs to nobody, so the UI must make the difference unmissable.
 */
export interface VdbOrgMember {
    principalUuid: string

    /** the person's email, or `<org-slug>:<name>` for a service account */
    name: string
    kind: 'human' | 'service_account'
    role: VdbOrgRole
    isActive: boolean
    isSelf: boolean
    createdAt: number
}

/** Somebody whose email domain matches this org but who was never invited. */
export interface VdbPendingRequest {
    userPk: number
    email: string
}

export interface VdbInvitation {
    pk: string
    email: string
    role: VdbOrgRole
    expires?: string
}

export interface VdbMembersResponse {

    /** the org slug: the mail domain, or u-xxxxxxxx for a personal org */
    org: string

    /** the CALLER's role */
    role: VdbOrgRole

    /**
     * The roles the caller may give to someone. The page offers exactly these and
     * keeps no list of its own, so a rule change on the server needs no page change.
     */
    assignableRoles: VdbAssignableRole[]
    members: VdbOrgMember[]
    pending: VdbPendingRequest[]
    invitations: VdbInvitation[]
}

/** Returned exactly once, at create or rotate. The secret is never readable again. */
export interface VdbServiceAccountCredentials {
    principalUuid: string
    name: string
    kind: 'service_account'
    secret: string
    apiKey: string
    /** member, developer or owner. Absent on a server older than the developer role, which means member. */
    role?: VdbServiceAccountRole
}

export function formatApiError(data: any, fallback: string): string {
    if (data?.error === 'maintenance_mode' && data?.message) return data.message
    
    return data?.message || data?.error || fallback
}

export interface VdbAccount {
    orgId: string
    name: string
    displayName?: string
    isActive: boolean
    maxRequestsPerDay: number
    apiKey: string
    secretMasked: string
    plan: string
    subscriptionStatus: string

    // The org's own email domain(s). When set, contributors whose commit email
    // matches are classed as internal on the Contributors page; everyone else is
    // external. Accepts one domain or a comma/newline-separated list.
    companyEmailDomain?: string

    /** Platform IaC Drift protection (GET /v1/config/drift-protection has the full answer). Seeds the console before that read answers. */
    driftProtection?: boolean
}

export interface VdbUsageEntry {
    uuid: string
    orgId: string
    routePath: string
    method: string
    statusCode: number
    timestamp: number
    responseTime: number
    ipAddress: string
}

export interface VdbMfaDevice {
    model: string
    pk: string
    name: string
    kind: string
    created: string
    lastUsed: string
}

export interface VdbKeyAllocation {
    included: number
    used: number
    canProvisionFree: boolean
    perKeyConfigured: boolean
}

export interface VdbTeamBreakdown {
    orgId: string
    name: string
    lastDay: number
    maxRequestsPerDay: number
}

export interface VdbUsageData {
    plan: string
    limits: { maxRequestsPerDay: number }
    usage: { today: number; total: number }
    pagination: { page: number; perPage: number; totalRows: number; totalPages: number }
    entries: VdbUsageEntry[]
    teamBreakdown?: VdbTeamBreakdown[]
}

export interface VdbPurgeScanDataResponse {
    state?: string
    deletedFindings?: number
    deletedSnapshots?: number
    deletedDependencies?: number
    deletedAiInventory?: number
    deletedCryptoInventory?: number
    deletedInsights?: number
    deletedUploads?: number
    deletedBinaries?: number
    deletedMalwareRecords?: number
    deletedRagEmbeddings?: number
    deletedObjects?: number
    error?: string
}


export interface VdbUploadProgress {
    stage: string
    message: string
    current?: number
    total?: number
    percent?: number
}

export interface VdbUploadEntry {
    uuid: string
    filename: string
    format: string
    specVersion?: string
    size: number
    uploadedAt: number
    processingState: string
    errorMessage?: string
    progressDetails?: VdbUploadProgress | null
    findingCount: number
    distinctVulnCount?: number
    componentCount?: number
    prodComponentCount?: number
    directDeps?: number
    directProdDeps?: number
    transitiveDeps?: number
    transitiveProdDeps?: number
    appName?: string
    appVersion?: string

    // IngestionSnapshot.uuid produced when this upload was processed; links to
    // the full scanner report at /resolve/scanner-results/:snapshotUuid. Absent
    // until processing succeeds.
    snapshotUuid?: string

    // The owner/name a scan tied this upload to (ScannerRun.repoName); absent
    // when none did.
    repo?: string
}

export interface AibomScanEntry {
    uuid: string
    createdAt: number
    repoName: string
    branchName: string
    commitSha: string
    catalogVersion: string
    toolName: string
    toolVersion: string
    componentCount: number
    toolCount: number
    libraryCount: number
    modelCount: number
}

export interface AibomInventoryResponse {
    entries: AibomScanEntry[]
    pagination: { page: number; perPage: number; total: number; totalPages: number }
}

// Org-wide AIBOM roll-up. Every count is DISTINCT BY NAME over the latest scan
// of each repository: summing the per-snapshot counts double-counts the same
// agent/SDK/model once per re-scan.
export interface AibomRepoSummary {
    repoName: string
    scanUuid: string
    createdAt: number
    branches: string[]
    snapshots: number
    agents: number
    sdks: number
    models: number
    conventions: number
}

export interface AibomSummaryResponse {
    totalScans: number
    totalRepos: number
    latestScanAt: number
    agents: number
    sdks: number
    models: number
    conventions: number
    repos: AibomRepoSummary[]
}

export interface AibomEvidenceItem {
    method: string
    category?: string
    locator?: string
    snippet?: string
}

export interface AibomComponentItem {
    uuid: string
    componentType: string
    category: string
    name: string
    group?: string
    publisher?: string
    version?: string
    purl?: string
    toolId?: string
    libraryId?: string
    provider?: string
    family?: string
    viaSdk?: string
    task?: string
    modelArchitecture?: string
    known?: boolean
    occurrences?: number
    confidence?: string
    toolType?: string
    homepage?: string
    languages?: string

    // IaC infra + data attributes.
    image?: string
    imageTag?: string
    dataKind?: string
    dataSource?: string
    mountPath?: string
    confidenceGap?: boolean
    gapReason?: string
    evidence: AibomEvidenceItem[]

    // Standing under the org's AI Firewall Govern rules, computed server-side
    // from the live policy on every read. Absent when the API predates it.
    govern?: AiGovernLabel
}

export interface AiGovernLabel {
    label: 'allowed' | 'denied' | 'ungoverned'
    // The policy that decided it: 'provider_policy', 'model_policy', or a
    // capability rule type such as 'tool_deny'.
    ruleType?: string
    ruleName?: string
}

export interface EUAIActEvidenceItem {
    component: string
    kind: string
    detail: string
    link?: string
    refId?: string
}

export interface EUAIActMapping {
    framework: string
    article: string
    title: string
    obligation: string
    status: 'satisfied' | 'partial' | 'gap' | 'informational' | 'not-applicable'
    rationale: string
    evidence: EUAIActEvidenceItem[]
    gaps?: string[]
}

export interface EUAIActSummary {
    framework: string
    satisfied: number
    partial: number
    gap: number
    informational: number
    notApplicable: number
    articles: number
}

export interface EUAIActFrameworkBlock {
    framework: string
    summary?: EUAIActSummary
    mappings: EUAIActMapping[]
}

export interface NISTSubcategoryMapping {
    function: string
    id: string
    title: string
    outcome: string
    status: 'satisfied' | 'partial' | 'gap' | 'informational' | 'not-applicable'
    rationale: string
    evidence: EUAIActEvidenceItem[]
    gaps?: string[]
}

export interface NISTFunctionMapping {
    function: string
    title: string
    description: string
    subcategories: NISTSubcategoryMapping[]
}

export interface NISTFrameworkBlock {
    framework: string
    summary?: EUAIActSummary & { subcategories?: number }
    functions: NISTFunctionMapping[]
}

export interface ISOControlMapping {
    category: string
    id: string
    title: string
    objective: string
    status: 'satisfied' | 'partial' | 'gap' | 'informational' | 'not-applicable'
    rationale: string
    evidence: EUAIActEvidenceItem[]
    gaps?: string[]
}

export interface ISOCategoryMapping {
    category: string
    title: string
    description: string
    controls: ISOControlMapping[]
}

export interface ISOFrameworkBlock {
    framework: string
    summary?: EUAIActSummary & { controls?: number }
    categories: ISOCategoryMapping[]
}

// The compliance block carries one entry per framework the inventory evidences.
export interface AibomComplianceBlock {
    euAiAct?: EUAIActFrameworkBlock
    nistAiRmf?: NISTFrameworkBlock
    iso42001?: ISOFrameworkBlock
}

export interface OWASPCweCount {
    cweId: number
    name?: string
    total: number
    open: number
}

export interface OWASPCategoryMapping {
    framework: string
    code: string
    name: string
    description: string
    status: 'satisfied' | 'partial' | 'gap' | 'informational' | 'not-applicable'
    rationale: string
    evidence: EUAIActEvidenceItem[]
    gaps?: string[]
    findingTotal: number
    findingOpen: number
    bySeverity?: Record<string, number>
    topCwes?: OWASPCweCount[]
}

// Program-level controls that qualify every OWASP category verdict: how broad
// the analysis was, whether results were reviewed, whether reachability
// narrowed them, whether the build gate enforced the outcome, and how
// remediation order is decided.
export interface OWASPAssuranceRow {
    id: string
    title: string
    statement: string
    status: 'satisfied' | 'partial' | 'gap' | 'informational' | 'not-applicable'
    rationale: string
    evidence: EUAIActEvidenceItem[]
}

export interface OWASPUnmapped {
    findingsWithoutCwes: number
    // Findings that carry CWEs, none of which land in the Top 10 taxonomy.
    // Without this the panel could not reconcile: findingsWithoutCwes plus the
    // category memberships did not account for every finding in scope.
    findingsWithAllCwesUnmapped: number
    unmappedCwes?: OWASPCweCount[]
    findingTotal: number
    // Distinct open findings in scope. The categories are memberships — 36 CWEs
    // sit in more than one category — so summing their findingOpen for a
    // headline double-counts. Optional: a payload cached before this field
    // existed has no value for it.
    findingOpen?: number
    openBySeverity?: Record<string, number>
}

// Assessor-set per-control state (PCI DSS ROC and future assessor-driven
// frameworks). `detail.procedures` is keyed by testing-procedure id.
export interface ComplianceAssessment {
    controlId: string
    status: string
    method?: string
    detail?: {
        procedures?: Record<string, { reportingDetails: string; updatedAt: number }>
        scopeConfirmed?: string[]
    }
    updatedByEmail: string
    updatedAt: number
}

export interface PcidssRequirementMap {
    id: string
    displayStatus: string
    assessment: ComplianceAssessment | null
}

export interface PcidssFamilyMap {
    id: string
    title: string
    suggestedStatus: string
    autoEvidence: EUAIActEvidenceItem[]
    requirements: PcidssRequirementMap[]
}

export interface PcidssSummary {
    framework: string
    satisfied: number
    partial: number
    gap: number
    informational: number
    notApplicable: number
    requirements: number
    assessed: number
    // Rows a person actually touched, and rows still carrying the machine seed.
    // "assessed" counts both, so a report nobody has opened reports its seeds as
    // progress.
    assessedByPerson: number
    prefilledUnreviewed: number
    inPlace: number
    notInPlace: number
    notTested: number
    compensating: number
    customized: number
}

export interface CoverageToolInfo {
    name: string
    vendor?: string
    firstParty: boolean
    runCount: number
    lastSeen: number
}

export interface CoverageCategoryRow {
    category: string
    label: string
    runCount: number
    snapshotCount: number
    lastRunAt: number
    tools?: CoverageToolInfo[]
    reposCovered: number
    reposInScope: number
    findings: { ingested: number; prioritized: number }
    status: 'satisfied' | 'partial' | 'gap' | 'informational' | 'not-applicable'
    rationale: string
    evidence: EUAIActEvidenceItem[]
    thirdPartyTools?: CoverageToolInfo[]
    unclassifiedRuns?: { uuid: string; toolName?: string; runCategory?: string; reason: string }[]
}

export interface CoverageSummary {
    framework: string
    satisfied: number
    partial: number
    gap: number
    informational: number
    notApplicable: number
    categories: number
    totalRuns: number
    thirdPartyTools: number
    unclassified: number
}

export type ReportMetric = string | number | boolean

export interface ExposureSeriesPoint {
    t: number
    v: number
}

export interface ExposureSection {
    id: string
    title: string
    statement: string
    status: 'satisfied' | 'partial' | 'gap' | 'informational' | 'not-applicable'
    rationale: string
    evidence: EUAIActEvidenceItem[]
    metrics?: Record<string, ReportMetric>
    series?: { name: string; points: ExposureSeriesPoint[] }[]
    /** What stopped the section reaching satisfied. */
    gaps?: string[]
}

export interface ExposureAttackTechnique {
    techniqueId: string
    name: string
    url?: string
    tactics?: string[]
    findingCount: number
}

export interface ExposureAttack {
    mappedFindings: number
    tacticCounts?: Record<string, number>
    topTechniques?: ExposureAttackTechnique[]
}

export interface ExposureSummary {
    framework: string
    satisfied: number
    partial: number
    gap: number
    informational: number
    notApplicable: number
    sections: number
    openKev: number
}

export interface CraControl {
    id: string
    title: string
    statement: string
    status: 'satisfied' | 'partial' | 'gap' | 'informational' | 'not-applicable'
    rationale: string
    evidence: EUAIActEvidenceItem[]
    gaps?: string[]
}

export interface CraSection {
    id: string
    title: string
    description?: string
    controls: CraControl[]
}

export interface CraSummary {
    framework: string
    satisfied: number
    partial: number
    gap: number
    informational: number
    notApplicable: number
    controls: number
    openKev: number
    /** Size of the regulation, so the page can state the assessed fraction. */
    regulationObligations?: number
}

// ── ISO/IEC 27001:2022 (Statement of Applicability) ──────────────────────────

// One DSOMM activity referenced from an ISO 27001 control, so the two reports
// cross-reference each other.
export interface DsommIsoRef {
    id: string
    name: string
    level: number
    dimension: string
    subDimension: string
}

export interface Iso27001Control {
    id: string
    title: string
    statement: string
    guidance: string
    displayStatus: 'satisfied' | 'partial' | 'gap' | 'informational' | 'not-applicable'
    suggestedStatus: 'satisfied' | 'partial' | 'gap' | 'informational' | 'not-applicable'
    rationale?: string
    autoEvidence: EUAIActEvidenceItem[]
    gaps?: string[]
    assessment: ComplianceAssessment | null
    dsommRefs?: DsommIsoRef[]

    // A status plus supporting text or an attached file. An SoA row without
    // justification does not survive an audit, so the tracker counts this.
    documented: boolean
}

export interface Iso27001Theme {
    id: string
    title: string
    description?: string
    annexA: boolean
    controls: Iso27001Control[]
}

export interface Iso27001ThemeProgress {
    id: string
    title: string
    annexA: boolean
    total: number
    implemented: number
    partiallyImplemented: number
    notImplemented: number
    notApplicable: number
    unassessed: number
    documented: number
    prefilledUnreviewed: number
    // Controls Vulnesis could put evidence behind — the assessor's starting
    // point for the theme. Named suggestedSatisfiable until it was rendered:
    // it read as a claim the controls could be satisfied, and counted partial
    // suggestions among them.
    telemetryEvidenced: number
}

export interface Iso27001Summary {
    framework: string
    satisfied: number
    partial: number
    gap: number
    informational: number
    notApplicable: number
    controls: number
    annexAControls: number
    clauseRequirements: number
    assessed: number
    documented: number
    implemented: number
    partiallyImplemented: number
    notImplemented: number
    excluded: number
    /** Exclusions with no justification and no attached file — clause 6.1.3 d). */
    excludedUndocumented?: number
    unassessed: number
    prefilledUnreviewed: number
    // How many controls Vulnesis could put machine evidence behind, and the
    // themes it cannot evidence at all. More than half the standard is outside
    // what any scanner can see, and the report said so nowhere.
    telemetryEvidenced: number
    themesWithoutTelemetry?: string[]
    nextUnassessed: string[]
    byTheme: Iso27001ThemeProgress[]
    dsommUnmappedControls: string[]
}

// ── OWASP DSOMM (maturity) ───────────────────────────────────────────────────

export interface DsommActivityState {
    id: string
    level: number
    displayStatus: 'satisfied' | 'partial' | 'gap' | 'informational' | 'not-applicable'
    suggestedStatus: 'satisfied' | 'partial' | 'gap' | 'informational' | 'not-applicable'
    rationale?: string
    autoEvidence: EUAIActEvidenceItem[]
    gaps?: string[]
    assessment: ComplianceAssessment | null

    // At or below the effective target level for its area.
    inTarget: boolean

    // In target and not implemented: the work the target implies.
    isGap: boolean
}

export interface DsommLevelProgress {
    level: number
    total: number
    implemented: number
    partiallyImplemented: number
    notImplemented: number
    notApplicable: number
    unassessed: number
    /** Over the activities actually assessed — read with assessedCoverage. */
    attainment: number
    /** Share of applicable activities that carry an assessment. */
    assessedCoverage?: number
}

export interface DsommSubDimension {
    name: string
    targetLevel: number
    score: number
    gaps: number
    byLevel: DsommLevelProgress[]
    activities: DsommActivityState[]
}

export interface DsommDimension {
    name: string
    targetLevel: number
    score: number
    gaps: number
    byLevel: DsommLevelProgress[]
    subDimensions: DsommSubDimension[]
}

export interface DsommRadarAxis {
    axis: string
    current: number
    target: number
}

export interface DsommSummary {
    framework: string
    satisfied: number
    partial: number
    gap: number
    informational: number
    notApplicable: number
    activities: number
    assessed: number
    implemented: number
    partiallyImplemented: number
    notImplemented: number
    excluded: number
    unassessed: number
    prefilledUnreviewed: number
    score: number
    targetGaps: number
    activitiesWithoutIso: number
    radar: DsommRadarAxis[]
    radarDetailed: DsommRadarAxis[]
    byLevel: DsommLevelProgress[]
    nextUnassessed: string[]
}

// Per-report maturity targets, keyed by dimension name and by
// "dimension/sub-dimension". The sub-dimension key wins.
export type DsommTargets = Record<string, number>

// ── Compliance reports ───────────────────────────────────────────────────────

export type ComplianceFramework = 'eu_ai_act' | 'nist_ai_rmf' | 'iso_42001' | 'owasp_top_10' | 'pci_dss' | 'coverage' | 'exposure' | 'eu_cra' | 'iso_27001' | 'owasp_dsomm'

// Framework-agnostic per-report settings bag. OWASP DSOMM stores its per-domain
// maturity targets here.
export interface ComplianceReportSettings {
    targets?: DsommTargets
}

export interface ComplianceReport {
    uuid: string
    framework: ComplianceFramework
    name: string
    periodStart: number
    periodEnd: number
    context?: string
    archived: boolean
    createdByEmail: string
    createdAt: number
    updatedAt: number
    scopeCount?: number
    settings?: ComplianceReportSettings
}

export interface ComplianceScopeEntry {
    githubRepositoryId?: number
    repoName?: string
    collectionUuid?: string
}

export interface ComplianceNote {
    uuid: string
    controlId?: string
    body: string
    authorEmail: string
    archived: boolean
    createdAt: number
}

export interface ComplianceManualEvidence {
    uuid: string
    controlId?: string
    title: string
    artifactUuid?: string
    fileName?: string
    fileSize?: number
    contentType?: string
    reportingPeriodStart?: number
    reportingPeriodEnd?: number
    contextText?: string
    archived: boolean
    uploadedByEmail: string
    createdAt: number
}

// Evidence-map response: a discriminated union by `kind`.
export interface ComplianceEvidenceMap {
    framework: ComplianceFramework
    kind: 'articles' | 'functions' | 'categories' | 'owasp' | 'pcidss' | 'coverage' | 'exposure' | 'cra' | 'iso27001' | 'dsomm'
    /**
     * Set when an evidence source failed to load. Every counter defaults to
     * zero, and zero counters look exactly like a healthy organization, so a
     * failed query renders as a clean posture unless this is shown.
     */
    dataIntegrityNote?: string
    // annexAControls (ISO 42001) and frameworkTotal (NIST AI RMF) are the sizes
    // of the standard itself, sent so the page can state the mapped fraction
    // instead of hard-coding how big the standard is.
    // annexAMapped/clauseMapped are the numerators the ISO 42001 page states:
    // counted server-side per category, because that report carries both Annex
    // A controls and the management-system clauses, and summing every category
    // would make clause coverage read as Annex A coverage.
    summary?: (EUAIActSummary & { subcategories?: number; controls?: number; annexAControls?: number; annexAMapped?: number; clauseMapped?: number; clauseControls?: number; frameworkTotal?: number }) | PcidssSummary | CoverageSummary | ExposureSummary | CraSummary | Iso27001Summary | DsommSummary
    mappings?: EUAIActMapping[]
    functions?: NISTFunctionMapping[]
    categories?: ISOCategoryMapping[] | CoverageCategoryRow[]
    owaspCategories?: OWASPCategoryMapping[]
    owaspUnmapped?: OWASPUnmapped
    owaspAssurance?: OWASPAssuranceRow[]
    families?: PcidssFamilyMap[]
    sections?: ExposureSection[]
    attack?: ExposureAttack
    craSections?: CraSection[]
    themes?: Iso27001Theme[]
    dimensions?: DsommDimension[]

    // DSOMM only: the report's stored maturity targets, echoed back so the UI can
    // render the target rings without a second request.
    targets?: DsommTargets
    controlEvidence?: Record<string, ComplianceManualEvidence[]>
    controlNotes?: Record<string, number>

    // Dispositioned findings excluded from the open risk surface (risk-oriented
    // frameworks only; the AI-governance trio omit this and credit disposition
    // as control evidence instead).
    triageExcluded?: TriageExcludedCounts
}

export interface TriageExcludedCounts {
    falsePositive: number
    notAffected: number
    suppressed: number
}

export interface AibomInventoryDetail {
    scan: AibomScanEntry & { specVersion: string; serialNumber: string; toolVendor: string }
    agents: AibomComponentItem[]
    services: AibomComponentItem[]
    conventions: AibomComponentItem[]
    sdks: AibomComponentItem[]
    models: AibomComponentItem[]

    // Infrastructure (IaC serving runtimes, training, vector DBs, accelerators,
    // agent platforms) and data (datasets / model artifacts), previously
    // dropped from the GUI even though the CLI produces them.
    infrastructure?: AibomComponentItem[]
    data?: AibomComponentItem[]
    infraCount?: number
    dataCount?: number

    // Components an ignore rule covers are dropped server-side and never
    // appear in the arrays above; only the count is reported, so the page can
    // say how many were withheld without naming what a rule exists to hide.
    ignoredCount?: number

    // AI Firewall Govern rollup for the components that are shown.
    governCounts?: { allowed: number; denied: number; ungoverned: number }
    governGuardrailCount?: number
    governConfigured?: boolean

    // EU AI Act evidence mapping: present for Pro orgs; complianceProOnly
    // marks the Pro upsell for everyone else.
    compliance?: AibomComplianceBlock
    complianceProOnly?: boolean
}

export interface CbomScanEntry {
    uuid: string
    createdAt: number
    repoName: string
    branchName: string
    commitSha: string
    catalogVersion: string
    toolName: string
    toolVersion: string
    componentCount: number
    algorithmCount: number
    certificateCount: number
    libraryCount: number
    quantumVulnerable: number
    quantumSafe: number
    deprecated: number
    hybrid: number
}

export interface CbomInventoryResponse {
    entries: CbomScanEntry[]
    pagination: { page: number; perPage: number; total: number; totalPages: number }
}

export interface CbomEvidenceItem {
    method: string
    category?: string
    locator?: string
    snippet?: string
}

export interface CbomComponentItem {
    uuid: string
    componentType: string
    category: string
    assetType?: string
    name: string
    spdxId?: string
    oid?: string
    primitive?: string
    parameterSetIdentifier?: string
    classicalSecurityLevel?: number
    nistQuantumSecurityLevel?: number
    pqcStatus?: string
    provider?: string
    languages?: string
    purl?: string
    confidence?: string
    standards?: Record<string, string>
    evidence: CbomEvidenceItem[]

    // Covered by an active ignore rule. Unlike the AI inventory — where an
    // ignored component is dropped server-side — crypto components are sent
    // annotated so the page can hide them behind a "Show ignored" toggle and
    // keep the rule auditable from where it was created. The scan's counters
    // already exclude them.
    ignored?: boolean
    ignoreUuid?: string
    ignoreReason?: string
    ignoreType?: string
}

export interface CbomInventoryDetail {
    scan: CbomScanEntry & { specVersion: string; serialNumber: string; toolVendor: string }
    algorithms: CbomComponentItem[]
    certificates: CbomComponentItem[]
    keys: CbomComponentItem[]
    libraries: CbomComponentItem[]
    ignoredCount?: number
}

export interface VdbUploadsResponse {
    entries: VdbUploadEntry[]
    pagination: { page: number; perPage: number; totalRows: number; totalPages: number }
}

export interface VdbFindingEntry {
    uuid: string
    detectionTitle: string
    packageName: string
    packageVersion?: string
    packageEcosystem?: string
    source: string
    category: string
    cvssScore: string
    cvssSeverity?: string
    isKev: boolean
    malicious?: boolean
    triageState?: string
}

export interface VdbFindingsResponse {
    findings: VdbFindingEntry[]
    total: number
    page: number
    perPage: number
}

export interface VdbSbomMeta {
    componentName: string
    componentVersion: string
    componentPurl: string
    componentType: string
    packageManager: string
    ecosystem: string
    toolName: string
    specVersion: string
    totalComponents: number
}

export interface VdbDepVulns {
    critical: number
    high: number
    medium: number
    low: number
    total: number
}

export interface VdbDirectDep {
    purl: string
    name: string
    version: string
    scope: string
    scopeLabel: string
    ecosystem: string
    transitiveCount: number
    vulns: VdbDepVulns
    treeVulns: VdbDepVulns
}

export interface VdbDepsResponse {
    meta: VdbSbomMeta
    direct: VdbDirectDep[]
    tree: Record<string, string[]>
}

export interface VdbRegisterResult {
    orgId: string
    secret: string
    apiKey: string
    jwt: string

    /** The plan bought (TierKey, `teams` for Business), from GET /v1/subscribe/complete; absent when the server could not name it. */
    plan?: string
}

export interface IntegrationSlack {
    id: string
    workspaceId: string
    workspaceName: string | null
    channelId: string
    channelName: string | null
    isActive: boolean
    createdAt: number
}

export interface IntegrationWebhook {
    id: string
    label: string
    webhookUrl: string
    isActive: boolean
    createdAt: number
}

export interface IntegrationGitHubApp {
    id: string
    installationId: number
    accountLogin: string | null
    accountType: string | null
    isActive: boolean
    createdAt: number

    /**
     * Verified against GitHub on every /integrations read, using the App's own
     * JWT: `isActive` above is only what we stored at install time. 'unknown'
     * means the check could not run (GitHub unreachable, or the App credentials
     * are absent in this environment), never that the install is broken.
     */
    tokenStatus?: 'valid' | 'invalid' | 'suspended' | 'unknown'
    checkedAt?: number
}

/**
 * A connected AWS account. At most one per organisation, the shared
 * `VdbAwsSsoConfig` row is unique on the org, but it is carried as a list so
 * the catalogue board can count it the same way it counts every other provider.
 */
export interface IntegrationAwsConnection {
    id: string

    /** 'sso' (IAM Identity Center) or 'iam_user' (a legacy access key). */
    kind: 'sso' | 'iam_user'
    startUrl: string
    region: string
    accountId?: string
    accountName?: string
    roleName?: string

    /** The access key id only, the secret never leaves the server. */
    accessKeyId?: string

    /** Opt-in to the private reporting path. */
    advancedNetworking: boolean

    /** An account and permission set have been chosen. */
    connected: boolean

    /** The cross-account role exists, so access no longer needs an SSO session. */
    persistent: boolean

    /**
     * The account choice still stands but the SSO token has lapsed. Only ever
     * true before the role exists, after that the token is irrelevant.
     */
    sessionExpired: boolean
}

/** One resource in the provisioning checklist. */
export interface AwsProvisionStep {
    id: string
    label: string
    status: 'pending' | 'running' | 'ok' | 'failed'
    message?: string
}

export interface AwsProvisionStatus {
    state: 'not_started' | 'in_progress' | 'complete' | 'failed'

    /** What to POST next, or '' when there is nothing to do. The server owns
     *  the sequencing so the drawer does not have to reimplement it. */
    nextPhase: string
    steps: AwsProvisionStep[]
}

/** One read-access check from the verification endpoint. */
export interface AwsVerifyCheck {
    id: string
    label: string
    status: 'ok' | 'warn' | 'fail'
    message: string
}

/**
 * Whether the probe running in the customer's account is behind.
 *
 * `deployedVersion` is read back out of the staged bundle's S3 key, which the
 * pipeline stack carries as a parameter, so this costs one DescribeStacks and
 * never invokes anything in their account.
 */
export interface AwsProbeVersion {
    deployedVersion: string
    availableVersion: string
    upgradeAvailable: boolean

    /** The deployed key did not parse. Reported rather than guessed. */
    unknown?: boolean

    /**
     * Taking this update widens what the function can read in the customer's
     * account, so the drawer explains it before offering the button.
     *
     * Answered from what is attached to the execution role right now, not
     * inferred from a version string, and it fails closed: if the role cannot
     * be read the answer is "yes", so the consent copy shows.
     */
    grantsNewPermissions?: boolean

    /**
     * WHICH expansion this is: `analyser`, `wiz`, `waf`, `compute`, `artifacts`, `network-logs`, `eks-workloads`.
     *
     * The boolean above says only that something widens; this says what, so the
     * consent list can describe the permission actually being granted. Without
     * it the drawer described the analyser's managed policies whatever the real
     * cause was — and a consent prompt that names the wrong permission is worse
     * than none, because it looks like it was read.
     */
    newPermissionReasons?: string[]

    /**
     * Whether the function in the account is running the Wiz verification pass.
     *
     * Read from the stack parameter, so it describes what is deployed rather
     * than what the organisation has connected. The gap between the two is what
     * the Wiz drawer asks the operator to close.
     */
    wizVerificationDeployed?: boolean

    /**
     * Whether the deployed function is running the WAF pass, read from the
     * stack parameter like the Wiz flag above.
     *
     * Deployed, not wanted: the WAF tab has to explain an empty table, and only
     * what is actually running in the account can explain it. "You asked for
     * this" and "this is collecting" are different statements.
     */
    wafCollectionDeployed?: boolean

    /** Whether the deployed function is running the compute pass, read the same way. */
    computeCollectionDeployed?: boolean

    /** Whether the deployed function also reads inside images and Lambda code. */
    artifactsCollectionDeployed?: boolean

    /** Whether the deployed function matches network logs against indicators. */
    networkLogsDeployed?: boolean
    eksWorkloadsDeployed?: boolean

    /**
     * Whether an AWS account is connected at all.
     *
     * Separates "no account" from "connected, stack not deployed yet" — both
     * used to arrive as an empty deployedVersion, and they need different copy:
     * one is an invitation, the other is a wait.
     */
    connected?: boolean
}

/**
 * One AWS account Vulnesis is connected to.
 *
 * Customers do not have "an AWS account" — production and a sandpit at the very
 * least, and usually several production accounts. The label carries the number
 * as well as the alias always, because aliases are not unique and two accounts
 * called "production" is normal in an organisation that grew by acquisition.
 */
export interface IntegrationAwsAccount {
    accountId: string
    accountName?: string
    label: string

    connectorKind: string
    enabled: boolean

    roleName?: string
    crossAccountRoleArn?: string

    /** Vulnesis can act in this account on its own: the cross-account role exists. */
    connected: boolean

    /** '' | queued | deploying | deployed | failed. */
    stackStatus?: string
    deployedVersion?: string
    lastDeployedAt?: number
    lastSweepAt?: number
    /** Why the last deploy or sweep failed. Cleared on success. */
    lastError?: string
}

/** The IAM policy a customer attaches before handing over an access key. */
export interface AwsPolicyDocument {
    policyName: string
    accountId: string
    policy: string
}

/**
 * Everything an administrator needs to build the deploy role by hand, for the
 * accounts where Vulnesis is not allowed to create it.
 *
 * `trustPolicy` is absent when no permission set exists to resolve the
 * principal from, a trust policy naming the wrong ARN is the one mistake in
 * this procedure that produces no error anywhere, so a placeholder is worse
 * than nothing and the guide sends them to Identity Center first instead.
 */
export interface AwsDeployRoleGuide {
    roleName: string
    policyName: string
    tagKey: string
    tagValue: string

    /** The inline policy, generated from what the stacks actually need. */
    permissionsPolicy: string

    trustPolicy?: string

    /** The identity the trust policy names. */
    principal?: string

    /** False when the trust falls back to the account rather than one identity. */
    principalExact?: boolean

    iamConsoleUrl: string
    identityCenterUrl: string
}

/**
 * The state of `VulnetixCloudscanDeploy` in one account.
 *
 * `reason` is what the wizard branches on, and the one worth reading twice is
 * `no_permission_set`: the access portal sign-in reaches IAM Identity Center
 * and nothing else, so with no permission set assigned there is no credential
 * to create anything with and the offer cannot be made at all.
 */
export interface AwsDeployRole {
    roleName: string
    roleArn: string

    /** Permission sets the account offers, the credentials we could act with. */
    candidates: string[]

    exists: boolean

    /** Exists *and* this session can step into it. The only state that counts. */
    adoptable: boolean

    reason: 'ready' | 'stale_policy' | 'absent' | 'not_trusted' | 'no_permission_set' | 'unknown'

    /**
     * Whether the attached policy still grants everything the stacks need.
     * Undefined when the permission set could not read IAM: "we could not
     * look" is not "it is broken".
     */
    policyCurrent?: boolean

    /** Required actions the live role is missing, when it is behind. */
    missingActions?: string[]

    /** The permission set the answer was worked out with. */
    checkedVia?: string

    /** Absent once the role is adoptable: there is nothing left to do by hand. */
    manual?: AwsDeployRoleGuide
}

/** What creating the deploy role produced. */
export interface AwsDeployRoleResult {
    roleName: string
    roleArn: string

    /** The permission set that turned out to be allowed to create it. */
    viaRoleName: string

    /** False when the role was already there and was only repaired. */
    created: boolean

    adoptable: boolean

    /** Set when the trust had to be widened to the account. */
    note?: string
}

/**
 * A connected Wiz tenant. At most one per organisation.
 *
 * The client secret is absent by construction: it is KMS-encrypted on write and
 * no endpoint returns it, so there is no field for it here to be tempted by.
 */
export interface WizConnection {
    id: string
    clientId: string

    /** The datacenter segment of the API host: "us17" in api.us17.wiz.io. */
    tenantDatacenter: string

    /** What the token grant said the service account holds, so a missing
     *  admin:audit is diagnosable without asking the customer to go and look. */
    scopes?: string

    lastVerifiedAt?: number
    lastSyncedAt?: number

    /** Why the last pass failed. Cleared on success, a stale error reads as a
     *  live one. */
    lastSyncError?: string

    syncEnabled: boolean
    createdAt: number
    updatedAt: number

    /** The stored ciphertext will not decrypt, which happens legitimately after
     *  an org migration re-keys the row. Ask for the secret again; never a 500. */
    secretUnreadable?: boolean
}

/** What one ingest pass did, and what it did not manage to do. */
export interface WizSyncResult {
    scannerRunUuid: string
    resources: number
    issues: number
    vulnerabilityFindings: number
    findingsCreated: number
    findingsUpdated: number

    /** Datasets that hit the page ceiling. A partial pass that says so beats one
     *  that looks complete. */
    truncated?: string[]

    /** Whether the probe was asked to verify what this pass ingested. False is
     *  not a failed sync: it is why nothing would be verified yet. */
    verificationDispatched: boolean

    startedAt: number
    finishedAt: number
}

/**
 * Where a customer's Wiz integration stopped.
 *
 * Four things can break and they look identical from the console: no
 * connection, rejected credentials, ingest not running, verification not
 * running. These are the numbers that tell them apart.
 */
export interface AdminWizDiagnostics {
    orgUuid: string
    saasOrgId?: string

    /** False for most customers, and that is an answer rather than a fault. */
    connected: boolean

    clientId?: string
    tenantDatacenter?: string
    scopes?: string
    syncEnabled: boolean

    lastVerifiedAt?: number
    lastSyncedAt?: number
    lastSyncError?: string

    /** The stored ciphertext will not decrypt, ours to fix, not Wiz's. */
    secretUnreadable?: boolean

    // What has been ingested.
    resources: number
    issues: number
    issuesOpen: number
    vulnerabilityFindings: number
    findings: number
    lastScannerRunUuid?: string
    lastScannerRunAt?: number

    // What has been verified.
    verifications: number
    byVerdict?: Record<string, number>
    lastVerifiedRun?: string
    lastVerificationAt?: number
    probeVersionSeen?: string

    /** Claims the probe would be handed today. */
    backlogVerifiable: number

    /**
     * Claims it never will be: Wiz named an internal id rather than a
     * resource, so there is nothing in the AWS account to look at. Separate
     * from the above because merging them makes an unverifiable tenant look
     * like a broken probe.
     */
    backlogNoArn: number

    // The probe side, read from the stack rather than inferred.
    wizVerificationDeployed: boolean
    deployedProbeVersion?: string
    probeCheckError?: string
}

/** One verdict the probe reached, for the recent-activity list. */
export interface AdminWizVerification {
    subjectKind: 'issue' | 'vulnerability_finding'
    subjectId: string
    vulnetixVerdict: string
    wizVerdict: string
    reason: string
    detail?: string
    arn?: string
    runId: string
    verifiedAt: number
}

/**
 * One AWS-native scanner: Inspector, Security Hub, GuardDuty, Config, Macie,
 * IAM Access Analyzer, as the console sees it.
 *
 * Every source is returned whether or not it is on, because the drawer for one
 * that is off still has to explain what it would collect and what that needs.
 */
export interface AwsNativeSourceState {
    source: string
    productName: string
    label: string
    blurb: string

    /** The AWS API it is read through. One grant covers every Security Hub one. */
    api: 'inspector2' | 'securityhub'

    /** The actions its policy grants, read-only throughout. */
    actions: string[]

    connected: boolean
    enabled: boolean

    connectedAt?: number
    lastSyncedAt?: number
    lastError?: string

    /**
     * Whether the policy is on the probe's execution role right now, read from
     * the live role rather than inferred. A source can be on here and the stack
     * not yet redeployed: that gap is what the Deploy button closes.
     */
    policyAttached: boolean

    /** The last run this product filed, so the drawer can tell "connected but
     *  nothing arrived" from "not connected". */
    lastRunAt?: number
    findingsCreated?: number
}

/** One Keleustes Sandbox, as the admin console lists them across every organisation. */
export interface AdminPixSandbox {
    id: string
    tenantOrgId: string
    principalUuid: string
    orgName: string
    name: string
    status: 'pending_payment' | 'active' | 'past_due' | 'suspended' | 'destroying' | 'destroyed'
    currentLaunchId: string
    epoch: number
    unitAmountCents: number
    currency: string
    currentPeriodEnd: number
    cancelAtPeriodEnd: boolean
    applyPending: boolean
    createdAt: number
    hostname: string
    hostOnline: boolean
    hostSeenAt: number
}

/** GET /admin/pix-sandboxes/builtin-models/performance: the built-in rows of WorkersAiUsage, by true model id. */
export interface AdminBuiltinModelPerformance {
    hours: number
    since: number
    models: BuiltinModelPerf[]
    buckets: BuiltinModelBucket[]
}

/** The one row of Keleustes Sandbox product defaults. */
export interface AdminPixDefaults {
    vcpu: number
    memoryMib: number
    diskMb: number
    imageDigest: string
    packs: string[]
    egressMode: 'allow_all_logged' | 'deny_except_allow'
    jevDailyCap: number
    reservePercent: number
    extensionMode: 'any_indexed' | 'packs_only'
    /** The decision model every launch selects unless a sandbox overrides it; absent from an older API. */
    classifier?: 'clef' | 'jev'

    /**
     * The built-in Strix Smart and Strix Fast models (vdb-site pix_sandbox_store.go).
     * The hidden model ids stay here, in the admin view; tenants never see them.
     * Absent from an API older than the built-in models.
     */
    builtinSmartModel?: string
    builtinFastModel?: string

    /**
     * The models ranked behind each label, after the first choice above: the sandbox Worker routes a call
     * across the first choice and these by recent performance (.repo/pix-builtin-routing.md). At most four
     * each. Absent from an API older than the ranking.
     */
    builtinSmartFallbacks?: string[]
    builtinFastFallbacks?: string[]

    /** USD per one million tokens, keyed by the hidden model id. */
    builtinPrices?: Record<string, AdminBuiltinPrice>

    /** The default monthly allowance in tokens; null means built-ins stay off until one is set. */
    builtinQuotaTokens?: number | null

    /** The in:out share (1 to 99) the cost estimator is left at. */
    builtinQuotaInPct?: number

    /**
     * The platform AI switches (read by the platform on every inference; see .repo/admin-ai-switches.md).
     * Cloudflare AI covers Workers AI, the AI Gateway, Clef and Strix Smart / Fast / Assistant called with the
     * platform's credentials; TypeSafe AI covers Jev. A user's own vault provider is never governed by either.
     * Absent from an API older than the switches, which reads as on.
     */
    cloudflareAiEnabled?: boolean
    typesafeAiEnabled?: boolean
    aiSwitchUpdatedAt?: number
    aiSwitchUpdatedBy?: string
    updatedAt: number
    updatedBy: string
}

/** What one built-in model costs per million tokens, in USD. */
export interface AdminBuiltinPrice {
    inPerM: number
    outPerM: number
    cachedPerM: number
}

/** One tenant's calendar-month use of the built-in models, for the admin view. */
export interface AdminBuiltinTenantUsage {
    tenantOrgId: string
    name: string

    /** The tokens a month may use: the override when there is one, else the default. Null when neither is set. */
    allowance: number | null
    override: boolean
    note: string
    tokensIn: number
    tokensOut: number
    tokensCached: number

    /** Cost at write time, in millionths of a dollar. */
    costMicroUsd: number

    /** Tokens used on a model that had no price when it ran, so they are missing from the cost. */
    unpricedTokens: number
    pctUsed: number | null
}

export interface AdminBuiltinUsage {
    periodStart: number
    resetAt: number
    defaultAllowance: number | null
    tenants: AdminBuiltinTenantUsage[]
    totals: { tokensIn: number; tokensOut: number; tokensCached: number; costMicroUsd: number; unpricedTokens: number }
}

/** What the provision-org admin endpoint is asked to do. */
export interface AdminProvisionOrgInput {
    /** The first address is the owner, the rest are members. */
    emails: string[]
    company?: string
    /** Empty means teams for several people and community for one. */
    plan?: string
    /** Keleustes Sandbox subscriptions to open, one each. */
    sandboxes?: AdminProvisionSandboxSpec[]
    dryRun?: boolean
}

export type AdminSandboxSize = 'small' | 'medium' | 'large'

export interface AdminProvisionSandboxSpec {
    name: string
    size: AdminSandboxSize
}

/** One requested sandbox's result. The Worker's recovery cron launches it within a few minutes. */
export interface AdminProvisionSandboxRow {
    name: string
    size: string
    outcome: string
    sandboxId?: string
    error?: string
}

/** One person's result. Password and apiKey are present once, only for someone created by the call. */
export interface AdminProvisionOrgRow {
    email: string
    role: string
    outcome: string
    password?: string
    apiKey?: string
    error?: string
}

/** One Stripe subscription as /resolve/admin-billing-records lists it. `currentPeriodEnd` is unix ms. */
export interface AdminBillingSub {
    id: string
    customer: string
    kind: string
    tier: string
    legacy: boolean
    productName: string
    status: string
    amountCents: number
    currency: string
    currentPeriodEnd: number
}

/** A VdbSubscription row whose status disagrees with its Stripe subscription. */
export interface AdminBillingMismatch {
    vdbSubscriptionId: string
    stripeSubscriptionId: string
    dbStatus: string
    stripeStatus: string
    note: string
}

export interface AdminBillingOrg {
    tenantOrgId: string
    name: string
    plan: string

    /** What the customer sees on the billing page. */
    shown: AdminBillingSub[]

    /** Vulnesis plan subscriptions the billing page leaves out. */
    hidden: AdminBillingSub[]
    mismatches: AdminBillingMismatch[]
}

export type AdminBillingFixAction = 'cancel_hidden' | 'sync_db'
export type AdminBillingCancelMode = 'period_end' | 'now'

/**
 * One add-on of one organisation as /resolve/admin-addons shows it (vdb-site
 * `GET /v1/admin/addons`). `entitled` and `source` are the entitlement rule's
 * answer; the rest is the stored row, if any. Times are unix ms.
 */
export interface AdminAddonKind {
    kind: string
    label: string
    entitled: boolean

    /** `enterprise`, `stripe` or `grant` when entitled, else empty. */
    source: string
    found: boolean
    status: string
    rowSource: string
    currentPeriodEnd: number
    cancelAtPeriodEnd: boolean
    createdAt: number
    updatedAt: number

    /** A staff grant would change something. */
    grantable: boolean

    /** There is a grant row to remove. */
    revocable: boolean
}

export interface AdminAddonOrg {
    tenantOrgId: string
    name: string
    saasOrgId: string
    isActive: boolean
    plan: string
    members: number
    addons: AdminAddonKind[]
}

export interface AdminAddonGrantInput {
    tenantOrgId: string
    kind: string
    revoke?: boolean
}

// ── Staff organisation workspace (vdb-site docs/admin-org-support.md) ──────────

/** How a search reached an organisation: a member UUID is named as that member. */
export interface AdminOrgMatch {
    kind: 'org' | 'member' | 'saas' | 'name'
    principalUuid?: string
    label: string
    exact: boolean
}

export interface AdminOrgHit extends AdminAddonOrg {
    displayName: string
    match: AdminOrgMatch
}

export type SupportRoute = 'email_code' | 'owner_code' | 'dns' | 'discretion'

export interface SupportRouteOption {
    route: SupportRoute
    available: boolean

    /** Why it is not offered. */
    reason?: string

    /** The masked address (or DNS name) a code or record goes to, when known. */
    sendTo?: string
}

export type SupportSessionState = 'pending' | 'verified' | 'closed' | 'expired'

/** A staff support session. Times are unix ms; hashes never leave the server. */
export interface SupportSession {
    uuid: string
    tenantOrgId: string
    staffPrincipal: string
    staffLabel: string
    subjectPrincipal: string
    subjectLabel: string
    route: SupportRoute
    nomineePrincipal: string | null
    ticketRef: string
    reason: string
    note: string
    sentTo: string
    attempts: number
    attemptsLeft: number
    resendAfter: number
    dnsDomain: string
    dnsName: string
    newEmail: string
    state: SupportSessionState
    createdAt: number
    verifiedAt: number
    expiresAt: number
    closedAt: number

    /** The signed-in staff member holds it. */
    mine: boolean
}

export interface AdminMfaDevice {
    model: string
    pk: string
    name: string
    kind: string
    created: string
    lastUsed: string
}

export interface AdminOrgMember {
    principalUuid: string
    name: string
    kind: 'person' | 'api_key'
    role: string
    isActive: boolean
    createdAt: number
    email: string
    username: string

    /** null when the devices could not be read. */
    mfa: AdminMfaDevice[] | null
}

export interface AdminOrgSummary {
    org: AdminAddonOrg
    displayName: string
    domain: string
    maxRequestsPerDay: number
    createdAt: number
    members: AdminOrgMember[]
    rolesKnown: boolean
    invitations: { email: string; expires: string | null }[]
    awsConnectors: number
    sandboxes: number
    sandboxesAttention: number
    verifyRoutes: SupportRouteOption[]
    mailReady: boolean
    session: SupportSession | null
    recentSessions: SupportSession[]
}

export interface AdminOrgAttention {
    tenantOrgId: string
    displayName: string
    kind: 'support' | 'billing' | 'limit' | 'sandbox'
    detail: string
    tab: string
}

export interface AdminOrgEvent {
    id: number
    type: string
    severity: string
    actorLabel: string
    subjectLabel: string
    payload: Record<string, unknown> | null
    createdAt: number
}

export interface SupportStartInput {
    subjectPrincipal: string
    route: SupportRoute
    nomineePrincipal?: string
    newEmail?: string
    ticketRef: string
    reason: string
    note?: string
}

/** What a support verify answers: the session, and for DNS what the lookup found. */
export interface SupportVerifyResult {
    session?: SupportSession
    dns?: 'found' | 'not_found' | 'wrong_value'
}

export interface AdminBillingFixInput {
    tenantOrgId: string
    action: AdminBillingFixAction
    subscriptionId: string
    cancelMode: AdminBillingCancelMode
    dryRun: boolean
}

export interface AdminBillingFixResult {
    ok: boolean
    dryRun: boolean
    actions: string[]
    error?: string
}

export interface AdminProvisionOrgResult {
    dryRun: boolean
    tenantUuid?: string
    slug?: string
    plan: string
    results: AdminProvisionOrgRow[]
    sandboxes: AdminProvisionSandboxRow[]
    warnings: string[]
}

/** One customer's AWS connector, as the admin console lists them. */
export interface AdminRateLimitRequestor {
    uuid: string
    name: string
    saasOrgId: string
    isActive: boolean
    maxRequestsPerDay: number
    plan: string
    today: number
}

export interface AdminRateLimitUsagePoint {
    date: string
    count: number
}

export interface AdminRateLimitUsage {
    days: number
    series: AdminRateLimitUsagePoint[]
}

export interface AdminRateLimitAuthentik {
    username: string
    email: string
    name: string
    isActive: boolean
}

export interface AdminRateLimitPrincipal {
    principalUuid: string
    name: string
    kind: 'human' | 'service_account'
    isActive: boolean
    createdAt: number
    authentik?: AdminRateLimitAuthentik
}

export interface AdminAwsConnection {
    orgUuid: string
    orgName: string
    kind: 'sso' | 'iam_user'
    accountId: string
    accountName: string
    region: string
    roleName: string
    persistent: boolean
    advancedNetworking: boolean
    accessKeyId?: string
    createdAt: number
    updatedAt: number

    /** Whether this connector also has a Wiz tenant attached. */
    wizConnected?: boolean
}

/** One stack's live state, including CloudFormation's own drift record. */
export interface AdminAwsStack {
    name: string
    status: string
    state: string
    reason?: string
    drift: string
    driftedAt?: string
    lastUpdated?: string
    outputs?: Record<string, string>

    /** An allowlist of the parameters worth reading when diagnosing, which
     *  probe bundle is deployed, whether the Wiz pass is on, where it reports.
     *  ReportingSecret is absent by construction, not by masking. */
    parameters?: Record<string, string>
}

export interface AdminAwsStatus {
    orgUuid: string
    accountId: string
    region: string
    kind: string
    stacks: AdminAwsStack[]
}

export interface AdminAwsLogEvent {
    timestamp: number
    message: string
    stream: string
}

export interface NotificationRule {
    id: string
    name: string
    isActive: boolean
    appName: string | null
    appVersion: string | null
    uploadUuid: string | null
    cvssThreshold: number | null
    cvssSeverities: string[]
    epssThreshold: number | null
    cessThreshold: number | null
    isMalware: boolean | null
    isExploitable: boolean | null
    hasExploits: string[]
    exploitThreshold: number | null
    isEol: boolean | null
    eolDays: number | null
    isReachable: boolean | null
    ignoreTest: boolean
    onlyProduction: boolean
    onlyDirect: boolean
    ghOwner: string | null
    ghRepo: string | null
    slackId: string | null
    discordId: string | null
    googleChatId: string | null
    githubAppId: string | null
    createdAt: number
}

export interface NotificationRuleInput {
    name: string
    isActive?: boolean
    appName?: string | null
    appVersion?: string | null
    uploadUuid?: string | null
    cvssThreshold?: number | null
    cvssSeverities?: string[]
    epssThreshold?: number | null
    cessThreshold?: number | null
    isMalware?: boolean | null
    isExploitable?: boolean | null
    hasExploits?: string[]
    exploitThreshold?: number | null
    isEol?: boolean | null
    eolDays?: number | null
    isReachable?: boolean | null
    ignoreTest?: boolean
    onlyProduction?: boolean
    onlyDirect?: boolean
    ghOwner?: string | null
    ghRepo?: string | null
    slackId?: string | null
    discordId?: string | null
    googleChatId?: string | null
    githubAppId?: string | null
}

/**
 * Coarse firewall posture, orthogonal to the per-signal switches:
 *  - enforce         block what the rules say to block (the default)
 *  - warn            observe only; every block is downgraded to an advisory and
 *                    logged WARN, EXCEPT a denylist hit, which always blocks
 *  - allowlist_only  a package with no allow entry is not installable
 */
export type FirewallEnforcementMode = 'enforce' | 'warn' | 'allowlist_only'

export interface PackageFirewallConfig {
    cvssThreshold: number
    epssThreshold: number
    cessThreshold: number
    blockMalware: boolean
    blockEol: boolean
    blockKev: boolean
    blockWeaponized: boolean
    blockActive: boolean
    blockPoc: boolean
    blockBadActors: boolean
    cooldownDays: number
    versionLag: number
    enforcementMode: FirewallEnforcementMode
    staleDecisionDays: number
    staleUsageDays: number
    updatedAt?: number
}

export interface PackageFirewallMirror {
    id: string
    configId: string
    ecosystem: string
    url: string
    priority: number
    isActive: boolean
    createdAt: number
}

/** A per-ecosystem override of the org default mode. */
export interface PackageFirewallEcosystemPolicy {
    ecosystem: string
    enforcementMode: FirewallEnforcementMode | ''
    updatedAt: number
}

export interface PackageFirewallResponse {
    config: PackageFirewallConfig
    mirrors: PackageFirewallMirror[]
    ecosystemPolicies?: PackageFirewallEcosystemPolicy[]
}

export interface PackageFirewallConfigUpdate {
    cvssThreshold?: number
    epssThreshold?: number
    cessThreshold?: number
    blockMalware?: boolean
    blockEol?: boolean
    blockKev?: boolean
    blockWeaponized?: boolean
    blockActive?: boolean
    blockPoc?: boolean
    blockBadActors?: boolean
    cooldownDays?: number
    versionLag?: number
    enforcementMode?: FirewallEnforcementMode
    staleDecisionDays?: number
    staleUsageDays?: number
}

export type FirewallListType = 'allow' | 'deny'

/**
 * One curation decision.
 *
 * `scope: 'bad_actor'` marks an entry carried over from the legacy bad-actor
 * exception table: it waives the bad-actor block alone, not the whole policy.
 * `staleDecision` / `staleUsage` are computed server-side against the org's
 * thresholds, so the list never disagrees with the ordering it asked for.
 */
export interface PackageFirewallListEntry {
    id: string
    listType: FirewallListType
    ecosystem: string
    packageName: string
    version: string
    scope: 'full' | 'bad_actor'
    reason: string
    isActive: boolean
    createdBy: string
    createdAt: number
    updatedAt: number
    decidedAt: number
    reviewedAt: number | null
    reviewedBy: string
    /** Last time the proxy saw traffic for this entry (throttled: "last seen"). */
    lastUsedAt: number | null
    staleDecision: boolean
    staleUsage: boolean
}

export interface PackageFirewallListPage {
    entries: PackageFirewallListEntry[]
    pagination: { page: number; perPage: number; totalRows: number; totalPages: number }
    thresholds: { staleDecisionDays: number; staleUsageDays: number }
}

export interface PackageFirewallListQuery {
    listType: FirewallListType
    ecosystem?: string
    q?: string
    sort?: 'staleDecision' | 'staleUsage' | 'lastUsed' | 'created' | 'name'
    dir?: 'asc' | 'desc'
    page?: number
    perPage?: number
}

export interface PackageFirewallListInput {
    listType: FirewallListType
    ecosystem: string
    packageName: string
    version?: string
    reason?: string
}

export interface PackageFirewallListPatch {
    listType?: FirewallListType
    reason?: string
    isActive?: boolean
    scope?: 'full' | 'bad_actor'
    reviewed?: boolean
}

export type PackageFirewallBulkAction = 'review' | 'move' | 'activate' | 'deactivate' | 'delete'

export interface PackageFirewallBulkResult {
    success: number
    failed: number
    errors?: string[]
}

/**
 * Package research intel, one section per request.
 *
 * The drawer opens dozens of packages in a review sitting and most sections are
 * never expanded, so nothing is fetched until its section is opened.
 */
export type PackageIntelSection = 'identifiers' | 'provenance' | 'registry' | 'scorecard' | 'upstreams' | 'tea'

export interface IntelPurl {
    purl: string
    ecosystem: string
    /** stored = the VDB holds it; derived = built from the coordinates; repository = from the source repo. */
    origin: 'stored' | 'derived' | 'repository' | string
}

export interface IntelCpeSource {
    cveId: string
    source: string
    /** Which column asserted it — CVEAffected.cpes or CVEMetadata.cpesJSON. */
    column: string
}

export interface IntelCpe {
    cpe: string
    sources: IntelCpeSource[]
    /** Synthesised from vendor+product rather than published by an advisory. */
    generated: boolean
}

export interface PackageIntelIdentifiers {
    purls: IntelPurl[]
    cpes: IntelCpe[]
    sourceRepos: { url: string; origin: string }[]
    ecosystems: string[]
    vendor: string
    product: string
    cpeTruncated: boolean
}

export interface PackageIntelProvenance {
    provenances: { sourceRepository: string; commit: string; url: string; verified: boolean; version: string }[]
    attestations: { type: string; url: string; verified: boolean; sourceRepository: string; commit: string; version: string }[]
    links: { label: string; url: string }[]
    registries: string[]
    /** cache = served from the VDB; live = deps.dev was queried during the request. */
    source: 'cache' | 'live' | string
    fetched: boolean
    note?: string
    versionsChecked: number
}

export interface PackageIntelRegistry {
    supported: boolean
    registry: string
    registryUrl: string
    latestVersion: string
    description: string
    license: string
    homepage: string
    sourceRepo: string
    maintainers: { name: string; email: string; url: string }[]
    keywords: string[]
    versionCount: number
    deprecated: string
    publishedAt: number | null
    source: 'live' | 'unavailable' | string
    note?: string
}

export interface PackageIntelScorecard {
    repository: string
    overallScore: number
    date: number
    repositoryCommit: string
    scorecardVersion: string
    checks: {
        name: string
        score: number
        reason: string
        shortDescription: string
        documentationUrl: string
        details: string[]
    }[]
    /** cache = already in the VDB; live = OpenSSF was called during the request. */
    source: 'cache' | 'live' | string
    fetched: boolean
    note?: string
    /** The repositories that were looked up. */
    candidates: string[]
}

export interface PackageIntelUpstreams {
    upstreams: { ecosystem: string; name: string; version: string; range: string; scope: string; inOrg: boolean }[]
    total: number
    note?: string
}

export interface PackageIntelTea {
    matches: { kind: string; uuid: string; name: string; version?: string; purl: string; matchedBy: string }[]
    candidates: string[]
    note?: string
}

export interface PackageFirewallListAuditEntry {
    id: string
    entryId: string
    listType: FirewallListType
    ecosystem: string
    packageName: string
    version: string
    action: string
    fromValue: string
    toValue: string
    reason: string
    actor: string
    createdAt: number
}

export interface PackageFirewallMirrorInput {
    ecosystem: string
    url: string
    priority: number
    isActive: boolean
}

export interface PackageFirewallLogEntry {
    id: string
    createdAt: string
    ecosystem?: string | null
    action: 'PASS' | 'BLOCK' | 'WARN' | 'ERROR' | string
    modulePath: string
    version?: string | null
    endpointType?: string | null
    reason?: string | null
}

export interface PackageFirewallLogsData {
    logs: PackageFirewallLogEntry[]
    total: number
}

/** A firewall rule, derived server-side from the logged block reason. */
export type FirewallRule =
    | 'malware' | 'kev' | 'weaponized' | 'active' | 'poc' | 'bad_actor'
    | 'cvss' | 'epss' | 'cess' | 'eol' | 'version_lag' | 'cooldown'
    | 'plan' | 'denylisted' | 'not_allowlisted' | 'other'

export type FirewallListed = '' | FirewallListType

/**
 * Aggregates over the org's decision log that the firewall page reads its
 * charts and review queue from. The log rows themselves stay on /resolve/logs.
 */
export interface PackageFirewallInsights {
    days: number
    weekly: { week: string; pass: number; warn: number; block: number; error: number }[]
    rules: { rule: FirewallRule; blocked: number; warned: number }[]
    topBlocked: { ecosystem: string; packageName: string; version: string; rule: FirewallRule; count: number; lastAt: number; listed: FirewallListed }[]
    advisories: { ecosystem: string; packageName: string; count: number; lastAt: number; listed: FirewallListed }[]
    ecosystems: { ecosystem: string; total: number; blocked: number; warned: number; errors: number; errors24h: number }[]
    errorsDaily: { ecosystem: string; day: string; count: number }[]
    configUpdatedAt: number | null
}

/** Twelve weekly request counts per `ecosystem:packageName`, oldest first. */
export interface PackageFirewallTraffic {
    series: { key: string; weeks: number[]; total: number }[]
}

export type PackageSuggestionSource = 'registry' | 'traffic' | 'list'

export interface PackageSuggestion {
    name: string
    latestVersion: string
    description: string
    sources: PackageSuggestionSource[]
    requests: number
    blocked: number
    warned: number
    lastSeenAt: number | null
    listed: FirewallListed
}

export interface PackageSuggestResponse {
    ecosystem: string
    query: string
    registry: { searched: boolean; name: string; note?: string }
    suggestions: PackageSuggestion[]
}

export interface MirrorProbeResult {
    reachable: boolean
    status: number
    latencyMs: number
    protocolOk: boolean
    checkedUrl: string
    detail: string
}

export type JsonPrimitive = string | number | boolean | null
// The object case is an interface so the recursion is lazy: as an inline type,
// Vue's ref unwrapping expanded it until the checker gave up.
export interface JsonObject { [key: string]: JsonValue }
export type JsonValue = JsonPrimitive | JsonObject | JsonValue[]

export type EolSeverity = 'skip' | 'low' | 'medium' | 'high' | 'critical'

export type EnforcementSeverity = 'low' | 'medium' | 'high' | 'critical'
export type EnforcementExploits = 'poc' | 'active' | 'weaponized'
export type ScaAutofixStrategy = 'latest' | 'safest' | 'stable' | 'rolling'

export interface QualityGateConfig {
    eolNextQuarterSeverity: EolSeverity
    eolThisQuarterSeverity: EolSeverity
    eolWithin30DaysSeverity: EolSeverity
    eolRetiredSeverity: EolSeverity
    blockEol: boolean | null
    blockMalware: boolean | null
    blockUnpinned: boolean | null
    cooldown: number | null
    versionLag: number | null
    scaAutofixMaxMajorBump: number | null
    exploits: EnforcementExploits | null
    severity: EnforcementSeverity | null
    scaAutofixStrategy: ScaAutofixStrategy | null
}

export interface QualityGateResponse {
    config: QualityGateConfig
}

export interface QualityGateConfigUpdate {
    eolNextQuarterSeverity?: EolSeverity
    eolThisQuarterSeverity?: EolSeverity
    eolWithin30DaysSeverity?: EolSeverity
    eolRetiredSeverity?: EolSeverity
    blockEol?: boolean | null
    blockMalware?: boolean | null
    blockUnpinned?: boolean | null
    cooldown?: number | null
    versionLag?: number | null
    scaAutofixMaxMajorBump?: number | null
    exploits?: EnforcementExploits | null
    severity?: EnforcementSeverity | null
    scaAutofixStrategy?: ScaAutofixStrategy | null
}

export interface AiFirewallProvider {
    uuid: string
    slug: string
    name: string
    baseUrl: string
    globalEnabled: boolean
    modelCount: number
    orgAction: 'allow' | 'deny' | null

    // BYOK: whether the org has an API key stored for this provider. The key
    // itself is never returned by the API, only its presence and last update.
    hasKey: boolean
    keyUpdatedAt: number

    // Custom compatible providers. All four are absent from an API that predates
    // them, in which case every provider reads as built in. `kind` and `protocol`
    // are the ids the create form sends; `wireApis` are the gateway's wire ids.
    custom?: boolean
    kind?: AiFirewallProviderKind
    protocol?: FirewallProtocolId
    wireApis?: string[]
}

export interface AiFirewallModelPolicy {
    modelUuid: string
    slug: string
    name: string
    isActive: boolean
    providerSlug: string
    providerUuid: string
    action: 'allow' | 'deny'
    createdAt: number
}

// Rules over what a request SAYS. Pattern is a Go RE2 regex, or an integer for
// max_messages. delimiter_integrity takes no pattern and only block or flag: it
// judges the gateway's sealed blocks rather than matching text.
export type AiFirewallContentRuleType = 'blocked_pattern' | 'max_messages' | 'pii_redact' | 'delimiter_integrity'

// Rules over what a request can DO: the tools it offers the model, the MCP
// servers wired into the session, the skills it exposes, and which client sent
// it. Pattern is a GLOB, not a regex — only `*` is special. A name list is the
// one place regex power is a liability: someone typing a tool name writes `Bash`
// and means exactly `Bash`.
//
// Any enabled `*_allow` rule switches its family into allowlist mode, where
// anything not explicitly allowed is refused. Same semantics as the model
// allow/deny lists, deliberately.
export type AiFirewallCapabilityRuleType =
    | 'tool_allow' | 'tool_deny'
    | 'mcp_allow' | 'mcp_deny'
    | 'skill_allow' | 'skill_deny'
    | 'client_allow' | 'client_deny'

export type AiFirewallRuleType = AiFirewallContentRuleType | AiFirewallCapabilityRuleType

// 'redact' rewrites matched content and applies only to content rules. 'strip'
// removes a tool or MCP server from the request so the model is never offered
// it, and applies only to tool and MCP rules.
export type AiFirewallAction = 'block' | 'redact' | 'flag' | 'strip'

export const AI_FIREWALL_CAPABILITY_RULE_TYPES: AiFirewallCapabilityRuleType[] = [
    'tool_allow',
    'tool_deny',
    'mcp_allow',
    'mcp_deny',
    'skill_allow',
    'skill_deny',
    'client_allow',
    'client_deny',
]

export function isAiFirewallCapabilityRule(ruleType: string): ruleType is AiFirewallCapabilityRuleType {
    return (AI_FIREWALL_CAPABILITY_RULE_TYPES as string[]).includes(ruleType)
}

export interface AiFirewallGuardrail {
    uuid: string
    name: string
    ruleType: AiFirewallRuleType
    action: AiFirewallAction
    pattern: string
    enabled: boolean
    priority: number
    createdAt: number
    updatedAt: number
}

export interface AiFirewallResponse {
    providers: AiFirewallProvider[]
    modelPolicies: AiFirewallModelPolicy[]
    guardrails: AiFirewallGuardrail[]
    logsEnabled: boolean

    // True when this org may create custom compatible providers
    // (createAiFirewallProvider): the endpoints exist AND the plan includes them.
    // Absent or false hides the "Add compatible provider" control, so the GUI
    // never offers an action that would be refused. Deleting one stays available
    // regardless.
    customProviders?: boolean
}

// A write the plan does not include. The API answers it with HTTP 200 and
// planLocked: true rather than an error status, so it must be read from the body.
export interface AiFirewallPlanLock {
    feature: string
    requiredPlan: string
}

// A custom compatible provider: any server that speaks one of the gateway's
// protocols, routed through the same policy, guardrails and logging as the
// built-in providers. The fields mirror belai's ProviderProfile
// (internal/config/settings.go), so a provider defined in either place reads
// the same. The provider's API key is not part of this: it is a vault value,
// added with the vault dialog once the provider exists.
//
// POST /ai-firewall/providers creates it, POST /ai-firewall/providers/test checks
// it without saving and DELETE /ai-firewall/providers/{uuid} removes it. Create
// and test are reachable from the GUI only when AiFirewallResponse.customProviders
// is true; delete is always offered. Kiro cannot be a custom provider: its host
// is fixed by the login region, so the API refuses it and the form never offers it.
export type AiFirewallProviderKind = 'openai-compatible' | 'ollama' | 'llama-server'
export type AiFirewallProviderAuth = 'bearer' | 'x-api-key' | 'cf-aig' | 'kiro'

export interface AiFirewallProviderModelInput {
    id: string
    name?: string
    contextWindow?: number
    maxTokens?: number

    // Whether the model accepts image input. Absent means the gateway decides
    // from the model id.
    images?: boolean
}

export interface AiFirewallProviderInput {
    // The URL prefix: /<slug> on the gateway.
    slug: string
    name: string
    kind: AiFirewallProviderKind
    protocol: FirewallProtocolId
    scheme: 'https' | 'http'
    host: string
    port?: string

    // scheme://host[:port], the authoritative value; scheme, host and port are
    // kept beside it so the form can be rebuilt without parsing.
    baseUrl: string
    auth: AiFirewallProviderAuth
    models: AiFirewallProviderModelInput[]
}

export interface AiFirewallProviderTestCheck {
    id: 'reachable' | 'auth' | 'models' | 'completion'
    title: string
    result: 'pass' | 'fail' | 'notice' | 'skipped'
    detail: string
}

export interface AiFirewallProviderTestResult {
    ok: boolean
    checks: AiFirewallProviderTestCheck[]
}

// Metadata only, the gateway never captures prompts or completions, so no
// message content exists to return.
// One guardrail match as the gateway records it: always JSON, usually with the
// policy's name. Not the recursive JsonValue: Vue's ref unwrapping expands that
// until the type checker gives up.
export interface AiFirewallViolation {
    policy_name?: string
    [key: string]: unknown
}

export interface AiFirewallLogEntry {
    uuid: string
    providerSlug: string
    model: string
    decision: 'allow' | 'block' | 'redact' | 'flag'
    blockedBy: string
    violations: AiFirewallViolation[] | null
    statusCode: number | null
    promptTokens: number | null
    completionTokens: number | null
    stream: boolean
    latencyMs: number | null
    // Which request surface it arrived on, and how many text segments the
    // guardrails actually read. A zero inspected against a non-empty policy set
    // is a firewall screening nothing while looking perfectly healthy.
    wire: 'chat' | 'responses' | 'messages' | 'kiro'
    inspected: number | null
    // Which agent sent it, from its headers. Client-asserted, so attribution
    // rather than proof.
    clientName: string
    clientVersion: string
    // The capability set this request declared, as a hash. Joins to the
    // inventory; a change between consecutive rows is the moment a developer
    // wired something new in.
    contextHash: string
    toolCount: number | null
    mcpCount: number | null
    createdAt: number
}

export interface AiFirewallLogsData {
    entries: AiFirewallLogEntry[]
    pagination: { page: number; perPage: number; totalRows: number; totalPages: number }
}

// One capability an org's agents have been observed carrying. The runtime
// counterpart to the AI-BOM scan: a scan finds the AI that is written down,
// this finds what ran.
export interface AiFirewallInventoryEntry {
    uuid: string
    kind: 'tool' | 'mcp_server' | 'skill'
    // The name a policy rule matches against.
    identity: string
    // Supporting context, never matched against: an MCP server's URL, or a
    // provider-side built-in's block type.
    detail: string
    // How firmly this is known. 'declared' was read verbatim from a request,
    // 'invoked' was seen actually being called, 'inferred' was derived from a
    // naming convention (a local stdio MCP server is only identifiable by its
    // mcp__server__tool prefix). Shown rather than smoothed over, so a
    // convention is never read as a protocol fact.
    source: 'declared' | 'invoked' | 'inferred'
    clientName: string
    clientVersion: string
    providerSlug: string
    wire: string
    firstSeenAt: number
    lastSeenAt: number
    // Distinct observation windows, NOT requests. The gateway collapses an
    // unchanged agent configuration to one write per window.
    observations: number
}

export interface AiFirewallInventoryData {
    entries: AiFirewallInventoryEntry[]
    pagination: { page: number; perPage: number; totalRows: number; totalPages: number }
    counts: Record<string, number>
    clients: string[]
}

// Server-side filtering and ordering of the inventory. Each is optional: an API
// that predates one ignores it, so the list is simply less narrowed.
export type AiFirewallInventorySource = AiFirewallInventoryEntry['source']
export type AiFirewallInventorySort = 'last_seen' | 'first_seen' | 'observations' | 'identity'

export interface AiFirewallInventoryParams {
    kind?: string
    client?: string
    search?: string
    page?: number
    perPage?: number
    source?: AiFirewallInventorySource
    // Epoch ms: only rows last seen at or after it.
    seenSince?: number
    sort?: AiFirewallInventorySort
    dir?: 'asc' | 'desc'
}

// One client with what it carries, from GET /ai-firewall/inventory/clients.
// `tool`, `mcp_server` and `skill` are distinct counts of each kind. `requests`
// and `lastRequestAt` only exist while inference logging is on.
export interface AiFirewallClientEntry {
    client: string
    versions: string[]
    tool: number
    mcp_server: number
    skill: number
    firstSeenAt: number
    lastSeenAt: number
    providers: string[]
    requests?: number
    lastRequestAt?: number
}

export interface AiFirewallClientsData {
    entries: AiFirewallClientEntry[]
    pagination: { page: number; perPage: number; totalRows: number; totalPages: number }
}

export interface AiFirewallClientsParams {
    page?: number
    perPage?: number
    search?: string
}

// The stats response. The four histograms have always been there; the rest
// arrive with the read-side work and are each optional.
export interface AiFirewallWeekCount {
    week: string
    count: number
}

export interface AiFirewallGuardrailHit {
    policyUuid: string
    name: string
    action: string
    count: number
}

export interface AiFirewallStats {
    totalHistogram: AiFirewallWeekCount[]
    blockedHistogram: AiFirewallWeekCount[]
    redactedHistogram: AiFirewallWeekCount[]
    flaggedHistogram: AiFirewallWeekCount[]

    // Requests refused by model or provider policy, weekly. Provider refusals
    // only appear once the gateway logs them.
    refusedPolicyHistogram?: AiFirewallWeekCount[]

    // Per guardrail, over the last 30 days.
    guardrailHits?: AiFirewallGuardrailHit[]
}

export interface AiModelCatalogEntry {
    uuid: string
    slug: string
    name: string
    providerUuid: string
    providerSlug: string
    isActive: boolean
    releasedAt: number
}

export interface AiModelCatalogResponse {
    models: AiModelCatalogEntry[]
    total: number
    page: number
    perPage: number
}

export interface AiFirewallModelPolicyInput {
    action: 'allow' | 'deny'
    modelUuid?: string
    slug?: string
    anyProvider?: boolean
}

/**
 * One entry in the recommended guardrail set (GET /ai-firewall/baseline).
 *
 * The rule/action enums match AiFirewallGuardrail exactly, so a blueprint is
 * applied through the ordinary create-guardrail path with no translation. `id` is
 * stable and is what tells an already-applied blueprint from an unapplied one.
 */
export interface AiFirewallBaselineGuardrail {
    id: string
    name: string
    description: string
    ruleType: AiFirewallRuleType
    action: AiFirewallAction
    pattern: string
    priority: number
    enabled: boolean
    tags: string[]
    severity: string
}

export interface AiFirewallBaseline {
    version: string
    ref: string
    guardrails: AiFirewallBaselineGuardrail[]
}

export interface AiFirewallGuardrailInput {
    name?: string
    ruleType?: AiFirewallRuleType
    action?: AiFirewallAction
    pattern?: string
    priority?: number
    enabled?: boolean
}

/**
 * A GitHub App installation the whole organisation may use, whoever installed
 * it (vdb-site docs/github-app-installations.md). Kept current by GitHub's
 * installation webhooks and a six-hourly re-check.
 */
export interface GitHubInstallation {
    id: string
    installationId: number
    accountLogin: string
    accountType: string
    status: 'activated' | 'suspended' | 'not_installed'
    repositorySelection: 'all' | 'selected'
    repoCount: number
    canWriteIssues: boolean
    source: 'install_flow' | 'claim' | 'webhook' | 'backfill'
    reposSyncedAt: number
    createdAt: number
    updatePermissionsUrl: string
}

export interface IntegrationsResponse {
    slack: IntegrationSlack[]
    discord: IntegrationWebhook[]
    googleChat: IntegrationWebhook[]
    github: IntegrationGitHubApp[]

    /** The organisation's installations; `github` above is the caller's own legacy rows. */
    githubInstallations?: GitHubInstallation[]

    /** Forge connections off github.com (GHES, Gitea, Forgejo, GitLab); absent from an older API. */
    forges?: ForgeConnection[]
    aws: IntegrationAwsConnection[]

    /** Carried as a list for the same reason as `aws`: there is at most one per
     *  org, but the catalogue board counts every provider the same way. */
    wiz: WizConnection[]
    rules: NotificationRule[]

    /**
     * Paid registry logins, one row per registry. GET /integrations does not
     * send these: the integrations page reads /integrations/registries and
     * adds them, so each registry card can say whether it is connected.
     */
    registries?: RegistryConnectionView[]

    /**
     * Sensor MDM integrations. Also not in GET /integrations: the page reads
     * /runtime/provisioning/mdm and adds them, so each device management card
     * can count its own.
     */
    mdm?: MdmIntegration[]

    /**
     * Threat intelligence connectors. Not in GET /integrations either: the page
     * reads /runtime/provisioning/connectors, so each provider card counts its own.
     */
    connectors?: Connector[]
}

export const useVdbAuthStore = defineStore('vdb-auth', () => {
    const jwt = ref<string | null>(null)
    const account = ref<VdbAccount | null>(null)
    const loading = ref(false)

    const isAuthenticated = computed(() => {
        if (!jwt.value) return false

        return isCurrentVdbJwt(jwt.value)
    })

    const orgId = computed(() => {
        if (!jwt.value) return null
        const payload = decodeVdbJwtPayload(jwt.value)

        return payload?.orgId ?? null
    })

    const plan = computed(() => account.value?.plan || 'community')

    function authHeaders(): Record<string, string> {
        return jwt.value ? { Authorization: `Bearer ${jwt.value}` } : {}
    }

    function apiError(data: any, fallback: string): string {
        return formatApiError(data, fallback)
    }

    /**
     * A Package Firewall write. A 402, or a 200 whose body is the soft-denial marker, is
     * the add-on error and never success: nothing was saved. Any other failure keeps its
     * own message.
     */
    async function firewallWrite<T = Record<string, any>>(path: string, init: { method: string; body?: unknown }, fallback: string): Promise<{ data?: T; error?: string }> {
        try {
            const hasBody = init.body !== undefined
            const resp = await fetch(`${API_BASE}${path}`, {
                method: init.method,
                headers: { ...(hasBody ? { 'Content-Type': 'application/json' } : {}), ...authHeaders() },
                ...(hasBody ? { body: JSON.stringify(init.body) } : {}),
            })
            const data = await resp.json().catch(() => ({}))
            const denied = addonWriteDenial(resp.status, data)

            if (denied) return { error: denied }
            if (!resp.ok) return { error: apiError(data, fallback) }

            return { data: data as T }
        } catch (e) {
            return { error: e instanceof Error ? e.message : 'Network error' }
        }
    }

    function storeJwt(token: string): void {
        jwt.value = token
        localStorage.setItem(STORAGE_KEY, token)
    }

    function initFromStorage(): void {
        const stored = localStorage.getItem(STORAGE_KEY)

        if (stored && isCurrentVdbJwt(stored)) {
            jwt.value = stored
        }
        else if (stored) {
            localStorage.removeItem(STORAGE_KEY)
        }

        // Best-effort hydrate the account once on boot so the sidebar /
        // console plan pill stops showing the default "COMMUNITY" on
        // every page that doesn't itself call fetchAccount().
        if (jwt.value && !account.value) {
            void ensureAccountHydrated()
        }

        void hydrateFromLocalhostSession()
    }

    // Hydrate the store from the `vdb_token` cookie set by the OIDC callback
    // (HttpOnly:false so the SPA can read it). Non-breaking: only used by the
    // /resolve/auth-callback landing page after an SSO round-trip; localStorage
    // remains the primary source for email/secret + passkey logins.
    function hydrateFromCookie(): boolean {
        if (typeof document === 'undefined') return false

        const match = document.cookie.match(/(?:^|;\s*)vdb_token=([^;]+)/)
        if (!match) return false
        const token = decodeURIComponent(match[1])
        if (isCurrentVdbJwt(token)) {
            storeJwt(token)
            void ensureAccountHydrated()

            return true
        }

        return false
    }

    let localhostHydration: Promise<boolean> | null = null

    function canHydrateFromLocalhostSession(): boolean {
        if (!import.meta.env.DEV) return false

        return typeof window !== 'undefined'
            && isLocalhostAuthOrigin(window.location.origin)
    }

    async function hydrateFromLocalhostSession(): Promise<boolean> {
        if (!import.meta.env.DEV) return false
        if (!canHydrateFromLocalhostSession()) return false
        if (!shouldHydrateFromLocalhostSession(
            jwt.value !== null && isCurrentVdbJwt(jwt.value),
            import.meta.env.DEV,
            window.location.origin,
        )) return false
        if (localhostHydration) return localhostHydration

        localhostHydration = (async (): Promise<boolean> => {
            try {
                const resp = await fetch('/__vulnetix-local-auth/session', {
                    method: 'GET',
                    headers: { Accept: 'application/json' },
                    cache: 'no-store',
                    credentials: 'same-origin',
                })

                if (resp.status === 404 || resp.status === 204) return false
                if (!resp.ok) return false

                const data = await resp.json() as LocalhostSessionCandidate
                if (
                    data.authenticated !== true
                    || data.tokenType !== 'vdb-session-jwt'
                    || typeof data.token !== 'string'
                    || !isCurrentVdbJwt(data.token)
                ) {
                    return false
                }

                if (data.token !== jwt.value) {
                    storeJwt(data.token)
                }
                void ensureAccountHydrated()

                return true
            }
            catch {
                return false
            }
            finally {
                localhostHydration = null
            }
        })()

        return localhostHydration
    }

    let hydratingAccount: Promise<void> | null = null

    /**
     * Fetch the account once (and only once) when we have a JWT but no
     * cached account. Safe to call from any layout component; subsequent
     * calls are deduplicated against the in-flight promise.
     */
    function ensureAccountHydrated(): Promise<void> {
        if (!jwt.value || account.value) return Promise.resolve()
        if (hydratingAccount) return hydratingAccount
        hydratingAccount = fetchAccount()
            .catch(() => { /* silent, non-blocking */ })
            .finally(() => { hydratingAccount = null }) as Promise<void>

        return hydratingAccount
    }

    /**
     * Trade a loopback dev sign-in code for the session JWT. DEV + loopback
     * origin only, so this never ships in the production bundle.
     *
     * The verifier is read and cleared before the request: one attempt per
     * initiation. If there is no verifier this code was not solicited by this
     * tab: discard it rather than redeem it. That single check is what makes a
     * crafted /auth/oidc/start link a no-op on a real developer's machine.
     */
    async function exchangeDevLoopbackCode(code: string): Promise<boolean> {
        if (!import.meta.env.DEV) return false
        if (typeof window === 'undefined' || !isLocalhostAuthOrigin(window.location.origin)) return false

        const verifier = takeDevLoopbackVerifier()
        if (!verifier) {
            console.warn('[vdb-auth] ignoring unsolicited dev sign-in code')

            return false
        }

        try {
            const resp = await fetch(`${API_BASE}/auth/dev/exchange`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ code, verifier }),
            })

            if (!resp.ok) return false

            const data = await resp.json() as { jwt?: unknown }
            if (typeof data.jwt !== 'string' || !isCurrentVdbJwt(data.jwt)) return false

            storeJwt(data.jwt)
            void ensureAccountHydrated()

            return true
        }
        catch {
            return false
        }
    }

    // Local reset only. This is the reactive 401 handler as much as it is the
    // sign-out button: it runs from ~50 places across this store and the
    // composables whenever a request comes back 401, so it must NEVER reach out
    // to Authentik. A transient 401 destroying the SSO session would sign the
    // user out of everything because one request lost a race.
    //
    // User-initiated sign-out is signOut() below.
    function logout(): void {
        jwt.value = null
        account.value = null
        localStorage.removeItem(STORAGE_KEY)

        // The cookie was the missing half: hydrateFromCookie() reads vdb_token,
        // so leaving it behind meant a "logged out" user could be signed straight
        // back in by the next visit to /resolve/auth-callback. Expiring it needs
        // the same Domain and Path the server set, or the browser treats this as
        // a different cookie and keeps the original.
        if (typeof document !== 'undefined') {
            const domain = window.location.hostname.endsWith('vulnes.is') ? '; Domain=.vulnes.is' : ''

            document.cookie = `vdb_token=; Path=/${domain}; Max-Age=0`
        }

        // The dashboard keeps this org's findings on disk. Drop the whole
        // database rather than one org's rows: this also runs on an expired
        // JWT, which cannot be decoded, so there is no orgId left to scope a
        // purge to. deleteDatabase is O(1) and idempotent, which matters when a
        // burst of 401s calls this from ~50 places at once.
        purgeDashboardCacheDatabase()
        clearRefreshStamps()
    }

    // User-initiated sign-out: end the Authentik session, THEN purge locally.
    //
    // Order matters. The JWT authenticates the call, so it has to still be here
    // when it goes out, which is why this cannot simply live inside logout().
    // The server ends the Authentik session this browser is using (named by the
    // HttpOnly vdb_oidc cookie), revokes the access token and expires both
    // cookies. Signing out everywhere is a separate, deliberate action on the
    // account page.
    //
    // Failure never strands the user signed in: the local purge runs regardless
    // of what the endpoint did, so a network blip or a maintenance window costs
    // the Authentik half, not the whole sign-out.
    async function signOut(): Promise<void> {
        try {
            await fetch(`${API_BASE}/auth/logout`, {
                method: 'POST',
                headers: authHeaders(),
                credentials: 'include', // the vdb_oidc cookie is HttpOnly
            })
        }
        catch {
            // Deliberately swallowed: see above.
        }
        // So the Vulnesis session hand-off (BelaiSignInGate) does not answer a chosen sign-out by signing back in.
        markIntentionalSignOut()
        logout()
    }

    // Sign out of every device. Ends all of the principal's Authentik sessions,
    // not just this browser's; the account page gates it behind a confirmation.
    async function revokeAllSessions(): Promise<{ error?: string }> {
        try {
            const resp = await fetch(`${API_BASE}/account/sessions`, {
                method: 'DELETE',
                headers: authHeaders(),
                credentials: 'include',
            })

            if (!resp.ok) {
                const data = await resp.json().catch(() => ({}))

                return { error: apiError(data, 'Failed to sign out everywhere') }
            }
        }
        catch (e) {
            return { error: e instanceof Error ? e.message : 'Failed to sign out everywhere' }
        }

        // This browser's session is one of the ones just ended.
        markIntentionalSignOut()
        logout()

        return {}
    }

    async function fetchAccount(): Promise<{ error?: string }> {
        loading.value = true
        try {
            const resp = await fetch(`${API_BASE}/account`, {
                headers: authHeaders(),
            })

            if (resp.status === 401) {
                logout()

                return { error: 'Session expired' }
            }
            const data = await resp.json()
            if (!resp.ok) return { error: apiError(data, 'Failed to fetch account') }
            account.value = data as VdbAccount

            return {}
        }
        catch (e) {
            return { error: e instanceof Error ? e.message : 'Network error' }
        }
        finally {
            loading.value = false
        }
    }

    async function updateAccount(
        name: string,
        displayName?: string,
        companyEmailDomain?: string,
    ): Promise<{ error?: string; warning?: string }> {
        try {
            const body: Record<string, unknown> = { name }
            if (displayName !== undefined) body.displayName = displayName
            if (companyEmailDomain !== undefined) body.companyEmailDomain = companyEmailDomain

            const resp = await fetch(`${API_BASE}/account`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json', ...authHeaders() },
                body: JSON.stringify(body),
            })

            const data = await resp.json().catch(() => ({})) as Record<string, any>
            if (!resp.ok) {
                return { error: apiError(data, 'Update failed') }
            }
            if (account.value) {
                account.value.name = name
                if (companyEmailDomain !== undefined) account.value.companyEmailDomain = companyEmailDomain
            }

            return { warning: data.warning }
        }
        catch (e) {
            return { error: e instanceof Error ? e.message : 'Network error' }
        }
    }

    // setAccountPassword sets a new Authentik password for the signed-in user
    // (admin overwrite via the vdb-site proxy; no old-password check).
    async function setAccountPassword(password: string): Promise<{ error?: string }> {
        try {
            const resp = await fetch(`${API_BASE}/account/password`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', ...authHeaders() },
                body: JSON.stringify({ password }),
            })

            if (!resp.ok) {
                const data = await resp.json().catch(() => ({}))
                
                return { error: apiError(data, 'Failed to set password') }
            }
            
            return {}
        }
        catch (e) {
            return { error: e instanceof Error ? e.message : 'Network error' }
        }
    }

    // fetchAuthLinks returns Authentik hosted-settings deep links (passkey/MFA
    // enrollment + API tokens). Cached after first fetch; falls back to defaults.
    let authLinksCache: { settings: string; mfa: string; tokens: string } | null = null
    async function fetchAuthLinks(): Promise<{ settings: string; mfa: string; tokens: string }> {
        if (authLinksCache) return authLinksCache
        try {
            const resp = await fetch(`${API_BASE}/account/links`, { headers: authHeaders() })
            if (resp.ok) {
                authLinksCache = await resp.json()
                
                return authLinksCache as { settings: string; mfa: string; tokens: string }
            }
        }
        catch { /* fall through to defaults */ }
        const base = 'https://auth.vulnes.is'

        authLinksCache = {
            settings: `${base}/if/user/#/settings`,
            mfa: `${base}/if/user/#/settings;page=page-mfa-devices`,
            tokens: `${base}/if/user/#/settings;page=page-tokens`,
        }
        
        return authLinksCache
    }

    async function regenerateSecret(): Promise<{ secret?: string; apiKey?: string; error?: string }> {
        try {
            const resp = await fetch(`${API_BASE}/account/regenerate`, {
                method: 'POST',
                headers: authHeaders(),
            })

            const data = await resp.json() as Record<string, any>
            if (!resp.ok) return { error: apiError(data, 'Regeneration failed') }
            if (account.value) {
                account.value.apiKey = data.apiKey
                account.value.secretMasked = data.secret.slice(0, 4) + '****' + data.secret.slice(-4)
            }

            return { secret: data.secret, apiKey: data.apiKey }
        }
        catch (e) {
            return { error: e instanceof Error ? e.message : 'Network error' }
        }
    }

    async function fetchUsage(page = 1, perPage = 10, memberOrgId = '', routeFilter = ''): Promise<{ data?: VdbUsageData; error?: string; markers?: PlanMarkers }> {
        try {
            let url = `${API_BASE}/usage?page=${page}&per_page=${perPage}`
            if (memberOrgId) url += `&member_org_id=${encodeURIComponent(memberOrgId)}`
            if (routeFilter) url += `&route_filter=${encodeURIComponent(routeFilter)}`

            const resp = await fetch(url, {
                headers: authHeaders(),
            })

            if (resp.status === 401) {
                logout()

                return { error: 'Session expired' }
            }
            const data = await resp.json() as JsonValue
            const markers = parsePlanMarkers(data)
            if (!resp.ok) return { error: apiError(data, 'Failed to fetch usage'), markers }

            return { data: data as unknown as VdbUsageData, markers }
        }
        catch (e) {
            return { error: e instanceof Error ? e.message : 'Network error' }
        }
    }

    async function startCheckout(checkoutPlan: string, returnUrl?: string): Promise<{ checkoutUrl?: string; error?: string }> {
        try {
            const body: Record<string, string> = { plan: checkoutPlan }
            if (returnUrl) body.return_url = returnUrl

            const resp = await fetch(`${API_BASE}/checkout`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', ...authHeaders() },
                body: JSON.stringify(body),
            })

            if (resp.status === 401) return { error: 'auth_required' }
            const data = await resp.json() as Record<string, any>
            if (!resp.ok) return { error: apiError(data, 'Checkout unavailable') }

            // /resolve/subscribe-success reports the purchase with this plan.
            if (data.checkout_url) rememberCheckoutPlan(checkoutPlan)

            return { checkoutUrl: data.checkout_url }
        }
        catch (e) {
            return { error: e instanceof Error ? e.message : 'Network error' }
        }
    }

    async function completeSubscription(sessionId: string): Promise<{ data?: VdbRegisterResult; error?: string }> {
        try {
            const resp = await fetch(`${API_BASE}/subscribe/complete?session_id=${sessionId}`, {
                headers: authHeaders(),
            })

            const data = await resp.json() as VdbRegisterResult
            if (!resp.ok) return { error: apiError(data, 'Subscription completion failed') }
            if (data.jwt) storeJwt(data.jwt)

            return { data }
        }
        catch (e) {
            return { error: e instanceof Error ? e.message : 'Network error' }
        }
    }

    // ── Organisation: members, service accounts, invitations, access requests ──
    //
    // Replaces the team-keys surface, which modelled a member AS an API key row.
    // A member is now a person or a service account, with a role, and an invitation
    // is the only way into an existing organisation.
    //
    // The caller's own role comes back with the list, so the page never has to
    // guess what it is allowed to show.

    async function orgRequest<T>(path: string, init: RequestInit, fallback: string): Promise<{ data?: T; error?: string }> {
        try {
            const resp = await fetch(`${API_BASE}${path}`, {
                ...init,
                headers: { 'Content-Type': 'application/json', ...authHeaders() },
            })

            if (resp.status === 401) {
                logout()

                return { error: 'Session expired' }
            }

            const data = await resp.json()
            if (!resp.ok) return { error: apiError(data, fallback) }

            return { data: data as T }
        }
        catch (e) {
            return { error: e instanceof Error ? e.message : 'Network error' }
        }
    }

    async function fetchOrgMembers(): Promise<{ data?: VdbMembersResponse; error?: string }> {
        return orgRequest<VdbMembersResponse>('/org/members', { method: 'GET' }, 'Failed to load members')
    }

    async function inviteMember(email: string, role: VdbAssignableRoleName): Promise<{ data?: VdbInvitation; error?: string }> {
        return orgRequest<VdbInvitation>('/org/invitations', {
            method: 'POST',
            body: JSON.stringify({ email, role }),
        }, 'Failed to send the invitation')
    }

    async function revokeInvitation(pk: string): Promise<{ error?: string }> {
        return orgRequest(`/org/invitations/${encodeURIComponent(pk)}`, { method: 'DELETE' }, 'Failed to revoke the invitation')
    }

    async function setMemberRole(principalUuid: string, role: VdbAssignableRoleName): Promise<{ error?: string }> {
        return orgRequest(`/org/members/${encodeURIComponent(principalUuid)}/role`, {
            method: 'POST',
            body: JSON.stringify({ role }),
        }, 'Failed to change the role')
    }

    async function removeMember(principalUuid: string): Promise<{ error?: string }> {
        return orgRequest(`/org/members/${encodeURIComponent(principalUuid)}`, { method: 'DELETE' }, 'Failed to remove the member')
    }

    async function approvePending(userPk: number, role: VdbAssignableRoleName): Promise<{ error?: string }> {
        return orgRequest(`/org/pending/${userPk}/approve`, {
            method: 'POST',
            body: JSON.stringify({ role }),
        }, 'Failed to approve the request')
    }

    async function denyPending(userPk: number): Promise<{ error?: string }> {
        return orgRequest(`/org/pending/${userPk}/deny`, { method: 'POST' }, 'Failed to deny the request')
    }

    // The secret comes back exactly once, here. It is KMS-encrypted into the
    // identity provider and is not readable again, so the UI must show it now or
    // never.
    async function createServiceAccount(name: string, role: VdbServiceAccountRole = 'member'): Promise<{ data?: VdbServiceAccountCredentials; error?: string }> {
        return orgRequest<VdbServiceAccountCredentials>('/org/service-accounts', {
            method: 'POST',
            body: JSON.stringify(role === 'member' ? { name } : { name, role }),
        }, 'Failed to create the service account')
    }

    async function rotateServiceAccount(principalUuid: string): Promise<{ data?: VdbServiceAccountCredentials; error?: string }> {
        return orgRequest<VdbServiceAccountCredentials>(`/org/service-accounts/${encodeURIComponent(principalUuid)}/rotate`, {
            method: 'POST',
        }, 'Failed to rotate the secret')
    }

    async function deleteServiceAccount(principalUuid: string): Promise<{ error?: string }> {
        return orgRequest(`/org/service-accounts/${encodeURIComponent(principalUuid)}`, {
            method: 'DELETE',
        }, 'Failed to delete the service account')
    }

    // Admin-over-member actions (owner/admin), backed by /org/*. Members and
    // their API keys are seat principals; there is no separate team-key surface.
    async function resetMemberPassword(principalUuid: string, password: string): Promise<{ error?: string }> {
        return orgRequest(`/org/members/${encodeURIComponent(principalUuid)}/password`, {
            method: 'POST',
            body: JSON.stringify({ password }),
        }, 'Failed to set the password')
    }

    async function fetchMemberMfa(principalUuid: string): Promise<{ data?: { devices: VdbMfaDevice[] }; error?: string }> {
        return orgRequest<{ devices: VdbMfaDevice[] }>(`/org/members/${encodeURIComponent(principalUuid)}/mfa`, { method: 'GET' }, 'Failed to load devices')
    }

    async function removeMemberMfaDevice(principalUuid: string, model: string, pk: string): Promise<{ error?: string }> {
        return orgRequest(`/org/members/${encodeURIComponent(principalUuid)}/mfa/${model}/${encodeURIComponent(pk)}`, { method: 'DELETE' }, 'Failed to remove the device')
    }

    async function fetchMemberApiKey(principalUuid: string): Promise<{ data?: { orgId: string; apiKey: string; secretMasked: string }; error?: string }> {
        return orgRequest<{ orgId: string; apiKey: string; secretMasked: string }>(`/org/members/${encodeURIComponent(principalUuid)}/apikey`, { method: 'GET' }, 'Failed to load the API key')
    }

    async function rotateMemberApiKey(principalUuid: string): Promise<{ data?: { secret: string; apiKey: string }; error?: string }> {
        return orgRequest<{ secret: string; apiKey: string }>(`/org/members/${encodeURIComponent(principalUuid)}/apikey/rotate`, { method: 'POST' }, 'Failed to rotate the key')
    }

    async function fetchKeyAllocation(): Promise<{ data?: VdbKeyAllocation; error?: string }> {
        return orgRequest<VdbKeyAllocation>('/org/keys/allocation', { method: 'GET' }, 'Failed to load allocation')
    }

    async function createOrgKey(email: string, returnUrl?: string): Promise<{ checkoutUrl?: string; status?: string; error?: string }> {
        const res = await orgRequest<{ checkout_url?: string; status?: string }>('/org/keys', {
            method: 'POST',
            body: JSON.stringify({ email, returnUrl }),
        }, 'Failed to add the key')

        if (res.error) return { error: res.error }

        return { checkoutUrl: res.data?.checkout_url, status: res.data?.status }
    }

    // `period` bounds the list to a reporting window (millis or YYYY-MM-DD), which
    // is what a compliance report's evidence link carries: the control counted the
    // documents uploaded in its period, and without the bound the link opens
    // everything uploaded since (F-253).
    // `scope` narrows to one repository's uploads, or to those no scan ties to a
    // repository (the Library's Documents view).
    async function fetchUploads(page = 1, perPage = 20, period: { from?: string; to?: string } = {}, scope: { repo?: string; noRepo?: boolean } = {}): Promise<{ data?: VdbUploadsResponse; error?: string }> {
        try {
            const qs = new URLSearchParams({ page: String(page), perPage: String(perPage) })
            if (period.from) qs.set('from', period.from)
            if (period.to) qs.set('to', period.to)
            if (scope.repo) qs.set('repo', scope.repo)
            else if (scope.noRepo) qs.set('norepo', '1')
            const resp = await fetch(`${API_BASE}/uploads?${qs.toString()}`, {
                headers: authHeaders(),
            })

            if (resp.status === 401) { logout()

                return { error: 'Session expired' } }
            const data = await resp.json()
            if (!resp.ok) return { error: apiError(data, 'Failed to fetch uploads') }

            const parsed = data as VdbUploadsResponse

            // progressDetails arrives from the API as a JSON string (raw text from the
            // ArtifactPipeline column); parse once here so the UI can read it directly.
            for (const entry of parsed.entries ?? []) {
                const raw = entry.progressDetails as unknown
                if (typeof raw === 'string' && raw.length > 0) {
                    try {
                        entry.progressDetails = JSON.parse(raw) as VdbUploadProgress
                    }
                    catch {
                        entry.progressDetails = null
                    }
                }
                else if (!raw) {
                    entry.progressDetails = null
                }
            }

            return { data: parsed }
        }
        catch (e) {
            return { error: e instanceof Error ? e.message : 'Network error' }
        }
    }

    async function fetchAiInventory(page = 1, perPage = 20): Promise<{ data?: AibomInventoryResponse; error?: string }> {
        try {
            const resp = await fetch(`${API_BASE}/ai-inventory?page=${page}&perPage=${perPage}`, {
                headers: authHeaders(),
            })

            if (resp.status === 401) { logout()

                return { error: 'Session expired' } }
            const data = await resp.json()
            if (!resp.ok) return { error: apiError(data, 'Failed to fetch AI inventory') }

            return { data: data as AibomInventoryResponse }
        }
        catch (e) {
            return { error: e instanceof Error ? e.message : 'Network error' }
        }
    }

    async function fetchAiInventorySummary(): Promise<{ data?: AibomSummaryResponse; error?: string }> {
        try {
            const resp = await fetch(`${API_BASE}/ai-inventory/summary`, {
                headers: authHeaders(),
            })

            if (resp.status === 401) { logout()

                return { error: 'Session expired' } }
            const data = await resp.json()
            if (!resp.ok) return { error: apiError(data, 'Failed to fetch AI inventory summary') }

            return { data: data as AibomSummaryResponse }
        }
        catch (e) {
            return { error: e instanceof Error ? e.message : 'Network error' }
        }
    }

    async function fetchAiInventoryDetail(uuid: string): Promise<{ data?: AibomInventoryDetail; error?: string }> {
        try {
            const resp = await fetch(`${API_BASE}/ai-inventory/${uuid}`, {
                headers: authHeaders(),
            })

            if (resp.status === 401) { logout()

                return { error: 'Session expired' } }
            const data = await resp.json()
            if (!resp.ok) return { error: apiError(data, 'Failed to fetch AI inventory detail') }

            return { data: data as AibomInventoryDetail }
        }
        catch (e) {
            return { error: e instanceof Error ? e.message : 'Network error' }
        }
    }

    // Uploads via XMLHttpRequest (not fetch) so we can report upload progress to
    // the caller. onProgress receives 0–100 for the byte-transfer phase, then -1
    // to signal "uploaded, server is processing" (parse + persist, not measurable).
    // ── Compliance report actions ────────────────────────────────────────────
    function complianceFrameworkQuery(framework?: ComplianceFramework): string {
        return framework ? `?framework=${encodeURIComponent(framework)}` : ''
    }

    async function fetchComplianceReports(framework?: ComplianceFramework): Promise<{ data?: { reports: ComplianceReport[]; proOnly?: boolean }; error?: string }> {
        const q = complianceFrameworkQuery(framework)
        
        return orgRequest(`/compliance/reports${q}`, { method: 'GET' }, 'Failed to load reports')
    }
    async function createComplianceReport(body: { framework: ComplianceFramework; name: string; periodStart: number; periodEnd: number; context?: string }): Promise<{ data?: { uuid: string }; error?: string }> {
        return orgRequest('/compliance/reports', { method: 'POST', body: JSON.stringify(body) }, 'Failed to create report')
    }
    async function fetchComplianceReport(uuid: string, framework?: ComplianceFramework): Promise<{ data?: { report: ComplianceReport; scope: ComplianceScopeEntry[] }; error?: string }> {
        const q = complianceFrameworkQuery(framework)
        
        return orgRequest(`/compliance/reports/${uuid}${q}`, { method: 'GET' }, 'Failed to load report')
    }
    async function updateComplianceReport(uuid: string, patch: Partial<Pick<ComplianceReport, 'name' | 'periodStart' | 'periodEnd' | 'context' | 'archived' | 'settings'>>): Promise<{ data?: unknown; error?: string }> {
        return orgRequest(`/compliance/reports/${uuid}`, { method: 'PATCH', body: JSON.stringify(patch) }, 'Failed to update report')
    }
    async function archiveComplianceReport(uuid: string): Promise<{ data?: unknown; error?: string }> {
        return orgRequest(`/compliance/reports/${uuid}`, { method: 'DELETE' }, 'Failed to archive report')
    }
    async function fetchComplianceScope(uuid: string): Promise<{ data?: { scope: ComplianceScopeEntry[] }; error?: string }> {
        return orgRequest(`/compliance/reports/${uuid}/scope`, { method: 'GET' }, 'Failed to load scope')
    }
    async function putComplianceScope(uuid: string, scope: ComplianceScopeEntry[]): Promise<{ data?: { scope: ComplianceScopeEntry[] }; error?: string }> {
        return orgRequest(`/compliance/reports/${uuid}/scope`, { method: 'PUT', body: JSON.stringify({ scope }) }, 'Failed to save scope')
    }
    async function fetchComplianceEvidenceMap(uuid: string, framework?: ComplianceFramework): Promise<{ data?: ComplianceEvidenceMap; error?: string }> {
        const q = complianceFrameworkQuery(framework)
        
        return orgRequest(`/compliance/reports/${uuid}/evidence-map${q}`, { method: 'GET' }, 'Failed to load evidence')
    }
    async function fetchComplianceNotes(uuid: string): Promise<{ data?: { notes: ComplianceNote[] }; error?: string }> {
        return orgRequest(`/compliance/reports/${uuid}/notes`, { method: 'GET' }, 'Failed to load notes')
    }
    async function addComplianceNote(uuid: string, body: string, controlId?: string): Promise<{ data?: { uuid: string }; error?: string }> {
        return orgRequest(`/compliance/reports/${uuid}/notes`, { method: 'POST', body: JSON.stringify({ body, controlId }) }, 'Failed to add note')
    }
    async function deleteComplianceNote(uuid: string, noteId: string): Promise<{ data?: unknown; error?: string }> {
        return orgRequest(`/compliance/reports/${uuid}/notes/${noteId}`, { method: 'DELETE' }, 'Failed to delete note')
    }
    async function fetchComplianceEvidence(uuid: string): Promise<{ data?: { evidence: ComplianceManualEvidence[] }; error?: string }> {
        return orgRequest(`/compliance/reports/${uuid}/evidence`, { method: 'GET' }, 'Failed to load evidence files')
    }
    async function deleteComplianceEvidence(uuid: string, evidenceId: string): Promise<{ data?: unknown; error?: string }> {
        return orgRequest(`/compliance/reports/${uuid}/evidence/${evidenceId}`, { method: 'DELETE' }, 'Failed to delete evidence')
    }
    async function fetchComplianceAssessments(uuid: string): Promise<{ data?: { assessments: ComplianceAssessment[] }; error?: string }> {
        return orgRequest(`/compliance/reports/${uuid}/assessments`, { method: 'GET' }, 'Failed to load assessments')
    }
    async function putComplianceAssessment(uuid: string, controlId: string, patch: {
        status?: string
        method?: string
        procedureDetails?: Record<string, string>
        scopeConfirmed?: string[]
    }): Promise<{ data?: { assessment: ComplianceAssessment }; error?: string }> {
        return orgRequest(`/compliance/reports/${uuid}/assessments/${controlId}`,
            { method: 'PUT', body: JSON.stringify(patch) }, 'Failed to save assessment')
    }
    async function downloadCompliance(uuid: string, kind: 'pdf' | 'zip' | 'oscal', includeArchived: boolean): Promise<{ blob?: Blob; filename?: string; error?: string }> {
        const path = kind === 'pdf' ? 'export.pdf' : kind === 'oscal' ? 'export.oscal.json' : 'evidence.zip'
        try {
            const resp = await fetch(`${API_BASE}/compliance/reports/${uuid}/${path}?includeArchived=${includeArchived}`, { headers: authHeaders() })
            if (resp.status === 401) { logout() 

                return { error: 'Session expired' } }
            if (!resp.ok) { return { error: `Download failed (${resp.status})` } }
            const cd = resp.headers.get('Content-Disposition') || ''
            const m = /filename="([^"]+)"/.exec(cd)
            
            return { blob: await resp.blob(), filename: m?.[1] ?? `report.${kind}` }
        } catch (e) {
            return { error: e instanceof Error ? e.message : 'Network error' }
        }
    }

    async function uploadComplianceEvidence(uuid: string, file: File, meta: { title?: string; controlId?: string; contextText?: string }): Promise<{ uuid?: string; error?: string }> {
        return new Promise(resolve => {
            try {
                const form = new FormData()

                form.append('file', file)
                if (meta.title) form.append('title', meta.title)
                if (meta.controlId) form.append('controlId', meta.controlId)
                if (meta.contextText) form.append('contextText', meta.contextText)
                const xhr = new XMLHttpRequest()

                xhr.open('POST', `${API_BASE}/compliance/reports/${uuid}/evidence`)
                for (const [k, v] of Object.entries(authHeaders())) xhr.setRequestHeader(k, v)
                xhr.onload = () => {
                    let body: Record<string, unknown> = {}
                    try { body = JSON.parse(xhr.responseText) as Record<string, unknown> } catch { /* non-JSON */ }
                    if (xhr.status >= 200 && xhr.status < 300) resolve({ uuid: body.uuid as string })
                    else resolve({ error: (body.error as string) || `Upload failed (${xhr.status})` })
                }
                xhr.onerror = () => resolve({ error: 'Network error' })
                xhr.send(form)
            } catch (e) { resolve({ error: e instanceof Error ? e.message : 'Upload error' }) }
        })
    }

    async function uploadAiInventory(
        file: File,
        onProgress?: (percent: number) => void,
    ): Promise<{ uuid?: string; repoName?: string; componentCount?: number; toolCount?: number; libraryCount?: number; modelCount?: number; error?: string }> {
        return new Promise(resolve => {
            try {
                const form = new FormData()

                form.append('file', file)

                const xhr = new XMLHttpRequest()

                xhr.open('POST', `${API_BASE}/ai-inventory`)

                const headers = authHeaders()
                for (const [k, v] of Object.entries(headers)) xhr.setRequestHeader(k, v)

                xhr.upload.onprogress = e => {
                    if (e.lengthComputable && onProgress) {
                        const pct = Math.round((e.loaded / e.total) * 100)

                        onProgress(pct >= 100 ? -1 : pct)
                    }
                }
                xhr.upload.onload = () => onProgress?.(-1) // bytes sent; server now processing

                xhr.onload = () => {
                    let body: Record<string, unknown> = {}
                    try { body = JSON.parse(xhr.responseText) as Record<string, unknown> }
                    catch { /* non-JSON response */ }

                    if (xhr.status === 401) {
                        logout()
                        resolve({ error: 'Session expired' })
                        
                        return
                    }
                    if (xhr.status < 200 || xhr.status >= 300) {
                        resolve({ error: (body.error as string) ?? `Upload failed (${xhr.status})` })
                        
                        return
                    }
                    resolve(body as { uuid: string; repoName: string; componentCount: number; toolCount: number; libraryCount: number; modelCount: number })
                }
                xhr.onerror = () => resolve({ error: 'Network error' })
                xhr.send(form)
            }
            catch (e) {
                resolve({ error: e instanceof Error ? e.message : 'Network error' })
            }
        })
    }

    // Permanently delete one AIBOM scan (and its components + evidence) via the
    // org-scoped cascade on the site-api. Surfaces `notImplemented` (405) so the
    // page can degrade gracefully before the endpoint is deployed.
    async function deleteAiInventory(uuid: string): Promise<{ error?: string; notImplemented?: boolean }> {
        try {
            const resp = await fetch(`${API_BASE}/ai-inventory/${uuid}`, {
                method: 'DELETE',
                headers: authHeaders(),
            })

            if (resp.status === 401) { logout()

                return { error: 'Session expired' } }
            if (resp.status === 405) return { notImplemented: true }
            if (!resp.ok) {
                const data = await resp.json().catch(() => ({}))

                return { error: apiError(data, 'Delete failed') }
            }

            return {}
        }
        catch (e) {
            return { error: e instanceof Error ? e.message : 'Network error' }
        }
    }

    async function fetchCryptoInventory(page = 1, perPage = 20): Promise<{ data?: CbomInventoryResponse; error?: string }> {
        try {
            const resp = await fetch(`${API_BASE}/crypto-inventory?page=${page}&perPage=${perPage}`, {
                headers: authHeaders(),
            })

            if (resp.status === 401) { logout()

                return { error: 'Session expired' } }
            const data = await resp.json()
            if (!resp.ok) return { error: apiError(data, 'Failed to fetch crypto inventory') }

            return { data: data as CbomInventoryResponse }
        }
        catch (e) {
            return { error: e instanceof Error ? e.message : 'Network error' }
        }
    }

    async function fetchCryptoInventoryDetail(uuid: string): Promise<{ data?: CbomInventoryDetail; error?: string }> {
        try {
            const resp = await fetch(`${API_BASE}/crypto-inventory/${uuid}`, {
                headers: authHeaders(),
            })

            if (resp.status === 401) { logout()

                return { error: 'Session expired' } }
            const data = await resp.json()
            if (!resp.ok) return { error: apiError(data, 'Failed to fetch crypto inventory detail') }

            return { data: data as CbomInventoryDetail }
        }
        catch (e) {
            return { error: e instanceof Error ? e.message : 'Network error' }
        }
    }

    // Uploads via XMLHttpRequest (not fetch) so we can report upload progress to
    // the caller. onProgress receives 0–100 for the byte-transfer phase, then -1
    // to signal "uploaded, server is processing" (parse + persist, not measurable).
    async function uploadCryptoInventory(
        file: File,
        onProgress?: (percent: number) => void,
    ): Promise<{ uuid?: string; repoName?: string; componentCount?: number; algorithmCount?: number; certificateCount?: number; libraryCount?: number; error?: string }> {
        return new Promise(resolve => {
            try {
                const form = new FormData()

                form.append('file', file)

                const xhr = new XMLHttpRequest()

                xhr.open('POST', `${API_BASE}/crypto-inventory`)

                const headers = authHeaders()
                for (const [k, v] of Object.entries(headers)) xhr.setRequestHeader(k, v)

                xhr.upload.onprogress = e => {
                    if (e.lengthComputable && onProgress) {
                        const pct = Math.round((e.loaded / e.total) * 100)

                        onProgress(pct >= 100 ? -1 : pct)
                    }
                }
                xhr.upload.onload = () => onProgress?.(-1) // bytes sent; server now processing

                xhr.onload = () => {
                    let body: Record<string, unknown> = {}
                    try { body = JSON.parse(xhr.responseText) as Record<string, unknown> }
                    catch { /* non-JSON response */ }

                    if (xhr.status === 401) {
                        logout()
                        resolve({ error: 'Session expired' })

                        return
                    }
                    if (xhr.status < 200 || xhr.status >= 300) {
                        resolve({ error: (body.error as string) ?? `Upload failed (${xhr.status})` })

                        return
                    }
                    resolve(body as { uuid: string; repoName: string; componentCount: number; algorithmCount: number; certificateCount: number; libraryCount: number })
                }
                xhr.onerror = () => resolve({ error: 'Network error' })
                xhr.send(form)
            }
            catch (e) {
                resolve({ error: e instanceof Error ? e.message : 'Network error' })
            }
        })
    }

    // Permanently delete one CBOM scan (and its components + evidence) via the
    // org-scoped cascade on the site-api. Surfaces `notImplemented` (405) so the
    // page can degrade gracefully before the endpoint is deployed.
    async function deleteCryptoInventory(uuid: string): Promise<{ error?: string; notImplemented?: boolean }> {
        try {
            const resp = await fetch(`${API_BASE}/crypto-inventory/${uuid}`, {
                method: 'DELETE',
                headers: authHeaders(),
            })

            if (resp.status === 401) { logout()

                return { error: 'Session expired' } }
            if (resp.status === 405) return { notImplemented: true }
            if (!resp.ok) {
                const data = await resp.json().catch(() => ({}))

                return { error: apiError(data, 'Delete failed') }
            }

            return {}
        }
        catch (e) {
            return { error: e instanceof Error ? e.message : 'Network error' }
        }
    }

    async function deleteUpload(uploadUuid: string): Promise<{ error?: string }> {
        try {
            const resp = await fetch(`${API_BASE}/uploads/${uploadUuid}`, {
                method: 'DELETE',
                headers: authHeaders(),
            })

            if (!resp.ok) {
                const data = await resp.json()

                return { error: apiError(data, 'Delete failed') }
            }

            // Destroys a finding population: every derived list and aggregate
            // in the console is now describing rows that no longer exist.
            purgeDomains(...SCAN_DOMAINS)

            return {}
        }
        catch (e) {
            return { error: e instanceof Error ? e.message : 'Network error' }
        }
    }

    async function uploadSbomFile(file: File): Promise<{ uploadUuid?: string; error?: string }> {
        try {
            const formData = new FormData()

            formData.append('file', file)

            const resp = await fetch(`${API_BASE}/uploads`, {
                method: 'POST',
                headers: authHeaders(),
                body: formData,
            })

            if (!resp.ok) {
                const body = await resp.json().catch(() => ({}))
                
                return { error: (body as Record<string, unknown>).error as string ?? `HTTP ${resp.status}` }
            }
            const body = await resp.json() as { pipelineRecord?: { uuid: string } }

            purgeDomains(...SCAN_DOMAINS)

            return { uploadUuid: body.pipelineRecord?.uuid }
        } catch (e) {
            return { error: e instanceof Error ? e.message : 'Network error' }
        }
    }

    async function bulkDeleteUploads(uuids: string[]): Promise<{ deleted?: number; error?: string }> {
        try {
            const resp = await fetch(`${API_BASE}/uploads/bulk-delete`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', ...authHeaders() },
                body: JSON.stringify({ uuids }),
            })

            const data = await resp.json() as Record<string, any>
            if (!resp.ok) return { error: apiError(data, 'Bulk delete failed') }

            purgeDomains(...SCAN_DOMAINS)

            return { deleted: data.deleted }
        }
        catch (e) {
            return { error: e instanceof Error ? e.message : 'Network error' }
        }
    }

    async function downloadUpload(uploadUuid: string): Promise<{ url?: string; error?: string }> {
        try {
            const resp = await fetch(`${API_BASE}/uploads/${uploadUuid}/download`, {
                headers: authHeaders(),
            })

            const data = await resp.json() as Record<string, any>
            if (!resp.ok) return { error: apiError(data, 'Download failed') }

            return { url: data.url }
        }
        catch (e) {
            return { error: e instanceof Error ? e.message : 'Network error' }
        }
    }

    async function fetchUploadDependencies(uploadUuid: string): Promise<{ data?: VdbDepsResponse; error?: string }> {
        try {
            const resp = await fetch(`${API_BASE}/uploads/${uploadUuid}/dependencies`, {
                headers: authHeaders(),
            })

            if (resp.status === 401) { logout() 

                return { error: 'Session expired' } }
            const data = await resp.json()
            if (!resp.ok) return { error: apiError(data, 'Failed to fetch dependencies') }

            return { data: data as VdbDepsResponse }
        }
        catch (e) {
            return { error: e instanceof Error ? e.message : 'Network error' }
        }
    }

    async function fetchUploadFindings(uploadUuid: string, page = 1, perPage = 25): Promise<{ data?: VdbFindingsResponse; error?: string }> {
        try {
            const resp = await fetch(`${API_BASE}/uploads/${uploadUuid}/findings?page=${page}&per_page=${perPage}`, {
                headers: authHeaders(),
            })

            if (resp.status === 401) { logout() 

                return { error: 'Session expired' } }
            const data = await resp.json()
            if (!resp.ok) return { error: apiError(data, 'Failed to fetch findings') }

            return { data: data as VdbFindingsResponse }
        }
        catch (e) {
            return { error: e instanceof Error ? e.message : 'Network error' }
        }
    }

    async function fetchIntegrations(): Promise<{ data?: IntegrationsResponse; error?: string }> {
        try {
            const resp = await fetch(`${API_BASE}/integrations`, {
                headers: { 'Content-Type': 'application/json', ...authHeaders() },
            })

            if (resp.status === 401) { logout() 

                return { error: 'Session expired' } }
            const data = await resp.json()
            if (!resp.ok) return { error: apiError(data, 'Failed to fetch integrations') }
            
            return { data: data as IntegrationsResponse }
        } catch (e) {
            return { error: e instanceof Error ? e.message : 'Network error' }
        }
    }

    async function startSlackOAuth(): Promise<{ url?: string; error?: string }> {
        try {
            const resp = await fetch(`${API_BASE}/integrations/slack/oauth/start`, {
                headers: { ...authHeaders() },
            })

            if (resp.status === 401) { logout() 

                return { error: 'Session expired' } }
            const data = await resp.json() as Record<string, any>
            if (!resp.ok) return { error: apiError(data, 'Failed to start Slack OAuth') }
            
            return { url: data.url }
        } catch (e) {
            return { error: e instanceof Error ? e.message : 'Network error' }
        }
    }

    async function updateSlackChannel(id: string, channelId: string, channelName: string): Promise<{ error?: string }> {
        try {
            const resp = await fetch(`${API_BASE}/integrations/slack/${id}`, {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json', ...authHeaders() },
                body: JSON.stringify({ channelId, channelName }),
            })

            if (!resp.ok) {
                const data = await resp.json().catch(() => ({}))
                
                return { error: apiError(data, 'Failed to update channel') }
            }
            
            return {}
        } catch (e) {
            return { error: e instanceof Error ? e.message : 'Network error' }
        }
    }

    async function startGitHubInstall(): Promise<{ url?: string; error?: string }> {
        try {
            const resp = await fetch(`${API_BASE}/integrations/github/install/start`, {
                headers: { ...authHeaders() },
            })

            if (resp.status === 401) { logout() 

                return { error: 'Session expired' } }
            const data = await resp.json() as Record<string, any>
            if (!resp.ok) return { error: apiError(data, 'Failed to start GitHub install') }
            
            return { url: data.url }
        } catch (e) {
            return { error: e instanceof Error ? e.message : 'Network error' }
        }
    }

    async function createWebhookIntegration(
        provider: 'discord' | 'google-chat',
        label: string,
        webhookUrl: string,
    ): Promise<{ id?: string; error?: string }> {
        try {
            const resp = await fetch(`${API_BASE}/integrations/${provider}`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', ...authHeaders() },
                body: JSON.stringify({ label, webhookUrl }),
            })

            const data = await resp.json() as Record<string, any>
            if (!resp.ok) return { error: apiError(data, 'Failed to create') }
            
            return { id: data.id }
        } catch (e) {
            return { error: e instanceof Error ? e.message : 'Network error' }
        }
    }

    async function deleteIntegration(
        provider: 'slack' | 'discord' | 'google-chat' | 'github',
        id: string,
    ): Promise<{ error?: string }> {
        try {
            const resp = await fetch(`${API_BASE}/integrations/${provider}/${id}`, {
                method: 'DELETE',
                headers: { ...authHeaders() },
            })

            if (!resp.ok) {
                const data = await resp.json().catch(() => ({}))
                
                return { error: apiError(data, 'Failed to delete') }
            }
            
            return {}
        } catch (e) {
            return { error: e instanceof Error ? e.message : 'Network error' }
        }
    }

    // ── AWS cloud integration ────────────────────────────────────────────────
    //
    // Ten small calls rather than one orchestrating call, because the flow is
    // driven from the browser: device authorization has to be polled, and
    // CloudFormation deploys take minutes, so each step is its own short request
    // and the drawer decides when to make the next one. `awsProvisionStatus`
    // returns the phase to run next, so that sequencing lives on the server.

    /** Shared plumbing for the AWS endpoints, which all speak the same shapes. */
    async function awsCall<T>(path: string, init?: RequestInit): Promise<{ data?: T; error?: string; code?: string }> {
        try {
            const resp = await fetch(`${API_BASE}/integrations/aws${path}`, {
                ...init,
                headers: { 'Content-Type': 'application/json', ...authHeaders(), ...(init?.headers ?? {}) },
            })

            const data = await resp.json().catch(() => ({})) as Record<string, any>

            // Two different 401s share this endpoint. SESSION_EXPIRED is the
            // AWS sign-in lapsing, which the drawer answers with
            // "Re-authorize"; anything else is the Vulnesis session, which
            // means signing out as everywhere else. Confusing them either
            // strands the user on a dead panel or logs them out of the console
            // because their AWS token aged.
            if (resp.status === 401 && data?.code !== 'SESSION_EXPIRED') {
                logout()

                return { error: 'Session expired' }
            }

            if (!resp.ok) return { error: apiError(data, 'AWS request failed'), code: data?.code }

            return { data: data as T }
        } catch (e) {
            return { error: e instanceof Error ? e.message : 'Network error' }
        }
    }

    async function fetchAwsConnection() {
        return awsCall<{ connection: IntegrationAwsConnection | null }>('')
    }

    async function startAwsSso(startUrl: string, region: string) {
        return awsCall<{
            verificationUri: string
            verificationUriComplete: string
            userCode: string
            deviceCode: string
            expiresIn: number
            interval: number
        }>('/sso/start', { method: 'POST', body: JSON.stringify({ startUrl, region }) })
    }

    async function pollAwsSso(deviceCode: string) {
        return awsCall<{ status: 'pending' | 'slow_down' | 'authorized' }>(
            '/sso/poll', { method: 'POST', body: JSON.stringify({ deviceCode }) },
        )
    }

    async function fetchAwsAccounts() {
        return awsCall<{ accounts: { accountId: string; accountName: string; emailAddress: string }[] }>('/sso/accounts')
    }

    /**
     * The accounts Vulnesis is wired to.
     *
     * Distinct from fetchAwsAccounts above, which lists what the Identity
     * Center session can REACH. This is the smaller set and the one the drawer
     * is a view of; that one populates the picker which adds to it.
     */
    async function fetchAwsConnectedAccounts() {
        return awsCall<{ accounts: IntegrationAwsAccount[] }>('/accounts')
    }

    /**
     * Connect one or many accounts, optionally queueing them for deployment.
     *
     * Bulk in one call rather than a loop the browser runs: forty sequential
     * round trips is forty chances for a laptop to sleep half way through, and
     * the half-finished state that leaves is indistinguishable from a customer
     * who meant to connect twenty.
     */
    async function addAwsAccounts(
        accounts: { accountId: string; accountName?: string; roleName?: string }[],
        deploy = true,
    ) {
        return awsCall<{ added: number; queued: boolean; rejected: string[] }>('/accounts', {
            method: 'POST',
            body: JSON.stringify({ accounts, deploy }),
        })
    }

    /** Turn one account on or off, or queue it for another deployment. */
    async function updateAwsAccount(accountId: string, patch: { enabled?: boolean; deploy?: boolean }) {
        return awsCall<{ accountId: string; queued: boolean }>(
            `/accounts/${encodeURIComponent(accountId)}`,
            { method: 'PATCH', body: JSON.stringify(patch) },
        )
    }

    async function fetchAwsRoles(accountId: string) {
        return awsCall<{ roles: { roleName: string }[] }>(`/sso/accounts/${encodeURIComponent(accountId)}/roles`)
    }

    /**
     * Whether this account already has a deploy role Vulnesis can adopt, and if
     * not, whether there is any credential here to make one with.
     *
     * `via` names the permission set to work the answer out with, so the check
     * reflects the identity the operator has actually chosen rather than
     * whichever set happens to come back first.
     */
    async function fetchAwsDeployRole(accountId: string, via?: string) {
        const q = via ? `?via=${encodeURIComponent(via)}` : ''

        return awsCall<AwsDeployRole>(`/sso/accounts/${encodeURIComponent(accountId)}/deploy-role${q}`)
    }

    /**
     * Create the deploy role, trying each permission set the operator holds
     * until one is allowed to. The response waits for the new role to become
     * assumable, so `adoptable` is the answer to "can the wizard go on now".
     */
    async function createAwsDeployRole(accountId: string, viaRoleName?: string) {
        return awsCall<AwsDeployRoleResult>(`/sso/accounts/${encodeURIComponent(accountId)}/deploy-role`, {
            method: 'POST',
            body: JSON.stringify({ viaRoleName: viaRoleName ?? '' }),
        })
    }

    /**
     * Remove the deploy role so it can be built again from nothing.
     *
     * Creating it again repairs the trust policy and the permissions in place,
     * which covers most of what goes wrong. This is for what it does not: a
     * role whose trust names an identity nobody holds any more, or one left
     * half-made by a request that failed part-way. Refused server-side unless
     * the role carries Vulnesis's own tag.
     */
    async function deleteAwsDeployRole(accountId: string, viaRoleName?: string) {
        const q = viaRoleName ? `?via=${encodeURIComponent(viaRoleName)}` : ''

        return awsCall<{ roleName: string; viaRoleName: string; removed: boolean }>(
            `/sso/accounts/${encodeURIComponent(accountId)}/deploy-role${q}`, { method: 'DELETE' },
        )
    }

    async function connectAws(accountId: string, accountName: string, roleName: string) {
        return awsCall<{ connection: IntegrationAwsConnection }>(
            '/connect', { method: 'POST', body: JSON.stringify({ accountId, accountName, roleName }) },
        )
    }

    async function fetchAwsProvisionStatus() {
        return awsCall<AwsProvisionStatus>('/provision')
    }

    async function runAwsProvisionPhase(phase: string) {
        return awsCall<{ phase: string; accepted: boolean }>(
            '/provision', { method: 'POST', body: JSON.stringify({ phase }) },
        )
    }

    async function verifyAws() {
        return awsCall<{ ok: boolean; checks: AwsVerifyCheck[] }>('/verify', { method: 'POST' })
    }

    /**
     * One step of teardown. Idempotent and resumable: call it until `done`,
     * because removing the pipeline, emptying the log bucket and removing the
     * access role each have to finish before the next can start.
     *
     * `force` skips AWS entirely and drops the connection. Every step above can
     * be refused by AWS indefinitely, and being unable to remove a connection is
     * not a state a customer should ever be left in, the response names the
     * stacks left behind so it is clear what forcing costs.
     */
    async function disconnectAws(force = false) {
        return awsCall<{ done: boolean; step: string; note?: string; stacks?: string[] }>(
            force ? '?force=true' : '', { method: 'DELETE' },
        )
    }

    /** Connect with a legacy IAM user access key. */
    async function connectAwsIAMUser(accessKeyId: string, secretAccessKey: string, region: string) {
        return awsCall<{ connection: IntegrationAwsConnection }>('/iam-user', {
            method: 'POST',
            body: JSON.stringify({ accessKeyId, secretAccessKey, region }),
        })
    }

    /** The policy the customer attaches to that IAM user. Generated server-side
     *  from what the stacks actually need, so it cannot drift from them. */
    async function fetchAwsPolicy() {
        return awsCall<AwsPolicyDocument>('/policy')
    }

    /** Whether the customer's probe is behind the pinned release. */
    async function fetchAwsProbeVersion() {
        return awsCall<AwsProbeVersion>('/probe')
    }

    /**
     * Replace the probe with the pinned release, and nothing else, the log
     * bucket and the access role are not touched, so upgrading the probe can
     * never disturb the way in.
     */
    async function upgradeAwsProbe() {
        return awsCall<{ accepted: boolean; version: string }>('/probe/upgrade', { method: 'POST' })
    }

    /** Opt in or out of the private reporting path. */
    async function setAwsAdvancedNetworking(enabled: boolean) {
        return awsCall<{ connection: IntegrationAwsConnection }>('/advanced', {
            method: 'PATCH',
            body: JSON.stringify({ enabled }),
        })
    }

    // ── The AWS-native scanners ──────────────────────────────────────────────
    //
    // Per source, because that is the grain the customer controls: which
    // products we read. Once one is on, everything it reports is taken.

    /** Every source, connected or not, plus whether AWS itself is connected. */
    async function fetchAwsNativeSources() {
        return awsCall<{ sources: AwsNativeSourceState[]; awsConnected: boolean }>('/native')
    }

    /** Turn one source on or off. Turning one off keeps what it already sent. */
    async function setAwsNativeSource(source: string, enabled: boolean) {
        return awsCall<{ source: string; enabled: boolean; note?: string }>(
            `/native/${encodeURIComponent(source)}`,
            { method: 'POST', body: JSON.stringify({ enabled }) },
        )
    }

    /**
     * Redeploy the pipeline stack so the execution role carries the policies the
     * connected sources need. Which policies is decided server-side from what
     * the org turned on, not from anything sent here.
     */
    async function deployAwsNativeSource(source: string) {
        return awsCall<{ accepted: boolean }>(
            `/native/${encodeURIComponent(source)}/deploy`, { method: 'POST' },
        )
    }

    // ── Wiz ──────────────────────────────────────────────────────────────────
    //
    // Same shape as the AWS calls next door, and deliberately so: a Wiz
    // connection is an addition to an AWS one, and the drawer that drives both
    // reads the same error and status vocabulary.

    async function wizCall<T>(path: string, init?: RequestInit): Promise<{ data?: T; error?: string; code?: string }> {
        try {
            const resp = await fetch(`${API_BASE}/integrations/wiz${path}`, {
                ...init,
                headers: { 'Content-Type': 'application/json', ...authHeaders(), ...(init?.headers ?? {}) },
            })

            // Typed rather than inferred: the drawer branches on `code`, and an
            // unknown-shaped body would make that access an error rather than a
            // read of a field the server documents.
            const data = await resp.json().catch(() => ({})) as { code?: string }

            if (resp.status === 401) {
                logout()

                return { error: 'Session expired' }
            }

            // 409 aws_required is not an error the drawer reports. It is the
            // prerequisite, and it renders as a link to the AWS drawer.
            if (!resp.ok) return { error: apiError(data, 'Wiz request failed'), code: data?.code }

            return { data: data as T }
        } catch (e) {
            return { error: e instanceof Error ? e.message : 'Network error' }
        }
    }

    /** The connection, plus whether AWS is connected, the prerequisite the
     *  drawer renders before anything else. */
    async function fetchWizConnection() {
        return wizCall<{ connection: WizConnection | null; awsConnected: boolean }>('')
    }

    /**
     * Store the service-account credentials.
     *
     * Tested against Wiz before anything is written: a service account created
     * without admin:audit still mints a token, so accepting on a successful
     * token would defer the discovery to the first sync.
     */
    async function connectWiz(clientId: string, clientSecret: string, tenantDatacenter: string) {
        return wizCall<{ connected: boolean; connection: WizConnection }>('', {
            method: 'POST',
            body: JSON.stringify({ clientId, clientSecret, tenantDatacenter }),
        })
    }

    /** Re-run the check against what is stored, without asking for the secret
     *  again, which is impossible anyway, it is never readable after storage. */
    async function testWizConnection() {
        return wizCall<{ ok: boolean; scopes: string; verifiedAt: number }>('/test', { method: 'POST' })
    }

    /**
     * Pull now rather than waiting for the cadence.
     *
     * Accepted, not performed: a pass over a large tenant is minutes of paging
     * and the load balancer closes an idle connection at two minutes. The
     * outcome is read from the connection afterwards, lastSyncedAt on success,
     * lastSyncError on failure.
     */
    async function syncWiz() {
        return wizCall<{ accepted: boolean }>('/sync', { method: 'POST' })
    }

    /** Drop the credential. Findings already ingested are kept: they are
     *  history, and they have been triaged against. */
    async function disconnectWiz() {
        return wizCall<{ disconnected: boolean; note?: string }>('', { method: 'DELETE' })
    }

    // ── Vulnesis admin: customer AWS connectors ──────────────────────────────
    //
    // Every one of these is gated server-side on Authentik group membership and
    // answers 404 to anyone else, so the console can call them optimistically
    // and treat a 404 as "not an administrator".

    async function adminApiCall<T>(base: string, path: string, init?: RequestInit): Promise<{ data?: T; error?: string; forbidden?: boolean; sessionRequired?: boolean; body?: unknown }> {
        try {
            const resp = await fetch(`${API_BASE}${base}${path}`, {
                ...init,
                headers: { 'Content-Type': 'application/json', ...authHeaders(), ...(init?.headers ?? {}) },
            })

            if (resp.status === 401) {
                logout()

                return { error: 'Session expired' }
            }
            const data = await resp.json().catch(() => ({}))

            // RequireAdmin answers a caller who is not staff with a bare 404 "not found";
            // a 404 that names what is missing (no such organisation) is a real answer.
            if (resp.status === 404 && (base !== '/admin/orgs' || (data as { error?: string }).error === 'not found')) return { forbidden: true }

            // A customer-affecting staff write outside a verified support session.
            if (resp.status === 428) return { error: apiError(data, 'Start a support change to edit this organisation'), sessionRequired: true, body: data }
            if (!resp.ok) return { error: apiError(data, 'Admin request failed'), body: data }

            return { data: data as T }
        } catch (e) {
            return { error: e instanceof Error ? e.message : 'Network error' }
        }
    }

    async function adminCall<T>(path: string, init?: RequestInit): Promise<{ data?: T; error?: string; forbidden?: boolean }> {
        return adminApiCall('/admin/aws', path, init)
    }

    /**
     * Whether this principal administers customer connectors.
     *
     * There is no client-side notion of admin: the answer is whether the gated
     * group answers at all, which is decided in Authentik and enforced by the
     * server. The sidebar uses it to decide what to show, never to decide what
     * is allowed.
     */
    async function checkVulnetixAdmin(): Promise<boolean> {
        const r = await adminCall<{ admin: boolean }>('/whoami')

        return r.data?.admin === true
    }

    async function fetchAdminAwsConnections() {
        return adminCall<{ connections: AdminAwsConnection[] }>('/connections')
    }

    async function fetchAdminAwsStatus(orgUuid: string) {
        return adminCall<AdminAwsStatus>(`/connections/${encodeURIComponent(orgUuid)}/status`)
    }

    async function fetchAdminAwsLogs(orgUuid: string, hours = 24) {
        return adminCall<{ logGroup: string; events: AdminAwsLogEvent[]; note?: string }>(
            `/connections/${encodeURIComponent(orgUuid)}/logs?hours=${hours}`,
        )
    }

    async function detectAdminAwsDrift(orgUuid: string, stack: string) {
        return adminCall<{ stack: string; detectionId: string }>(
            `/connections/${encodeURIComponent(orgUuid)}/drift`,
            { method: 'POST', body: JSON.stringify({ stack }) },
        )
    }

    async function redeployAdminAwsStack(orgUuid: string, stack: string, parameters: Record<string, string>) {
        return adminCall<{ stack: string; accepted: boolean }>(
            `/connections/${encodeURIComponent(orgUuid)}/redeploy`,
            { method: 'POST', body: JSON.stringify({ stack, parameters }) },
        )
    }

    // The probe answers two different questions. The access check is
    // synchronous and reports whether it can still read what it depends on; a
    // sweep is the analysis itself, which continues through the queue over
    // minutes and so returns only the run id to follow it by.
    async function invokeAdminAwsProbe(orgUuid: string, mode: 'access-check' | 'sweep' = 'access-check') {
        const query = mode === 'sweep' ? '?mode=sweep' : ''

        return adminCall<{
            mode?: string
            statusCode?: number
            logTail?: string
            functionError?: string
            response?: unknown
            runId?: string
            note?: string
        }>(
            `/connections/${encodeURIComponent(orgUuid)}/invoke-probe${query}`,
            { method: 'POST' },
        )
    }

    // ── Wiz, under the same connector ────────────────────────────────────────
    //
    // Support looks at Wiz and AWS together: Wiz claims are verified from
    // inside that AWS account, so these hang off the connection rather than
    // living on a console of their own.

    /** Where the integration stopped: connection, ingest, verification, probe. */
    async function fetchAdminWiz(orgUuid: string) {
        return adminCall<{ wiz: AdminWizDiagnostics; recent: AdminWizVerification[] }>(
            `/connections/${encodeURIComponent(orgUuid)}/wiz`,
        )
    }

    /** Check the stored credentials against Wiz with a real query, a token is
     *  minted for a service account that has lost admin:audit too. */
    async function testAdminWiz(orgUuid: string) {
        return adminCall<{ ok: boolean; scopes?: string; verifiedAt?: number; error?: string; raw?: string }>(
            `/connections/${encodeURIComponent(orgUuid)}/wiz/test`, { method: 'POST' },
        )
    }

    /** Run an ingest pass now. Accepted, not performed: read the outcome back
     *  from the diagnostics. */
    async function syncAdminWiz(orgUuid: string) {
        return adminCall<{ accepted: boolean }>(
            `/connections/${encodeURIComponent(orgUuid)}/wiz/sync`, { method: 'POST' },
        )
    }

    /** Ask the customer's probe to re-check the outstanding claims. A fresh
     *  runId re-offers everything outstanding, which is the point. */
    async function verifyAdminWiz(orgUuid: string) {
        return adminCall<{ accepted: boolean; runId: string; note?: string }>(
            `/connections/${encodeURIComponent(orgUuid)}/wiz/verify`, { method: 'POST' },
        )
    }

    // ── Vulnesis admin: requestor rate limits ──────────────────────────────────
    //
    // Mirrors the AWS admin helper: server-side gate on the vulnesis-admins
    // group, 404 means the caller is not an administrator.

    async function fetchAdminRateLimits() {
        return adminApiCall<{ requestors: AdminRateLimitRequestor[] }>('/admin/rate-limits', '/')
    }

    // ── Vulnesis admin: Keleustes Sandboxes (the database view; actions are the
    // sandbox Worker's, see composables/useSandboxWorker.ts) ─────────────

    async function fetchAdminPixSandboxes(q = '') {
        return adminApiCall<{ sandboxes: AdminPixSandbox[] }>('/admin/pix-sandboxes', `/?q=${encodeURIComponent(q)}`)
    }

    async function fetchAdminPixSandbox(id: string) {
        return adminApiCall<{ sandbox: import('@/composables/useBelaiSandboxes').Sandbox; launches: import('@/composables/useBelaiSandboxes').SandboxLaunch[]; orgName: string }>('/admin/pix-sandboxes', `/${encodeURIComponent(id)}`)
    }

    async function fetchAdminPixEvents(id: string, audience = '') {
        return adminApiCall<{ events: import('@/composables/useBelaiSandboxes').SandboxEvent[] }>('/admin/pix-sandboxes', `/${encodeURIComponent(id)}/events?audience=${audience}&limit=200`)
    }

    async function updateAdminPixLaunchConfig(id: string, body: { packs: string[] | null; extensions: string[]; egressMode: string | null; notes: string; jevDailyCap: number | null; webControls?: boolean | null; webGuardrailsOff?: boolean | null; webProjectSettings?: boolean | null; classifier?: string | null }) {
        return adminApiCall<{ config: import('@/composables/useBelaiSandboxes').LaunchConfig }>('/admin/pix-sandboxes', `/${encodeURIComponent(id)}/launch-config`, { method: 'PUT', body: JSON.stringify(body) })
    }

    async function fetchAdminPixDefaults() {
        return adminApiCall<{ defaults: AdminPixDefaults }>('/admin/pix-sandboxes', '/defaults')
    }

    /** How each model behind Strix Smart and Strix Fast has performed over the last `hours`, by true model id. */
    async function fetchAdminBuiltinModelPerformance(hours: number) {
        return adminApiCall<AdminBuiltinModelPerformance>('/admin/pix-sandboxes', `/builtin-models/performance?hours=${hours}`)
    }

    async function updateAdminPixDefaults(body: Partial<AdminPixDefaults>) {
        // A switch change also updates the inference processors' schedules; the answer lists what each did.
        return adminApiCall<{ defaults: AdminPixDefaults; schedules?: AiSchedule[] }>('/admin/pix-sandboxes', '/defaults', { method: 'PUT', body: JSON.stringify(body) })
    }

    /** The inference processors' schedules: expected under the switches, actual in EventBridge, and drift. */
    async function fetchAdminAiSchedules() {
        return adminApiCall<AiSchedulesResponse>('/admin/ai', '/schedules')
    }

    /** Sets every inference processor's schedule to what the switches say, and answers the result. */
    async function syncAdminAiSchedules() {
        return adminApiCall<AiSchedulesResponse>('/admin/ai', '/schedules/sync', { method: 'POST', body: '{}' })
    }

    async function fetchAdminBuiltinUsage() {
        return adminApiCall<AdminBuiltinUsage>('/admin/pix-sandboxes', '/builtin-usage')
    }

    /** Sets a tenant's monthly allowance for the built-in models; `tokens: null` removes the override. */
    async function putAdminBuiltinQuota(tenantOrgId: string, body: { tokens: number | null; note?: string }, supportSession = '') {
        return adminApiCall<{ ok?: boolean }>('/admin/pix-sandboxes', `/builtin-quota/${encodeURIComponent(tenantOrgId)}`, { method: 'PUT', body: JSON.stringify(body), headers: supportHeaders(supportSession) })
    }

    async function fetchAdminRateLimitUsage(orgUuid: string, days: 7 | 30 | 90 = 7) {
        return adminApiCall<AdminRateLimitUsage>(
            '/admin/rate-limits',
            `/${encodeURIComponent(orgUuid)}/usage?days=${days}`,
        )
    }

    async function fetchAdminRateLimitPrincipals(orgUuid: string) {
        return adminApiCall<{ principals: AdminRateLimitPrincipal[] }>(
            '/admin/rate-limits',
            `/${encodeURIComponent(orgUuid)}/principals`,
        )
    }

    async function updateAdminRateLimit(orgUuid: string, maxRequestsPerDay: number, supportSession = '') {
        return adminApiCall<{ requestor: AdminRateLimitRequestor }>(
            '/admin/rate-limits',
            `/${encodeURIComponent(orgUuid)}`,
            {
                method: 'PATCH',
                body: JSON.stringify({ maxRequestsPerDay }),
                headers: supportHeaders(supportSession),
            },
        )
    }

    async function provisionAdminOrg(input: AdminProvisionOrgInput) {
        return adminApiCall<AdminProvisionOrgResult>('/admin/provision-org', '/', {
            method: 'POST',
            body: JSON.stringify(input),
        })
    }

    /** Orgs with hidden subscriptions or mismatches (no params), one org (`tenantOrgId`) or a search (`q`). */
    async function fetchAdminBillingRecords(params: { tenantOrgId?: string; q?: string } = {}) {
        const qs = new URLSearchParams()

        if (params.tenantOrgId) qs.set('tenantOrgId', params.tenantOrgId)
        else if (params.q) qs.set('q', params.q)

        return adminApiCall<{ orgs: AdminBillingOrg[] }>('/admin/billing', `/records${qs.size ? `?${qs.toString()}` : ''}`)
    }

    /** Platform IaC changes to Guardian configuration, newest first; `before` is the previous page's `next`. */
    async function fetchAdminGuardianConfigAudit(params: { tenant?: string; limit?: number; before?: string | number | null } = {}) {
        const qs = new URLSearchParams()

        if (params.tenant) qs.set('tenant', params.tenant)
        if (params.limit) qs.set('limit', String(params.limit))
        if (params.before !== undefined && params.before !== null && params.before !== '') qs.set('before', String(params.before))

        return adminApiCall<AdminConfigAudit>('/admin/guardian', `/config-audit${qs.size ? `?${qs.toString()}` : ''}`)
    }

    /** Previews (`dryRun`) or applies one repair. The server refuses what it will not do with `error`. */
    async function fixAdminBillingRecord(input: AdminBillingFixInput, supportSession = '') {
        return adminApiCall<AdminBillingFixResult>('/admin/billing', '/records/fix', {
            method: 'POST',
            body: JSON.stringify(input),
            headers: supportHeaders(supportSession),
        })
    }

    /** Organisations `q` names, with every add-on; no `q` lists those holding one. */
    async function fetchAdminAddons(q = '') {
        return adminApiCall<{ orgs: AdminAddonOrg[]; kinds: { kind: string; label: string }[] }>(
            '/admin/addons', q ? `/?q=${encodeURIComponent(q)}` : '/')
    }

    /** Grants (or with `revoke`, removes) a staff add-on. A live Stripe subscription answers 409. */
    async function grantAdminAddon(input: AdminAddonGrantInput, supportSession = '') {
        return adminApiCall<{ result: string; tenantOrgId: string; kind: string }>('/admin/addons', '/grant', {
            method: 'POST',
            body: JSON.stringify(input),
            headers: supportHeaders(supportSession),
        })
    }

    // ── Staff organisation workspace and support sessions ──────────────────────
    // (vdb-site docs/admin-org-support.md). Reads are open to staff; a gated write
    // sends the verified support session in X-Support-Session or gets 428.

    const orgPath = (tenant: string, rest = '') => `/${encodeURIComponent(tenant)}${rest}`

    /** Organisations `q` names; each says what matched. */
    async function fetchAdminOrgs(q: string) {
        return adminApiCall<{ orgs: AdminOrgHit[] }>('/admin/orgs', `/?q=${encodeURIComponent(q)}`)
    }

    async function fetchAdminOrgsAttention() {
        return adminApiCall<{ items: AdminOrgAttention[]; warnings: string[] }>('/admin/orgs', '/needs-attention')
    }

    /** The summary; a member UUID answers for its organisation. */
    async function fetchAdminOrg(tenant: string) {
        return adminApiCall<AdminOrgSummary>('/admin/orgs', orgPath(tenant))
    }

    async function fetchAdminOrgActivity(tenant: string) {
        return adminApiCall<{ events: AdminOrgEvent[] }>('/admin/orgs', orgPath(tenant, '/activity'))
    }

    /** Repository and scanner names to ask about (discretion only; audited). */
    async function fetchAdminOrgKnowledge(tenant: string) {
        return adminApiCall<{ repositories: string[]; scanners: string[] }>('/admin/orgs', orgPath(tenant, '/knowledge'))
    }

    async function startSupportSession(tenant: string, input: SupportStartInput) {
        return adminApiCall<{ session: SupportSession }>('/admin/orgs', orgPath(tenant, '/support'), { method: 'POST', body: JSON.stringify(input) })
    }

    async function verifySupportSession(tenant: string, id: string, code = '') {
        return adminApiCall<SupportVerifyResult>('/admin/orgs', orgPath(tenant, `/support/${encodeURIComponent(id)}/verify`), { method: 'POST', body: JSON.stringify({ code }) })
    }

    async function resendSupportCode(tenant: string, id: string) {
        return adminApiCall<{ session: SupportSession }>('/admin/orgs', orgPath(tenant, `/support/${encodeURIComponent(id)}/resend`), { method: 'POST', body: '{}' })
    }

    async function closeSupportSession(tenant: string, id: string) {
        return adminApiCall<{ session: SupportSession }>('/admin/orgs', orgPath(tenant, `/support/${encodeURIComponent(id)}/close`), { method: 'POST', body: '{}' })
    }

    async function updateAdminOrgMemberEmail(tenant: string, principal: string, email: string, supportSession: string) {
        return adminApiCall<{ result: string; email: string }>('/admin/orgs', orgPath(tenant, `/members/${encodeURIComponent(principal)}`), {
            method: 'PATCH', body: JSON.stringify({ email }), headers: supportHeaders(supportSession),
        })
    }

    async function deleteAdminOrgMemberMfa(tenant: string, principal: string, model: string, pk: string, supportSession: string) {
        return adminApiCall<{ result: string }>('/admin/orgs', orgPath(tenant, `/members/${encodeURIComponent(principal)}/mfa/${encodeURIComponent(model)}/${encodeURIComponent(pk)}`), {
            method: 'DELETE', headers: supportHeaders(supportSession),
        })
    }

    async function createNotificationRule(input: NotificationRuleInput): Promise<{ id?: string; error?: string }> {
        try {
            const resp = await fetch(`${API_BASE}/integrations/rules`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', ...authHeaders() },
                body: JSON.stringify(input),
            })

            const data = await resp.json() as Record<string, any>
            if (!resp.ok) return { error: apiError(data, 'Failed to create rule') }
            
            return { id: data.id }
        } catch (e) {
            return { error: e instanceof Error ? e.message : 'Network error' }
        }
    }

    async function updateNotificationRule(id: string, patch: { isActive?: boolean }): Promise<{ error?: string }> {
        try {
            const resp = await fetch(`${API_BASE}/integrations/rules/${id}`, {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json', ...authHeaders() },
                body: JSON.stringify(patch),
            })

            if (!resp.ok) {
                const data = await resp.json().catch(() => ({}))
                
                return { error: apiError(data, 'Failed to update rule') }
            }
            
            return {}
        } catch (e) {
            return { error: e instanceof Error ? e.message : 'Network error' }
        }
    }

    async function deleteNotificationRule(id: string): Promise<{ error?: string }> {
        try {
            const resp = await fetch(`${API_BASE}/integrations/rules/${id}`, {
                method: 'DELETE',
                headers: { ...authHeaders() },
            })

            if (!resp.ok) {
                const data = await resp.json().catch(() => ({}))
                
                return { error: apiError(data, 'Failed to delete rule') }
            }
            
            return {}
        } catch (e) {
            return { error: e instanceof Error ? e.message : 'Network error' }
        }
    }

    async function testNotificationRule(id: string): Promise<{ results?: Array<{ provider: string; success: boolean; error?: string }>; error?: string }> {
        try {
            const resp = await fetch(`${API_BASE}/integrations/rules/${id}/test`, {
                method: 'POST',
                headers: { ...authHeaders() },
            })

            const data = await resp.json().catch(() => ({})) as Record<string, any>
            if (!resp.ok && resp.status !== 502) {
                return { error: apiError(data, 'Test failed') }
            }

            return { results: data.results, error: !resp.ok ? 'Some providers failed' : undefined }
        } catch (e) {
            return { error: e instanceof Error ? e.message : 'Network error' }
        }
    }

    async function fetchPackageFirewall(): Promise<{ data?: PackageFirewallResponse; error?: string }> {
        try {
            const resp = await fetch(`${API_BASE}/package-firewall`, {
                headers: { 'Content-Type': 'application/json', ...authHeaders() },
            })

            if (resp.status === 401) {
                logout()
                
                return { error: 'Session expired' }
            }
            if (resp.status === 404) {
                // No config exists yet; return defaults so the user can create one
                return {
                    data: {
                        config: {
                            cvssThreshold: 0,
                            epssThreshold: 0,
                            cessThreshold: 0,
                            blockMalware: false,
                            blockEol: false,
                            blockKev: false,
                            blockWeaponized: false,
                            blockActive: false,
                            blockPoc: false,
                            blockBadActors: false,
                            cooldownDays: 0,
                            versionLag: 0,
                            enforcementMode: 'enforce',
                            staleDecisionDays: 90,
                            staleUsageDays: 90,
                        },
                        mirrors: [
                            {
                                id: 'default-1',
                                configId: 'default',
                                ecosystem: 'go',
                                url: 'https://proxy.golang.org',
                                priority: 0,
                                isActive: true,
                                createdAt: 0,
                            },
                            {
                                id: 'default-2',
                                configId: 'default',
                                ecosystem: 'go',
                                url: 'https://goproxy.io',
                                priority: 1,
                                isActive: true,
                                createdAt: 0,
                            },
                            {
                                id: 'default-3',
                                configId: 'default',
                                ecosystem: 'go',
                                url: 'https://goproxy.cn',
                                priority: 2,
                                isActive: true,
                                createdAt: 0,
                            },
                        ],
                    },
                }
            }
            const data = await resp.json()
            if (!resp.ok) return { error: apiError(data, 'Failed to fetch package firewall config') }
            
            return { data: data as PackageFirewallResponse }
        } catch (e) {
            return { error: e instanceof Error ? e.message : 'Network error' }
        }
    }

    async function updatePackageFirewallConfig(update: PackageFirewallConfigUpdate): Promise<{ error?: string }> {
        const r = await firewallWrite('/package-firewall', { method: 'PUT', body: update }, 'Failed to update config')

        return r.error ? { error: r.error } : {}
    }

    // ─── Package curation: the allowlist and the denylist ─────────────────────
    //
    // A deny entry always blocks, in every enforcement mode. An allow entry
    // waives every policy-derived block but never an exact-version malware
    // match. Both take up to 60 seconds to reach a running build: the proxy
    // caches the org policy, and the console says so rather than implying the
    // change is instant.

    async function fetchFirewallList(query: PackageFirewallListQuery): Promise<{ data?: PackageFirewallListPage; error?: string }> {
        try {
            const params = new URLSearchParams({ listType: query.listType })
            if (query.ecosystem) params.set('ecosystem', query.ecosystem)
            if (query.q) params.set('q', query.q)
            if (query.sort) params.set('sort', query.sort)
            if (query.dir) params.set('dir', query.dir)
            params.set('page', String(query.page ?? 1))
            params.set('perPage', String(query.perPage ?? 25))

            const resp = await fetch(`${API_BASE}/package-firewall/list?${params.toString()}`, {
                headers: { 'Content-Type': 'application/json', ...authHeaders() },
            })

            if (resp.status === 401) {
                logout()

                return { error: 'Session expired' }
            }

            const data = await resp.json()
            if (!resp.ok) return { error: apiError(data, 'Failed to fetch curation list') }

            return { data: data as PackageFirewallListPage }
        } catch (e) {
            return { error: e instanceof Error ? e.message : 'Network error' }
        }
    }

    async function createFirewallListEntry(input: PackageFirewallListInput): Promise<{ id?: string; error?: string }> {
        const r = await firewallWrite<{ id?: string }>('/package-firewall/list', { method: 'POST', body: input }, 'Failed to add package')

        return r.error ? { error: r.error } : { id: r.data?.id }
    }

    async function updateFirewallListEntry(id: string, patch: PackageFirewallListPatch): Promise<{ error?: string }> {
        const r = await firewallWrite(`/package-firewall/list/${id}`, { method: 'PATCH', body: patch }, 'Failed to update entry')

        return r.error ? { error: r.error } : {}
    }

    async function deleteFirewallListEntry(id: string, reason?: string): Promise<{ error?: string }> {
        const qs = reason ? `?reason=${encodeURIComponent(reason)}` : ''
        const r = await firewallWrite(`/package-firewall/list/${id}${qs}`, { method: 'DELETE' }, 'Failed to remove entry')

        return r.error ? { error: r.error } : {}
    }

    // Bulk applies per entry, so a selection where one row was deleted in
    // another tab still applies to the rest — the result says how many of each.
    async function bulkFirewallListAction(
        ids: string[],
        action: PackageFirewallBulkAction,
        reason?: string,
    ): Promise<{ data?: PackageFirewallBulkResult; error?: string }> {
        const r = await firewallWrite<PackageFirewallBulkResult>('/package-firewall/list/bulk', { method: 'POST', body: { ids, action, reason: reason ?? '' } }, 'Bulk action failed')

        return r.error ? { error: r.error } : { data: r.data }
    }

    async function fetchFirewallListAudit(id: string): Promise<{ data?: PackageFirewallListAuditEntry[]; error?: string }> {
        try {
            const resp = await fetch(`${API_BASE}/package-firewall/list/${id}/audit`, {
                headers: { 'Content-Type': 'application/json', ...authHeaders() },
            })

            const data = await resp.json()
            if (!resp.ok) return { error: apiError(data, 'Failed to fetch audit trail') }

            return { data: (data as { audits?: PackageFirewallListAuditEntry[] }).audits ?? [] }
        } catch (e) {
            return { error: e instanceof Error ? e.message : 'Network error' }
        }
    }

    // An empty mode clears the override, so the ecosystem inherits the org default.
    async function setFirewallEcosystemPolicy(ecosystem: string, enforcementMode: FirewallEnforcementMode | ''): Promise<{ error?: string }> {
        const r = await firewallWrite('/package-firewall/ecosystem-policy', { method: 'PUT', body: { ecosystem, enforcementMode } }, 'Failed to save ecosystem mode')

        return r.error ? { error: r.error } : {}
    }

    async function fetchPackageIntel<T>(
        section: PackageIntelSection,
        pkg: { ecosystem: string; name: string; version?: string },
    ): Promise<{ data?: T; error?: string }> {
        try {
            const params = new URLSearchParams({ section, name: pkg.name })
            if (pkg.ecosystem) params.set('ecosystem', pkg.ecosystem)
            if (pkg.version) params.set('version', pkg.version)

            const resp = await fetch(`${API_BASE}/package-intel?${params.toString()}`, {
                headers: { 'Content-Type': 'application/json', ...authHeaders() },
            })

            if (resp.status === 401) {
                logout()

                return { error: 'Session expired' }
            }

            const data = await resp.json()
            if (!resp.ok) return { error: apiError(data, 'Failed to load package intelligence') }

            return { data: data as T }
        } catch (e) {
            return { error: e instanceof Error ? e.message : 'Network error' }
        }
    }

    async function fetchQualityGate(): Promise<{ data?: QualityGateResponse; error?: string }> {
        try {
            const resp = await fetch(`${API_BASE}/quality-gate`, {
                headers: { 'Content-Type': 'application/json', ...authHeaders() },
            })

            if (resp.status === 401) {
                logout()

                return { error: 'Session expired' }
            }
            if (resp.status === 404) {
                // No config exists yet; return defaults so the user can create one
                return {
                    data: {
                        config: {
                            eolNextQuarterSeverity: 'low',
                            eolThisQuarterSeverity: 'medium',
                            eolWithin30DaysSeverity: 'high',
                            eolRetiredSeverity: 'critical',
                            blockEol: null,
                            blockMalware: null,
                            blockUnpinned: null,
                            cooldown: null,
                            versionLag: null,
                            scaAutofixMaxMajorBump: null,
                            exploits: null,
                            severity: null,
                            scaAutofixStrategy: null,
                        },
                    },
                }
            }
            const data = await resp.json()
            if (!resp.ok) return { error: apiError(data, 'Failed to fetch quality gate config') }

            return { data: data as QualityGateResponse }
        } catch (e) {
            return { error: e instanceof Error ? e.message : 'Network error' }
        }
    }

    async function updateQualityGate(update: QualityGateConfigUpdate): Promise<{ error?: string }> {
        try {
            const resp = await fetch(`${API_BASE}/quality-gate`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json', ...authHeaders() },
                body: JSON.stringify(update),
            })

            if (!resp.ok) {
                const data = await resp.json().catch(() => ({}))

                return { error: apiError(data, 'Failed to update config') }
            }

            return {}
        } catch (e) {
            return { error: e instanceof Error ? e.message : 'Network error' }
        }
    }

    async function createFirewallMirror(input: PackageFirewallMirrorInput): Promise<{ id?: string; error?: string }> {
        const r = await firewallWrite<{ id?: string }>('/package-firewall/mirrors', { method: 'POST', body: input }, 'Failed to create mirror')

        return r.error ? { error: r.error } : { id: r.data?.id }
    }

    async function updateFirewallMirror(id: string, patch: { ecosystem?: string, url?: string, priority?: number, isActive?: boolean }): Promise<{ error?: string }> {
        const r = await firewallWrite(`/package-firewall/mirrors/${id}`, { method: 'PUT', body: patch }, 'Failed to update mirror')

        return r.error ? { error: r.error } : {}
    }

    async function deleteFirewallMirror(id: string): Promise<{ error?: string }> {
        const r = await firewallWrite(`/package-firewall/mirrors/${id}`, { method: 'DELETE' }, 'Failed to delete mirror')

        return r.error ? { error: r.error } : {}
    }

    async function fetchFirewallLogs(page: number, limit: number, action?: string, ecosystem?: string, modulePath?: string, version?: string): Promise<{ data?: PackageFirewallLogsData; error?: string }> {
        try {
            const params = new URLSearchParams({ page: String(page), limit: String(limit) })
            if (action) params.append('action', action)
            if (ecosystem) params.append('ecosystem', ecosystem)
            if (modulePath) params.append('modulePath', modulePath)
            if (version) params.append('version', version)
            
            const resp = await fetch(`${API_BASE}/package-firewall/logs?${params.toString()}`, {
                headers: { 'Content-Type': 'application/json', ...authHeaders() },
            })

            if (resp.status === 401) {
                logout()
                
                return { error: 'Session expired' }
            }
            
            const data = await resp.json()
            if (!resp.ok) return { error: apiError(data, 'Failed to fetch firewall logs') }
            
            return { data: data as PackageFirewallLogsData }
        } catch (e) {
            return { error: e instanceof Error ? e.message : 'Network error' }
        }
    }

    // 52-week weekly firewall-decision histograms (total + blocked), org-scoped.
    async function fetchFirewallStats(): Promise<{ data?: { totalHistogram: { week: string; count: number }[]; blockedHistogram: { week: string; count: number }[] }; error?: string }> {
        try {
            const resp = await fetch(`${API_BASE}/package-firewall/stats`, {
                headers: { 'Content-Type': 'application/json', ...authHeaders() },
            })

            if (resp.status === 401) {
                logout()

                return { error: 'Session expired' }
            }

            const data = await resp.json() as { totalHistogram: { week: string; count: number }[]; blockedHistogram: { week: string; count: number }[] }
            if (!resp.ok) return { error: apiError(data, 'Failed to fetch firewall stats') }

            return { data }
        } catch (e) {
            return { error: e instanceof Error ? e.message : 'Network error' }
        }
    }

    // ─── Firewall insights, traffic, typeahead and mirror probes ─────────────

    const firewallGet = async <T>(path: string, fallback: string): Promise<{ data?: T; error?: string }> => {
        try {
            const resp = await fetch(`${API_BASE}${path}`, {
                headers: { 'Content-Type': 'application/json', ...authHeaders() },
            })

            if (resp.status === 401) {
                logout()

                return { error: 'Session expired' }
            }

            const data = await resp.json()
            if (!resp.ok) return { error: apiError(data, fallback) }

            return { data: data as T }
        } catch (e) {
            return { error: e instanceof Error ? e.message : 'Network error' }
        }
    }

    const fetchFirewallInsights = (days = 30): Promise<{ data?: PackageFirewallInsights; error?: string }> =>
        firewallGet<PackageFirewallInsights>(`/package-firewall/insights?days=${days}`, 'Failed to fetch firewall insights')

    const fetchFirewallTraffic = (keys: string[]): Promise<{ data?: PackageFirewallTraffic; error?: string }> => {
        const params = new URLSearchParams()

        keys.slice(0, 60).forEach(key => params.append('pkg', key))

        return firewallGet<PackageFirewallTraffic>(`/package-firewall/traffic?${params.toString()}`, 'Failed to fetch package traffic')
    }

    const fetchPackageSuggestions = (ecosystem: string, q: string, registry: boolean): Promise<{ data?: PackageSuggestResponse; error?: string }> => {
        const params = new URLSearchParams({ ecosystem, q, registry: registry ? '1' : '0' })

        return firewallGet<PackageSuggestResponse>(`/package-firewall/suggest?${params.toString()}`, 'Failed to search packages')
    }

    const probeFirewallMirror = async (ecosystem: string, url: string): Promise<{ data?: MirrorProbeResult; error?: string }> => {
        try {
            const resp = await fetch(`${API_BASE}/package-firewall/mirrors/probe`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', ...authHeaders() },
                body: JSON.stringify({ ecosystem, url }),
            })

            if (resp.status === 401) {
                logout()

                return { error: 'Session expired' }
            }

            const data = await resp.json().catch(() => ({}))
            const denied = addonWriteDenial(resp.status, data)

            if (denied) return { error: denied }
            if (!resp.ok) return { error: apiError(data, 'Mirror probe failed') }

            return { data: data as MirrorProbeResult }
        } catch (e) {
            return { error: e instanceof Error ? e.message : 'Network error' }
        }
    }

    // ── AI Firewall (guardrails.vulnes.is) policy management ─────────────

    // 52-week weekly gateway-inference histograms (total + per-decision),
    // org-scoped. Rows only exist while inference logging is enabled.
    async function fetchAiFirewallStats(): Promise<{ data?: AiFirewallStats; error?: string }> {
        try {
            const resp = await fetch(`${API_BASE}/ai-firewall/stats`, {
                headers: { 'Content-Type': 'application/json', ...authHeaders() },
            })

            if (resp.status === 401) {
                logout()

                return { error: 'Session expired' }
            }

            const data = await resp.json() as AiFirewallStats
            if (!resp.ok) return { error: apiError(data, 'Failed to fetch AI firewall stats') }

            return { data }
        } catch (e) {
            return { error: e instanceof Error ? e.message : 'Network error' }
        }
    }

    async function fetchAiFirewall(): Promise<{ data?: AiFirewallResponse; error?: string }> {
        try {
            const resp = await fetch(`${API_BASE}/ai-firewall`, {
                headers: { 'Content-Type': 'application/json', ...authHeaders() },
            })

            if (resp.status === 401) {
                logout()

                return { error: 'Session expired' }
            }
            const data = await resp.json()
            if (!resp.ok) return { error: apiError(data, 'Failed to fetch AI firewall policy') }

            return { data: data as AiFirewallResponse }
        } catch (e) {
            return { error: e instanceof Error ? e.message : 'Network error' }
        }
    }

    async function setAiProviderPolicy(providerUuid: string, action: 'allow' | 'deny'): Promise<{ error?: string }> {
        try {
            const resp = await fetch(`${API_BASE}/ai-firewall/providers/${providerUuid}/policy`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', ...authHeaders() },
                body: JSON.stringify({ action }),
            })

            if (!resp.ok) {
                const data = await resp.json().catch(() => ({}))

                return { error: apiError(data, 'Failed to set provider policy') }
            }

            return {}
        } catch (e) {
            return { error: e instanceof Error ? e.message : 'Network error' }
        }
    }

    async function setAiFirewallLogging(enabled: boolean): Promise<{ error?: string }> {
        try {
            const resp = await fetch(`${API_BASE}/ai-firewall/settings`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json', ...authHeaders() },
                body: JSON.stringify({ logsEnabled: enabled }),
            })

            if (!resp.ok) {
                const data = await resp.json().catch(() => ({}))

                return { error: apiError(data, 'Failed to update inference logging') }
            }

            return {}
        } catch (e) {
            return { error: e instanceof Error ? e.message : 'Network error' }
        }
    }

    async function fetchAiFirewallLogs(page = 1, perPage = 10): Promise<{ data?: AiFirewallLogsData; error?: string }> {
        try {
            const resp = await fetch(`${API_BASE}/ai-firewall/logs?page=${page}&per_page=${perPage}`, {
                headers: authHeaders(),
            })

            if (resp.status === 401) {
                logout()

                return { error: 'Session expired' }
            }
            const data = await resp.json()
            if (!resp.ok) return { error: apiError(data, 'Failed to fetch inference logs') }

            return { data: data as AiFirewallLogsData }
        } catch (e) {
            return { error: e instanceof Error ? e.message : 'Network error' }
        }
    }

    async function removeAiProviderPolicy(providerUuid: string): Promise<{ error?: string }> {
        try {
            const resp = await fetch(`${API_BASE}/ai-firewall/providers/${providerUuid}/policy`, {
                method: 'DELETE',
                headers: authHeaders(),
            })

            if (!resp.ok) {
                const data = await resp.json().catch(() => ({}))

                return { error: apiError(data, 'Failed to clear provider policy') }
            }

            return {}
        } catch (e) {
            return { error: e instanceof Error ? e.message : 'Network error' }
        }
    }

    // BYOK provider keys. The key is write-only: it is encrypted server-side
    // under the org's KMS envelope and never comes back, so the UI can only
    // ever set, replace, or remove it.
    async function setAiProviderKey(providerUuid: string, apiKey: string): Promise<{ error?: string }> {
        try {
            const resp = await fetch(`${API_BASE}/ai-firewall/providers/${providerUuid}/key`, {
                method: 'PUT',
                headers: { ...authHeaders(), 'Content-Type': 'application/json' },
                body: JSON.stringify({ apiKey }),
            })

            if (!resp.ok) {
                const data = await resp.json().catch(() => ({}))

                return { error: apiError(data, 'Failed to store provider key') }
            }

            return {}
        } catch (e) {
            return { error: e instanceof Error ? e.message : 'Network error' }
        }
    }

    async function removeAiProviderKey(providerUuid: string): Promise<{ error?: string }> {
        try {
            const resp = await fetch(`${API_BASE}/ai-firewall/providers/${providerUuid}/key`, {
                method: 'DELETE',
                headers: authHeaders(),
            })

            if (!resp.ok) {
                const data = await resp.json().catch(() => ({}))

                return { error: apiError(data, 'Failed to remove provider key') }
            }

            return {}
        } catch (e) {
            return { error: e instanceof Error ? e.message : 'Network error' }
        }
    }

    async function fetchAiModels(params: { provider?: string; search?: string; page?: number; perPage?: number } = {}): Promise<{ data?: AiModelCatalogResponse; error?: string }> {
        try {
            const query = new URLSearchParams()
            if (params.provider) query.set('provider', params.provider)
            if (params.search) query.set('search', params.search)
            if (params.page) query.set('page', String(params.page))
            if (params.perPage) query.set('per_page', String(params.perPage))
            const qs = query.toString()

            const resp = await fetch(`${API_BASE}/ai-firewall/models${qs ? `?${qs}` : ''}`, {
                headers: { 'Content-Type': 'application/json', ...authHeaders() },
            })

            if (resp.status === 401) {
                logout()

                return { error: 'Session expired' }
            }
            const data = await resp.json()
            if (!resp.ok) return { error: apiError(data, 'Failed to fetch model catalog') }

            return { data: data as AiModelCatalogResponse }
        } catch (e) {
            return { error: e instanceof Error ? e.message : 'Network error' }
        }
    }

    // Custom compatible providers. Create and test are only called when
    // AiFirewallResponse.customProviders is true (see AiFirewallProviderInput). A
    // plan that does not include them answers HTTP 200 with planLocked: true, which
    // is returned as `planLocked` rather than mistaken for a created provider.
    function planLockOf(data: unknown): AiFirewallPlanLock | null {
        const body = data as { planLocked?: boolean; feature?: string; requiredPlan?: string } | null

        return body?.planLocked === true
            ? { feature: body.feature ?? 'ai-firewall-custom-providers', requiredPlan: body.requiredPlan ?? 'pro' }
            : null
    }

    async function createAiFirewallProvider(input: AiFirewallProviderInput): Promise<{ data?: AiFirewallProvider; planLocked?: AiFirewallPlanLock; error?: string }> {
        try {
            const resp = await fetch(`${API_BASE}/ai-firewall/providers`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', ...authHeaders() },
                body: JSON.stringify(input),
            })
            const data = await resp.json().catch(() => ({}))

            if (!resp.ok) return { error: apiError(data, 'Failed to add provider') }
            const locked = planLockOf(data)

            if (locked) return { planLocked: locked }

            return { data: data as AiFirewallProvider }
        } catch (e) {
            return { error: e instanceof Error ? e.message : 'Network error' }
        }
    }

    // Checks a provider definition without saving it: reachability, authentication,
    // the model list and one streamed completion.
    async function testAiFirewallProvider(input: AiFirewallProviderInput): Promise<{ data?: AiFirewallProviderTestResult; planLocked?: AiFirewallPlanLock; error?: string }> {
        try {
            const resp = await fetch(`${API_BASE}/ai-firewall/providers/test`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', ...authHeaders() },
                body: JSON.stringify(input),
            })
            const data = await resp.json().catch(() => ({}))

            if (!resp.ok) return { error: apiError(data, 'Failed to test provider') }
            const locked = planLockOf(data)

            if (locked) return { planLocked: locked }

            return { data: data as AiFirewallProviderTestResult }
        } catch (e) {
            return { error: e instanceof Error ? e.message : 'Network error' }
        }
    }

    // Removes a custom provider with its models and stored keys. Never plan-gated:
    // an organisation that downgraded must still be able to clean up. Built-in
    // providers are refused by the API.
    async function deleteAiFirewallProvider(uuid: string): Promise<{ error?: string }> {
        try {
            const resp = await fetch(`${API_BASE}/ai-firewall/providers/${encodeURIComponent(uuid)}`, {
                method: 'DELETE',
                headers: authHeaders(),
            })

            if (!resp.ok) {
                const data = await resp.json().catch(() => ({}))

                return { error: apiError(data, 'Failed to remove provider') }
            }

            return {}
        } catch (e) {
            return { error: e instanceof Error ? e.message : 'Network error' }
        }
    }

    async function addAiModelPolicy(input: AiFirewallModelPolicyInput): Promise<{ error?: string }> {
        try {
            const resp = await fetch(`${API_BASE}/ai-firewall/models/policy`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', ...authHeaders() },
                body: JSON.stringify(input),
            })

            if (!resp.ok) {
                const data = await resp.json().catch(() => ({}))

                return { error: apiError(data, 'Failed to add model policy') }
            }

            return {}
        } catch (e) {
            return { error: e instanceof Error ? e.message : 'Network error' }
        }
    }

    async function removeAiModelPolicy(modelUuid: string): Promise<{ error?: string }> {
        try {
            const resp = await fetch(`${API_BASE}/ai-firewall/models/policy/${modelUuid}`, {
                method: 'DELETE',
                headers: authHeaders(),
            })

            if (!resp.ok) {
                const data = await resp.json().catch(() => ({}))

                return { error: apiError(data, 'Failed to remove model policy') }
            }

            return {}
        } catch (e) {
            return { error: e instanceof Error ? e.message : 'Network error' }
        }
    }

    // The recommended guardrail set, offered in the GUI as one-click blueprints.
    // Same catalog the CLI shows (`vulnesis ai-firewall baseline`) and that
    // provisioning seeds onto new orgs, the server embeds one JSON file so the
    // three cannot drift.
    async function fetchAiGuardrailBaseline(): Promise<{ data?: AiFirewallBaseline; error?: string }> {
        try {
            const resp = await fetch(`${API_BASE}/ai-firewall/baseline`, { headers: authHeaders() })
            const data = await resp.json().catch(() => ({}))
            if (!resp.ok) return { error: apiError(data, 'Failed to load guardrail blueprints') }

            return { data: data as AiFirewallBaseline }
        } catch (e) {
            return { error: e instanceof Error ? e.message : 'Network error' }
        }
    }

    // The capability inventory: what the org's agents actually carry. Read-only
    // apart from a reset — the rows come from live traffic through the gateway,
    // not from anything anyone types here.
    async function fetchAiFirewallInventory(params: AiFirewallInventoryParams = {}): Promise<{ data?: AiFirewallInventoryData; error?: string }> {
        try {
            const query = new URLSearchParams()
            if (params.kind) query.set('kind', params.kind)
            if (params.client) query.set('client', params.client)
            if (params.search) query.set('search', params.search)
            if (params.page) query.set('page', String(params.page))
            if (params.perPage) query.set('per_page', String(params.perPage))
            if (params.source) query.set('source', params.source)
            if (params.seenSince) query.set('seen_since', String(Math.round(params.seenSince)))
            if (params.sort) query.set('sort', params.sort)
            if (params.dir) query.set('dir', params.dir)
            const qs = query.toString()

            const resp = await fetch(`${API_BASE}/ai-firewall/inventory${qs ? `?${qs}` : ''}`, {
                headers: { 'Content-Type': 'application/json', ...authHeaders() },
            })

            if (resp.status === 401) {
                logout()

                return { error: 'Session expired' }
            }
            const data = await resp.json()
            if (!resp.ok) return { error: apiError(data, 'Failed to fetch AI inventory') }

            return { data: data as AiFirewallInventoryData }
        } catch (e) {
            return { error: e instanceof Error ? e.message : 'Network error' }
        }
    }

    // One row per client, with what it carries, paged and searched by the server.
    // `unavailable` is true when the API does not have the endpoint yet (404), so
    // the caller can fall back to the client names the inventory already returns.
    async function fetchAiFirewallClients(params: AiFirewallClientsParams = {}): Promise<{ data?: AiFirewallClientsData; unavailable?: boolean; error?: string }> {
        try {
            const query = new URLSearchParams()
            if (params.page) query.set('page', String(params.page))
            if (params.perPage) query.set('per_page', String(params.perPage))
            if (params.search) query.set('search', params.search)
            const qs = query.toString()

            const resp = await fetch(`${API_BASE}/ai-firewall/inventory/clients${qs ? `?${qs}` : ''}`, {
                headers: { 'Content-Type': 'application/json', ...authHeaders() },
            })

            if (resp.status === 401) {
                logout()

                return { error: 'Session expired' }
            }
            if (resp.status === 404) return { unavailable: true }
            const data = await resp.json().catch(() => ({}))

            if (!resp.ok) return { error: apiError(data, 'Failed to fetch AI clients') }

            return { data: data as AiFirewallClientsData }
        } catch (e) {
            return { error: e instanceof Error ? e.message : 'Network error' }
        }
    }

    // Clears every observed capability. The gateway rebuilds from live traffic,
    // so this is a reset rather than a deletion — it exists because an inventory
    // nobody can make current is one people stop trusting and then stop reading.
    async function clearAiFirewallInventory(): Promise<{ error?: string }> {
        try {
            const resp = await fetch(`${API_BASE}/ai-firewall/inventory`, {
                method: 'DELETE',
                headers: authHeaders(),
            })

            if (!resp.ok) {
                const data = await resp.json().catch(() => ({}))

                return { error: apiError(data, 'Failed to clear AI inventory') }
            }

            return {}
        } catch (e) {
            return { error: e instanceof Error ? e.message : 'Network error' }
        }
    }

    async function createAiGuardrail(input: AiFirewallGuardrailInput): Promise<{ data?: AiFirewallGuardrail; error?: string }> {
        try {
            const resp = await fetch(`${API_BASE}/ai-firewall/guardrails`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', ...authHeaders() },
                body: JSON.stringify(input),
            })

            const data = await resp.json().catch(() => ({}))
            if (!resp.ok) return { error: apiError(data, 'Failed to create guardrail') }

            return { data: data as AiFirewallGuardrail }
        } catch (e) {
            return { error: e instanceof Error ? e.message : 'Network error' }
        }
    }

    async function updateAiGuardrail(uuid: string, input: AiFirewallGuardrailInput): Promise<{ error?: string }> {
        try {
            const resp = await fetch(`${API_BASE}/ai-firewall/guardrails/${uuid}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json', ...authHeaders() },
                body: JSON.stringify(input),
            })

            if (!resp.ok) {
                const data = await resp.json().catch(() => ({}))

                return { error: apiError(data, 'Failed to update guardrail') }
            }

            return {}
        } catch (e) {
            return { error: e instanceof Error ? e.message : 'Network error' }
        }
    }

    async function deleteAiGuardrail(uuid: string): Promise<{ error?: string }> {
        try {
            const resp = await fetch(`${API_BASE}/ai-firewall/guardrails/${uuid}`, {
                method: 'DELETE',
                headers: authHeaders(),
            })

            if (!resp.ok) {
                const data = await resp.json().catch(() => ({}))

                return { error: apiError(data, 'Failed to delete guardrail') }
            }

            return {}
        } catch (e) {
            return { error: e instanceof Error ? e.message : 'Network error' }
        }
    }

    // Kicks off the async purge. The cascade runs in a background goroutine on the
    // site-api (it can exceed the gateway timeout for large orgs), so this returns
    // as soon as the job is accepted: poll getPurgeStatus() for completion.
    async function purgeScanData(): Promise<VdbPurgeScanDataResponse> {
        try {
            const resp = await fetch(`${API_BASE}/account/purge-scan-data`, {
                method: 'POST',
                headers: authHeaders(),
            })

            if (resp.status === 401) {
                logout()

                return { error: 'Session expired' }
            }

            const data = await resp.json()
            if (!resp.ok) return { error: apiError(data, 'Purge failed') }

            return data
        } catch (e) {
            return { error: e instanceof Error ? e.message : 'Network error' }
        }
    }

    async function getPurgeStatus(): Promise<VdbPurgeScanDataResponse> {
        try {
            const resp = await fetch(`${API_BASE}/account/purge-status`, {
                headers: authHeaders(),
            })

            if (resp.status === 401) {
                logout()

                return { error: 'Session expired' }
            }

            const data = await resp.json()
            if (!resp.ok) return { error: apiError(data, 'Failed to read purge status') }

            return data
        } catch (e) {
            return { error: e instanceof Error ? e.message : 'Network error' }
        }
    }

    return {
        jwt,
        account,
        loading,
        isAuthenticated,
        orgId,
        plan,
        initFromStorage,
        hydrateFromCookie,
        hydrateFromLocalhostSession,
        exchangeDevLoopbackCode,
        ensureAccountHydrated,
        logout,
        signOut,
        revokeAllSessions,
        authHeaders,
        storeJwt,
        fetchAccount,
        updateAccount,
        setAccountPassword,
        fetchAuthLinks,
        regenerateSecret,
        fetchUsage,
        startCheckout,
        completeSubscription,
        fetchOrgMembers,
        inviteMember,
        revokeInvitation,
        setMemberRole,
        removeMember,
        approvePending,
        denyPending,
        createServiceAccount,
        rotateServiceAccount,
        deleteServiceAccount,
        resetMemberPassword,
        fetchMemberMfa,
        removeMemberMfaDevice,
        fetchMemberApiKey,
        rotateMemberApiKey,
        fetchKeyAllocation,
        createOrgKey,
        fetchUploads,
        fetchAiInventory,
        fetchAiInventorySummary,
        fetchAiInventoryDetail,
        uploadAiInventory,
        fetchComplianceReports,
        createComplianceReport,
        fetchComplianceReport,
        updateComplianceReport,
        archiveComplianceReport,
        fetchComplianceScope,
        putComplianceScope,
        fetchComplianceEvidenceMap,
        fetchComplianceNotes,
        addComplianceNote,
        deleteComplianceNote,
        fetchComplianceEvidence,
        deleteComplianceEvidence,
        fetchComplianceAssessments,
        putComplianceAssessment,
        uploadComplianceEvidence,
        downloadCompliance,
        deleteAiInventory,
        fetchCryptoInventory,
        fetchCryptoInventoryDetail,
        uploadCryptoInventory,
        deleteCryptoInventory,
        deleteUpload,
        uploadSbomFile,
        bulkDeleteUploads,
        downloadUpload,
        fetchUploadFindings,
        fetchUploadDependencies,
        fetchIntegrations,
        startSlackOAuth,
        updateSlackChannel,
        startGitHubInstall,
        createWebhookIntegration,
        deleteIntegration,
        fetchAwsConnection,
        startAwsSso,
        pollAwsSso,
        fetchAwsAccounts,
        fetchAwsConnectedAccounts,
        addAwsAccounts,
        updateAwsAccount,
        fetchAwsRoles,
        fetchAwsDeployRole,
        createAwsDeployRole,
        deleteAwsDeployRole,
        connectAws,
        fetchAwsProvisionStatus,
        runAwsProvisionPhase,
        verifyAws,
        disconnectAws,
        connectAwsIAMUser,
        fetchAwsPolicy,
        fetchAwsProbeVersion,
        upgradeAwsProbe,
        setAwsAdvancedNetworking,
        fetchAwsNativeSources,
        setAwsNativeSource,
        deployAwsNativeSource,
        fetchWizConnection,
        connectWiz,
        testWizConnection,
        syncWiz,
        disconnectWiz,
        checkVulnetixAdmin,
        fetchAdminAwsConnections,
        fetchAdminAwsStatus,
        fetchAdminAwsLogs,
        detectAdminAwsDrift,
        redeployAdminAwsStack,
        invokeAdminAwsProbe,
        fetchAdminWiz,
        testAdminWiz,
        syncAdminWiz,
        verifyAdminWiz,
        fetchAdminRateLimits,
        fetchAdminPixSandboxes,
        fetchAdminPixSandbox,
        fetchAdminPixEvents,
        updateAdminPixLaunchConfig,
        fetchAdminPixDefaults,
        updateAdminPixDefaults,
        fetchAdminAiSchedules,
        syncAdminAiSchedules,
        fetchAdminBuiltinModelPerformance,
        fetchAdminBuiltinUsage,
        putAdminBuiltinQuota,
        fetchAdminRateLimitUsage,
        fetchAdminRateLimitPrincipals,
        updateAdminRateLimit,
        provisionAdminOrg,
        fetchAdminBillingRecords,
        fixAdminBillingRecord,
        fetchAdminAddons,
        grantAdminAddon,
        fetchAdminOrgs,
        fetchAdminOrgsAttention,
        fetchAdminOrg,
        fetchAdminOrgActivity,
        fetchAdminOrgKnowledge,
        startSupportSession,
        verifySupportSession,
        resendSupportCode,
        closeSupportSession,
        updateAdminOrgMemberEmail,
        deleteAdminOrgMemberMfa,
        fetchAdminGuardianConfigAudit,
        createNotificationRule,
        updateNotificationRule,
        deleteNotificationRule,
        testNotificationRule,
        fetchPackageFirewall,
        updatePackageFirewallConfig,
        fetchQualityGate,
        updateQualityGate,
        createFirewallMirror,
        updateFirewallMirror,
        deleteFirewallMirror,
        fetchFirewallLogs,
        fetchFirewallStats,
        fetchFirewallInsights,
        fetchFirewallTraffic,
        fetchPackageSuggestions,
        probeFirewallMirror,
        fetchFirewallList,
        createFirewallListEntry,
        updateFirewallListEntry,
        deleteFirewallListEntry,
        bulkFirewallListAction,
        fetchFirewallListAudit,
        setFirewallEcosystemPolicy,
        fetchPackageIntel,
        fetchAiFirewall,
        fetchAiFirewallStats,
        setAiProviderPolicy,
        removeAiProviderPolicy,
        setAiProviderKey,
        removeAiProviderKey,
        setAiFirewallLogging,
        fetchAiFirewallLogs,
        fetchAiModels,
        addAiModelPolicy,
        createAiFirewallProvider,
        testAiFirewallProvider,
        deleteAiFirewallProvider,
        removeAiModelPolicy,
        fetchAiGuardrailBaseline,
        fetchAiFirewallInventory,
        fetchAiFirewallClients,
        clearAiFirewallInventory,
        createAiGuardrail,
        updateAiGuardrail,
        deleteAiGuardrail,
        purgeScanData,
        getPurgeStatus,
    }
})
