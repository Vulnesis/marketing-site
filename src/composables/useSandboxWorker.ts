// The sandbox Worker (website/sandbox-worker): everything about a Keleustes Sandbox
// that touches Stripe, GitHub or the container. It authenticates callers with
// an Authentik access token, not the console's vdb session, so this composable
// holds a small PKCE flow against the Authentik application the Worker names
// (`GET /v1/auth/config`) and keeps the token for this tab only. Nothing here
// reads or writes the vdb session.
//
// Three ways to a token, none of which shows an overlay:
// - renew(): the refresh token, no navigation;
// - beginSilent() / finishSilent(): a hidden iframe with prompt=none, driven by
//   useSandboxKeepAlive (.repo/sandbox-silent-auth.md);
// - signIn() / completeSignIn(): the redirect round trip, for something the
//   user asked for.
import type { SandboxEvent } from '@/composables/useBelaiSandboxes'
import type { NixExtension, NixHit, NixRegistry } from '@/shared/nix-extension'
import { PKCE_KEY, TOKEN_KEY } from '@/composables/useBelaiSignIn'
import { SILENT_REDIRECT_PATH } from '@/shared/sandbox-connection'
import { useVdbAuthStore } from '@/stores/vdb-auth'

export const SANDBOX_WORKER_URL = (import.meta.env.VITE_PIX_SANDBOX_URL as string | undefined) ?? 'https://pix-sandbox.vulnes.is'

/** What the parent keeps between the iframe's URL and the code that comes back. Memory only. */
export interface SilentFlow {
    url: string
    state: string
    verifier: string
    redirectUri: string
}

export interface WorkerResult<T> {
    data?: T
    error?: string

    /** The Worker's own code for a refusal (`agents_working`), for callers that act on one. */
    code?: string
    status?: number

    /** The browser must sign in with Authentik first; `signIn()` does that. */
    needsSignIn?: boolean
}

export interface AuthConfig {
    issuer: string
    clientId: string
    authorizeUrl: string
    tokenUrl: string
    scope: string
}

export interface DiskSegment {
    kind: 'system' | 'pack' | 'extension' | 'repo' | 'projected'
    label: string
    bytes: number
    estimated: boolean
}

export interface DiskPicture {
    total: number
    system: number
    reserve: number
    used: DiskSegment[]
    free: number
    fits: boolean
    estimated: boolean
    live: boolean
}

export type MetricsRange = '1h' | '6h' | '24h' | '7d'

export interface MetricPoint {
    t: number

    /** Percent of all CPUs, 0 to 100. */
    cpu: number
    memUsed: number
    memTotal: number

    /** Bytes per second. */
    netRx: number
    netTx: number
    diskRead: number
    diskWrite: number
    fsSystem: number
    fsGit: number
    fsPackages: number
    fsTotal: number
}

/** Calls this sandbox made to Jev: today, and the UTC month so far. `cap` is its daily call cap. */
export interface JevUsage {
    cap: number
    today: number
    month: number
    periodStart: number
    resetAt: number
}

/** One bucket of model use. Tokens are prompt plus completion; Jev reports calls only. */
export interface ModelBucket {
    t: number
    smart: number
    fast: number
    clef: number
    smartCalls: number
    fastCalls: number
    clefCalls: number
    jevCalls: number
}

export interface SandboxMetrics {
    range: MetricsRange
    stepMs: number
    running: boolean
    points: MetricPoint[]
    fs: { system: number; git: number; packages: number; total: number } | null
    agent: { state: 'working' | 'idle' | 'stopped'; lastEventAt: number; stepMs: number; buckets: { t: number; events: number; prs: number }[] }
    prs: { opened: number }

    /** Model use per bucket: tokens and calls for Strix Smart, Strix Fast and Clef, calls for Jev. Absent from an older Worker. */
    models?: { stepMs: number; buckets: ModelBucket[] }

    /** The OpenTelemetry export: whether it is on, where to, and how the last batch went. Never a header or its value. */
    telemetry: { enabled: false } | { enabled: true; endpoint: string; signals: string[]; last: { at: number; ok: boolean; error: string } | null }
}

/** A fleet worker that is alive now, from the host's last heartbeat. */
export interface ActivityWorker {
    id: string
    profile: string
    crew: string
    state: 'working' | 'idle' | 'paused' | 'starting' | 'stopping'
    item: string
    repo: string
    branch: string
    startedAt: number
    heartbeatAt: number
    done: number
    failed: number
}

/** One agent profile: who is alive now and what it has done since this instance started. */
export interface ActivityAgent {
    profile: string
    crews: string[]
    live: number
    working: number
    idle: number
    events: number
    claims: number
    commits: number
    prs: number
    lastAt: number
}

export interface ActivityCrew {
    crew: string
    profiles: string[]
    live: number
    working: number
    idle: number
    events: number
    prs: number
    cards: number
    lastAt: number
}

/** A draft pull request an agent opened. `session` is true when it was opened since this instance started. */
export interface ActivityPr {
    url: string
    repo: string
    number: number
    branch: string
    agent: string
    crew: string
    item: string
    at: number
    session: boolean
}

/** A card an agent holds (`claimed`) or has handed to review or blocked. */
export interface ActivityCard {
    id: string
    title: string
    list: 'in_progress' | 'review' | 'blocked'
    repo: string
    branch: string
    pr: string
    agent: string
    claimed: boolean
    updatedAt: number
}

export interface RepoActivity {
    repositoryUuid: string
    agents: number
    working: number
    idle: number
    sharedName: boolean
    prsSession: number
    prsEarlier: number
    cards: number
    prs: ActivityPr[]
}

export interface SandboxActivity {
    now: number
    sessionSince: number
    workers: ActivityWorker[]
    agents: ActivityAgent[]
    crews: ActivityCrew[]
    prs: ActivityPr[]
    cards: ActivityCard[]
    repos: RepoActivity[]
}

