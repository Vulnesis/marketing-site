// Keleustes Sandboxes: hosted Belai machines, one per subscription.
//
// Two servers answer this page. vdb-site (this composable) holds what the
// console remembers: the sandbox list and label, the repositories a tenant has
// added and which sandbox clones which, the launch configuration draft, the
// egress decisions and the user-audience events. The sandbox Worker
// (useSandboxWorker.ts) does everything that touches Stripe, GitHub or the
// container: buying, deploying, relaunching, checking a repository, the disk
// picture and the live event stream. Belai itself is unchanged: the container
// runs an ordinary `belai rc`, so sessions, agents and provider keys are the
// existing Hosts and Agents pages.
import type { FetchResult } from '@/composables/useScannerResults'
import type { SafeHarbourReport } from '@/composables/useSandboxWorker'
import type { BelaiTeleport } from '@/composables/useBelaiSessions'
import type { NixExtension } from '@/shared/nix-extension'
import { belaiAgo, belaiCall } from '@/composables/useBelaiSessions'
import { useVdbAuthStore } from '@/stores/vdb-auth'

export type SandboxStatus = 'pending_payment' | 'active' | 'past_due' | 'suspended' | 'destroying' | 'destroyed'
export type LaunchState = 'queued' | 'preparing' | 'installing' | 'cloning' | 'starting' | 'provisioning' | 'waiting_for_repository' | 'ready' | 'failed' | 'stopped'
export type RepoState = 'pending' | 'cloning' | 'ready' | 'failed' | 'removing'
export type EgressMode = 'allow_all_logged' | 'deny_except_allow'
export type EgressDecision = 'allow' | 'deny' | 'unset'

export interface SandboxLaunch {
    id: string
    epoch: number
    state: LaunchState
    startedAt: number
    finishedAt: number
    errorCode: string
    imageDigest: string
    belaiSha256: string
    cliSha256: string
    nixpkgsRev: string
    diskBytes: number
    systemBytes: number
    reserveBytes: number
    createdAt: number
}

export interface SandboxRepo {
    repositoryId: string
    hostUrl: string
    owner: string
    name: string
    /** forge: on GitLab, Gitea or Forgejo, cloned with a forge connection's token; installationId is then that connection's key, a negative number. */
    source: 'public' | 'app' | 'forge'
    installationId?: number
    sizeKb: number
    defaultBranch: string
    branch: string
    state: RepoState
    bytes: number | null
    errorCode: string
    updatedAt: number
}

/**
 * The providers a sandbox gets on every launch (vdb-site pix_sandbox_providers.go):
 * AI Firewall slugs and provider set item ids, never a key.
 */
export interface SandboxProviders {
    keys: string[]
    items: string[]

    /**
     * The command rewrite table every launch installs, at `latest` or a pinned
     * version (the Launch tab's Command rewrites). Absent when none is chosen.
     * The list is saved whole, so a save that does not change it passes it on.
     */
    rewrite?: SandboxRewrite | null

    /** The budget set every launch installs, the same way (the Launch tab's Budgets). Absent when none is chosen. */
    budget?: SandboxRewrite | null

    /** Where the sandbox sends OpenTelemetry data. Saved on its own route (saveTelemetry); a providers save leaves it as it is. */
    telemetry?: SandboxTelemetry | null

    /** The opt-in window in which the sandbox may relaunch onto a newer image. Saved on its own route (saveMaintenanceWindow); a providers save leaves it as it is. */
    maintenance?: SandboxMaintenanceWindow | null
}

/**
 * The maintenance window as the API stores it in the providers JSON. `days` are
 * 0 (Sunday) to 6 (Saturday); a window whose start plus duration passes 1440
 * crosses midnight into the next day.
 */
export interface SandboxMaintenanceWindow {
    enabled: boolean
    timezone: string
    days: number[]
    startMinute: number
    durationMinutes: number
}

export type TelemetrySignal = 'metrics' | 'logs'

/** A header names the vault environment variable that holds its value; the value itself is never saved here. */
export interface TelemetryHeader {
    name: string
    env: string
}

