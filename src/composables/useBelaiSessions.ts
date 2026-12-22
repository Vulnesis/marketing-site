// Belai session sync — the console's view of Belai coding-agent sessions.
//
// The HOST IS THE SOURCE OF TRUTH. Belai writes each transcript line to its
// local JSONL first and uploads the same line; the transcript shown here is
// only those lines, in their host order (seq). A prompt typed here is a
// request the host claims, admits and writes like a typed prompt; until its
// user line arrives (meta.remote_prompt_id) it shows as a status chip, never
// as a message. See vdb-site api/internal/handler/belai_store.go.
import type { FetchResult } from '@/composables/useScannerResults'
import { useVdbAuthStore } from '@/stores/vdb-auth'
import type { ClientTrigger } from '@shared/session-trigger'
import type { ApprovalLink } from '@shared/factory-runs'
import type { AttachmentRef } from '@/components/belai/belai-attachments'
import type { RcHarness } from '@/components/belai/belai-new-session'

const API_BASE = '/api/site/v1/belai'

/** A pull or merge request's checks, counted by outcome. */
export interface BelaiGitChecks {
    pass: number
    fail: number
    pending: number
}

/** The pull or merge request for a session's branch, as its host read it. */
export interface BelaiGitPR {
    number: number
    title: string

    /** The provider's state, lower-case: open, closed, merged, opened. */
    state: string

    /** Empty unless the server found it a safe http(s) link. */
    url: string
    draft?: boolean
    checks: BelaiGitChecks
}

export type BelaiGitSyncOutcome = 'synced' | 'current' | 'skipped' | 'conflict' | 'error'

/** One git sync attempt: the branch rebased onto origin's default branch before a turn. */
export interface BelaiGitSyncResult {
    outcome: BelaiGitSyncOutcome
    reason?: string
    branch?: string
    base?: string
    pulled?: number

    /** Short HEAD before and after a synced rebase; `git reset --hard <from>` undoes it. */
    from?: string
    to?: string

    /** The rebase rewrote commits the branch's upstream already has: the remote needs a force push. */
    needsPush?: boolean
    at: number
}

/**
 * What a host reports about the git repository a session runs in. Empty (no
 * `root`) outside a repository and from a host that predates it.
 */
export interface BelaiGitInfo {
    root?: string
    branch?: string
    head?: string
    subject?: string
    detached?: boolean

    /** A linked worktree rather than the repository's main checkout. */
    worktree?: boolean
    worktrees?: number

    /** owner/repo. */
    remote?: string
    host?: string
    provider?: 'github' | 'gitlab' | 'generic'
    upstream?: string
    ahead?: number
    behind?: number

    /** Origin's default branch (origin/main) and how far HEAD is from it. */
    base?: string
    aheadBase?: number
    behindBase?: number

    /** Tracked files have uncommitted changes. */
    dirty?: boolean
    pr?: BelaiGitPR

    /** Why there is no PR to show. */
    prNote?: string
    sync?: { enabled: boolean; last?: BelaiGitSyncResult }
    at?: number
}

/** Where a teleported session came from (`belai -teleport`). The backend reads it from the teleport it coordinated. */
export interface BelaiTeleportOrigin {
    teleportId: string
    sessionId: string
    hostId: string

    /** When the teleport finished (unix ms). */
    at: number
}

export type BelaiTeleportStatus = 'requested' | 'backing_up' | 'syncing_code' | 'ready' | 'completed' | 'failed' | 'expired'

/** One teleport: ids, a status and times, kept for audit. The git facts and manifest are never sent to the console. */
export interface BelaiTeleport {
    id: string
    originSessionId: string
    originHostId: string
    targetHostId: string

    /** The session opened on the target; null until the target says it opened one. */
    newSessionId: string | null
    status: BelaiTeleportStatus
    reason: string
    snapshotSeq: number
    createdAt: number
    updatedAt: number
    resolvedAt: number | null
    expiresAt: number
}

export interface BelaiSession {
    id: string
    hostId: string
    hostname: string
    hostOs: string
    projectKey: string
    projectName: string
    cwd: string
    name: string
    model: string
    provider: string
    mode: string

    /** The agent profile the session ran under (`belai:patcher`); empty for none. Absent from an older API. */
    activeProfile?: string
    parentSessionId: string | null
    resumedFromId: string | null
    entryCount: number
    lastSeq: number
    remotePrompts: boolean

    /** The host takes answers to its open asks from the website. */
    remoteAnswers: boolean
    live: boolean
    lastHeartbeatAt: number
    endedAt: number | null
    createdAt: number
    updatedAt: number

    /** The host's last line is a turn still in flight. */
    working: boolean