// ── Pull requests tab (sandbox-worker pulls.ts) ─────────────────────────

export type PullState = 'open' | 'closed' | 'merged'
export type PullReviewState = 'approved' | 'changes' | 'pending' | 'none'
export type PullStateFilter = 'open' | 'ready' | 'draft' | 'closed' | 'merged' | 'all'
export type PullConflictFilter = '' | 'conflict' | 'behind' | 'clean' | 'unknown'
export type PullReviewFilter = '' | PullReviewState
export type PullCardFilter = '' | 'linked' | 'unlinked'
export type PullAction = 'ready' | 'draft' | 'close' | 'reopen' | 'update_branch' | 'request_reviewers'

export interface PullPerson {
    login: string
    avatar: string
}

/** One pull request on an attached repository, as GitHub has it now. */
export interface SandboxPull {
    id: string
    owner: string
    name: string
    repo: string
    number: number
    title: string
    url: string
    author: PullPerson
    state: PullState
    draft: boolean
    mergeable: 'clean' | 'conflict' | 'unknown'
    mergeState: string
    behind: boolean
    review: PullReviewState
    approvers: PullPerson[]
    changesBy: PullPerson[]
    requested: string[]
    files: number
    additions: number
    deletions: number
    head: string
    headSha: string
    base: string
    fork: boolean
    createdAt: number
    updatedAt: number

    /** Opened by this sandbox's agents. */
    pix: boolean

    /** The head commit's check runs, when the listing came from the mirror. */
    checks?: { state: 'success' | 'failure' | 'pending' | 'none'; total: number; passed: number; failed: number; pending: number }

    /** The caller's kanban card whose agent.pr is this pull request. */
    card: { uuid: string; title: string; list: string } | null
    writable: boolean
}

export interface PullsQuery {
    state?: PullStateFilter
    conflict?: PullConflictFilter
    review?: PullReviewFilter
    card?: PullCardFilter
    repo?: string
    author?: string
    pix?: boolean
    q?: string
    page?: number
    perPage?: number
    refresh?: boolean
}

export interface PullsRepo {
    owner: string
    name: string
    defaultBranch: string
    source: 'public' | 'app'
    writable: boolean
    listed: number
    total: number
    error?: string

    /** Where this repository's listing came from: the Postgres mirror, or GitHub. */
    from?: 'mirror' | 'api'
}

export interface PullsPage {
    items: SandboxPull[]
    total: number
    page: number
    perPage: number
    summary: { open: number; draft: number; conflict: number; behind: number; approved: number }
    repos: PullsRepo[]
    authors: string[]
    fetchedAt: number

    /** 'mirror' when every repository was read from the Postgres mirror, 'api' when any was read from GitHub. */
    source?: 'mirror' | 'api'

    /** When the data was true, in ms: the mirror's newest update, or when GitHub was asked. */
    asOf?: number

    /** Requests this listing sent to GitHub, token mints included. */
    githubCalls?: number
}

export interface PullFile {
    filename: string
    previous: string
    status: string
    additions: number
    deletions: number
    patch: string
    truncated: boolean
}

export interface PullTarget {
    owner: string
    name: string
    number: number
    id?: string
    headSha?: string
}

export interface PullsBulkResult {
    action: PullAction
    results: { owner: string; name: string; number: number; ok: boolean; error?: string }[]
    ok: number
    failed: number
}

/** `checkout`: switch the clone to the branch set for the repository (its default when none is). */
export type RepoVerb = 'retry' | 'fetch' | 'pull' | 'checkout' | 'remove' | 'status'

export interface RepoOpResult {
    ok: boolean
    op: string
    /** The machine must relaunch before Belai sees the change (its trusted directories are fixed at start). */
    needsRelaunch?: boolean
    /** Queued for the next launch, because the machine is not running. */
    queued?: boolean
    relaunching?: boolean
    branch?: string
    head?: string
    ahead?: number | null
    behind?: number | null
    dirty?: boolean
    detached?: boolean
    checkedAt?: number
}

/** Where one clone stood against origin when the Worker last read it (fetch, pull or status). */
export interface RepoStatus {
    head: string
    branch: string
    detached: boolean

    /** Null when the branch has no upstream. */
    ahead: number | null
    behind: number | null
    dirty: boolean
    checkedAt: number
}

export interface TelemetryTestResult {
    ok: boolean
    status?: number
    error: string

    /** Vault variables a header names that the vault did not release. */
    missing?: string[]
}

export interface RepoCheck {
    reason: 'ok' | 'not_found' | 'no_access' | 'archived' | 'too_large' | 'rate_limited' | 'bad_branch' | 'error'
    fits: boolean
    source?: 'public' | 'app'
    installationId?: number
    sizeKb?: number
    defaultBranch?: string
    branches?: { name: string; protected: boolean }[]
    /** The repository has no commits yet: it clones, and Belai starts on its branch with an empty tree. */
    empty?: boolean
    needBytes?: number
    disk?: DiskPicture
}

export interface ExtensionCheckItem {
    attr: string
    /** Absent from a Worker older than structured extensions: a nixpkgs attribute at the image's pin. */
    registry?: NixRegistry
    version?: string
    checksum?: string
    valid: boolean
    /** Why it is not valid (nix-extension.ts extensionProblem), '' when it is. */
    problem?: string
    indexed: boolean
    estimatedBytes: number
    measuredBytes: number | null
    bytes: number
    /** The image already carries it, so a launch installs nothing for it. */
    inImage?: boolean
}

export interface ExtensionCheck {
    items: ExtensionCheckItem[]
    projectedBytes: number
    fits: boolean
    disk: DiskPicture
    firstLaunchEstimate: boolean
}

export interface InstallationRepo {
    owner: string
    name: string
    private: boolean
    sizeKb: number
    defaultBranch: string
    installationId: number
}

export type SandboxSize = 'small' | 'medium' | 'large'