export interface SandboxTelemetry {
    enabled: boolean
    endpoint: string
    signals: TelemetrySignal[]
    headers: TelemetryHeader[]
}

export interface SandboxRewrite {
    id: string
    version: string
}

/** A library agent profile every launch installs, pinned to a version when the draft is saved. */
export interface LaunchAgentRef {
    id: string
    version: string
    name: string
}

export interface LaunchCrewMember {
    profile: string
    library: string
    version: string
}

/** A library crew every launch installs; the server fills in the pinned version and the resolved members. */
export interface LaunchCrewRef {
    id: string
    version: string
    name: string
    members?: LaunchCrewMember[]
}

/** A schedule written once the agent it runs is on the host. `repo` is owner/name of one of the sandbox's repositories. */
export interface LaunchScheduleSpec {
    profile: string
    cron: string
    repo: string
    enabled: boolean
}

/**
 * A registry item every launch follows: the registry's latest version at the time
 * of the launch, installed unless the library holds an item of that name. No version
 * is stored, and `name` is filled in by the server when the draft is saved.
 */
export interface LaunchRegistryRef {
    kind: 'agent' | 'crew' | 'skill' | 'prompt' | 'command' | 'hook'
    id: string
    name: string
}

/** The library kinds a launch installs by reference: each one file on the host. */
export type LaunchItemKind = 'command' | 'skill' | 'prompt' | 'hook' | 'mcp'

/**
 * A library item every launch installs on the machine (an `item_install` request,
 * after the agents and crews). `version` is `latest`, read when the launch runs,
 * or one library version (YYYYMMDDHHMM). `name` is a label the server may fill in;
 * a save sends only kind, id and version.
 */
export interface LaunchItemRef {
    kind: LaunchItemKind
    id: string
    version: string
    name?: string
}

/** What every launch installs after the model providers (vdb-site pix_sandbox_provisioning.go). */
export interface LaunchProvisioning {
    agents: LaunchAgentRef[]
    crews: LaunchCrewRef[]
    schedules: LaunchScheduleSpec[]

    /** Absent in a draft saved before the field existed. A save that leaves it out keeps the stored list. */
    registry?: LaunchRegistryRef[]

    /** Commands, skills and prompts from the library. Absent in a draft saved before the field existed; a save that leaves it out keeps the stored list. */
    items?: LaunchItemRef[]
}

export interface LaunchModelPick {
    provider: string
    model: string
}

export interface LaunchCodeModel {
    tier?: 'smart' | 'fast'
    provider?: string
    model?: string
}

/** The models Belai starts with: written into the machine's settings.json. */
export interface LaunchModels {
    default?: LaunchModelPick
    fast?: LaunchModelPick

    /** A chat model that replaces the decision server as the classifier. */
    classifier?: LaunchModelPick

    /** The model code mode runs on: a tier (smart is the default model, fast the fast model) or a provider and model. Absent means the default model. */
    code?: LaunchCodeModel

    /** How Belai's built-in clef MCP behaves (settings `mcp.builtin.clef`); a key left out keeps Belai's own default. */
    clef?: { enabled?: boolean; skip_ask?: boolean; skip_ask_at?: number }
}

export type VersionStrategy = 'safest' | 'stable' | 'latest' | 'rolling' | 'pinned'

/**
 * Which version of each installed package the owner wants (vdb-site
 * pix_sandbox_version_policy.go). Advisory: nixpkgs cannot install one package at an
 * older version, so a launch reports a package that does not match and never fails.
 */
export interface LaunchVersionPolicy {
    strategy: VersionStrategy

    /** nixpkgs attribute to the version wanted; a pin wins over the strategy for its package. */
    pins: Record<string, string>
}

export interface LaunchConfig {
    packs: string[] | null
    /** Always objects from the API: a bare name written before the structure is read as a nixpkgs extension. */
    extensions: NixExtension[]
    egressMode: EgressMode | null
    notes: string

    /** A customer's opt-in image version; null inherits the product default. Absent from an older API. */
    imageDigest?: string | null