    /** Set when this page started the session on a `belai rc` host. */
    dispatchId?: string | null

    /** The extra workspace directories this page's start request added beyond `cwd`. Absent from an older API. */
    dirs?: string[]

    /** Live list only: questions the session is waiting on (ask lines with no answer line). */
    openAsks?: number

    /** When the oldest open question was asked (unix ms). */
    openAskAt?: number | null

    /** Its kind: permission, clarify, mode_choice or plan_review. */
    openAskKind?: string

    /** The repository the session runs in; absent from an older API. */
    git?: BelaiGitInfo

    /** A git sync switch sent from the website that the host has not confirmed yet. */
    gitSyncWanted?: boolean | null

    /** The host takes session controls from here (`belai rc --web-controls`). Absent from an older API. */
    controls?: boolean

    /** The host runs a shell line from here (`belai rc --web-shell`). Absent from an older API. */
    shell?: boolean

    /** The host's last report of the session's controls; `{}` before the first. */
    controlState?: Partial<BelaiControlState>
}

/**
 * A web session's controls as the host holds them (belai internal/sessionctl).
 * Every change is for that session only and is never saved to settings.
 */
export interface BelaiControlState {
    mode: string
    provider?: string
    model?: string
    effort?: string
    guardrails: boolean
    ask: boolean
    caveman: boolean
    autoCommit: boolean

    /** auto | shown | hidden */
    reasoning: string

    /** auto | all | edits | none */
    tools: string

    /** hidden | decisions | security | all */
    decisions: string
    testsPostEnd: string
    testsOnFail: string
    lsp: boolean
    lspLanguages?: Record<string, boolean>
    jevJobs?: Record<string, boolean>
    jevThresholds?: Record<string, number>
}

/** One control a host takes: its slash command, keys and values. */
export interface BelaiRcControl {
    id: string
    command: string
    usage: string
    keys?: string[]
    values?: string[]

    /** toggle | choice | model | nested */
    kind: string
}

/** The session actions a host with the `actions` feature takes, each its own code for the TUI command of that name. */
export type BelaiSessionAction = 'compact' | 'relay' | 'undo' | 'rewind' | 'commit' | 'btw' | 'rename'

/** `queued`: a branch checkout the host holds until the running turn ends. */
export type BelaiCommandStatus = 'pending' | 'delivered' | 'queued' | 'accepted' | 'refused' | 'expired' | 'cancelled'

/**
 * A request sent from here: a session control (a slash command or a key), a
 * custom slash command by name, or a shell line, exactly one of `line`, `key`,
 * `command` and `shell`.
 */
export interface BelaiCommand {
    id: string
    sessionId: string
    line?: string
    key?: string

    /** A custom slash command's name without the slash, and its arguments as one string. The host expands its own file. */
    command?: string
    args?: string

    /** A shell line to run on the host (`belai rc --web-shell`), and where. */
    shell?: string
    cwd?: string

    /** The composer's `!cmd`: its output may go to the model's next turn. The console's never does. */
    attach?: boolean

    /** A branch to check out in the session's checkout, and whether it stops the running turn first. */
    checkout?: string
    interrupt?: boolean

    /** A session action (compact, relay, undo, rewind, commit, btw, rename) and its words. */
    action?: BelaiSessionAction
    actionArg?: string

    /** `interrupt`: stop the running turn and wait for the next prompt. */
    signal?: string

    /** The id of the running shell line this request stops. */
    shellStop?: string
    status: BelaiCommandStatus
    reason: string | null
    createdAt: number
    updatedAt: number
    deliveredAt: number | null
    resolvedAt: number | null
    expiresAt: number
}

/** A project preference's resolved value and the settings layer it came from. */
export interface BelaiPrefEffective {
    value: boolean | string | number

    /** default | state | global | project_prefs | project | env | flag */
    origin: string
}

/** A directory a `belai rc` host offers to start sessions in. */
export interface BelaiRcDir {
    path: string
    name: string

    /** trusted: a project already trusted on the host; arg: `belai rc --dir`. */
    source: 'trusted' | 'arg'

    /** Git facts when the directory is a forge checkout: owner/repo, the forge host and kind, branch and default branch. */
    remote?: string
    host?: string
    provider?: 'github' | 'gitlab' | 'generic'
    branch?: string
    defaultBranch?: string

    /**
     * The linked worktrees of this checkout a session can start in: the path,
     * its branch and its path under the host's worktrees root. Absent from a
     * host without worktree starts.
     */
    worktrees?: { path: string; branch?: string; workspace?: string }[]