/** One size a sandbox is sold in: its instance, its `belai rc` pool and its monthly price. */
export interface SandboxSizeInfo {
    size: SandboxSize
    label: string
    description: string
    priceCents: number
    spec: { vcpu: number; memoryMib: number; diskMb: number }
    rc: { sessions: number; workers: number }
}

export interface ProductInfo {

    /** The smallest size's price and instance: the "starting at" figure. */
    priceCents: number
    spec: { vcpu: number; memoryMib: number; diskMb: number }

    /** Every size, smallest first. Absent from a Worker older than sizes. */
    sizes?: SandboxSizeInfo[]
    packs: { id: string; label: string; note: string; group?: string; groupNote?: string; estimatedBytes: number; attrs?: string[] }[]

    /** Every attribute in the pinned package index, with its closure size. Absent from an older Worker. */
    extensions?: { attr: string; estimatedBytes: number }[]
    nixpkgsRev: string
    image: ImageManifest
}

export interface ImageManifest {
    generated: boolean
    imageDigest: string
    nixpkgsRev: string
    belai: { version: string; variant: string; sha256: string }
    vulnetixCli: { version: string; sha256: string }
    sbom: { cyclonedx: string; spdx: string; sha256: string }
    buildCheck: string
}

export interface ProgramRelease {
    tag: string
    publishedAt: string
    htmlUrl: string
}

export interface VersionsView {
    image: { digest: string; pushedAt: string; belai: { version: string; sha256: string }; vulnetixCli: { version: string; sha256: string }; nixpkgsRev: string; attested: boolean }[]

    /** The digest a relaunch deploys. Empty when the Worker has none. */
    target: string
    belai: ProgramRelease[]
    cli: ProgramRelease[]
    cachedAt: number
}

/** What the admin page reads from inside a sandbox to say whether belai rc is up (sandbox-worker/src/rc-diagnostics.ts). */
export interface RcDiagnostics {
    containerRunning: boolean
    supervisorAttached: boolean
    supervisorAgeSec: number | null
    phase: string
    supervisorLog: string
    rcLog: string
    processes: string
    limits: string
    zombies: number | null
    pidsCurrent: number | null
    pidsMax: number | null
    live: string[]
    error: string
}

export interface RunningImageRelease {
    imageDigest: string
    imageRelease: { digest: string; pushedAt: string; belai: { version: string; sha256: string }; vulnetixCli: { version: string; sha256: string }; nixpkgsRev: string; attested: boolean } | null
    belai: { version: string; sha256: string }
    cli: { version: string; sha256: string }
    nixpkgsRev: string
}

/** One package a launch installed (or did not), as the Worker recorded it. */
export interface InstalledPackage {
    attr: string
    kind: 'pack' | 'extension' | 'unknown'
    packId: string
    name: string
    version: string
    storePath: string
    purl: string
    status: 'installed' | 'failed' | 'skipped'
    reason: string

    /** The version policy's pin for this attribute and whether the installed version meets it; absent when it is not pinned. */
    pin?: { wanted: string; matches: boolean }
}

/** One installed package's check against the vulnerability database (sandbox-worker/src/safe-harbour.ts). */
export interface SafeHarbourOption {
    attr: string
    name: string
    version: string
    ecosystem: string
    registryName: string
    status: 'checked' | 'not_checkable'

    /** Why it was not checked: not_registry_package, no_version, not_semver, over_limit, unknown_to_database, too_large or no_versions_tracked. */
    reason: string
    latest: string
    safest: string
    stable: string

    /** Every non-malware version of the release day of the highest version; absent from an older Worker. */
    rolling?: string[]

    /** The database's own reason for its recommendation. */
    recommendation: string
    vulnerable: number
    kev: boolean
    exploited: boolean
    malware: boolean

    /** The version the owner's version policy aims this package at: a pin, or the database's pick for the strategy. '' without a policy or a pick. */
    target?: string
    targetSource?: '' | 'safest' | 'stable' | 'latest' | 'rolling' | 'pin'

    /** The running version is not the policy's target; with no policy, none of latest, safest, stable or rolling. */
    needsAdjusting: boolean
}

export interface SafeHarbourReport {
    checkedAt: number
    launchUuid: string

    /** unavailable: the database could not be asked (function_missing, timeout or query_failed in `error`). */
    state: 'ok' | 'unavailable'
    options: SafeHarbourOption[]
    error: string

    /** The strategy of the owner's version policy, '' when there is none. Absent from an older Worker. */
    strategy?: string

    /** Set when this is the last good report and a newer one could not be read; `error` then says why. */
    stale?: boolean
}

/** What the launch's boot-time bubblewrap check found (sandbox-worker/src/sandbox-check.ts). */
export interface SandboxCheck {
    /** Bubblewrap started with the container's capabilities dropped, the way Belai runs it. */
    bwrap: boolean
    /** A private PID namespace worked too; only commands holding vault variables need it. */
    pidNamespace: boolean
    /** The check's own words. */
    detail: string
}

export interface ImageTrust {
    image: ImageManifest
    launch: { launchUuid?: string; imageDigest: string; belaiSha256: string; cliSha256: string; nixpkgsRev: string; sbomAddendum: string[]; installed?: InstalledPackage[]; sandbox?: SandboxCheck | null; bootVerified: boolean; running: RunningImageRelease } | null
}

/** Whether an instance's image has signed build provenance that checks out (sandbox-worker/src/evidence.ts). */
export type EvidenceAttestation = 'verified' | 'unverified' | 'absent'

/** What the Worker records about one instance's evidence pack. Checksums are lowercase hex SHA-256. */
export interface EvidenceSummary {
    id: string
    launchUuid: string
    generatedAt: number
    bytes: number

    /** The zip. */
    sha256: string
    cdxSha256: string
    pdfSha256: string
    attestationState: EvidenceAttestation
    bootVerified: boolean
    formatVersion: number
}