    /** The `belai rc` web flags; null inherits the product default. Absent from an older API. */
    webControls?: boolean | null
    webGuardrailsOff?: boolean | null
    webProjectSettings?: boolean | null

    /** The decision model Belai's classifier uses; null inherits the product default. Absent from an older API. */
    classifier?: SandboxClassifier | null

    /** Null until the Models tab saves one; absent from an older API. */
    providers?: SandboxProviders | null

    /** Agents, crews and schedules every launch installs; null when none; absent from an older API. */
    provisioning?: LaunchProvisioning | null

    /** The default, fast and classifier models; null when none; absent from an older API. */
    models?: LaunchModels | null

    /** The advisory version policy of the installed packages; null when none; absent from an older API. */
    versionPolicy?: LaunchVersionPolicy | null
    draftUpdatedAt: number
    appliedLaunchId: string
}

export interface ProductDefaults {
    vcpu: number
    memoryMib: number
    diskMb: number
    packs: string[]
    egressMode: EgressMode
    reservePercent: number
    extensionMode: 'any_indexed' | 'packs_only'
    jevDailyCap: number

    /** The product-wide image pin, overridden only by a sandbox that opted into its own image. Absent from an older API. */
    imageDigest?: string

    /** The `belai rc` web flags a launch passes by default; absent from an older API. */
    webControls?: boolean
    webGuardrailsOff?: boolean
    webProjectSettings?: boolean

    /** The decision model a launch selects by default; absent from an older API. */
    classifier?: SandboxClassifier
}

/**
 * The decision model a sandbox's Belai classifier uses: Clef, Cloudflare's
 * decision model on Workers AI, or Jev from TypeSafe, both included; or Tev1
 * from Together AI, which runs on the Together key the Models tab saves and
 * is offered only when one is saved.
 */
export type SandboxClassifier = 'clef' | 'jev' | 'tev1'

export interface EgressHost {
    host: string
    firstSeenAt: number
    lastSeenAt: number
    hits: number
    blockedHits: number
    decision: EgressDecision
    system: boolean
}

export interface ExtensionUsage {
    attr: string
    kind: 'pack' | 'extension'
    estimatedBytes: number
    measuredBytes: number | null
    launchId?: string
    updatedAt: number
}

export interface SandboxEvent {
    id: number
    launchId?: string
    ts: number
    audience: 'user' | 'admin'
    kind: string
    subject: string
    code: string
    message: string
}

/** The AI Firewall rule families belai sorts an offered rule into. */
export type PermissionFamily = 'tool' | 'mcp' | 'skill' | 'client' | 'content'

/**
 * One AI Firewall rule a belai session offered, exactly as belai wrote it into its firewall_permission entry. Rules that
 * share a `group` are the allow and deny variants of one intent; `enabled` marks the variant belai selected.
 */
export interface PermissionOfferRule {
    key: string
    name: string
    ruleType: string
    action: string
    pattern: string
    priority: number
    enabled: boolean
    family: PermissionFamily | ''
    variant: 'allow' | 'deny' | ''
    group: string
    intent: string
}

/** A firewall_permission_applied record: one of an offer's rules was applied (error empty) or failed to be. */
export interface PermissionOfferApplied {
    ruleKey: string
    ruleName: string
    ruleUuid: string
    source: 'tui' | 'auto' | ''
    error: string
    timestamp: number
}

/** One firewall_permission entry from a session on this sandbox (vdb-site `belai_permission_offers.go`). */
export interface PermissionOffer {
    offerId: string
    sessionId: string
    sessionName: string
    timestamp: number
    summary: string
    backend: string
    rules: PermissionOfferRule[]
    notes: string[]
    applied: PermissionOfferApplied[]
}