    /**
     * With `belai rc --web-project-settings`: the preferences set on the host
     * for this directory (flat keys) and every key's resolved value and layer.
     */
    prefs?: Record<string, boolean | string | number>
    effective?: Record<string, BelaiPrefEffective>
}

/** A provider a host holds credentials for, with the models it offers a session. */
export interface BelaiRcProvider {
    name: string
    models: string[]
}

/**
 * What a web-started session can run on. `default` is what a request that names
 * nothing gets; `routed` means the host's routing table picks the model per turn
 * and provider/model are its fallback. An older host reports no default.
 */
/** An agent profile the host offers for a session, by name; the host checks it again. */
export interface BelaiRcAgent {
    name: string
    builtin: boolean
    displayName?: string
}

export interface BelaiRcModels {
    default: { provider: string; model: string; routed: boolean }
    providers: BelaiRcProvider[]

    /** The agent profiles a session can be engaged with. Absent from an older host, which offers no choice. */
    agents?: BelaiRcAgent[]
}

/**
 * A custom slash command a host holds (a library item of kind `command`, in
 * `~/.vulnesis/belai/commands` or the project's `.vulnesis/belai/commands`) and
 * advertises in its rc info. `name` is the file's name without the slash.
 * The host expands it from its own file; the page only names it and sends args.
 */
export interface BelaiRcCommand {
    name: string
    description: string
    argumentHint: string
}

/** A `belai rc` host asking a person to sign it in again (`login`) or approve a step (`approve`). */
export interface BelaiHostRequest {
    id: string
    hostId: string
    kind: `login` | `approve`
    reason: string
    subject?: string
    state: `pending` | `approved` | `denied` | `expired` | `cancelled`
    createdAt: number
    updatedAt: number
    expiresAt: number
}

/** A machine that has run Belai with this login. */
export interface BelaiHost {
    id: string
    hostname: string
    os: string
    belaiVersion: string
    lastSeenAt: number

    /** `belai rc` is running there and takes session requests. */
    rcOnline: boolean
    rcSeenAt: number
    rcDirs: BelaiRcDir[]
    rcMaxSessions: number
    rcRunning: number

    /** Its open requests for a person; absent when there are none or from an older API. */
    attention?: BelaiHostRequest[]

    /** Absent from an older API. */
    rcModels?: BelaiRcModels

    /** The daemon's web flags and the controls its sessions take; absent from an older API. */
    rcControls?: boolean
    rcGuardrailsOff?: boolean
    rcProjectSettings?: boolean
    rcControlCatalogue?: BelaiRcControl[]

    /** The custom slash commands the host holds. The hosts API returns the list as `rcCommands`; `commands` is the name inside the rc block a host sends, kept as a fallback. Absent from an older host. */
    commands?: BelaiRcCommand[]
    rcCommands?: BelaiRcCommand[]

    /** What else the host's rc takes: `worktree` (start on a branch in its own worktree), `checkout` (switch a live session's branch). Absent from an older host. */
    rcFeatures?: string[]

    /** With the `harness` feature: the other agents this host can start in a session (belai-new-session.ts). */
    rcHarnesses?: RcHarness[]

    /** Set when the host is a Keleustes Sandbox (its id is the sandbox's), with the label the user gave it. A sandbox's hostname is always the same, so name it by this. */
    sandbox?: { id: string; name: string; status: string }
    liveSessions: number
    createdAt: number
}

export type BelaiDispatchStatus =
    | 'pending' | 'delivered' | 'started' | 'stopped' | 'refused' | 'expired' | 'cancelled'

/** A request to an rc host to start (or stop) a session. */
export interface BelaiDispatch {
    id: string
    hostId: string
    kind: 'start' | 'stop' | 'project_prefs' | 'teleport_in'
    cwd: string

    /** The extra workspace directories the request added beyond `cwd`. */
    dirs?: string[]
    mode: string
    sessionId: string | null
    status: BelaiDispatchStatus
    reason: string | null
    createdAt: number
    updatedAt: number
    expiresAt: number
}

export const BELAI_DISPATCH_STATUS_LABELS: Record<BelaiDispatchStatus, string> = {
    pending: 'Sent, waiting for the host',
    delivered: 'The host is starting the session',
    started: 'Started',
    stopped: 'Stopped',
    refused: 'Refused by the host',
    expired: 'The host did not pick this up',
    cancelled: 'Cancelled',
}

export type BelaiDispatchMode = '' | 'agent' | 'plan' | 'goal' | 'code'

/** A start request. Leave provider, model and effort out for the host's own default. */
export interface BelaiDispatchRequest {
    cwd: string
    mode: BelaiDispatchMode
    prompt: string

