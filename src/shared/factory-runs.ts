// Runs, steps and sessions as the factory pages read them (docs/factory.md 2.10 and
// 2.11): the shapes, the enums, the words and colours a status gets, and the
// pure helpers behind the run trace (a step's detail rows, which events matter to a
// run, which actions are enabled and what they cost). No network, no DOM.
import { skippedDecisionText } from './decision-activity'
import { describeCron } from './factory-cron'
import { buildTouched, factKindLabel, factValueLabel, factValues, shortPath } from './factory-facts'
import type { FactRow, RunFactsResponse, TouchedBlock } from './factory-facts'
import { formatDurationMs, formatInt } from './factory-format'
import type { FactoryLocation } from './factory-links'
import { factoryRun, factorySession } from './factory-links'
import { hostKindText } from './factory-trigger'
import { vulnLink } from './factory-vuln'
import type { FactoryEvent } from '@/composables/useFactoryEvents'

/**
 * The run statuses the API sends and accepts in `?status=`. A run that stopped the
 * line is `failed` with the reason `stopped_line`; see `runDisplay`.
 */
export const RUN_STATUSES = [`queued`, `running`, `waiting_approval`, `paused`, `held`, `succeeded`, `failed`, `cancelled`] as const
export type RunStatus = typeof RUN_STATUSES[number]

export const STEP_STATUSES = [`pending`, `running`, `waiting`, `succeeded`, `failed`, `skipped`, `cancelled`] as const
export type StepStatus = typeof STEP_STATUSES[number]

export const TRIGGER_KINDS = [`cron`, `webhook`, `finding`, `label`, `kanban`, `manual`] as const

export type Tone = `ok` | `busy` | `wait` | `warn` | `err` | `muted`

/** The words a status gets. Older spellings (`passed`, `done`, `deferred`) still read, so a cached row or an old link is not shown raw. */
export const RUN_STATUS_LABEL: Record<string, string> = {
    queued: `queued`,
    running: `running`,
    waiting_approval: `waiting on approval`,
    held: `held`,
    paused: `paused`,
    succeeded: `passed`,
    passed: `passed`,
    failed: `failed`,
    stopped_line: `stopped the line`,
    cancelled: `cancelled`,
}

export const STEP_STATUS_LABEL: Record<string, string> = {
    pending: `pending`,
    running: `running`,
    waiting: `waiting`,
    succeeded: `done`,
    done: `done`,
    held: `held`,
    deferred: `deferred`,
    failed: `failed`,
    skipped: `skipped`,
    cancelled: `cancelled`,
}

export const runTone = (s: string): Tone => {
    switch (s) {
    case `running`: return `busy`
    case `succeeded`:
    case `passed`: return `ok`
    case `waiting_approval`:
    case `held`:
    case `paused`: return `warn`
    case `queued`: return `wait`
    case `failed`:
    case `stopped_line`: return `err`
    default: return `muted`
    }
}

export const stepTone = (s: string): Tone => {
    switch (s) {
    case `succeeded`:
    case `done`: return `ok`
    case `running`: return `busy`
    case `waiting`:
    case `held`:
    case `deferred`: return `warn`
    case `failed`: return `err`
    default: return `muted`
    }
}

export const runLabel = (s: string): string => RUN_STATUS_LABEL[s] ?? s

export const stepLabel = (s: string): string => STEP_STATUS_LABEL[s] ?? s

/** Where a crew step ran, as "Keleustes Sandbox: dev box" or "self-hosted host: chris-laptop"; "" when the step has no host (or it was removed and the API knows no more than its id). */
export const stepHostText = (step: RunStep): string =>
    hostKindText(step.host ? { kind: step.host.kind ?? step.hostKind, name: step.host.name } : step.hostKind ? { kind: step.hostKind } : undefined)

/** Why a crew step has no machine to run on: the engine's class (`stopped_by_user`, `failed_relaunching`, ...) and the sentence it wrote for a person. */
export interface StepWait {
    reason: string
    message: string
}

const NO_HOST_ERRORS: { re: RegExp; reason: (m: RegExpMatchArray) => string; message: (m: RegExpMatchArray) => string }[] = [
    { re: /^deferred:no_host:([a-z_]+): ([\s\S]+)$/, reason: m => m[1], message: m => m[2] },
    { re: /^no_host_skipped:([a-z_]+): ([\s\S]+)$/, reason: m => m[1], message: m => m[2] },
    { re: /^no_host_timeout: ([\s\S]+)$/, reason: () => `no_host_timeout`, message: m => m[1] },
    { re: /^no_host: ([\s\S]+)$/, reason: () => `no_host`, message: m => m[1] },
]