export interface Sandbox {
    id: string
    tenantOrgId: string
    principalUuid: string
    name: string
    status: SandboxStatus
    currentLaunchId: string
    epoch: number
    unitAmountCents: number
    currency: string
    currentPeriodEnd: number
    cancelAtPeriodEnd: boolean
    applyPending: boolean
    /** small | medium | large; empty from an API older than sizes. */
    size?: string
    /** A paid size change waiting for running sessions and agents to finish. */
    pendingSize?: string
    createdAt: number
    updatedAt: number
    activatedAt: number
    hostname: string
    hostOnline: boolean
    hostSeenAt: number
    launch?: SandboxLaunch
    repos: SandboxRepo[]
    config?: LaunchConfig
    egress?: EgressHost[]
    usage?: ExtensionUsage[]
}

/**
 * An organisation's use of the built-in Strix models this calendar month (UTC).
 * One allowance is shared by Strix Smart and Strix Fast across every sandbox.
 */
/** One tier's month: successful calls and the tokens they used. Cached tokens are part of `in`. */
export interface TierUsage {
    calls: number
    in: number
    out: number
    cached: number
    total: number
}

export interface BuiltinUsage {
    /** Tokens the organisation may use this month; 0 means the built-in models are off until Vulnesis sets one. */
    allowance: number
    used: { in: number; out: number; cached: number; total: number }

    /** The month by tier. Clef's tokens are inside `used` and the allowance counts them; absent from an older API. */
    tiers?: { smart: TierUsage; fast: TierUsage; clef: TierUsage }

    /** Epoch milliseconds: the first instant of this month and of the next. */
    periodStart: number
    resetAt: number
}

/** A known repository owner: a GitHub organisation or user, or one this organisation already uses. */
export interface OwnerHit {
    login: string
    kind: 'org' | 'user' | 'yours'
}

/** A known repository: crawled public, this organisation's own, or one it added to a sandbox. */
export interface RepoHit {
    owner: string
    name: string
    private: boolean
    yours: boolean
}

export interface TenantRepository {
    id: string
    hostUrl: string
    owner: string
    name: string
    source: 'public' | 'app' | 'forge'
    installationId?: number
    sizeKb: number
    defaultBranch: string
    sandboxes: string[]
}

/** What the console sends after the Worker's check passed. */
export interface RepoAttachInput {
    /** Given only for a repository on GitLab, Gitea or Forgejo: https://host of its connection. Absent means github.com. */
    hostUrl?: string
    owner: string
    name: string
    branch: string
    source: 'public' | 'app' | 'forge'
    /** A GitHub App installation, or for source forge the forge connection's key. */
    installationId?: number
    sizeKb: number
    defaultBranch: string
}

export interface LaunchConfigInput {
    packs: string[] | null
    extensions: NixExtension[]
    egressMode: EgressMode | null
    notes: string

    /** The customer's image version; null inherits the product default. Left out keeps what is stored. */
    imageDigest?: string | null

    /** The `belai rc` web flags; null inherits. Left out keeps the product default too. */
    webControls?: boolean | null
    webGuardrailsOff?: boolean | null
    webProjectSettings?: boolean | null

    /** The decision model; null inherits the product default. */
    classifier?: SandboxClassifier | null

    /**
     * The draft is saved whole by the Launch tab. Left out keeps what is stored;
     * null clears it.
     */
    provisioning?: LaunchProvisioning | null
    models?: LaunchModels | null
    versionPolicy?: LaunchVersionPolicy | null
}

/** How a sandbox's status reads, and the tone it is drawn in. */
export const sandboxStatusView = (s: Pick<Sandbox, 'status' | 'cancelAtPeriodEnd'>): { label: string; tone: 'ok' | 'quiet' | 'warn' | 'bad' } => {
    switch (s.status) {
        case 'active':
            return s.cancelAtPeriodEnd ? { label: 'Ends at period end', tone: 'warn' } : { label: 'Active', tone: 'ok' }
        case 'past_due':
            return { label: 'Payment past due', tone: 'warn' }
        case 'suspended':
            return { label: 'Suspended', tone: 'bad' }
        case 'pending_payment':
            return { label: 'Awaiting payment', tone: 'quiet' }
        case 'destroying':
            return { label: 'Being removed', tone: 'quiet' }
        case 'destroyed':
            return { label: 'Removed', tone: 'quiet' }
        default:
            return { label: 'Unknown', tone: 'quiet' }
    }
}

