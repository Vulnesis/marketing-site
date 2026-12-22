// The seam between the curator component and wherever its data comes from. The
// component only talks to a CuratorPort, so it behaves the same whether the files
// came from a repository through the GitHub App or were uploaded and parsed in
// the browser. The shapes follow the API contract in .repo/manifest-curator.md.
// A port without `git` offers download only. No Vue import.
import type { CuratorFile, CuratorPackage, FileKind } from '@/shared/manifest-curator/types'

export interface SourceFile {
    path: string
    content: string
}

export interface CuratorSource {

    /** A repository and ref the server reads through the GitHub App. */
    repo?: { fullName: string, ref: string }

    /** Files the person uploaded. */
    files?: SourceFile[]
}

export interface ResolvedFile {
    path: string
    kind: FileKind
    ecosystem: string
    content: string
}

export interface ResolveError {
    path: string
    line?: number
    message: string
}

export interface Unsupported {
    path: string
    reason: string
}

export interface Freshness {
    checkedAt: number
    ecosystems: { ecosystem: string, live: boolean }[]
}

/** The server's suggestion of the package manager that locks a manifest, and why. */
export interface LockInference {
    manifest: string
    manager: string
    from: 'packageManager' | 'tool-table' | 'lockfile' | 'default'

    /** The managers that can lock it, the default first; one means nothing to choose. */
    options: string[]

    /** The source already carries the lockfile. */
    hasLock: boolean
}

export interface ResolveResult {
    files: ResolvedFile[]
    packages: CuratorPackage[]
    unsupported: Unsupported[]
    errors: ResolveError[]
    freshness: Freshness

    /** Absent from an older server. */
    lockInference?: LockInference[]
}

export type ChangeMethod = 'direct' | 'override' | 'parent'

/** A package manager chosen for a manifest, and a lockfile asked for where the source has none. */
export interface LockfileRequest {
    manifest: string
    manager: string
    generate: boolean
}

export interface PlanChange {
    key: string
    file: string
    ecosystem: string
    name: string
    from: string
    to: string
    method: ChangeMethod
    section?: string
}

export type JobStatus = 'queued' | 'running' | 'ready' | 'failed'

/** A change the server could not write into a manifest, and why. `lock` is the command that does the work instead. */
export interface SkippedChange {
    key: string
    reason: string
    lock?: string[]
}

export interface PlanResult {
    planId: string
    files: CuratorFile[]
    lock: { jobId: string, status: JobStatus }
    skipped?: SkippedChange[]
}

export interface TreeMove {
    name: string
    from: string
    to: string
    reason: 'chosen' | 'override' | 'moved'
}

export interface JobError {
    kind: 'conflict' | 'resolver' | 'timeout' | 'unsupported'
    message: string
    edges?: { from: string, requires: string, got: string }[]
}

/** The outcome of resolving an ecosystem that has no lockfile, for example pip or Maven. */
export interface ResolveCheck {
    path: string
    ecosystem: string
    ok: boolean
    command: string
    summary: string
}

export interface JobResult {
    id: string
    status: JobStatus
    files: CuratorFile[]
    treeDelta: { moved: TreeMove[] }
    errors: JobError[]
    durationMs: number
    checks?: ResolveCheck[]
}

export interface RepoBranch {
    name: string
    default?: boolean
    behind?: number
}

export interface RepoStatus {
    repo: string
    host: 'github' | 'other'
    installed: boolean
    installUrl: string
    permissions: { contents: 'read' | 'write' | 'none', pullRequests: 'read' | 'write' | 'none' }
    defaultBranch: string
    branches: RepoBranch[]
    manifests: { path: string, ecosystem: string, kind: FileKind }[]
}

export interface WorkPull {
    number: number
    title: string
    headRef: string
    baseRef: string
    author: string
    authorType: string
    draft: boolean
    labels: string[]
    updatedAt: number
    ours: boolean
    matchReasons: string[]
    checks: { failing: number, pending: number, passing: number }
}