/**
 * The reason a crew step found no machine, in the engine's words, or null. The engine writes it
 * into the step's error (`deferred:no_host:<class>: <sentence>` while it waits, `no_host_skipped:`
 * when it was skipped, `no_host_timeout:` and `no_host:` when it failed). Any other error, and a
 * wait the engine did not classify (`deferred:no_host` alone), has no sentence to show.
 */
export const stepWait = (step: Pick<RunStep, `error`>): StepWait | null => {
    const e = (step.error ?? ``).trim()

    for (const p of NO_HOST_ERRORS) {
        const m = e.match(p.re)

        if (m) return { reason: p.reason(m), message: p.message(m).trim() }
    }

    return null
}

/** A run that has not finished: it can still change, so the page keeps listening for it. A run waiting on a person is still open. */
export const runIsOpen = (s: string): boolean => [`queued`, `running`, `waiting_approval`, `held`, `paused`].includes(s)

/** A step that is waiting for something, for the "open the step to look at" rule. */
export const stepIsBlocked = (s: string): boolean => [`waiting`, `held`, `deferred`].includes(s)

/** A step that finished well. */
export const stepIsDone = (s: string): boolean => s === `succeeded` || s === `done`

/**
 * The status a row shows. The API has no `stopped_line` status: it sends `failed`
 * and puts the reason on the row (`reason` in a list, `stoppedReason` on a run).
 */
export const runDisplay = (r: { status: string; reason?: string | null; stoppedReason?: string | null }): string =>
    r.status === `failed` && (r.reason === `stopped_line` || r.stoppedReason === `stopped_line`) ? `stopped_line` : r.status

/** The filter choices, as the URL carries them: a status the API accepts, or `stopped_line`, which asks for `failed` and narrows on the reason. */
export const RUN_FILTER_VALUES = [...RUN_STATUSES, `stopped_line`] as const

/** What `?status=` carries for a filter choice. An old link's `passed` is `succeeded`; `stopped_line` is `failed`; anything the API would refuse is dropped. */
export const runStatusParam = (v: string | undefined): string | undefined => {
    const one = (x: string): string | undefined => {
        const s = x.trim()

        if (s === `passed` || s === `done`) return `succeeded`
        if (s === `stopped_line`) return `failed`

        return (RUN_STATUSES as readonly string[]).includes(s) ? s : undefined
    }

    const out = [...new Set((v ?? ``).split(`,`).map(one).filter((x): x is string => !!x))]

    return out.length ? out.join(`,`) : undefined
}

/** Does a row belong to the filter? The API answers `failed`; `stopped_line` keeps only the failures with that reason. */
export const runMatchesFilter = (r: { status: string; reason?: string | null }, v: string | undefined): boolean =>
    v === `stopped_line` ? runDisplay(r) === `stopped_line` : true

export interface WorkflowRef {
    id: string
    slug: string
    name?: string
    version?: number
}

/** What started a run. A schedule also carries its expression and zone, so a page can say it in words. */
export interface RunTrigger {
    kind: string
    label: string
    cron?: string
    tz?: string
}

/** A run's trigger as a person reads it: a schedule in words with its zone ("Fridays at 07:00 (Australia/Melbourne)"), anything else as the API labels it. */
export const triggerText = (t: RunTrigger): string => {
    if (t.kind === `cron` && t.cron && t.tz) return describeCron(t.cron, t.tz)

    return t.label
}

export interface RunRow {
    id: string
    workflow: WorkflowRef
    repo: string
    trigger: RunTrigger
    status: RunStatus
    reason?: string | null
    cardId?: string
    cardKey?: string
    sessions: number

    /** The first sessions of the run's steps (at most 3); absent from an older API. */
    sessionIds?: string[]
    tokens: number
    createdAt?: number

    /** Null while the run is queued. */
    startedAt: number | null
    endedAt: number | null
    durationMs: number
    dryRun?: boolean

    /** The distinct models the run's decisions, ledger and sessions named (Fact index); absent from an older API. */
    models?: string[]
}