/** One running instance of a sandbox (one launch) and its pack, if it has one. */
export interface EvidenceInstance {
    launchUuid: string
    epoch: number
    state: string
    current: boolean
    createdAt: number
    startedAt: number
    finishedAt: number
    imageDigest: string

    /** The instance is ready now or was at some point: only these can have a pack. */
    reportable: boolean
    evidence: EvidenceSummary | null
}

export interface EvidenceHistory {
    currentLaunchUuid: string | null
    launches: EvidenceInstance[]
}

export type EvidenceFile = 'pack' | 'cdx' | 'pdf'

export interface EvidenceDownloaded {
    filename: string
    sha256: string
    bytes: number
}

/** One entry of the Workers AI catalogue the Worker reports. A price is present only when the catalogue carries one. */
export interface WorkersAiModel {
    id: string
    name: string
    description: string
    task: string
    price?: { inPerM?: number; outPerM?: number }
}

interface StoredToken {
    token: string
    expiresAt: number

    /** Present when Authentik issued one (the `offline_access` scope); renews the token without a redirect. */
    refreshToken?: string
}

interface TokenResponse {
    access_token?: string
    refresh_token?: string
    expires_in?: number
}

/** Hands bytes to the browser as a download. */
const saveBlob = (blob: Blob, filename: string): void => {
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')

    a.href = url
    a.download = filename
    a.click()
    URL.revokeObjectURL(url)
}

const b64url = (buf: ArrayBuffer): string =>
    btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')

const randomString = (n: number): string => {
    const bytes = new Uint8Array(n)

    crypto.getRandomValues(bytes)

    return b64url(bytes.buffer)
}

const storage = (): Storage | null => {
    try {
        return window.sessionStorage
    } catch {
        return null
    }
}

const readStored = (): StoredToken | null => {
    const raw = storage()?.getItem(TOKEN_KEY)
    if (!raw) return null
    try {
        const t = JSON.parse(raw) as StoredToken

        return typeof t.token === 'string' && typeof t.expiresAt === 'number' ? t : null
    } catch {
        return null
    }
}

/** A token that is good for at least another ten seconds. An expired one with a refresh token is kept for renewal. */
export const storedToken = (): string | null => {
    const t = readStored()
    if (t && t.expiresAt > Date.now() + 10_000) return t.token
    if (!t?.refreshToken) storage()?.removeItem(TOKEN_KEY)

    return null
}

/** True when the token can be renewed without sending the browser anywhere. */
export const canRenewToken = (): boolean => !!readStored()?.refreshToken

/** Milliseconds until the stored access token stops being usable; 0 when there is none. */
export const tokenExpiresInMs = (): number => Math.max(0, (readStored()?.expiresAt ?? 0) - Date.now())

const saveToken = (tok: TokenResponse, previousRefresh?: string): void => {
    if (!tok.access_token) return
    const refreshToken = tok.refresh_token ?? previousRefresh

    storage()?.setItem(TOKEN_KEY, JSON.stringify({
        token: tok.access_token,
        expiresAt: Date.now() + (tok.expires_in ?? 600) * 1000,
        ...(refreshToken ? { refreshToken } : {}),
    } satisfies StoredToken))
}

/** The Worker refused the access token: forget it, keeping a refresh token that may still renew it. */
const dropAccessToken = (): void => {
    const t = readStored()

    if (t?.refreshToken) storage()?.setItem(TOKEN_KEY, JSON.stringify({ ...t, expiresAt: 0 } satisfies StoredToken))
    else storage()?.removeItem(TOKEN_KEY)
}

// One renewal at a time across every component that calls the Worker.
let renewing: Promise<string | null> | null = null

