// The workflow document and the enums the server validates it with
// (vdb-site docs/factory.md section 2.6 and the enum table in 1.7).
//
// The builder edits a plain JSON graph. The enums below are copied from the
// contract, not invented, so a select can only offer a value the server accepts;
// factory-workflow-validate.ts checks a document against them before a save.

import { webhookEventNames } from './factory-trigger'

export const NODE_TYPES = [`trigger`, `scan`, `decision`, `crew`, `gate`, `human`, `output`, `state`] as const
export type NodeType = typeof NODE_TYPES[number]

export const TRIGGER_KINDS = [`cron`, `webhook`, `finding`, `label`, `kanban`, `manual`, `firewall`] as const
export type TriggerKind = typeof TRIGGER_KINDS[number]

export const RUNS_ON = [`engine`, `aws`, `cloudflare`, `host`] as const
export type RunsOn = typeof RUNS_ON[number]

export const OVERLAP_POLICIES = [`skip_if_running`, `queue`, `cancel_previous`] as const

/** Every `event` a webhook trigger may name: a base event (any action) or an exact `base.action` pair (docs/factory.md 12.1). The list is built in factory-trigger.ts. */
export const WEBHOOK_EVENTS: readonly string[] = webhookEventNames()

export const WEBHOOK_REFS = [`default`, `tags`] as const
export const FINDING_SEVERITIES = [`critical`, `high`, `medium`, `low`] as const

/** The sources the server accepts. `posture_mirror` and `s3_raw` are the older names; the server rewrites them to `posture` and `s3` on save, so a graph read from an old draft is normalized with `SCAN_SOURCE_ALIAS`. */
export const SCAN_SOURCES = [`posture`, `s3`, `webhook`, `api`, `fresh_clone`, `cli`] as const
export const SCAN_SOURCE_ALIAS: Record<string, string> = { posture_mirror: `posture`, s3_raw: `s3` }

/**
 * The Vulnesis CLI jobs a `cli` scan or a crew's `cliJob` may name (vdb-site factory_cli_result.go, Belai internal/clijobs). A read-only job
 * runs on belai:cli-runner; a job that changes the checkout runs on belai:cli-runner-write and only at draft_pr autonomy or above.
 */
export const CLI_READ_JOBS = [
    `scan`,
`sca`,
`sast`,
`secrets`,
`iac`,
`containers`,
`image`,
`cbom`,
`aibom`,
`license`,
`malscan`,
`sbom`,
`bom-diff`,
`bom-validate`,
`bom-skew`,
`triage`,
    `defend`,
`jail`,
`jail-explain`,
`gha-audit`,
`config-plan`,
`ai-firewall-status`,
`attest-verify`,
`api-discover`,
`surface-liveness`,
`analyze`,
`report`,
`scout`,
] as const
export const CLI_WRITE_JOBS = [
    `fix`,
`vex-apply`,
`ignore-sync`,
`bom-merge`,
`bom-enrich`,
`gha-init`,
`gha-setup`,
`gha-code-scanning`,
`gha-dep-graph`,
`gha-advisories`,
`config-apply`,
`ai-firewall-apply`,
    `api-upload`,
`tea-release`,
] as const
export const CLI_JOBS = [...CLI_READ_JOBS, ...CLI_WRITE_JOBS] as const
export type CliJob = typeof CLI_JOBS[number]

/** The card label a job rides on. The board cuts a label at 32 characters. */
export const CLI_LABEL_PREFIX = `cli-job:`
export const CLI_LABEL_MAX = 32
export const CLI_RUNNER = `belai:cli-runner`
export const CLI_RUNNER_WRITE = `belai:cli-runner-write`

export const isCliJob = (v: string): v is CliJob => (CLI_JOBS as readonly string[]).includes(v)
export const cliJobMutates = (v: string): boolean => (CLI_WRITE_JOBS as readonly string[]).includes(v)
export const cliJobLabel = (v: string): string => `${CLI_LABEL_PREFIX}${v}`
export const cliJobRunner = (v: string): string => (cliJobMutates(v) ? CLI_RUNNER_WRITE : CLI_RUNNER)

/** What a `cli` scan does when the CLI cannot evaluate (exit 3): fail the step, or let a summary through. */
export const NOT_EVALUABLE = [`fail`, `report`] as const

export const SCANNERS = [`sca`, `sast`, `secrets`, `iac`, `containers`, `license`, `malscan`, `eol`, `cbom`, `aibom`, `scorecard`] as const
export const FAIL_ON = [`malware`, `kev`, `secrets`, `never`] as const
export const SBOM_FORMATS = [`cyclonedx-1.6`, `spdx-2.3`] as const