export interface RunStats {
    runsToday: number
    liveSessions: number
    sessions7d: number
    tokens7d: number
    medianLengthMs: number
    endedToday: number
}

export interface StepDetails { [key: string]: DetailValue }

export type DetailValue = string | number | boolean | null | DetailValue[] | { [key: string]: DetailValue }

export interface RunStep {
    id: string
    nodeId: string
    type: string
    title: string
    who?: string
    status: StepStatus
    attempt: number
    startedAt?: number
    endedAt?: number
    tokens: number
    durationMs?: number
    decisionId?: string
    sessionIds?: string[]

    /** Why the step stopped or waits, as the engine wrote it. A step that waits for a machine says `deferred:no_host:<class>: <sentence>` ({@link stepWait}). */
    error?: string

    /** The host a crew step was dispatched to: its id, whether it is a Keleustes Sandbox or a self-hosted machine, and its name (the sandbox's label or the hostname). Kind and name are absent when the host has since been removed. */
    host?: { id: string; kind?: string; name?: string }
    hostKind?: string
    details: StepDetails
    githubCalls?: { used: number }
}

export interface EvidenceRow {
    kind: string
    label: string

    /** Absent on step output rows; the page shows an empty value. */
    value?: string
    state: `verified` | `ok` | `signed` | `pending` | `failed` | `n/a`

    /** The S3 pointer. The API names it `ref`; `normalizeRunDetail` copies it here. */
    artifact?: string
    ref?: string
}

export interface RunPr {
    number: number
    url: string
    draft: boolean
    checks: { passed: number; total: number; state: string }
}

export interface ActionState {
    allowed: boolean
    githubCalls: { min: number; max: number }
}

/** The delivery that started a run (docs/factory.md 12.2): facts only, never a title, body or comment. */
export interface RunEvent {
    event: string
    action?: string
    repo: string
    number?: number
    subject?: string
    headSha?: string
    branch?: string
    baseBranch?: string
    ref?: string
    author?: string
    authorType?: string
    url?: string
    origin: string

    /** True for a pull request from a fork: its content is untrusted input and a person approved it before a crew ran. */
    untrusted: boolean
    draft?: boolean
    labels?: string[]
    conclusion?: string

    /** A pull request review's state (approved, changes_requested, dismissed, commented) and the commit it was made on. */
    reviewState?: string
    reviewedSha?: string
    delivery?: string
}

/** "pull_request.synchronize #7 on feat/login (abc1234) by alice": one line for the run header. */
export const runEventText = (e: RunEvent): string => {
    const parts = [e.event + (e.number ? ` #${e.number}` : ``)]

    if (e.reviewState) parts.push(e.reviewState.replace(/_/g, ` `))
    if (e.branch) parts.push(`on ${e.branch}`)
    if (e.headSha) parts.push(`(${e.headSha.slice(0, 7)})`)
    if (e.author) parts.push(`by ${e.author}`)

    return parts.join(` `)
}

export interface RunDetail {
    source?: string
    asOf?: number
    sources?: Record<string, { source: string; asOf: number; live?: boolean }>
    run: {
        id: string
        status: RunStatus
        workflow: WorkflowRef
        repo: string
        trigger: RunTrigger
        commit?: string

        /** What started the run, from the webhook's delivery: facts only, a fork marked untrusted. Null when no webhook started it. */
        event?: RunEvent | null
        cardId?: string
        cardKey?: string
        createdAt?: number

        /** Null while the run is queued. */
        startedAt: number | null
        endedAt: number | null
        dryRun?: boolean
        stoppedReason?: string | null
        reason?: string | null
    }
    totals: { tokens: number; budgetPct: number; estCostUsd: number; decisions: { made: number; planned: number }; handoffs: number; elapsedMs: number }
    steps: RunStep[]
    evidence: EvidenceRow[]
    pr: RunPr | null

    /** The API does not send these yet; `normalizeRunDetail` fills empty ones. */
    network: {
        allow: { host: string; requests: number }[]
        deny: { host: string; requests: number }[]
        vaultGrants: { name: string; from: string }[]
    }
    storage: { s3Prefix: string; folders: string[]; rows: string[]; retentionDays: number }
    actions: Record<`cancel` | `pause` | `resume` | `retry` | `recheckPr`, ActionState>
}

export interface ArtifactRow {
    key: string
    size: number
    contentType: string
    writtenAt: number
}