    /** Further directories the host offers to add to the session's workspace (`/add-dir`). Leave out for just `cwd`. */
    dirs?: string[]
    provider?: string
    model?: string
    effort?: string

    /** The agent profile to engage, in agent mode only. Leave out for the default agent. */
    profile?: string

    /** Rebase the branch onto origin's default branch before turns. Leave out for the host's own setting. */
    gitSync?: boolean

    /**
     * With a host's `worktree` feature: the branch to run on, and the worktree
     * for it as a path under the host's worktrees root. Leave both out to run in
     * `cwd` as it is checked out.
     */
    branch?: string
    workspace?: string

    /**
     * With a host's `resume` feature: the session of that host this one continues,
     * and with `fork` the entry it continues from. A resumed session runs where it
     * ran, so it takes no branch or workspace.
     */
    resumeSession?: string
    forkEntry?: string

    /** With a host's `title` feature: the session's name (belai-new-session.ts TITLE_PATTERN). */
    title?: string

    /** With a host's `attachments` feature: files already uploaded (uploadSessionFile), named by hash. */
    attachments?: AttachmentRef[]

    /** With a host's `harness` feature: the agent to run in place of Belai, its own mode, and how it gets a key. `model` is then the agent's model id. */
    harness?: string
    harnessMode?: string
    harnessKeys?: 'own_login' | 'handoff'

    /** Where the start came from (src/shared/session-trigger.ts); the server keeps it on the dispatch. */
    trigger?: ClientTrigger
}

/** One line of the host's session JSONL (Belai session.Entry) plus its index. */
/** One row of a session's "why it did this" timeline. */
export interface BelaiTimelineEvent {
    at: number
    kind: 'start' | 'turn' | 'decision' | 'ask' | 'answer' | 'card'
    text: string
}

export interface BelaiEntry {
    seq: number
    id: string
    parentId?: string
    type: string
    role?: string
    content?: string
    timestamp: number
    meta?: Record<string, unknown>
    subagent_id?: string
}

export type BelaiPromptStatus =
    | 'pending' | 'delivered' | 'queued' | 'accepted' | 'refused' | 'expired' | 'cancelled'

export interface BelaiPrompt {
    id: string
    sessionId: string
    content?: string
    status: BelaiPromptStatus
    reason: string | null
    entryId: string | null
    createdAt: number
    updatedAt: number
    deliveredAt: number | null
    resolvedAt: number | null
    expiresAt: number
}

export const BELAI_PROMPT_STATUS_LABELS: Record<BelaiPromptStatus, string> = {
    pending: 'Sent, waiting for the host',
    delivered: 'Delivered to the host',
    queued: 'Queued on the host behind the running turn',
    accepted: 'Running on the host',
    refused: 'Refused by the host',
    expired: 'The host did not pick this up',
    cancelled: 'Cancelled',
}

/** The asks a host can be answered on from here. */
/** `relay_review`: the handoff note a relay action drafted, to approve, edit or drop. */
export type BelaiAskKind = 'permission' | 'clarify' | 'mode_choice' | 'plan_review' | 'relay_review'

export type BelaiAnswerStatus =
    | 'pending' | 'delivered' | 'accepted' | 'refused' | 'expired' | 'cancelled'

/**
 * A web answer to a question the host is blocked on. Like a prompt it is a
 * request: the ask closes only when the host writes its ask_answer line.
 */
export interface BelaiAnswer {
    id: string
    sessionId: string
    askId: string
    kind: BelaiAskKind
    payload: Record<string, unknown>
    status: BelaiAnswerStatus
    reason: string | null
    entryId: string | null
    createdAt: number
    updatedAt: number
    deliveredAt: number | null
    resolvedAt: number | null
    expiresAt: number
}

export const BELAI_ANSWER_STATUS_LABELS: Record<BelaiAnswerStatus, string> = {
    pending: 'Sent, waiting for the host',
    delivered: 'Delivered to the host',
    accepted: 'Applied on the host',
    refused: 'Refused by the host',
    expired: 'The host did not pick this up',
    cancelled: 'Cancelled',
}

export type BelaiStreamEvent =
    | { type: 'session'; session: BelaiSession }
    | { type: 'entry'; entry: BelaiEntry }
    | { type: 'prompt'; prompt: BelaiPrompt }
    | { type: 'answer'; answer: BelaiAnswer }
    | { type: 'command'; command: BelaiCommand }
    | { type: 'ping' }
    | { type: 'reconnect' }
    | { type: 'deleted' }

export type BelaiStreamState = 'connecting' | 'streaming' | 'polling' | 'closed'

export interface BelaiStreamOptions {

    /** The highest seq the page holds; read on every (re)connect. */
    after: () => number