export interface WorkBranch {
    name: string
    behind: number
    author: string
    updatedAt: number
    hasPull: boolean
}

export interface WorkResult {
    pulls: WorkPull[]
    branches: WorkBranch[]
}

export interface ShipRequest {
    base: string
    mode: 'update' | 'new'
    pullNumber?: number
    branch: string
    title: string
    body: string
    labels: string[]
    draft: boolean
    replaceText: boolean
    planId: string

    /** Generated lockfiles the person left out of the pull request; manifests always go. */
    withoutLocks?: string[]

    /** Push onto a pull request the curator did not start. Off unless the person asked for it. */
    allowNotOurs?: boolean
}

export interface ShipResult {
    pull: { number: number, url: string, headRef: string, state: string }
    commit: { sha: string }
    files: string[]

    /** Things that went wrong after the commit, for example a label that could not be set. */
    warnings?: string[]
}

export type CheckStatus = 'success' | 'failure' | 'pending' | 'neutral'

export interface CheckItem {
    id: string
    name: string
    status: CheckStatus
    detail: string
    url: string
    manifestRelated: boolean
}

/** GET /repos/{owner}/{name}/checks/{checkId}/log. */
export interface CheckLog {
    checkId: string
    name: string
    conclusion: string
    kind: 'actions' | 'other'
    lines: string[]
    annotations: { path: string, line?: number, level: string, message: string }[]
    truncated: boolean

    /** Why there is no log: needs_actions_read, not_actions, log_unavailable. */
    reason?: string
}

export interface ChecksResult {
    headSha: string
    updatedAt: number
    summary: { failing: number, pending: number, passing: number }
    checks: CheckItem[]
}

/** POST /curator/check-version. `version` is empty when a Go commit could not be resolved. */
export interface CheckVersionResult {
    version: string
    resolved: boolean
    known: boolean
    cleared: boolean
    vulnerabilityCount: number
    exploitCount: number
    malware: boolean
    endOfLife: boolean
    message?: string
}

export interface RefreshOutcome {
    ecosystems: { ecosystem: string, mode: 'live' | 'database', addedVersions: number, error?: string }[]
}

/** What a port throws for a failure the component can explain, for example missing write access. */
export class CuratorError extends Error {
    code: string
    installUrl: string

    constructor(message: string, code = 'error', installUrl = '') {
        super(message)
        this.name = 'CuratorError'
        this.code = code
        this.installUrl = installUrl
    }
}

export interface GitPort {
    work: (base: string) => Promise<WorkResult>
    ship: (request: ShipRequest) => Promise<ShipResult>
    checks: (pull: number) => Promise<ChecksResult>

    /** The part of a failed check's log worth reading (vdb-site curator check log route). */
    checkLog?: (checkId: string) => Promise<CheckLog>
}

export interface CuratorPort {
    resolve: (source: CuratorSource) => Promise<ResolveResult>

    /**
     * The same resolve, reported as it goes: each event of the streaming route is
     * handed to `onEvent` (applied with applyResolveEvent), and the promise ends with
     * the final result. A port without it resolves in one call.
     */
    resolveStream?: (source: CuratorSource, onEvent: (event: Record<string, unknown>) => void, signal?: AbortSignal) => Promise<ResolveResult>
    plan: (files: SourceFile[], changes: PlanChange[], lockfiles?: LockfileRequest[]) => Promise<PlanResult>
    job: (id: string) => Promise<JobResult>

    /** Checks a version typed by hand against Vulnesis VDB; for Go, resolves a tag or commit. */
    checkVersion?: (ecosystem: string, name: string, version: string) => Promise<CheckVersionResult>

    /** Forces a refresh from the registries. The caller resolves again afterwards. */
    refresh?: (packages: { name: string, ecosystem: string }[]) => Promise<RefreshOutcome>

    /** Present only when pull requests are possible. */
    git?: GitPort
}