/** The server calls a host offline after three missed 15s beats (vdb-site belaiLiveWindowMs). */
export const RC_HEARTBEAT_WINDOW_MS = 45_000

/** A beat older than two intervals (2 x 15s) is late: one has been missed, the host is not yet called offline. */
export const RC_HEARTBEAT_HEALTHY_MS = 30_000

/**
 * How `belai rc` is beating, read against a clock the caller ticks: Healthy within two beats,
 * Delayed once one is missed, Offline past the server's window, and No heartbeat when the host
 * has never reported. `online` follows the server's window, so a delayed host is still online.
 */
export const heartbeatView = (seenAt: number, now: number): { online: boolean; label: string; note: string; tone: 'ok' | 'warn' | 'bad' | 'quiet' } => {
    const age = now - seenAt

    if (seenAt <= 0) return { online: false, label: 'No heartbeat', note: 'has not reported yet', tone: 'quiet' }
    if (age <= RC_HEARTBEAT_HEALTHY_MS) return { online: true, label: 'Healthy', note: `Heartbeat ${belaiAgo(seenAt, now)}`, tone: 'ok' }
    if (age <= RC_HEARTBEAT_WINDOW_MS) return { online: true, label: 'Delayed', note: `Heartbeat ${belaiAgo(seenAt, now)}`, tone: 'warn' }

    return { online: false, label: 'Offline', note: `last heartbeat ${belaiAgo(seenAt, now)}`, tone: 'bad' }
}

/**
 * Why no repository is ready, from the repositories that failed to clone: each
 * one with its reason, or '' when none failed (nothing was added yet).
 */
export const repoFailureText = (repos: Pick<SandboxRepo, 'owner' | 'name' | 'state' | 'errorCode'>[] = []): string => {
    const failed = repos.filter(r => r.state === 'failed')
    if (failed.length === 0) return ''
    const list = failed.slice(0, 3).map(r => `${r.owner}/${r.name} (${(reasonLabel(r.errorCode) || 'Failed').toLowerCase()})`).join(', ')
    const more = failed.length > 3 ? ` and ${failed.length - 3} more` : ''

    return `No repository could be cloned: ${list}${more}. The Activity tab has git's own message. Fix the repository, or retry or remove it on the Repositories tab.`
}

/** How a launch state reads. repos lets a launch waiting for a repository say which clone failed. */
export const launchStateView = (state: LaunchState | undefined, errorCode = '', repos?: Pick<SandboxRepo, 'owner' | 'name' | 'state' | 'errorCode'>[]): { label: string; tone: 'ok' | 'quiet' | 'warn' | 'bad'; hint: string } => {
    switch (state) {
        case 'queued':
        case 'preparing':
            return { label: 'Preparing', tone: 'quiet', hint: 'The container is starting and the image is being verified.' }
        case 'installing':
            return { label: 'Installing packs', tone: 'quiet', hint: 'Packs and extensions are being installed from the pinned package cache.' }
        case 'cloning':
            return { label: 'Cloning repositories', tone: 'quiet', hint: 'Each repository is checked, sized against the disk and cloned.' }
        case 'provisioning':
            return { label: 'Installing agents and crews', tone: 'quiet', hint: 'The host is online. Your library agents and crews are being installed after the model providers, then schedules are set.' }
        case 'starting':
            return { label: 'Starting Belai', tone: 'quiet', hint: 'belai rc is starting with your repositories as its trusted directories.' }
        case 'waiting_for_repository': {
            const why = repoFailureText(repos)
            if (why) return { label: 'Repository clone failed', tone: 'bad', hint: `${why} Belai starts once at least one repository has been cloned.` }

            return { label: 'Add a repository to start', tone: 'warn', hint: 'Belai starts once at least one repository has been cloned.' }
        }
        case 'ready':
            return { label: 'Running', tone: 'ok', hint: 'The host is online and taking sessions.' }
        case 'failed':
            return { label: 'Launch failed', tone: 'bad', hint: failureHint(errorCode) }
        case 'stopped':
            return { label: 'Stopped', tone: 'quiet', hint: 'The machine is stopped and its container is destroyed, so nothing is running. Start machine brings up a fresh one.' }
        default:
            return { label: 'Not deployed', tone: 'quiet', hint: 'Start machine creates the container.' }
    }
}