    /** Prompt updates newer than this (ms) are replayed on (re)connect. */
    promptsSince: () => number

    /** Answer updates newer than this (ms) are replayed on (re)connect. */
    answersSince?: () => number

    /** Control updates newer than this (ms) are replayed on (re)connect. */
    commandsSince?: () => number
    onEvent: (evt: BelaiStreamEvent) => void
    onState?: (state: BelaiStreamState) => void
}

/**
 * One call to the Belai API with the signed-in user's credential. A 401 signs
 * the user out. Shared by every Belai composable (sessions, the audit log) so
 * they handle auth and errors the same way. `base` is the API prefix; the shared
 * sessions manager passes its own (`/api/site/v1/session-shares`).
 */
export const belaiCall = async <T>(
    auth: ReturnType<typeof useVdbAuthStore>,
    path: string,
    init?: RequestInit,
    base: string = API_BASE,
): Promise<FetchResult<T>> => {
    try {
        const resp = await fetch(`${base}${path}`, {
            ...init,
            headers: { 'Content-Type': 'application/json', ...auth.authHeaders(), ...(init?.headers ?? {}) },
        })

        if (resp.status === 401) {
            auth.logout()

            return { error: 'Session expired' }
        }
        let body: unknown = null
        if ((resp.headers.get('content-type') ?? '').includes('json')) {
            try { body = await resp.json() } catch { body = null }
        }
        if (!resp.ok) {
            const rec = (body && typeof body === 'object') ? body as Record<string, unknown> : {}

            return {
                error: rec.error ? String(rec.error) : `HTTP ${resp.status}`,
                notFound: resp.status === 404,
                ...(typeof rec.detail === 'string' && rec.detail ? { detail: rec.detail } : {}),
            }
        }

        return { data: body as T }
    } catch (e) {
        return { error: e instanceof Error ? e.message : 'Network error' }
    }
}