export interface SessionRow {
    id: string
    shortId: string
    name: string
    sessionSource: `worker` | `cloud` | `sandbox` | `tui` | `acp`

    /** What started it, as the start request said (src/shared/session-trigger.ts); absent from an older API and for a session from a terminal. */
    trigger?: unknown
    state: `live` | `ended`
    crew: string | null
    agent?: string
    replica?: number
    host?: { id: string; name: string }
    dir?: string
    cardId?: string
    cardKey?: string
    runId?: string
    mode?: string
    model?: string
    startedAt: number
    lastHeartbeatAt?: number
    endedAt: number | null
    tokens: number

    /** Kind to the newest few values (Fact index): provider, effort, profile, os, belai.version, branch, pr, commit, repo, vuln. */
    facts?: Record<string, string[]>
}

/** How an approval can be answered away from this page, and where it was. */
export interface ApprovalLink {
    code: string
    issueUrl?: string | null
    answeredAt?: number | null
    answeredBy?: string | null
    answeredVia?: string | null
}

export interface ApprovalRow {
    id: string
    state: `pending` | `approved` | `rejected` | `expired` | `cancelled`

    /** plan, merge, escalation, suppression or budget (older: plan_approval, merge_readiness, human). See `approvalKindLabel`. */
    kind: string
    runId: string

    /** Absent on an approval that belongs to the run, not to a step. */
    stepId?: string
    nodeId?: string
    title: string
    repo?: string
    approvers: { kind: string; ref?: string }[]
    requestedAt: number
    slaAt?: number
    context?: { decisionId?: string; confidence?: number; threshold?: number; pr?: number; artifacts?: string[] }
    revision: number
    decidedBy: string | null
    decidedAt: number | null
    decision: string | null
    note: string | null

    /** The reply code and linked issue of the approval's notice, when one was sent. */
    link?: ApprovalLink | null
}

// ── adapters ────────────────────────────────────────────────────────────────

const APPROVAL_KIND_LABEL: Record<string, string> = {
    plan: `plan approval`,
    merge: `merge readiness`,
    escalation: `escalation`,
    suppression: `suppression`,
    budget: `budget`,
    plan_approval: `plan approval`,
    merge_readiness: `merge readiness`,
    human: `human review`,
}

/** The words for an approval kind; a kind this file does not know reads with its underscores as spaces. */
export const approvalKindLabel = (kind: string | undefined): string => (kind ? APPROVAL_KIND_LABEL[kind] ?? kind.replace(/_/g, ` `) : `approval`)

const ANSWERED_VIA: Record<string, string> = {
    issue: `an issue comment`,
    slack: `Slack`,
    discord: `Discord`,
    teams: `Microsoft Teams`,
    google_chat: `Google Chat`,
}

/**
 * One line about an approval's reply link, or '' when there is nothing to say.
 * Pending: the code a chat reply or an issue comment names. Answered away from
 * this page: where. The issue URL is another system's text, so it is words, never an href.
 */
export const approvalLinkLine = (a: Pick<ApprovalRow, 'state' | 'link'>): string => replyLinkLine(a.link, a.state === `pending`)

/** The same line for any question that has a reply link: a run's approval or a session's ask. */
export const replyLinkLine = (link: ApprovalLink | null | undefined, pending: boolean): string => {
    if (!link?.code) return ``
    if (pending) {
        const issue = link.issueUrl?.startsWith(`https://`) ? `, or comment on ${link.issueUrl}` : ``

        return `Reply with ${link.code} from chat${issue}`
    }

    const via = link.answeredVia && Object.hasOwn(ANSWERED_VIA, link.answeredVia) ? ANSWERED_VIA[link.answeredVia] : undefined

    return via ? `Answered from ${via}` : ``
}

/** The approvals that belong to a step, by step id, and the ones that belong to the run as a whole. */
export const groupApprovals = (items: ApprovalRow[] | undefined): { byStep: Record<string, ApprovalRow[]>; runLevel: ApprovalRow[] } => {
    const byStep: Record<string, ApprovalRow[]> = {}
    const runLevel: ApprovalRow[] = []

    for (const a of items ?? []) {
        if (a.stepId) (byStep[a.stepId] ??= []).push(a)
        else runLevel.push(a)
    }

    return { byStep, runLevel }
}