export function useSandboxWorker() {
    const auth = useVdbAuthStore()
    let config: AuthConfig | null = null

    const authConfig = async (): Promise<AuthConfig> => {
        if (config) return config
        const resp = await fetch(`${SANDBOX_WORKER_URL}/v1/auth/config`)
        if (!resp.ok) throw new Error('The sandbox service is unavailable.')
        config = (await resp.json()) as AuthConfig

        return config
    }

    const redirectUri = (): string => `${window.location.origin}/resolve/belai-sandboxes`

    const authorizeScope = (cfg: AuthConfig): string =>

        // offline_access asks Authentik for a refresh token, so the sandbox stays signed in without another redirect.
        (cfg.scope.includes('offline_access') ? cfg.scope : `${cfg.scope} offline_access`)

    /** A PKCE pair and a state, from the browser's random source. */
    const newPkce = async (): Promise<{ verifier: string; state: string; challenge: string }> => {
        const verifier = randomString(32)
        const state = randomString(16)
        const challenge = b64url(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier)))

        return { verifier, state, challenge }
    }

    /** Swaps an authorization code for tokens and stores them. False when Authentik refused or sent no token. */
    const exchangeCode = async (code: string, verifier: string, uri: string): Promise<boolean> => {
        const cfg = await authConfig()

        const body = new URLSearchParams({
            grant_type: 'authorization_code',
            code,
            client_id: cfg.clientId,
            redirect_uri: uri,
            code_verifier: verifier,
        })

        const resp = await fetch(cfg.tokenUrl, { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body })
        if (!resp.ok) return false
        const tok = (await resp.json()) as TokenResponse
        if (!tok.access_token) return false
        saveToken(tok)

        return true
    }

    /**
     * Sends the browser to Authentik; it comes back to `returnTo` with a code.
     * No overlay: this is only called for something the user asked for (a
     * Reconnect, a purchase), and the navigation is the feedback.
     */
    const signIn = async (returnTo: string = window.location.pathname + window.location.search): Promise<void> => {
        const cfg = await authConfig()
        const { verifier, state, challenge } = await newPkce()

        storage()?.setItem(PKCE_KEY, JSON.stringify({ verifier, state, returnTo }))

        const qs = new URLSearchParams({
            response_type: 'code',
            client_id: cfg.clientId,
            redirect_uri: redirectUri(),
            scope: authorizeScope(cfg),
            state,
            code_challenge: challenge,
            code_challenge_method: 'S256',
        })

        window.location.assign(`${cfg.authorizeUrl}?${qs}`)
    }

    /**
     * Finishes the PKCE flow when the page loads with `?code=`. Returns the path
     * to return to, or null when there was nothing to finish.
     */
    const completeSignIn = async (query: URLSearchParams): Promise<string | null> => {
        const code = query.get('code')
        const state = query.get('state')
        const raw = storage()?.getItem(PKCE_KEY)
        if (!code || !state || !raw) return null
        storage()?.removeItem(PKCE_KEY)
        let pkce: { verifier: string; state: string; returnTo: string }
        try {
            pkce = JSON.parse(raw) as typeof pkce
        } catch {
            return null
        }
        if (pkce.state !== state) return null
        if (!(await exchangeCode(code, pkce.verifier, redirectUri()))) return null

        return pkce.returnTo || '/resolve/belai-hosts?tab=sandboxes'
    }

    /**
     * The first half of a silent sign-in: the URL for a hidden iframe, and what
     * the parent keeps to finish it. `prompt=none` makes Authentik answer with
     * the code, or with an error (`login_required`), instead of showing a form.
     * The verifier lives in this closure only: not in storage, not in the URL.
     */
    const beginSilent = async (): Promise<SilentFlow> => {
        const cfg = await authConfig()
        const { verifier, state, challenge } = await newPkce()
        const uri = `${window.location.origin}${SILENT_REDIRECT_PATH}`

        const qs = new URLSearchParams({
            response_type: 'code',
            client_id: cfg.clientId,
            redirect_uri: uri,
            scope: authorizeScope(cfg),
            state,
            prompt: 'none',
            code_challenge: challenge,
            code_challenge_method: 'S256',
        })

        return { url: `${cfg.authorizeUrl}?${qs}`, state, verifier, redirectUri: uri }
    }

    /** The second half: the code the iframe's page handed back, for tokens. */
    const finishSilent = (flow: SilentFlow, code: string): Promise<boolean> => exchangeCode(code, flow.verifier, flow.redirectUri)

    /**
     * Swaps the refresh token for a new access token with no redirect. Only while
     * the Vulnesis session is live: the sandbox stays signed in exactly as long as
     * the console does. A refused token (invalid_grant) ends the sandbox sign-in;
     * a network failure leaves it for the next try.
     */
    const renew = (): Promise<string | null> => {
        if (renewing) return renewing
        const t = readStored()

        if (!t?.refreshToken || !auth.isAuthenticated) return Promise.resolve(null)
        const refreshToken = t.refreshToken

        renewing = (async (): Promise<string | null> => {
            try {
                const cfg = await authConfig()

                const resp = await fetch(cfg.tokenUrl, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
                    body: new URLSearchParams({ grant_type: 'refresh_token', refresh_token: refreshToken, client_id: cfg.clientId }),
                })

                if (!resp.ok) {
                    if (resp.status === 400 || resp.status === 401) storage()?.removeItem(TOKEN_KEY)

                    return null
                }
                const tok = (await resp.json()) as TokenResponse

                saveToken(tok, refreshToken)

                return tok.access_token ?? null
            } catch {
                return null
            }
        })().finally(() => { renewing = null })

        return renewing
    }

    /** A usable token: the stored one, or a renewed one when it has lapsed. */
    const liveToken = async (): Promise<string | null> => storedToken() ?? (await renew())

    /**
     * fetch with the sandbox token. A 401 renews the token once and retries;
     * null means there is no token to send and the browser must sign in.
     */
    const authedFetch = async (url: string, init: RequestInit = {}): Promise<Response | null> => {
        const token = await liveToken()
        if (!token) return null
        const send = (t: string): Promise<Response> => fetch(url, { ...init, headers: { ...(init.headers ?? {}), Authorization: `Bearer ${t}` } })
        let resp = await send(token)

        if (resp.status === 401) {
            const fresh = await renew()

            if (fresh) resp = await send(fresh)
        }

        return resp
    }

    const call = async <T>(path: string, init?: RequestInit): Promise<WorkerResult<T>> => {
        try {
            const resp = await authedFetch(`${SANDBOX_WORKER_URL}${path}`, {
                ...init,
                headers: { 'Content-Type': 'application/json', ...(init?.headers ?? {}) },
            })

            if (!resp) return { needsSignIn: true, error: 'Sign in to manage sandboxes.' }
            if (resp.status === 401) {
                dropAccessToken()

                return { needsSignIn: true, error: 'Your sandbox sign-in expired.', status: 401 }
            }
            const data = (await resp.json().catch(() => ({}))) as T & { error?: string }
            if (!resp.ok) return { error: workerError(data.error), code: data.error, status: resp.status }

            return { data, status: resp.status }
        } catch {
            return { error: 'The sandbox service could not be reached.' }
        }
    }

    const one = (id: string): string => `/v1/sandboxes/${encodeURIComponent(id)}`

    const product = async (): Promise<WorkerResult<ProductInfo>> => {
        try {
            const resp = await fetch(`${SANDBOX_WORKER_URL}/v1/product`)
            if (!resp.ok) return { error: 'The sandbox service is unavailable.' }

            return { data: (await resp.json()) as ProductInfo }
        } catch {
            return { error: 'The sandbox service could not be reached.' }
        }
    }

    // Public like the product: the history of images and releases is not an account's data, and the cards read it before any Worker sign-in.
    const versions = async (): Promise<WorkerResult<VersionsView>> => {
        try {
            const resp = await fetch(`${SANDBOX_WORKER_URL}/v1/versions`)
            if (!resp.ok) return { error: 'The sandbox service is unavailable.' }

            return { data: (await resp.json()) as VersionsView }
        } catch {
            return { error: 'The sandbox service could not be reached.' }
        }
    }

    const purchase = (name: string, size: SandboxSize = 'small'): Promise<WorkerResult<{ sandboxId: string; checkoutUrl: string }>> =>
        call('/v1/sandboxes', { method: 'POST', body: JSON.stringify({ name, size }), headers: { 'Idempotency-Key': randomString(12) } })

    const deploy = (id: string): Promise<WorkerResult<{ launch?: { id: string; state: string }; held?: boolean; error?: string }>> => call(`${one(id)}/deploy`, { method: 'POST' })
    const relaunch = (id: string): Promise<WorkerResult<{ launch?: { id: string; state: string }; held?: boolean; error?: string }>> => call(`${one(id)}/relaunch`, { method: 'POST' })
    /** Stops the whole machine: Belai ends and the Cloudflare container is destroyed. Deploy starts a fresh one. */
    const stop = (id: string): Promise<WorkerResult<{ ok: boolean }>> => call(`${one(id)}/stop`, { method: 'POST' })

    /** Restarts Belai on the running machine, with the same disk and clones. Running sessions end. */
    const restartBelai = (id: string): Promise<WorkerResult<{ ok: boolean; online: boolean }>> => call(`${one(id)}/restart-belai`, { method: 'POST' })
    const cancel = (id: string): Promise<WorkerResult<{ ok: boolean }>> => call(`${one(id)}/cancel`, { method: 'POST' })
    const resume = (id: string): Promise<WorkerResult<{ ok: boolean }>> => call(`${one(id)}/resume`, { method: 'POST' })
    const billingPortal = (): Promise<WorkerResult<{ url: string }>> => call('/v1/billing-portal', { method: 'POST' })
    const disk = (id: string): Promise<WorkerResult<DiskPicture>> => call(`${one(id)}/disk`)
    const metrics = (id: string, range: MetricsRange = '1h'): Promise<WorkerResult<SandboxMetrics>> => call(`${one(id)}/metrics?range=${range}`)
    const activity = (id: string): Promise<WorkerResult<SandboxActivity>> => call(`${one(id)}/activity`)
    const jevUsage = (id: string): Promise<WorkerResult<JevUsage>> => call(`${one(id)}/jev-usage`)

    /** One action on one attached repository: retry a failed clone, fetch, pull (fast-forward or rebase), check out its set branch or remove it now. */
    const repoOp = (id: string, repositoryId: string, verb: RepoVerb, opts: { mode?: 'ff' | 'rebase'; force?: boolean } = {}): Promise<WorkerResult<RepoOpResult>> =>
        call(`${one(id)}/repos/${encodeURIComponent(repositoryId)}/${verb}`, { method: 'POST', body: JSON.stringify(opts) })

    /** The last status the Worker read for each attached repository, by repository id. Reads nothing from the machine. */
    const repoStatuses = (id: string): Promise<WorkerResult<{ statuses: Record<string, RepoStatus> }>> => call(`${one(id)}/repos/status`)

    const telemetryTest = (id: string): Promise<WorkerResult<TelemetryTestResult>> => call(`${one(id)}/telemetry/test`, { method: 'POST' })
    const image = (id: string): Promise<WorkerResult<ImageTrust>> => call(`${one(id)}/image`)
    const githubRepos = (id: string): Promise<WorkerResult<{ repositories: InstallationRepo[] }>> => call(`${one(id)}/github/repos`)

    /** Pull requests on the sandbox's attached repositories, filtered and paged by the Worker; refresh skips its one-minute cache. */
    const pulls = (id: string, q: PullsQuery = {}): Promise<WorkerResult<PullsPage>> => {
        const qs = new URLSearchParams()
        for (const [k, v] of Object.entries(q)) {
            if (v === undefined || v === '' || v === false) continue
            qs.set(k, v === true ? '1' : String(v))
        }

        return call(`${one(id)}/pulls${qs.size ? `?${qs}` : ''}`)
    }

    const pullPath = (id: string, p: Pick<PullTarget, 'owner' | 'name' | 'number'>): string =>
        `${one(id)}/pulls/${encodeURIComponent(p.owner)}/${encodeURIComponent(p.name)}/${p.number}`

    const pullFiles = (id: string, p: Pick<PullTarget, 'owner' | 'name' | 'number'>): Promise<WorkerResult<{ files: PullFile[]; truncated: boolean }>> => call(`${pullPath(id, p)}/files`)

    /** One change on up to 50 pull requests; each target's outcome comes back on its own. */
    const pullsBulk = (id: string, action: PullAction, targets: PullTarget[], args: { reviewers?: string[] } = {}): Promise<WorkerResult<PullsBulkResult>> =>
        call(`${one(id)}/pulls/bulk`, { method: 'POST', body: JSON.stringify({ action, targets, args }) })

    /** Pushes the sandbox clone's copy of the pull request's head branch, fast-forward only. */
    const pullPush = (id: string, p: Pick<PullTarget, 'owner' | 'name' | 'number'>): Promise<WorkerResult<{ ok: boolean; already?: boolean; sha?: string }>> =>
        call(`${pullPath(id, p)}/push`, { method: 'POST' })

    // Evidence packs: one per running instance. Asking again for an instance that has one returns it.
    const evidenceHistory = (id: string): Promise<WorkerResult<EvidenceHistory>> => call(`${one(id)}/evidence`)

    const createEvidence = (id: string, launchUuid?: string): Promise<WorkerResult<{ evidence: EvidenceSummary }>> =>
        call(`${one(id)}/evidence`, { method: 'POST', body: JSON.stringify(launchUuid ? { launchUuid } : {}) })

    /**
     * Downloads one stored file of an instance's pack. The Worker needs the bearer
     * token, so a plain link will not do: the bytes are fetched and saved here.
     */
    const downloadEvidence = async (id: string, launchUuid: string, file: EvidenceFile): Promise<WorkerResult<EvidenceDownloaded>> => {
        try {
            const resp = await authedFetch(`${SANDBOX_WORKER_URL}${one(id)}/evidence/${encodeURIComponent(launchUuid)}/${file}`)

            if (!resp) return { needsSignIn: true, error: 'Sign in to manage sandboxes.' }
            if (resp.status === 401) {
                dropAccessToken()

                return { needsSignIn: true, error: 'Your sandbox sign-in expired.', status: 401 }
            }
            if (!resp.ok) {
                const body = (await resp.json().catch(() => ({}))) as { error?: string }

                return { error: workerError(body.error), status: resp.status }
            }
            const blob = await resp.blob()
            const filename = resp.headers.get('Content-Disposition')?.match(/filename="([^"]+)"/)?.[1] ?? `pix-sandbox-evidence.${file === 'pack' ? 'zip' : file === 'cdx' ? 'cdx.json' : 'pdf'}`

            saveBlob(blob, filename)

            return { data: { filename, sha256: resp.headers.get('X-Evidence-Sha256') ?? '', bytes: blob.size }, status: resp.status }
        } catch {
            return { error: 'The sandbox service could not be reached.' }
        }
    }

    const checkRepo = (id: string, owner: string, name: string, branch = ''): Promise<WorkerResult<RepoCheck>> =>
        call(`${one(id)}/repos/check`, { method: 'POST', body: JSON.stringify({ owner, name, branch }) })

    const checkExtensions = (id: string, extensions: NixExtension[], packs: string[]): Promise<WorkerResult<ExtensionCheck>> =>
        call(`${one(id)}/extensions/check`, { method: 'POST', body: JSON.stringify({ extensions, packs }) })

    /** What to suggest for a package name being typed, from one registry or all of them. `signal` drops a search the next keystroke replaced. */
    const searchNix = (id: string, q: string, registry?: NixRegistry, signal?: AbortSignal): Promise<WorkerResult<{ hits: NixHit[] }>> =>
        call(`${one(id)}/nix/search?q=${encodeURIComponent(q)}${registry ? `&registry=${registry}` : ''}`, { signal })

    /** The versions a registry lists for one package, newest first. */
    const nixVersions = (id: string, registry: NixRegistry, name: string): Promise<WorkerResult<{ versions: { version: string; note: string }[] }>> =>
        call(`${one(id)}/nix/versions?registry=${registry}&name=${encodeURIComponent(name)}`)

    /**
     * Follows a sandbox's live events over SSE, resuming from `after()`. Returns
     * a function that stops it. Admin callers pass `admin` for both audiences.
     */
    const follow = (id: string, opts: { after: () => number; onEvent: (e: SandboxEvent) => void; onState?: (s: 'connecting' | 'streaming' | 'closed') => void; admin?: boolean }): () => void => {
        let closed = false
        let controller: AbortController | null = null

        const connect = async (): Promise<void> => {
            if (closed) return
            opts.onState?.('connecting')
            controller = new AbortController()
            try {
                const base = opts.admin ? `/admin/sandboxes/${encodeURIComponent(id)}/events` : `${one(id)}/events`

                const resp = await authedFetch(`${SANDBOX_WORKER_URL}${base}?after=${opts.after()}`, {
                    headers: { Accept: 'text/event-stream' },
                    signal: controller.signal,
                })

                if (!resp) {
                    opts.onState?.('closed')

                    return
                }
                if (!resp.ok || !resp.body) throw new Error(`HTTP ${resp.status}`)
                opts.onState?.('streaming')

                const reader = resp.body.getReader()
                const dec = new TextDecoder()
                let buf = ''
                for (;;) {
                    const { value, done } = await reader.read()
                    if (done) break
                    buf += dec.decode(value, { stream: true })
                    let sep: number
                    while ((sep = buf.indexOf('\n\n')) !== -1) {
                        const frame = buf.slice(0, sep)

                        buf = buf.slice(sep + 2)

                        const line = frame.split('\n').find(l => l.startsWith('data:'))
                        if (!line) continue
                        try {
                            opts.onEvent(JSON.parse(line.slice(5).trim()) as SandboxEvent)
                        } catch {
                            // a malformed frame is skipped
                        }
                    }
                }
            } catch {
                // reconnect below
            }
            if (!closed) setTimeout(connect, 3000)
        }

        void connect()

        return () => {
            closed = true
            controller?.abort()
            opts.onState?.('closed')
        }
    }

    // Admin: the Worker's actions on any sandbox (vdb-site holds the data view).
    const adminBase = (id: string): string => `/admin/sandboxes/${encodeURIComponent(id)}`
    const adminRelaunch = (id: string): Promise<WorkerResult<{ launch?: { id: string; state: string }; held?: boolean }>> => call(`${adminBase(id)}/relaunch`, { method: 'POST' })
    const adminStop = (id: string): Promise<WorkerResult<{ ok: boolean }>> => call(`${adminBase(id)}/stop`, { method: 'POST' })
    const adminDestroy = (id: string): Promise<WorkerResult<{ ok: boolean }>> => call(`${adminBase(id)}/destroy`, { method: 'POST' })
    /** The newest parts first; `total` is how many exist, and is missing from a Worker that predates it. */
    const adminLogs = (id: string): Promise<WorkerResult<{ objects: { key: string; size: number; uploaded: string }[]; total?: number }>> => call(`${adminBase(id)}/logs`)
    /** The supervisor's log, rc's output and the belai processes, read from inside the running container. */
    const adminRc = (id: string): Promise<WorkerResult<RcDiagnostics>> => call(`${adminBase(id)}/rc`)
    const adminLogUrl = (id: string, key: string): string => `${SANDBOX_WORKER_URL}${adminBase(id)}/logs/${encodeURIComponent(key)}`

    const adminLogText = async (id: string, key: string): Promise<WorkerResult<string>> => {
        const resp = await authedFetch(adminLogUrl(id, key))
        if (!resp) return { needsSignIn: true }
        if (!resp.ok) return { error: 'Could not read the log.', status: resp.status }

        return { data: await resp.text() }
    }

    /** The Workers AI text models the Worker's binding can run, for the admin's built-in model chooser. */
    const adminModels = (): Promise<WorkerResult<{ models: WorkersAiModel[] }>> => call('/admin/workers-ai/models')

    return {
        // Renewable counts as signed in: the next call swaps the refresh token quietly.
        signedIn: () => storedToken() !== null || (canRenewToken() && auth.isAuthenticated),
        renew, tokenExpiresInMs, canRenewToken,
        isAuthenticated: () => auth.isAuthenticated,
        authConfig, signIn, completeSignIn, beginSilent, finishSilent,
        product, purchase, deploy, relaunch, stop, restartBelai, cancel, resume, billingPortal, disk, metrics, activity, jevUsage, repoOp, repoStatuses, telemetryTest, image, versions, githubRepos, pulls, pullFiles, pullsBulk, pullPush, checkRepo, checkExtensions, searchNix, nixVersions, follow,
        evidenceHistory, createEvidence, downloadEvidence,
        adminRelaunch, adminStop, adminDestroy, adminLogs, adminLogText, adminRc, adminModels,
    }
}