export function useBelaiSessions() {
    const auth = useVdbAuthStore()

    const call = <T>(path: string, init?: RequestInit): Promise<FetchResult<T>> => belaiCall<T>(auth, path, init)

    /**
     * Sessions run in a temporary directory (/tmp, /private/tmp, /var/tmp)
     * are left out by the server unless includeTmp is set; tmpHidden says how
     * many matched and were hidden. trigger with note keeps the sessions a page
     * started with that trigger source and a note starting with note (the
     * container migration plan lists its own sessions this way).
     */
    const list = (
        state: 'live' | 'history',
        opts: { q?: string; before?: number; limit?: number; includeTmp?: boolean; trigger?: string; note?: string } = {},
    ) => {
        const qs = new URLSearchParams({ state })
        if (opts.q) qs.set('q', opts.q)
        if (opts.trigger) {
            qs.set('trigger', opts.trigger)
            if (opts.note) qs.set('note', opts.note)
        }
        if (opts.before) qs.set('before', String(opts.before))
        if (opts.limit) qs.set('limit', String(opts.limit))
        if (opts.includeTmp) qs.set('tmp', '1')

        return call<{ sessions: BelaiSession[]; nextBefore: number; tmpHidden: number }>(`/sessions?${qs}`)
    }

    /** The session, the sessions that continue it after a compaction, where it was teleported from and the teleports it started. */
    const get = (id: string) =>
        call<{ session: BelaiSession; childSessionIds: string[]; teleportedFrom?: BelaiTeleportOrigin | null; teleports?: BelaiTeleport[] }>(`/sessions/${encodeURIComponent(id)}`)

    const entries = (id: string, after = -1, limit = 500) =>
        call<{ entries: BelaiEntry[] }>(`/sessions/${encodeURIComponent(id)}/entries?after=${after}&limit=${limit}`)

    /**
     * Why the session did what it did, oldest first: how it started, each
     * turn, the decisions the host showed, its questions and the cards it
     * moved. Harness facts only; the API reads no message text.
     */
    const timeline = (id: string) =>
        call<{ events: BelaiTimelineEvent[] }>(`/sessions/${encodeURIComponent(id)}/timeline`)

    /** Send a prompt. `attachments` names files already uploaded (uploadSessionFile), for a host with the `attachments` feature. */
    const sendPrompt = (id: string, content: string, attachments: AttachmentRef[] = []) =>
        call<{ prompt: BelaiPrompt }>(`/sessions/${encodeURIComponent(id)}/prompts`, {
            method: 'POST',
            body: JSON.stringify(attachments.length ? { content, attachments } : { content }),
        })

    /**
     * Upload one file a prompt or a start will name, by its SHA-256. The API
     * stores it under the tenant and refuses bytes that do not hash to `sha256`
     * or are not what `mediaType` says.
     */
    const uploadSessionFile = (file: { sha256: string; mediaType: string; bytes: Uint8Array }) =>
        call<{ file: { sha256: string; mediaType: string; size: number } }>(`/session-files/${encodeURIComponent(file.sha256)}`, {
            method: 'PUT',
            headers: { 'Content-Type': file.mediaType },
            body: file.bytes as unknown as BodyInit,
        })

    const cancelPrompt = (promptId: string) =>
        call<{ ok: boolean }>(`/prompts/${encodeURIComponent(promptId)}`, { method: 'DELETE' })

    const sendAnswer = (id: string, askId: string, kind: BelaiAskKind, payload: Record<string, unknown>) =>
        call<{ answer: BelaiAnswer }>(`/sessions/${encodeURIComponent(id)}/answers`, {
            method: 'POST',
            body: JSON.stringify({ askId, kind, payload }),
        })

    /** The reply links of a session's questions by ask id: the code a chat reply names, the linked issue, and where each was answered. */
    const askLinks = (id: string) =>
        call<{ links: Record<string, ApprovalLink> }>(`/sessions/${encodeURIComponent(id)}/ask-links`)

    const cancelAnswer = (answerId: string) =>
        call<{ ok: boolean }>(`/answers/${encodeURIComponent(answerId)}`, { method: 'DELETE' })

    /**
     * Send a session control: a slash command (`/caveman on`) or a key
     * (`f4`), or a custom slash command by name with its arguments
     * (`{ command: 'review-pr', args: '42' }`, no slash). A request like a
     * prompt: the host parses a control against its own table, expands a named
     * command from its own file and refuses a name it does not hold; the session
     * changes once it acks.
     */
    const sendCommand = (id: string, cmd: { line: string } | { key: string } | { command: string; args: string }) =>
        call<{ command: BelaiCommand }>(`/sessions/${encodeURIComponent(id)}/commands`, {
            method: 'POST',
            body: JSON.stringify(cmd),
        })

    /**
     * Ask the host to run one shell line (`belai rc --web-shell`, a Keleustes sandbox).
     * `attach` is the composer's `!cmd`: its output may go to the model's next
     * turn. The console's remote shell sends it false, and its output never does.
     * The result is a `shell` entry whose `meta.shell_id` is the returned command's id.
     */
    /**
     * Switch a live session's checkout to another branch. With `interrupt`
     * false the host queues it behind a running turn (status `queued`) and
     * applies it once the turn ends; true stops the turn, checks out and sends
     * the interrupted prompt again.
     */
    const checkoutBranch = (id: string, branch: string, interrupt: boolean) =>
        call<{ command: BelaiCommand }>(`/sessions/${encodeURIComponent(id)}/commands`, {
            method: 'POST',
            body: JSON.stringify({ checkout: branch, interrupt }),
        })

    const sendShell = (id: string, shell: { line: string, cwd: string, attach: boolean }) =>
        call<{ command: BelaiCommand }>(`/sessions/${encodeURIComponent(id)}/shell`, {
            method: 'POST',
            body: JSON.stringify(shell),
        })

    const cancelCommand = (commandId: string) =>
        call<{ ok: boolean }>(`/commands/${encodeURIComponent(commandId)}`, { method: 'DELETE' })

    /**
     * Run a session action on a live session that takes controls (a host with
     * the `actions` feature). A request: the host runs its own code for the
     * action and acks; a relay then raises a `relay_review` ask.
     */
    const sendAction = (id: string, action: BelaiSessionAction, actionArg = '') =>
        call<{ command: BelaiCommand }>(`/sessions/${encodeURIComponent(id)}/commands`, {
            method: 'POST',
            body: JSON.stringify(actionArg ? { action, actionArg } : { action }),
        })

    /** Stop the running turn and leave the session waiting for the next prompt (a host with the `signal` feature). */
    const interruptTurn = (id: string) =>
        call<{ command: BelaiCommand }>(`/sessions/${encodeURIComponent(id)}/commands`, {
            method: 'POST',
            body: JSON.stringify({ signal: 'interrupt' }),
        })

    /**
     * Stop one shell line. A line the host has not taken is withdrawn
     * (`withdrawn`); a running one gets a stop request (`command`), which a host
     * with the `shell_stop` feature acts on.
     */
    const stopShell = (id: string, commandId: string) =>
        call<{ withdrawn?: boolean; command?: BelaiCommand }>(`/sessions/${encodeURIComponent(id)}/shell/${encodeURIComponent(commandId)}`, { method: 'DELETE' })

    /**
     * Set and clear project preferences of a directory an rc host offers
     * (`belai rc --web-project-settings`). The host checks every key and value
     * and writes its own preference file for the directory, never the repository.
     */
    const setProjectPrefs = (hostId: string, cwd: string, set: Record<string, boolean | string | number>, unset: string[] = []) =>
        call<{ dispatch: BelaiDispatch }>(`/hosts/${encodeURIComponent(hostId)}/dispatches`, {
            method: 'POST',
            body: JSON.stringify({ kind: 'project_prefs', cwd, prefsSet: set, prefsUnset: unset }),
        })

    const deleteSession = (id: string) =>
        call<{ ok: boolean }>(`/sessions/${encodeURIComponent(id)}`, { method: 'DELETE' })

    /** Every host this login has run Belai on, rc-online first. */
    const hosts = () => call<{ hosts: BelaiHost[] }>('/hosts')

    /** Ask an rc host to start a session in one of the directories it offers. */
    const dispatch = (hostId: string, req: BelaiDispatchRequest) =>
        call<{ dispatch: BelaiDispatch }>(`/hosts/${encodeURIComponent(hostId)}/dispatches`, {
            method: 'POST',
            body: JSON.stringify(req),
        })

    /**
     * Ask a host to continue a session of this account there (a host with the
     * `teleport_in` feature). The host runs the teleport itself and answers
     * with the session that continues the original.
     */
    const teleportIn = (hostId: string, req: { sessionId: string; cwd: string; prompt: string; push: boolean }) =>
        call<{ dispatch: BelaiDispatch }>(`/hosts/${encodeURIComponent(hostId)}/dispatches`, {
            method: 'POST',
            body: JSON.stringify({ kind: 'teleport_in', teleportSession: req.sessionId, cwd: req.cwd, prompt: req.prompt, push: req.push }),
        })

    const getDispatch = (id: string) => call<{ dispatch: BelaiDispatch }>(`/dispatches/${encodeURIComponent(id)}`)

    const cancelDispatch = (id: string) =>
        call<{ ok: boolean }>(`/dispatches/${encodeURIComponent(id)}`, { method: 'DELETE' })

    /** Approve or deny a host's request to sign in again or to be approved. Owner or an organisation admin. */
    const decideHostRequest = (id: string, decision: `approve` | `deny`) =>
        call<{ id: string; state: string }>(`/attention/${encodeURIComponent(id)}/decide`, {
            method: 'POST',
            body: JSON.stringify({ decision }),
        })

    /** Ask the rc host that started a live session to stop it. */
    const stopSession = (id: string) =>
        call<{ dispatch: BelaiDispatch }>(`/sessions/${encodeURIComponent(id)}/stop`, { method: 'POST' })

    /**
     * Switch a live session's git sync (rebase onto origin's default branch before
     * turns) on or off. A request: the host applies it on its next contact and
     * the session shows it once the host reports it.
     */
    const setGitSync = (id: string, enabled: boolean) =>
        call<{ ok: boolean; gitSyncWanted: boolean }>(`/sessions/${encodeURIComponent(id)}/git-sync`, {
            method: 'PUT',
            body: JSON.stringify({ enabled }),
        })

    /**
     * Follow a session. SSE first (fetch + getReader), resuming from `after()` on
     * every reconnect so nothing is skipped or doubled. After two failed connects in
     * a row it falls back to polling /entries every 3s, and keeps trying SSE again
     * in the background.
     * Returns a function that stops everything.
     */
    function follow(id: string, opts: BelaiStreamOptions): () => void {
        let closed = false
        let controller: AbortController | null = null
        let failures = 0
        let pollTimer: ReturnType<typeof setTimeout> | null = null

        const setState = (s: BelaiStreamState) => opts.onState?.(s)

        const poll = async () => {
            if (closed) return
            const res = await entries(id, opts.after())
            for (const e of res.data?.entries ?? []) opts.onEvent({ type: 'entry', entry: e })
            const s = await get(id)
            if (s.data) opts.onEvent({ type: 'session', session: s.data.session })
            else if (s.notFound) opts.onEvent({ type: 'deleted' })
            if (!closed) pollTimer = setTimeout(poll, 3000)
        }

        const connect = async () => {
            if (closed) return
            setState(failures >= 2 ? 'polling' : 'connecting')
            controller = new AbortController()
            let gotData = false
            try {
                const qs = new URLSearchParams({ after: String(opts.after()), promptsSince: String(opts.promptsSince()) })
                if (opts.answersSince) qs.set('answersSince', String(opts.answersSince()))
                if (opts.commandsSince) qs.set('commandsSince', String(opts.commandsSince()))

                const resp = await fetch(`${API_BASE}/sessions/${encodeURIComponent(id)}/stream?${qs}`, {
                    headers: { ...auth.authHeaders(), Accept: 'text/event-stream' },
                    signal: controller.signal,
                })

                if (resp.status === 401) {
                    auth.logout()
                    closed = true
                    setState('closed')

                    return
                }
                if (resp.status === 404) {
                    opts.onEvent({ type: 'deleted' })
                    closed = true
                    setState('closed')

                    return
                }
                if (!resp.ok || !resp.body) throw new Error(`HTTP ${resp.status}`)

                const reader = resp.body.getReader()
                const decoder = new TextDecoder()
                let buffer = ''
                for (;;) {
                    const { value, done } = await reader.read()
                    if (done) break
                    if (!gotData) {
                        gotData = true
                        failures = 0
                        if (pollTimer) { clearTimeout(pollTimer); pollTimer = null }
                        setState('streaming')
                    }
                    buffer += decoder.decode(value, { stream: true })
                    let sep: number
                    while ((sep = buffer.indexOf('\n\n')) !== -1) {
                        const frame = buffer.slice(0, sep)

                        buffer = buffer.slice(sep + 2)

                        const line = frame.split('\n').find(l => l.startsWith('data:'))
                        if (!line) continue
                        let evt: BelaiStreamEvent
                        try { evt = JSON.parse(line.slice(5).trim()) } catch { continue }
                        opts.onEvent(evt)
                        if (evt.type === 'deleted') {
                            closed = true
                            setState('closed')
                        }
                    }
                }
            } catch {
                if (closed) return
            }
            if (closed) return

            // A clean 'reconnect' from the server or a dropped stream both
            // resume from the page's own high-water mark.
            if (!gotData) failures++
            if (failures >= 2 && !pollTimer) {
                setState('polling')
                poll()
            }
            const backoff = gotData ? 250 : Math.min(30_000, 1000 * 2 ** Math.min(failures, 5))

            setTimeout(connect, backoff)
        }

        connect()

        return () => {
            closed = true
            controller?.abort()
            if (pollTimer) clearTimeout(pollTimer)
            setState('closed')
        }
    }

    return {
        list, get, entries, timeline, sendPrompt, cancelPrompt, sendAnswer, cancelAnswer, askLinks, deleteSession, follow,
        uploadSessionFile,
        hosts, dispatch, teleportIn, getDispatch, cancelDispatch, stopSession, decideHostRequest, setGitSync,
        sendCommand, checkoutBranch, sendShell, cancelCommand, setProjectPrefs,
        sendAction, interruptTurn, stopShell,
    }
}