/**
 * A run as the pages draw it. The API does not track a run's network use and sends
 * `storage` without folders or rows, evidence rows without a `value` and the S3
 * pointer as `ref`, and `startedAt` as null while the run is queued. Fill each so a
 * panel renders an empty state rather than throwing. Idempotent, and tolerant of a
 * body that lacks whole blocks.
 */
export const normalizeRunDetail = (d: RunDetail | null | undefined): RunDetail | null => {
    if (!d) return null

    const run = (d.run ?? {}) as RunDetail[`run`]
    const net = (d.network ?? {}) as Partial<RunDetail[`network`]>
    const store = (d.storage ?? {}) as Partial<RunDetail[`storage`]>

    return {
        ...d,
        run: { ...run, startedAt: run.startedAt ?? run.createdAt ?? null },
        steps: Array.isArray(d.steps) ? d.steps : [],
        evidence: (Array.isArray(d.evidence) ? d.evidence : []).map(e => ({ ...e, value: e.value ?? ``, artifact: e.artifact ?? e.ref })),
        network: {
            allow: Array.isArray(net.allow) ? net.allow : [],
            deny: Array.isArray(net.deny) ? net.deny : [],
            vaultGrants: Array.isArray(net.vaultGrants) ? net.vaultGrants : [],
        },
        storage: {
            s3Prefix: store.s3Prefix ?? ``,
            folders: Array.isArray(store.folders) ? store.folders : [],
            rows: Array.isArray(store.rows) ? store.rows : [],
            retentionDays: store.retentionDays ?? 0,
        },
    }
}

// ── events ──────────────────────────────────────────────────────────────────

/** Kinds that change what a run page shows. A host heartbeat or a card move elsewhere does not. */
const RUN_EVENT_KINDS = new Set([`run`, `decision`, `handoff`, `gate`, `egress`, `pkg-fw`, `ai-fw`, `evidence`, `tea`, `scan`, `approval`, `session`, `budget`, `github`, `worker`])

/** Does the event mean this run's detail should be read again? The stream is already filtered to the run; this drops the noise. */
export const eventTouchesRun = (evt: Pick<FactoryEvent, `kind` | `run`>, runId: string): boolean =>
    evt.run === runId && RUN_EVENT_KINDS.has(evt.kind)

// ── actions and their prices ────────────────────────────────────────────────

/** "0 to 1 GitHub calls" is a priced action; a max of 0 is an ordinary button. */
export const actionIsPriced = (a: ActionState | undefined): boolean => !!a && a.githubCalls.max > 0

/** The first step that failed, which retry starts from when none is chosen. */
export const firstFailedStep = (steps: RunStep[]): RunStep | undefined => steps.find(s => s.status === `failed`)

export const retryableSteps = (steps: RunStep[]): RunStep[] => steps.filter(s => s.status !== `pending` && s.status !== `skipped`)

/** A session a run's step ran, with the step that ran it. */
export interface RunSessionRef {
    id: string
    stepId: string
    stepTitle: string
    attempt: number
}

/**
 * The distinct sessions of a run in step order, each with the step that ran it, so the run page can open
 * every transcript from one place. A session two steps name is listed once, under the first.
 */
export const runSessions = (steps: RunStep[]): RunSessionRef[] => {
    const seen = new Set<string>()
    const out: RunSessionRef[] = []

    for (const s of steps) {
        for (const id of s.sessionIds ?? []) {
            if (!id || seen.has(id)) continue
            seen.add(id)
            out.push({ id, stepId: s.id, stepTitle: s.title, attempt: s.attempt })
        }
    }

    return out
}

// ── step detail rows ────────────────────────────────────────────────────────

export interface DetailRow {
    key: string
    value: string

    /** The value is an object key in S3: shown whole, in mono, and offered to copy. */
    s3?: boolean

    /** The value is long text (a rationale), shown as a paragraph. */
    prose?: boolean
}

const text = (v: DetailValue | undefined): string => {
    if (v === undefined || v === null) return ``
    if (typeof v === `string`) return v
    if (typeof v === `number` || typeof v === `boolean`) return String(v)
    if (Array.isArray(v)) return v.map(text).join(`, `)

    return Object.entries(v).map(([k, x]) => `${k} ${text(x)}`).join(`, `)
}

const num = (v: DetailValue | undefined): number | undefined => (typeof v === `number` ? v : undefined)