/** Fixed Worker error codes as sentences. */
const WORKER_ERRORS: Record<string, string> = {
    manager_required: 'Only an owner or admin of the organisation can do that.',
    sandbox_limit: 'Your organisation has reached its sandbox limit.',
    checkouts_pending: 'Finish or cancel the checkouts already open first.',
    not_payable: 'This sandbox is not active.',
    no_subscription: 'There is no subscription to change yet.',
    name_required: 'Give the sandbox a name.',
    not_found: 'Not found.',
    no_launch: 'This sandbox has not launched yet, so there is no running instance to report on.',
    launch_not_found: 'That instance does not belong to this sandbox.',
    launch_not_ready: 'That instance never reached ready, so there is nothing to attest.',
    evidence_missing: 'The stored evidence pack is missing.',
    evidence_corrupt: 'The stored evidence pack no longer matches its recorded checksum, so it was not served.',
    evidence_conflict: 'Another request is writing this pack. Try again in a moment.',
    stripe: 'The payment service refused the request.',
    busy: 'The sandbox is busy with another change. Try again in a moment.',
    launching: 'A launch is still running. Wait for it to finish, then stop or restart.',
    container_not_released: 'The machine did not release its container in time. Try Stop again in a minute.',
    rc_not_stopped: 'Belai did not stop in time, so it was left as it was. Try again, or relaunch.',
    no_repositories: 'No repository is cloned, so Belai has nothing to start on.',
    not_running: 'The sandbox is not running, so there is no clone to work on. Launch it first.',
    not_cloned: 'That repository is not cloned on the machine yet.',
    repo_unreadable: 'The clone could not be read on the machine, so its status was not updated.',
    remove_failed: 'The clone could not be deleted from the machine. It stays marked for removal and is tried again at the next launch.',
    not_failed: 'Only a repository whose clone failed can be retried.',
    agents_working: 'Agents are working in that repository now.',
    no_access: 'GitHub refused access to that repository. If it is private, check the Vulnesis GitHub App can still reach it.',
    rate_limited: 'GitHub rate limit, try again shortly.',
    fetch_failed: 'The fetch did not complete.',
    pull_failed: 'The pull did not complete.',
    not_fast_forward: 'It cannot be fast-forwarded: the clone and origin have diverged. Pull with rebase instead.',
    rebase_conflict: 'The rebase hit a conflict and was undone. Nothing changed.',
    rebase_failed: 'The rebase did not complete and was undone. Nothing changed.',
    dirty_tree: 'The clone has uncommitted changes, so git would not pull. Nothing changed.',
    detached_head: 'The clone is not on a branch, so there is nothing to pull.',
    bad_branch: 'The checked out branch has a name this tool will not pull.',
    clone_failed: 'The clone failed again.',
    too_large: 'It does not fit on the disk outside the reserve.',
    not_attached: 'That repository is not attached to this sandbox.',
    not_github: 'That repository is on another forge. Pull request branches are pushed this way on github.com only.',
    read_only: 'That repository is attached as public, so the GitHub App cannot change its pull requests.',
    app_not_installed: 'The Vulnesis GitHub App is not installed on that account.',
    conflict: 'GitHub could not do it: the branch conflicts with its base, or it moved since this page loaded.',
    invalid: 'GitHub refused the change as invalid.',
    bad_targets: 'The selection could not be read. Reload and try again.',
    bad_reviewers: 'Reviewers must be GitHub logins, or @team slugs.',
    not_open: 'Only an open pull request can be pushed to.',
    fork: 'The pull request comes from a fork, so the sandbox cannot push to its branch.',
    protected_branch: 'The head is the base or default branch, so it is not pushed from here.',
    no_local_branch: 'The sandbox clone has no local copy of the pull request branch. Run the resolve session first.',
    nothing_to_push: 'The clone has nothing on that branch that GitHub does not have.',
    non_fast_forward: 'GitHub has commits on that branch the clone does not, so the push was refused. Run the resolve session again.',
    bundle_failed: 'git could not bundle the branch on the machine.',
    bundle_too_large: 'The new commits are larger than the 16 MB push limit.',
    bundle_unreadable: 'The bundle git made could not be read back.',
    server: 'GitHub did not answer properly. Try again shortly.',
}

export const workerError = (code: string | undefined): string =>
    (code && Object.hasOwn(WORKER_ERRORS, code) ? WORKER_ERRORS[code] : undefined)
    ?? (code ? `The sandbox service refused: ${code}.` : 'The sandbox service refused the request.')