/** Registry adapters (section 4.2) plus the two generative choices a decision may name. */
export const SYSTEMONE_ADAPTERS = [`clef-flash`, `jev`, `tev1`] as const
export const DEFAULT_ADAPTER = `clef-flash`
export const BELOW_THRESHOLD = [`escalate_human`, `route_to_fallback_model`, `take_safest_outcome`, `end_run`] as const
export const ON_ABSTAIN = [`escalate_human`, `retry_once_then_escalate`, `end_run`] as const
export const DAILY_CAP_SHARES = [`10%`, `25%`, `50%`, `unlimited`] as const
export const RATIONALE_RETENTION = [`full_400d`, `hash_only`, `days_30`] as const

/** A decision edge that is not one of the node's own outcomes. */
export const BELOW_THRESHOLD_OUTCOME = `$below_threshold`
export const UNKNOWN_OUTCOME = `$unknown`

export const CREW_MODES = [`goal`, `agent`, `plan`, `auto`] as const

/** A tier is `smart`, `fast` or `vault:<entry>`: a vault model the org keeps. The select offers the first two and shows any other value it finds. */
export const CODE_TIERS = [`smart`, `fast`] as const
export const TESTS_POST_END = [`goal`, `goal_plan`, `session`, `off`] as const
export const TESTS_ON_FAIL = [`fix`, `diagnose`, `off`] as const
export const SHOW_INTERNAL_WORK = [`decisions`, `security`, `all`, `hidden`] as const

export const GATE_PROFILES = [`org_default`, `strict`, `custom`] as const
export const RELEASE_JAIL = [`enforce`, `warn`] as const
export const GATE_ON_FAIL = [`return_to_crew`, `end_run`, `human_approval`] as const
export const CHECK_SOURCES = [`mirror`, `posture`, `live_if_stale`] as const
export const ON_QUOTA_LOW = [`use_cached`, `defer`, `escalate`] as const

export const APPROVER_KINDS = [`team`, `repo_admins`, `member`, `role`] as const
export const NOTIFY_VIA = [`slack`, `teams`, `google_chat`, `discord`, `webhook`, `email`, `push`] as const

/** A notify step's severity, and whether it pushes the run's starter (vdb-site factory_engine_node_output.go outputNotify). */
export const NOTIFY_SEVERITIES = [`info`, `notice`, `warning`, `critical`] as const
export const NOTIFY_PUSH = [`owner`, `none`] as const
export const NOTIFY_MESSAGE_MAX = 1000
export const HUMAN_ON_TIMEOUT = [`park_and_renotify`, `end_run`] as const

export const OUTPUT_KINDS = [`draft_pr`, `issue_comment`, `tea_publish`, `notify`, `vex`, `pr_review`, `approve_ready`, `conflict_cards`, `repo_profile`, `file_issues`, `check_run`, `create_issue`, `issue_candidates`, `add_label`, `follow_up`, `findings_route`] as const

/** The outcomes an output step routes by, for the kinds that route (vdb-site factoryOutputRoutes). A connection out of such a step names one of them. */
export const OUTPUT_ROUTES: Record<string, readonly string[]> = { follow_up: [`continue`, `outside`, `none`], findings_route: [`easy`, `hard`] }

/** The keys of a `file_issues` or `check_run` output (vdb-site factory_engine_node_issues.go). */
export const ISSUE_SEVERITIES = [`critical`, `high`, `medium`, `low`, `any`] as const
export const ISSUE_GROUPS = [`run`, `id`] as const
export const ISSUE_SOURCES = [`scan`, `profile`] as const
export const ISSUE_MAX = 10
export const ISSUE_TITLE_RE = /^[A-Za-z0-9][A-Za-z0-9 :._/-]{0,79}$/
export const CHECK_NAME_RE = /^[A-Za-z0-9][A-Za-z0-9 ._-]{0,59}$/
export const FINDING_KIND_RE = /^[a-z][a-z0-9-]{0,23}$/
export const PR_STATES = [`draft`, `ready`] as const
export const PR_REVIEWERS = [`codeowners`, `none`] as const
export const PR_ATTACH = [`cdx_slsa`, `sbom_only`] as const
/** What a draft_pr ends with when the crew pushed no branch: fail the run (the default) or end the step quietly. */
export const NO_BRANCH = [`fail`, `skip`] as const