/** Seconds/minutes/hours since a ms timestamp, for heartbeat and list cells. */
export function belaiAgo(ms: number | null | undefined, now: number = Date.now()): string {
    if (!ms) return '—'
    const s = Math.max(0, Math.round((now - ms) / 1000))
    if (s < 60) return `${s}s ago`
    if (s < 3600) return `${Math.round(s / 60)}m ago`
    if (s < 86_400) return `${Math.round(s / 3600)}h ago`

    return `${Math.round(s / 86_400)}d ago`
}

/** A session's display title: its name, else its project, else its id. */
export function belaiTitle(s: Pick<BelaiSession, 'name' | 'projectName' | 'id'>): string {
    return s.name || s.projectName || s.id.slice(0, 8)
}

/** A worker session is named `<profile> · K-xxxx title`; this splits the profile off. */
const WORKER_NAME = /^(belai:[^\s·]+) · (.*)$/

/**
 * The agent profile a session ran under: the one the host reported, else the
 * `belai:` prefix of a worker session's name (sessions synced before the host
 * reported it). Empty when there is none.
 */
export function belaiSessionProfile(s: Pick<BelaiSession, 'name' | 'activeProfile'>): string {
    return s.activeProfile || WORKER_NAME.exec(s.name)?.[1] || ''
}

/**
 * The title without the worker's `belai:patcher · ` prefix, for a row that
 * already shows the agent by its persona. Falls back to the whole title.
 */
export function belaiTitleBare(s: Pick<BelaiSession, 'name' | 'projectName' | 'id'>): string {
    const worker = WORKER_NAME.exec(s.name)
    if (worker && worker[2]) return worker[2]

    return belaiTitle(s)
}

/** The terminal stream of an agent session (belai-screen.ts), at the size the view fits; 0 leaves the size to the host. */
export const belaiScreenUrl = (id: string, cols: number, rows: number): string =>
    `${API_BASE}/sessions/${encodeURIComponent(id)}/screen/stream?cols=${cols}&rows=${rows}`