const LABEL: Record<string, string> = {
    runId: `run id`,
    workflowVersion: `workflow`,
    workflowSha: `sha`,
    written: `written`,
    packageFirewall: `package firewall`,
    sbomFormat: `sbom format`,
    inputSha256: `input sha256`,
    thresholdAdapter: `threshold model`,
    aiFirewall: `ai firewall`,
    cardKey: `kanban card`,
    decisionId: `decision`,
}

const label = (k: string): string => LABEL[k] ?? k.replace(/([A-Z])/g, ` $1`).toLowerCase()

const findingsText = (v: DetailValue | undefined): string => {
    if (typeof v !== `object` || v === null || Array.isArray(v)) return text(v)

    const sev = Object.entries(v).filter(([k]) => k !== `total`).map(([k, n]) => `${text(n)} ${k}`)

    return `${text(v.total)}${sev.length ? ` (${sev.join(`, `)})` : ``}`
}

const firewallText = (v: DetailValue | undefined): string => {
    if (typeof v !== `object` || v === null || Array.isArray(v)) return text(v)

    const items = Array.isArray(v.items) ? v.items.map(text).join(`, `) : ``
    const blocked = num(v.blocked) ?? 0

    return blocked ? `${blocked} install${blocked === 1 ? `` : `s`} blocked: ${items}` : `nothing blocked`
}

/**
 * The rows a step shows when it is opened. A decision's row carries its question,
 * the hash of what the model was given (never the prompt), the outcome, the
 * confidence against the threshold and what was done, and the rationale when the
 * retention setting kept it. A key this file does not know is still shown, as a
 * key and its value, because `details` may gain keys (the contract says so).
 */