/** `base` of a draft_pr: the default branch, the head branch of the run's pull request, or a branch name. */
export const BASE_BRANCH_RE = /^(default|pr_head|[A-Za-z0-9][A-Za-z0-9._/-]{0,199})$/
export const BASE_BRANCH_TOKENS = [`default`, `pr_head`] as const
export const TEA_WHEN = [`on_release_tag`, `on_merge_main`, `never`] as const
export const TEA_VISIBILITY = [`private`, `public`] as const

export const STATE_KINDS = [`s3_object`, `postgres_table`, `kanban_card`] as const

/** The limits the graph is held to (section 2.6). */
export const GRAPH_LIMITS = { nodes: 60, edges: 120 } as const

/** The longest brief a crew step may carry, in characters once trimmed (vdb-site factoryMaxBrief). A card body holds 4 KiB, and the engine writes the workflow line and the trigger facts into it too. */
export const MAX_BRIEF = 2000

/** A JSON value in a node's config. */
export type ConfigValue = string | number | boolean | null | ConfigValue[] | { [key: string]: ConfigValue }
export type NodeConfig = { [key: string]: ConfigValue }

export interface WorkflowNode {
    id: string
    type: NodeType
    title: string
    config: NodeConfig
    budget?: { tokens: number } | null
    githubCalls?: { max: number } | null
    position?: { x: number; y: number }
    onQuotaLow?: string
}

/** `label` names the artifact that travels along the edge; `outcome` is a decision outcome or a `$` path. */
export interface WorkflowEdge {
    from: string
    to: string
    label?: string
    outcome?: string

    /** A back edge: the server lets one cycle exist only where an edge says so, and only from a gate or decision to a crew. Set when saving; read from the server. */
    loop?: boolean
}

export interface WorkflowGraph {
    nodes: WorkflowNode[]
    edges: WorkflowEdge[]
}

export interface WorkflowScope {
    repos: string[]
    orgs?: string[]
}

export interface WorkflowLimits {
    runBudgetTokens?: number
    monthBudgetTokens?: number
    concurrency?: number
    githubCallsPerRun?: { typical: number; max: number }
    stopTheLineAttempts?: number

    /** Agent budgets for the workers this workflow starts; each overrides the organisation's agents.* setting. */
    agentCostUsd?: number
    agentFinalizeAt?: number
    agentMaxAttempts?: number
    agentMaxContinuations?: number
    agentMaxPasses?: number
    agentMaxWallMinutes?: number
    agentMaxIterations?: number
}

export interface WorkflowEstimate {
    tokensPerRun?: { min: number; max: number }
    githubCallsPerRun?: { typical: number; max: number }
}

export interface WorkflowDraft {
    version: number
    revision: number
    savedAt?: number
    savedBy?: string
    scope: WorkflowScope
    limits: WorkflowLimits
    estimate?: WorkflowEstimate
    graph: WorkflowGraph
}

export interface WorkflowPublished {
    version: number
    publishedAt: number
    publishedBy?: string
    sha?: string
    scope?: WorkflowScope
    limits?: WorkflowLimits
    graph?: WorkflowGraph
}

export interface WorkflowTrigger {
    id: string
    nodeId: string
    kind: TriggerKind
    cron?: string
    tz?: string
    runsOn: RunsOn
    runsOnOptions?: RunsOn[]
    enabled: boolean
    syncState?: `synced` | `pending` | `error`
    nextRunAt?: number
    lastFiredAt?: number
    lastRunId?: string
}

export type WorkflowStatus = `draft` | `published` | `archived`

export interface WorkflowDoc {
    id: string
    /** See WorkflowBlocked. */
    blocked?: WorkflowBlocked | null
    slug: string
    name: string
    description?: string
    templateId?: string | null
    status: WorkflowStatus
    enabled: boolean
    publishedVersion: number | null
    draftVersion: number | null
    createdAt?: number
    updatedAt: number
    updatedBy?: string
    draft: WorkflowDraft | null
    published: WorkflowPublished | null
    triggers: WorkflowTrigger[]

    /** `system` for one of the six defaults (vdb-site docs/factory.md section 13). */
    origin?: `user` | `system`
    systemKey?: string
    systemRev?: number

    /** True once a person has published over a default: it no longer follows the catalogue. */
    customised?: boolean
    source?: string
    asOf?: number
}

/**
 * Why a workflow cannot start (vdb-site feRunPrereqs): every model or provider a step needs, and every fallback after
 * it, is unavailable until the person acts. `fixHref` is where to act (usually the vault's Add provider key dialog).
 * Absent when the workflow can start.
 */
export interface WorkflowBlocked {
    code: string
    message: string
    fixHref?: string
}