/**
 * Why a sandbox's host is not reporting remote control, in the sandbox's own
 * terms. A host row that went quiet says only that `belai rc` stopped; the
 * sandbox knows whether it is stopped, failed, suspended or still starting.
 */
export const sandboxRcNote = (s: Pick<Sandbox, 'name' | 'status' | 'cancelAtPeriodEnd' | 'launch'> & { repos?: SandboxRepo[] }): { text: string; tone: 'ok' | 'quiet' | 'warn' | 'bad' } => {
    if (s.status !== 'active') {
        const st = sandboxStatusView(s)

        return { text: `Sandbox ${s.name} is ${st.label.toLowerCase()}, so remote control is off.`, tone: st.tone }
    }

    const state = s.launch?.state

    if (state === 'ready') {
        return { text: `Sandbox ${s.name} says it is running, but belai rc stopped reporting. Relaunch it from Sandboxes.`, tone: 'warn' }
    }

    const v = launchStateView(state, s.launch?.errorCode, s.repos)

    return { text: `Sandbox ${s.name}: ${v.label}. ${v.hint}`, tone: v.tone }
}

// Failures on our side retry by themselves (sandbox-worker db.PLATFORM_FAILURES,
// at most three launches an hour); say so, so nobody waits on a button.
const RETRIES = 'This is on our side, not your settings. It retries on its own within a few minutes, up to three times an hour, or press Relaunch to try now.'

/** A few words for a launch failure, for the Activity list. */
export const failureShort = (code: string): string => {
    switch (code) {
        case 'checksum_mismatch': return 'image checksum mismatch'
        case 'host_not_online': return 'Belai did not come online'
        case 'image_not_pinned': return 'container image not found'
        case 'spec_exceeds_product': return 'configuration larger than the size'
        case 'container_exit': return 'container stopped'
        case 'rc_exited': return 'Belai kept stopping'
        case 'no_repositories': return 'no repositories'
        default: return 'internal error'
    }
}

const failureHint = (code: string): string => {
    switch (code) {
        case 'checksum_mismatch': return 'The image did not match its pinned checksums, so it was not started. Contact support if this stays.'
        case 'host_not_online': return `Belai started but did not reach the website in time. ${RETRIES}`
        case 'image_not_pinned': return `The container image could not be selected. ${RETRIES}`
        case 'spec_exceeds_product': return 'The launch configuration asks for more than this size includes. Change it on the Launch tab, then Relaunch.'
        case 'container_exit': return `The container stopped. ${RETRIES}`
        case 'rc_exited': return `Belai stopped and a supervisor inside the sandbox could not keep it running, restarting it eight times in a row. ${RETRIES}`
        default: return `The launch hit an internal error. ${RETRIES}`
    }
}

/** Fixed reason codes for a repository or extension, as sentences. */
export const reasonLabel = (code: string): string => {
    switch (code) {
        case '': case 'ok': return ''
        case 'not_found': return 'Not found'
        case 'no_access': return 'No access through the Vulnesis GitHub App'
        case 'archived': return 'Archived'
        case 'too_large': return 'Does not fit'
        case 'clone_failed': return 'Clone failed'
        case 'rate_limited': return 'GitHub rate limit, try again shortly'
        case 'bad_branch': return 'Not a branch name'
        case 'not_in_cache': return 'Not in the pinned package index'
        case 'install_failed': return 'Install failed'
        default: return 'Failed'
    }
}

export const formatBytes = (n: number): string => {
    if (n < 1024 * 1024) return `${Math.max(1, Math.round(n / 1024))} KiB`
    if (n < 1024 * 1024 * 1024) return `${(n / (1024 * 1024)).toFixed(n < 100 * 1024 * 1024 ? 1 : 0)} MiB`

    return `${(n / (1024 * 1024 * 1024)).toFixed(2)} GiB`
}