export const stepRows = (step: RunStep): DetailRow[] => {
    const d = { ...step.details }
    const rows: DetailRow[] = []

    const take = (k: string, shown?: string, extra: Partial<DetailRow> = {}): void => {
        if (!(k in d)) return

        const value = shown ?? text(d[k])

        delete d[k]
        if (value !== ``) rows.push({ key: label(k), value, ...extra })
    }

    if (step.type === `decision`) {
        take(`question`)
        take(`inputSha256`)
        // A decision whose platform model was switched off was skipped, not an error (src/shared/factory-cockpit.ts).
        take(`outcome`, text(d.outcome) === `skipped` ? skippedDecisionText(text(d.reason)) : undefined)
        if (text(d.outcome) === `skipped`) delete d.reason

        const conf = num(d.confidence)
        const thr = num(d.threshold)
        const action = text(d.action)

        if (conf !== undefined) {
            delete d.confidence
            delete d.threshold
            delete d.action
            rows.push({ key: `confidence`, value: `${conf.toFixed(2)}${thr !== undefined ? ` (min ${thr.toFixed(2)})` : ``}${action ? ` → ${action}` : ``}` })
        }
        take(`thresholdAdapter`, factValueLabel(`adapter`, text(d.thresholdAdapter)))
        take(`adapter`, factValueLabel(`adapter`, text(d.adapter)))
        take(`rationale`, undefined, { prose: true })
        take(`aiFirewall`)
    } else if (step.type === `scan`) {
        take(`findings`, findingsText(d.findings))
        take(`packageFirewall`, firewallText(d.packageFirewall))

        const sbom = text(d.sbom)
        const fmt = text(d.sbomFormat)

        if (`sbom` in d) {
            delete d.sbom
            delete d.sbomFormat
            rows.push({ key: `sbom`, value: `${sbom}${fmt ? ` · ${fmt}` : ``}` })
        }
    } else if (step.type === `trigger`) {
        take(`runId`)

        const v = text(d.workflowVersion)
        const sha = text(d.workflowSha)

        if (`workflowVersion` in d) {
            delete d.workflowVersion
            delete d.workflowSha
            rows.push({ key: `workflow`, value: `v${v}${sha ? ` (sha ${sha})` : ``}` })
        }
    } else if (step.type === `crew`) {
        const card = text(d.cardKey)
        const host = stepHostText(step)

        if (host) rows.push({ key: `runs on`, value: host })

        const wait = stepWait(step)

        if (wait) rows.push({ key: `no machine`, value: wait.message, prose: true })
        const list = text(d.list)

        if (card) {
            delete d.cardKey
            delete d.list
            rows.push({ key: `kanban card`, value: `${card}${list ? ` → ${list}` : ``}` })
        }
    }

    for (const [k, v] of Object.entries(d)) {
        const value = text(v)

        if (value !== ``) rows.push({ key: label(k), value, ...(/^s3:\/\//.test(value) ? { s3: true } : {}) })
    }

    return rows.map(r => (/^s3:\/\//.test(r.value) || /(^|[ ,])s3:\/\//.test(r.value) ? { ...r, s3: true } : r))
}

/** Every S3 location a step names, for the "written to" list. */
export const stepS3Keys = (step: RunStep): string[] => stepRows(step).filter(r => r.s3).map(r => r.value)

/** "1,184 tokens · 0.6s", "no tokens · 38s", "lease 30m" is a detail, not a cost. */
export const stepCost = (step: RunStep): string => {
    const parts = [step.tokens ? `${formatInt(step.tokens)} tokens` : `no tokens`]
    const dur = formatDurationMs(step.durationMs)

    if (dur) parts.push(dur)
    if (step.status === `running`) parts.push(`running`)

    return parts.join(` · `)
}

export const evidenceTone = (state: string): Tone => {
    switch (state) {
    case `verified`:
    case `signed`: return `ok`
    case `failed`: return `err`
    case `pending`: return `wait`
    case `n/a`: return `muted`
    default: return `muted`
    }
}

/** What a SARIF document says in one line: its result count by level. Null when it is not SARIF. */
export const sarifSummary = (doc: DetailValue): string | null => {
    if (typeof doc !== `object` || doc === null || Array.isArray(doc) || !Array.isArray(doc.runs)) return null

    let total = 0
    const levels: Record<string, number> = {}

    for (const run of doc.runs) {
        if (typeof run !== `object` || run === null || Array.isArray(run) || !Array.isArray(run.results)) continue
        for (const r of run.results) {
            total++

            const level = typeof r === `object` && r !== null && !Array.isArray(r) && typeof r.level === `string` ? r.level : `warning`

            levels[level] = (levels[level] ?? 0) + 1
        }
    }

    const by = Object.entries(levels).map(([k, n]) => `${n} ${k}`).join(`, `)

    return `${total} ${total === 1 ? `result` : `results`}${by ? ` (${by})` : ``}`
}

export const isSarifArtifact = (a: Pick<ArtifactRow, `key` | `contentType`>): boolean => a.contentType.includes(`sarif`) || /\.sarif(\.json)?$/.test(a.key)

export const formatBytes = (n: number): string => (n < 1024 ? `${n} B` : n < 1024 * 1024 ? `${(n / 1024).toFixed(1)} KB` : `${(n / 1024 / 1024).toFixed(1)} MB`)

/**
 * Wrap a read so that a burst of events makes one read, and an event that lands
 * during a read makes exactly one more. This is how a page follows the event stream
 * without a timer: nothing is scheduled, and nothing overlaps.
 */
export const coalesce = (read: () => Promise<void>): (() => Promise<void>) => {
    let running = false
    let again = false

    return async (): Promise<void> => {
        if (running) {
            again = true

            return
        }
        running = true
        try {
            do {
                again = false
                await read()
            } while (again)
        } finally {
            running = false
        }
    }
}

// ── the Model column ────────────────────────────────────────────────────────

export interface ModelCell {
    /** The first model and, for more, "+N"; a dash when none was recorded. */
    text: string

    /** Every model, for the tooltip. */
    title: string
}

export const runModelCell = (models: readonly string[] | undefined): ModelCell => {
    const list = [...new Set((models ?? []).filter(Boolean).map(m => factValueLabel(`model`, m)))]

    if (!list.length) return { text: `–`, title: `No model recorded` }

    return { text: list.length > 1 ? `${list[0]} +${list.length - 1}` : list[0], title: list.join(`, `) }
}

// ── the Sessions column ─────────────────────────────────────────────────────

export interface RunSessionsCell {
    /** The run's first session, opened directly; null when the API names none. */
    first: FactoryLocation | null

    /** Sessions beyond the first, listed on the run page. */
    more: number

    /** The run page's sessions list. */
    list: FactoryLocation
}

/** One session opens itself; more show the first and "+N" to the run's sessions list. An older API (no ids) links the count to the list. */
export const runSessionsCell = (r: Pick<RunRow, `id` | `sessions` | `sessionIds`>): RunSessionsCell => {
    const ids = (r.sessionIds ?? []).filter(Boolean)
    const total = Math.max(r.sessions, ids.length)

    return {
        first: ids.length ? factorySession({ id: ids[0] }) : null,
        more: ids.length ? total - 1 : 0,
        list: { ...factoryRun(r.id), hash: `#fr-sessions` },
    }
}

// ── what a run contacted and touched (Fact index) ───────────────────────────

/** The kinds the trace reads: all are in the catalogue's `run` surface. */
export const RUN_TRACE_FACT_KINDS = [`domain`, `ip`, `repo`, `vuln`, `pr`, `commit`, `file.write`, `model`, `tool`]

/** Domains and addresses seen in the steps' session transcripts. Not the firewall's allow or deny list. */
export const CONTACTED_KINDS = [`domain`, `ip`]

export const TOUCHED_TRACE_KINDS = [`repo`, `vuln`, `pr`, `commit`, `file.write`]

export interface FactItem {
    value: string
    label: string

    /** A vulnerability's page; null for everything else. */
    to: FactoryLocation | null

    /** The same page at the runs that handled it: "Show all runs". */
    runsTo: FactoryLocation | null
}

export interface FactBlock {
    kind: string
    label: string
    items: FactItem[]
    more: number
}

export interface RunFactsView {
    contacted: FactBlock[]
    touched: FactBlock[]

    /** "Models clef-flash, m2 · Tools Bash, Edit +3", or empty. */
    summary: string

    /** The API cut the answer short. */
    truncated: boolean
    empty: boolean
}

/** One row per (kind, value), keeping the earliest first and the latest last sighting. */
export const dedupeFacts = (rows: readonly FactRow[]): FactRow[] => {
    const by = new Map<string, FactRow>()

    for (const r of rows) {
        const k = `${r.kind}\u0000${r.value}`
        const cur = by.get(k)

        by.set(k, cur ? { ...cur, firstAt: Math.min(cur.firstAt, r.firstAt), lastAt: Math.max(cur.lastAt, r.lastAt) } : { ...r })
    }

    return [...by.values()]
}

const COMMIT_SHORT = 12

const factItem = (kind: string, r: FactRow): FactItem => ({
    value: r.value,
    label: kind === `file.write` ? shortPath(r.value) : kind === `commit` ? r.value.slice(0, COMMIT_SHORT) : factValueLabel(kind, r.value),
    to: kind === `vuln` ? vulnLink(r.value) : null,
    runsTo: kind === `vuln` ? vulnLink(r.value, `runs`) : null,
})

const toBlocks = (blocks: TouchedBlock[]): FactBlock[] =>
    blocks.map(b => ({ kind: b.kind, label: b.label, items: b.values.map(v => factItem(b.kind, v)), more: b.more }))

const SUMMARY_MAX = 3

const listWithMore = (values: string[]): string => `${values.slice(0, SUMMARY_MAX).join(`, `)}${values.length > SUMMARY_MAX ? ` +${values.length - SUMMARY_MAX}` : ``}`

/**
 * The run trace's facts: Contacted (domains and IPs the steps' sessions named, taken
 * from session facts only), Touched (repositories, vulnerabilities, pull requests,
 * commits and files written, by the run and its sessions), and a line naming the
 * models and tools. A count here is of values, never of calls.
 */
export const runFactsView = (resp: RunFactsResponse | null | undefined, per = 8): RunFactsView => {
    const sessionFacts = (resp?.sessions ?? []).flatMap(s => s.facts ?? [])
    const all = dedupeFacts([...(resp?.facts ?? []), ...sessionFacts])
    const contacted = toBlocks(buildTouched(dedupeFacts(sessionFacts), CONTACTED_KINDS, per))
    const touched = toBlocks(buildTouched(all, TOUCHED_TRACE_KINDS, per))
    const models = factValues(all, `model`)
    const tools = factValues(all, `tool`)
    const parts: string[] = []

    if (models.length) parts.push(`${factKindLabel(`model`)}${models.length > 1 ? `s` : ``} ${listWithMore(models)}`)
    if (tools.length) parts.push(`${factKindLabel(`tool`)}${tools.length > 1 ? `s` : ``} ${listWithMore(tools)}`)

    return { contacted, touched, summary: parts.join(` · `), truncated: resp?.truncated === true, empty: !contacted.length && !touched.length && !parts.length }
}