export interface WorkflowListItem {
    id: string
    /** Set while the workflow cannot start for want of a model or provider; it turns itself off the list when the person adds one. */
    blocked?: WorkflowBlocked | null
    slug: string
    name: string
    status: WorkflowStatus
    enabled: boolean
    publishedVersion: number | null
    draftVersion: number | null
    repos: number
    triggers: { kind: TriggerKind; cron?: string; tz?: string; runsOn?: RunsOn }[]
    runs7d: number
    lastRun?: { id: string; status: string; at: number } | null
    estimate?: WorkflowEstimate
    updatedAt: number
    origin?: `user` | `system`
    systemKey?: string
    customised?: boolean
}

export interface WorkflowVersionRow {
    version: number
    status: `published` | `draft`
    publishedAt?: number
    publishedBy?: string
    savedAt?: number
    sha?: string
    nodes?: number
    note?: string
}

export interface PaletteItem {
    id?: string
    name?: string

    /** For an agent: whether a host can claim it. `false` is a background agent, listed but not pickable. Absent for the tenant's own, which are pickable. */
    worker?: boolean

    /** Why a `worker: false` agent cannot be picked, in the API's words. */
    reason?: string
    type?: NodeType
    default?: boolean
    members?: string[]
    githubCalls?: { min: number; max: number }
}

export interface PaletteGroup {
    id: string
    items: PaletteItem[]
}

export interface DryRunStep {
    nodeId: string
    type: NodeType
    title: string
    tokens: number | { min: number; max: number }
    githubCalls: { min: number; max: number }
    simulated?: { outcome: string; confidence?: number; source?: string }

    /** The length of a crew step's brief, when it has one. The plan says a step carries instructions without repeating them. */
    briefChars?: number
}

export interface DryRunResult {
    valid: boolean
    /** Problems that make the graph invalid, or (valid) the warnings that do not: `level: warn`. */
    issues: { path: string; code: string; message: string; level?: string }[]
    plan: DryRunStep[]
    totals?: { tokens: { min: number; max: number }; githubCalls: { min: number; max: number } }

    /** Where a run would start, when that can be known: `scope`, `any` (an empty scope with a schedule or manual trigger) or `trigger` (it depends on the trigger). */
    repositories?: { mode: `scope` | `any` | `trigger`; repos: string[]; text: string }
    runId: string | null
}

export interface NodeStats {
    range: string
    decisions: number
    outcomes: { value: string; pct: number }[]
    belowThresholdPct: number
    escalations: { total: number; overridden: number }
    adapters: { adapter: string; pct: number }[]
}

export interface SystemOneAdapter {
    name: string
    identity?: string

    /** What a person reads; the server sends it for a `vault:` adapter on their own provider. */
    label?: string
    available: boolean
    reason?: string

    /** `vault:<providerSlug>`: a System One model on the person's own provider (Together Tev1, their Cloudflare Clef, a custom endpoint). */
    vault?: boolean

    /** Which platform switch governs it; `none` for the person's own provider. */
    platform?: `cloudflare` | `typesafe` | `none`
    capabilities?: { nativeConfidence?: boolean; choice?: boolean; reportsCost?: boolean; workersAi?: boolean; maxQuestions?: number }
    usage?: { today: number; cap: number }
}

export const NODE_LABEL: Record<NodeType, string> = {
    trigger: `Trigger`,
    scan: `Scanners`,
    decision: `System One decision`,
    crew: `Crew`,
    gate: `Deterministic gate`,
    human: `Human approval`,
    output: `Output`,
    state: `State`,
}

/** Text colour of a node type's label, from the shell and kit tokens (legible in both themes). */
export const NODE_TONE: Record<NodeType, string> = {
    trigger: `rgb(var(--v-theme-info))`,
    scan: `var(--vx-accent-fg)`,
    decision: `var(--vx-accent-fg)`,
    crew: `var(--vx-qa-required)`,
    gate: `var(--vx-warn-fg)`,
    human: `var(--vx-danger-fg)`,
    output: `var(--vx-ok-fg)`,
    state: `var(--vx-fg-muted)`,
}

/** Line colour of a node type's card edge and selection ring. */
export const NODE_LINE: Record<NodeType, string> = {
    trigger: `rgb(var(--v-theme-info))`,
    scan: `var(--vx-accent-fg)`,
    decision: `rgb(var(--v-theme-primary))`,
    crew: `var(--vx-qa-required)`,
    gate: `var(--vx-warn-line)`,
    human: `var(--vx-danger-line)`,
    output: `var(--vx-ok-fg)`,
    state: `var(--vx-hairline)`,
}