/**
 * Disk a clone is planned to take before it is measured: GitHub's reported
 * size, headroom for the checkout, and a floor. The same arithmetic as the
 * sandbox Worker's cloneNeedBytes (sandbox-worker/src/launch.ts), pinned
 * together by useBelaiSandboxes.test.ts.
 */
export const cloneEstimateBytes = (sizeKb: number): number => Math.ceil(sizeKb * 1024 * 1.5) + 64 * 1024 * 1024

export const formatPrice = (cents: number, currency = 'usd'): string =>
    `$${Math.round(cents / 100)} ${currency.toUpperCase()} / month`

export function useBelaiSandboxes() {
    const auth = useVdbAuthStore()
    const base = '/sandboxes'
    const one = (id: string): string => `${base}/${encodeURIComponent(id)}`

    const list = (): Promise<FetchResult<{ sandboxes: Sandbox[] }>> => belaiCall<{ sandboxes: Sandbox[] }>(auth, base)
    const get = (id: string): Promise<FetchResult<{ sandbox: Sandbox }>> => belaiCall<{ sandbox: Sandbox }>(auth, one(id))

    const rename = (id: string, name: string): Promise<FetchResult<{ sandbox: Sandbox }>> =>
        belaiCall<{ sandbox: Sandbox }>(auth, one(id), { method: 'PATCH', body: JSON.stringify({ name }) })

    const repositories = (): Promise<FetchResult<{ repositories: TenantRepository[] }>> =>
        belaiCall<{ repositories: TenantRepository[] }>(auth, `${base}/repositories`)

    /** Known owners for the picker, fuzzy matched, prefix matches first (vdb-site pix_sandbox_lookup.go). */
    const lookupOwners = (q: string): Promise<FetchResult<{ owners: OwnerHit[] }>> =>
        belaiCall<{ owners: OwnerHit[] }>(auth, `${base}/lookup/owners?${new URLSearchParams({ q })}`)

    /** Known repositories, of one owner when given, fuzzy matched, prefix matches first. */
    const lookupRepositories = (owner: string, q: string): Promise<FetchResult<{ repositories: RepoHit[] }>> =>
        belaiCall<{ repositories: RepoHit[] }>(auth, `${base}/lookup/repositories?${new URLSearchParams({ owner, q })}`)

    const attachRepo = (id: string, input: RepoAttachInput): Promise<FetchResult<{ repo: SandboxRepo }>> =>
        belaiCall<{ repo: SandboxRepo }>(auth, `${one(id)}/repos`, { method: 'POST', body: JSON.stringify(input) })

    /** Set the branch sessions start on (empty for the repository's default). The clone follows on its next checkout or sync. */
    const updateRepoBranch = (id: string, repositoryId: string, branch: string): Promise<FetchResult<{ repo: SandboxRepo }>> =>
        belaiCall<{ repo: SandboxRepo }>(auth, `${one(id)}/repos/${encodeURIComponent(repositoryId)}`, { method: 'PATCH', body: JSON.stringify({ branch }) })

    const detachRepo = (id: string, repositoryId: string): Promise<FetchResult<Record<string, never>>> =>
        belaiCall<Record<string, never>>(auth, `${one(id)}/repos/${encodeURIComponent(repositoryId)}`, { method: 'DELETE' })

    const launchConfig = (id: string): Promise<FetchResult<{ config: LaunchConfig; defaults: ProductDefaults }>> =>
        belaiCall<{ config: LaunchConfig; defaults: ProductDefaults }>(auth, `${one(id)}/launch-config`)

    const saveLaunchConfig = (id: string, input: LaunchConfigInput): Promise<FetchResult<{ config: LaunchConfig }>> =>
        belaiCall<{ config: LaunchConfig }>(auth, `${one(id)}/launch-config`, { method: 'PUT', body: JSON.stringify(input) })

    /** Saves what every launch gets. It does not mark the sandbox for a relaunch. */
    const saveProviders = (id: string, providers: SandboxProviders): Promise<FetchResult<{ providers: SandboxProviders }>> =>
        belaiCall<{ providers: SandboxProviders }>(auth, `${one(id)}/providers`, { method: 'PUT', body: JSON.stringify(providers) })

    /** Saves where the sandbox sends OpenTelemetry data (null clears it). Takes effect within minutes and needs no relaunch. */
    const saveTelemetry = (id: string, telemetry: SandboxTelemetry | null): Promise<FetchResult<{ telemetry: SandboxTelemetry | null }>> =>
        belaiCall<{ telemetry: SandboxTelemetry | null }>(auth, `${one(id)}/telemetry`, { method: 'PUT', body: JSON.stringify(telemetry) })

    /** Saves the maintenance relaunch window (null clears it). Needs no relaunch. */
    const saveMaintenanceWindow = (id: string, maintenance: SandboxMaintenanceWindow | null): Promise<FetchResult<{ maintenance: SandboxMaintenanceWindow | null }>> =>
        belaiCall<{ maintenance: SandboxMaintenanceWindow | null }>(auth, `${one(id)}/maintenance-window`, { method: 'PUT', body: JSON.stringify(maintenance) })

    const egress = (id: string): Promise<FetchResult<{ hosts: EgressHost[] }>> => belaiCall<{ hosts: EgressHost[] }>(auth, `${one(id)}/egress`)

    const decideEgress = (id: string, host: string, decision: EgressDecision): Promise<FetchResult<{ hosts: EgressHost[] }>> =>
        belaiCall<{ hosts: EgressHost[] }>(auth, `${one(id)}/egress/${encodeURIComponent(host)}`, { method: 'PATCH', body: JSON.stringify({ decision }) })

    const events = (id: string, before = 0, limit = 50): Promise<FetchResult<{ events: SandboxEvent[] }>> =>
        belaiCall<{ events: SandboxEvent[] }>(auth, `${one(id)}/events?before=${before}&limit=${limit}`)

    /** Sessions teleported away from this sandbox, newest first: the audit record of who took what where. */
    const teleports = (id: string, limit = 50): Promise<FetchResult<{ teleports: BelaiTeleport[] }>> =>
        belaiCall<{ teleports: BelaiTeleport[] }>(auth, `${one(id)}/teleports?limit=${limit}`)

    /** The AI Firewall rules this sandbox's sessions offered, newest first, each with the records of which rules were applied. */
    const permissionOffers = (id: string): Promise<FetchResult<{ offers: PermissionOffer[] }>> =>
        belaiCall<{ offers: PermissionOffer[] }>(auth, `${one(id)}/permission-offers`)

    /** This month's use of Strix Smart and Strix Fast, one allowance for the organisation. Never carries cost or model ids. */
    const builtinUsage = (): Promise<FetchResult<BuiltinUsage>> => belaiCall<BuiltinUsage>(auth, `${base}/builtin-usage`)

    /**
     * Whether the versions the launch installed are the ones to run (vdb-site `pix_sandbox_safe_harbour.go`). A read answers from
     * what the API kept or works it out the first time; the re-check, for an owner or admin, asks the database again. Null until the
     * sandbox's current launch is ready. Needs the console sign-in only, not the sandbox service's.
     */
    const safeHarbour = (id: string): Promise<FetchResult<{ report: SafeHarbourReport | null }>> =>
        belaiCall<{ report: SafeHarbourReport | null }>(auth, `${one(id)}/safe-harbour`)

    const refreshSafeHarbour = (id: string): Promise<FetchResult<{ report: SafeHarbourReport | null }>> =>
        belaiCall<{ report: SafeHarbourReport | null }>(auth, `${one(id)}/safe-harbour`, { method: 'POST' })

    return { builtinUsage, list, get, rename, repositories, lookupOwners, lookupRepositories, attachRepo, updateRepoBranch, detachRepo, launchConfig, saveLaunchConfig, saveProviders, saveTelemetry, saveMaintenanceWindow, egress, decideEgress, events, teleports, permissionOffers, safeHarbour, refreshSafeHarbour }
}
