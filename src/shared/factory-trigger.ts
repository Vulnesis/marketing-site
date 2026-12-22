// Webhook trigger conditions and a crew node's "run on" target, as the builder
// edits them. The enums are the server's (vdb-site docs/factory.md section 12,
// api/internal/handler/factory_trigger_conditions.go); the checks below mirror its
// publish rules so a mistake shows on the node while it is being made. The server
// stays the authority and its 422 issues are merged in with these.
//
// Everything here is a pure function of a node's config, a graph or a host list.
import { codeOf, fieldLabel } from './factory-workflow-messages'
import type { MessageKey, MessageParams } from './factory-workflow-messages'
import type { ConfigValue, NodeConfig, WorkflowGraph, WorkflowNode } from './factory-workflow-types'

// ── webhook events and actions ──────────────────────────────────────────────

/** The actions each base event may be narrowed to with `conditions.actions`. A push has none. */
export const WEBHOOK_ACTIONS = {
    pull_request: [`opened`, `synchronize`, `reopened`, `closed`, `labeled`, `unlabeled`, `ready_for_review`, `converted_to_draft`, `edited`, `review_requested`],
    pull_request_review: [`submitted`, `edited`, `dismissed`],
    issues: [`opened`, `labeled`, `reopened`, `closed`, `unlabeled`, `edited`, `assigned`, `milestoned`],
    check_run: [`completed`, `created`, `rerequested`],
    check_suite: [`completed`, `requested`, `rerequested`],
    workflow_run: [`completed`, `requested`, `in_progress`],
    release: [`published`, `created`, `released`, `prereleased`, `edited`],
    issue_comment: [`created`, `edited`, `deleted`],
    installation_repositories: [`added`, `removed`],
    push: [],

    // Alerts and repository events the mirror already receives (vdb-site docs/factory.md 12.7).
    dependabot_alert: [`created`, `dismissed`, `fixed`, `reintroduced`, `reopened`, `auto_dismissed`, `auto_reopened`],
    secret_scanning_alert: [`created`, `resolved`, `reopened`, `validated`, `publicly_leaked`],
    secret_scanning_alert_location: [`created`],
    code_scanning_alert: [`created`, `appeared_in_branch`, `fixed`, `reopened`, `closed_by_user`, `reopened_by_user`],
    repository: [`created`, `archived`, `unarchived`, `publicized`, `privatized`, `renamed`, `transferred`, `edited`],
    registry_package: [`published`, `updated`],
    deployment_status: [`created`],
    pull_request_review_comment: [`created`, `edited`, `deleted`],
    merge_group: [`checks_requested`, `destroyed`],

    // Not a GitHub delivery: vdb-site's posture rules raise it when a
    // misconfiguration finding first fails, passes again, or fails after
    // passing, and introduced when a pull request's head would add one.
    posture_finding: [`opened`, `resolved`, `regressed`, `introduced`],
} as const satisfies Record<string, readonly string[]>

export type WebhookBaseEvent = keyof typeof WEBHOOK_ACTIONS

/** The base events, in the order the select offers them. */
export const WEBHOOK_BASE_EVENTS = Object.keys(WEBHOOK_ACTIONS) as WebhookBaseEvent[]

/** Every `event` value the server accepts: the contract's exact names first (older graphs), then each base event with each of its actions. */
export const webhookEventNames = (): string[] => {
    const names = [`pull_request.opened`, `check_run.completed`, `workflow_run.completed`, `push`, `release.published`, `issue_comment.created`, `installation_repositories.added`, `issues.opened`]
    const have = new Set(names)

    const add = (n: string): void => {
        if (!have.has(n)) {
            have.add(n)
            names.push(n)
        }
    }

    for (const base of [...WEBHOOK_BASE_EVENTS].sort()) {
        add(base)
        for (const action of WEBHOOK_ACTIONS[base]) add(`${base}.${action}`)
    }

    return names
}

export const WEBHOOK_BASE_LABEL: Record<WebhookBaseEvent, string> = {
    pull_request: `pull request`,
    pull_request_review: `pull request review`,
    issues: `issue`,
    check_run: `check run`,
    check_suite: `check suite`,
    workflow_run: `workflow run`,
    release: `release`,
    issue_comment: `issue comment`,
    installation_repositories: `repositories added to or removed from the installation`,
    push: `push`,
    dependabot_alert: `Dependabot alert`,
    secret_scanning_alert: `secret scanning alert`,
    secret_scanning_alert_location: `secret found in another place`,
    code_scanning_alert: `code scanning alert`,
    repository: `repository`,
    registry_package: `package published to GitHub Packages`,
    deployment_status: `deployment status`,
    pull_request_review_comment: `pull request review comment`,
    merge_group: `merge queue group`,
    posture_finding: `GitHub misconfiguration finding`,
}

/** The base event of an `event` value: `pull_request.opened` is `pull_request`. */
export const webhookBase = (event: string): string => event.split(`.`)[0]

/** The action an exact event names, `` for a base event. */
export const webhookAction = (event: string): string => event.split(`.`)[1] ?? ``

export const isBaseEvent = (event: string): event is WebhookBaseEvent => Object.prototype.hasOwnProperty.call(WEBHOOK_ACTIONS, event)

/** The actions `conditions.actions` may list for this event; none for a push, an unknown event, or an event that already names its action. */
export const actionsFor = (event: string): readonly string[] => (isBaseEvent(event) ? WEBHOOK_ACTIONS[event] : [])

// ── conditions ──────────────────────────────────────────────────────────────

export const AUTHOR_TYPES = [`any`, `user`, `bot`] as const
export const DRAFT_MODES = [`include`, `exclude`, `only`] as const
export const ORIGIN_MODES = [`any`, `same_repo`, `fork`] as const

/** What a delivery is about: a pull request (`pr:N`), an issue (`issue:N`) or nothing, such as a check suite on a branch with no pull request. */
export const SUBJECT_MODES = [`any`, `pr`, `issue`, `none`] as const
export const REVIEW_STATES = [`approved`, `changes_requested`, `dismissed`, `commented`] as const
export const CONCLUSIONS = [`success`, `failure`, `cancelled`, `timed_out`, `neutral`, `skipped`, `action_required`, `stale`, `startup_failure`] as const

/** An alert's severity: the advisory's for Dependabot, the rule's security severity (else its severity) for code scanning. */
export const SEVERITIES = [`critical`, `high`, `medium`, `low`, `informational`, `error`, `warning`, `note`] as const

/** GitHub Packages' package types. */
export const PACKAGE_TYPES = [`container`, `docker`, `npm`, `maven`, `rubygems`, `nuget`] as const

/** A deployment status's states, which the conclusion condition reads on deployment_status. */
export const DEPLOY_STATES = [`success`, `failure`, `error`, `inactive`, `in_progress`, `queued`, `pending`] as const

/** The keys a `conditions` object may hold. */
export const CONDITION_KEYS = [`actions`, `baseBranch`, `headBranch`, `paths`, `pathsIgnore`, `labels`, `authorType`, `authors`, `draft`, `origin`, `subject`, `conclusion`, `reviewState`, `severity`, `environment`, `packageType`, `properties`, `profile`] as const

// ── the profile condition ───────────────────────────────────────────────────

/** The keys of `conditions.profile`: any-of within a key, all of the keys present must match (vdb-site docs/factory.md 12.1.1). */
export const PROFILE_KEYS = [`languages`, `packageManagers`, `signals`, `ci`, `scouted`] as const

/** What the repo scout can report about a repository. The deep signals (crypto, ai-sdk, agent-config, installed-deps, release-artifacts) need a scout in the last 30 days. */
export const PROFILE_SIGNALS = [
    `dockerfile`,
`compose`,
`helm`,
`k8s`,
`terraform`,
`cloudformation`,
`github-workflows`,
`openapi`,
`crypto`,
`ai-sdk`,
`agent-config`,
`sigstore`,
    `release-artifacts`,
`vulnetix-config`,
`monorepo`,
`installed-deps`,
`license-file`,
] as const

export const PROFILE_MAX_VALUES = 16
const PROFILE_VALUE_RE = /^[a-z0-9 ._+-]{1,40}$/

export interface ProfileCondition {
    languages: string[]
    packageManagers: string[]
    signals: string[]
    ci: string[]
    scouted: boolean
}

/** Lower-cased, trimmed, de-duplicated and sorted, as the server keeps them. `ok` is false for a value outside the allowed shape or set, or a list that is too long. */
export const cleanProfileList = (raw: unknown, enumeration?: readonly string[]): { values: string[]; ok: boolean } => {
    if (raw === undefined || raw === null) return { values: [], ok: true }
    if (!Array.isArray(raw)) return { values: [], ok: false }

    const seen = new Set<string>()
    let ok = true

    for (const x of raw) {
        if (typeof x !== `string`) {
            ok = false
            continue
        }

        const v = x.trim().toLowerCase()

        if (!v || (enumeration ? !enumeration.includes(v) : !PROFILE_VALUE_RE.test(v))) ok = false
        else seen.add(v)
    }

    const values = [...seen].sort()

    return { values, ok: ok && values.length <= PROFILE_MAX_VALUES }
}

/** The problems with a `profile` condition, with the server's codes. `cb` is the path of the conditions object. */
export const profileIssues = (cb: string, raw: unknown): TriggerIssue[] => {
    const out: TriggerIssue[] = []
    const add = (path: string, key: MessageKey, params: MessageParams = {}): void => { out.push({ path, code: codeOf(key), key, params }) }
    const base = `${cb}.profile`

    if (!isObject(raw as Maybe)) return [{ path: base, code: `profile_invalid`, key: `profile_invalid`, params: {} }]

    for (const [k, v] of Object.entries(raw as Cfg)) {
        if (!(PROFILE_KEYS as readonly string[]).includes(k)) {
            add(`${base}.${k}`, `unknown_condition:profile`, { name: k, options: PROFILE_KEYS.join(`, `) })
        } else if (k === `scouted`) {
            if (v !== true) add(`${base}.${k}`, `profile_invalid:scouted`)
        } else if (!cleanProfileList(v, k === `signals` ? PROFILE_SIGNALS : undefined).ok) {
            if (k === `signals`) add(`${base}.${k}`, `profile_invalid:signals`, { max: PROFILE_MAX_VALUES, options: PROFILE_SIGNALS.join(`, `) })
            else add(`${base}.${k}`, `profile_invalid:list`, { field: k, max: PROFILE_MAX_VALUES })
        }
    }

    return out
}

/** The profile condition of a trigger config, or null when there is none (an empty object constrains nothing). */
export const readProfile = (config: NodeConfig): ProfileCondition | null => {
    const raw = isObject(config.conditions) && isObject((config.conditions as Cfg).profile) ? (config.conditions as Cfg).profile as Cfg : null

    if (!raw) return null

    const list = (key: string, e?: readonly string[]): string[] => cleanProfileList(raw[key], e).values
    const out: ProfileCondition = { languages: list(`languages`), packageManagers: list(`packageManagers`), signals: list(`signals`, PROFILE_SIGNALS), ci: list(`ci`), scouted: raw.scouted === true }

    return out.scouted || out.languages.length || out.packageManagers.length || out.signals.length || out.ci.length ? out : null
}

/** "signals=terraform|k8s, languages=go, scouted" to a profile condition, or null when empty. */
export const parseProfile = (text: string): Record<string, string[] | boolean> | null => {
    const out: Record<string, string[] | boolean> = {}

    for (const part of text.split(`,`)) {
        const [k, v] = part.split(`=`).map(s => s?.trim() ?? ``)

        if (k === `scouted`) {
            if (v === undefined || v === `` || v === `true`) out.scouted = true
        } else if (k && (PROFILE_KEYS as readonly string[]).includes(k)) {
            const values = (v ?? ``).split(`|`).map(s => s.trim()).filter(Boolean)

            if (values.length) out[k] = values
        }
    }

    return Object.keys(out).length ? out : null
}

/** Writes a profile condition back as "signals=terraform|k8s, languages=go, scouted". */
export const formatProfile = (p: unknown): string => {
    if (!isObject(p as Maybe)) return ``

    const raw = p as Cfg
    const parts: string[] = []

    for (const k of PROFILE_KEYS) {
        if (k === `scouted`) {
            if (raw.scouted === true) parts.push(`scouted`)
        } else {
            const values = strList(raw[k])

            if (values.length) parts.push(`${k}=${values.join(`|`)}`)
        }
    }

    return parts.join(`, `)
}

/** What the profile condition says in a few words, for the node card. */
export const profileSummary = (config: NodeConfig): string => {
    const p = readProfile(config)

    if (!p) return ``

    const parts: string[] = []

    if (p.scouted) parts.push(`scouted`)
    if (p.signals.length) parts.push(p.signals.join(`/`))
    if (p.packageManagers.length) parts.push(`${p.packageManagers.length > 3 ? `any of ${p.packageManagers.length}` : p.packageManagers.join(`/`)} packages`)
    if (p.languages.length) parts.push(p.languages.length > 3 ? `${p.languages.length} languages` : p.languages.join(`/`))
    if (p.ci.length) parts.push(`${p.ci.join(`/`)} CI`)

    return `profile: ${parts.join(`, `)}`
}

/**
 * The checks of a schedule, label or manual trigger's conditions: the profile condition and no other, because the others read a
 * delivery these triggers have not got. `base` is the path of the config.
 */
export const profileOnlyIssues = (config: NodeConfig, base: string): TriggerIssue[] => {
    const raw = config.conditions

    if (raw === undefined || raw === null) return []
    if (!isObject(raw)) return [{ path: `${base}.conditions`, code: `invalid_type`, key: `invalid_type:conditions`, params: {} }]

    const cb = `${base}.conditions`
    const out: TriggerIssue[] = []

    for (const k of Object.keys(raw)) {
        if (k !== `profile`) out.push({ path: `${cb}.${k}`, code: `unknown_condition`, key: `unknown_condition:profile_only`, params: { name: k } })
    }
    if (Object.prototype.hasOwnProperty.call(raw, `profile`)) out.push(...profileIssues(cb, raw.profile))

    return out
}

/** Branch lists may name the repository's default branch with this token. */
export const DEFAULT_BRANCH_TOKEN = `@default`

export const MAX_GLOBS = 30
export const MAX_GLOB_LENGTH = 200
export const DEBOUNCE_RANGE = { min: 0, max: 3600 } as const
export const MAX_RUNS_RANGE = { min: 1, max: 1000 } as const

/** What the server applies when `debounceSeconds` and `maxRunsPerHour` are unset. */
export const DEFAULT_MAX_RUNS_PER_HOUR = 60
export const DEFAULT_DEBOUNCE_SECONDS = 30

/** Events whose delivery carries each kind of data; a condition outside its events is hidden, and refused at publish where it could never be answered. */
const PR_EVENTS = [`pull_request`, `pull_request_review`]
const LABEL_EVENTS = [`pull_request`, `pull_request_review`, `issues`, `issue_comment`]
const CONCLUSION_EVENTS = [`check_run`, `check_suite`, `workflow_run`, `deployment_status`]
const SEVERITY_EVENTS = [`dependabot_alert`, `code_scanning_alert`, `posture_finding`]
const REVIEW_STATE_EVENTS = [`pull_request_review`]
const SUBJECT_EVENTS = [`pull_request`, `pull_request_review`, `issues`, `issue_comment`, `workflow_run`, `check_run`, `check_suite`]
const ORIGIN_EVENTS = [`pull_request`, `pull_request_review`, `issues`, `workflow_run`, `check_run`, `check_suite`]

export const takesPaths = (event: string): boolean => event === `push`
export const takesConclusion = (event: string): boolean => CONCLUSION_EVENTS.includes(webhookBase(event))
export const takesReviewState = (event: string): boolean => REVIEW_STATE_EVENTS.includes(webhookBase(event))
export const takesLabels = (event: string): boolean => LABEL_EVENTS.includes(webhookBase(event))
export const takesDraft = (event: string): boolean => PR_EVENTS.includes(webhookBase(event))
export const takesSubject = (event: string): boolean => SUBJECT_EVENTS.includes(webhookBase(event))
export const takesOrigin = (event: string): boolean => ORIGIN_EVENTS.includes(webhookBase(event))
export const takesPullRequests = (event: string): boolean => PR_EVENTS.includes(webhookBase(event))
export const takesSeverity = (event: string): boolean => SEVERITY_EVENTS.includes(webhookBase(event))
export const takesEnvironment = (event: string): boolean => webhookBase(event) === `deployment_status`
export const takesPackageType = (event: string): boolean => webhookBase(event) === `registry_package`

type Cfg = { [key: string]: ConfigValue }
type Maybe = ConfigValue | undefined

const isObject = (v: Maybe): v is Cfg => typeof v === `object` && v !== null && !Array.isArray(v)

const strList = (v: Maybe): string[] => (Array.isArray(v) ? v.filter((x): x is string => typeof x === `string` && x.trim() !== ``).map(x => x.trim()) : [])

export interface Conditions {
    actions: string[]
    baseBranch: string[]
    headBranch: string[]
    paths: string[]
    pathsIgnore: string[]
    labelsAny: string[]
    labelsAll: string[]
    authorType: string
    authorsAllow: string[]
    authorsDeny: string[]
    draft: string
    origin: string
    subject: string
    conclusion: string[]
    reviewState: string[]
    severity: string[]
    environment: string[]
    packageType: string[]
}

/** A trigger config's conditions, read the way the server reads them: defaults for what is unset. */
export const readConditions = (config: NodeConfig): Conditions => {
    const raw = config.conditions
    const c = isObject(raw) ? raw : {}
    const labels = isObject(c.labels) ? c.labels : {}
    const authors = isObject(c.authors) ? c.authors : {}
    const one = (v: Maybe, allowed: readonly string[], fallback: string): string => (typeof v === `string` && allowed.includes(v) ? v : fallback)

    return {
        actions: strList(c.actions),
        baseBranch: strList(c.baseBranch),
        headBranch: strList(c.headBranch),
        paths: strList(c.paths),
        pathsIgnore: strList(c.pathsIgnore),
        labelsAny: strList(labels.any),
        labelsAll: strList(labels.all),
        authorType: one(c.authorType, AUTHOR_TYPES, `any`),
        authorsAllow: strList(authors.allow),
        authorsDeny: strList(authors.deny),
        draft: one(c.draft, DRAFT_MODES, `include`),
        origin: one(c.origin, ORIGIN_MODES, `any`),
        subject: one(c.subject, SUBJECT_MODES, `any`),
        conclusion: strList(c.conclusion),
        reviewState: strList(c.reviewState),
        severity: strList(c.severity),
        environment: strList(c.environment),
        packageType: strList(c.packageType),
    }
}

/** "main, release/*" to a list; commas or new lines separate, blanks are dropped. */
export const parseList = (text: string): string[] => text.split(/[,\n]/).map(s => s.trim()).filter(Boolean)

export const formatList = (list: readonly string[]): string => list.join(`, `)

/** A glob the server accepts: not empty, at most 200 characters. (Every other string is a valid glob: unmatched characters are literal.) */
export const globProblem = (glob: string): string => {
    if (!glob.trim()) return `an entry is empty`
    if (glob.length > MAX_GLOB_LENGTH) return `an entry is longer than ${MAX_GLOB_LENGTH} characters`

    return ``
}

/** A short line for the node card and the summary: what the trigger waits for. */
export const conditionsSummary = (config: NodeConfig): string => {
    const event = typeof config.event === `string` ? config.event : ``
    const c = readConditions(config)
    const parts: string[] = []

    if (c.actions.length) parts.push(c.actions.join(`/`))
    if (c.baseBranch.length) parts.push(`into ${c.baseBranch.join(`, `)}`)
    if (c.headBranch.length) parts.push(`from ${c.headBranch.join(`, `)}`)
    if (c.paths.length) parts.push(`touching ${c.paths.join(`, `)}`)
    if (c.authorType !== `any`) parts.push(`by a ${c.authorType}`)
    if (c.authorsAllow.length) parts.push(`by ${c.authorsAllow.join(`, `)}`)
    if (c.draft === `exclude`) parts.push(`not draft`)
    if (c.draft === `only`) parts.push(`draft only`)
    if (c.origin === `same_repo`) parts.push(`same repository`)
    if (c.origin === `fork`) parts.push(`from forks`)
    if (c.subject === `pr`) parts.push(`on a pull request`)
    if (c.subject === `issue`) parts.push(`on an issue`)
    if (c.subject === `none`) parts.push(`with no pull request or issue`)
    if (c.conclusion.length) parts.push(`concluding ${c.conclusion.join(`/`)}`)
    if (c.reviewState.length) parts.push(`reviewed ${c.reviewState.join(`/`).replace(/_/g, ` `)}`)
    if (c.severity.length) parts.push(`severity ${c.severity.join(`/`)}`)
    if (c.environment.length) parts.push(`in ${c.environment.join(`, `)}`)
    if (c.packageType.length) parts.push(`${c.packageType.join(`/`)} packages`)

    return [event, ...parts].filter(Boolean).join(` `)
}

// ── publish checks, mirrored ────────────────────────────────────────────────

/** One problem with a trigger's conditions: the server's code, and the key and values that say it in words (factory-workflow-messages.ts). */
export interface TriggerIssue {
    path: string
    code: string
    key: MessageKey
    params: MessageParams
}

const list = (cfg: Cfg, key: string): ConfigValue[] | null => {
    const v = cfg[key]

    return v === undefined || v === null ? [] : Array.isArray(v) ? v : null
}

/** The shape checks of a webhook trigger's conditions and safeguards, with the server's codes. `base` is the path of the config. */
export const triggerIssues = (config: NodeConfig, base: string): TriggerIssue[] => {
    const out: TriggerIssue[] = []
    const add = (path: string, key: MessageKey, params: MessageParams = {}): void => { out.push({ path, code: codeOf(key), key, params }) }
    const field = (key: string): MessageParams => ({ field: fieldLabel(key) })
    const event = typeof config.event === `string` ? config.event : ``
    const evBase = webhookBase(event)
    const evAction = webhookAction(event)

    for (const [key, range] of [[`debounceSeconds`, DEBOUNCE_RANGE], [`maxRunsPerHour`, MAX_RUNS_RANGE]] as const) {
        const v = config[key]

        if (v === undefined || v === null) continue
        if (typeof v !== `number` || !Number.isInteger(v) || v < range.min || v > range.max) add(`${base}.${key}`, `out_of_range`, { ...field(key), min: range.min, max: range.max })
    }

    const raw = config.conditions

    if (raw === undefined || raw === null) return out
    if (!isObject(raw)) return [...out, { path: `${base}.conditions`, code: `invalid_type`, key: `invalid_type:object`, params: { field: `the conditions` } }]

    const cb = `${base}.conditions`

    for (const k of Object.keys(raw)) {
        if (!(CONDITION_KEYS as readonly string[]).includes(k)) add(`${cb}.${k}`, `unknown_condition:condition`, { name: k, options: CONDITION_KEYS.join(`, `) })
    }
    if (raw.actions !== undefined && raw.actions !== null) {
        const actions = list(raw, `actions`)

        if (evAction) add(`${cb}.actions`, `action_conflict`, { action: evAction, event: evBase })
        else if (!actions) add(`${cb}.actions`, `invalid_type:list`, field(`actions`))
        else for (const a of actions) if (typeof a !== `string` || !actionsFor(evBase).includes(a)) add(`${cb}.actions`, `invalid_enum`, { ...field(`actions`), options: actionsFor(evBase).join(`, `) })
    }
    for (const key of [`baseBranch`, `headBranch`, `paths`, `pathsIgnore`, `environment`] as const) {
        const items = list(raw, key)

        if (!items) {
            add(`${cb}.${key}`, `invalid_type:list`, field(key))
            continue
        }
        if (items.length > MAX_GLOBS) add(`${cb}.${key}`, `too_many`, { ...field(key), max: MAX_GLOBS })
        for (const g of items) {
            const problem = typeof g === `string` ? globProblem(g) : `an entry is not a string`

            if (problem && !(typeof g === `string` && g === DEFAULT_BRANCH_TOKEN)) {
                add(`${cb}.${key}`, `invalid_glob:${typeof g === `string` && g.trim() ? `long` : `empty`}`, { ...field(key), max: MAX_GLOB_LENGTH })
            }
        }
        if ((key === `paths` || key === `pathsIgnore`) && items.length && !takesPaths(event)) {
            add(`${cb}.${key}`, `paths_need_push`)
        }
    }
    for (const [key, sub] of [[`labels`, [`any`, `all`]], [`authors`, [`allow`, `deny`]]] as const) {
        const obj = raw[key]

        if (obj === undefined || obj === null) continue
        if (!isObject(obj)) {
            add(`${cb}.${key}`, `invalid_type:object`, field(key))
            continue
        }
        for (const k of Object.keys(obj)) {
            if (!(sub as readonly string[]).includes(k)) add(`${cb}.${key}.${k}`, `unknown_condition:field`, { name: k, ...field(key), options: sub.join(`, `) })
        }
        for (const k of sub) {
            const items = list(obj, k)

            if (!items) add(`${cb}.${key}.${k}`, `invalid_type:list`, { field: `${fieldLabel(key)} (${k})` })
            else if (items.length > MAX_GLOBS) add(`${cb}.${key}.${k}`, `too_many`, { field: `${fieldLabel(key)} (${k})`, max: MAX_GLOBS })
        }
    }
    for (const [key, allowed] of [[`authorType`, AUTHOR_TYPES], [`draft`, DRAFT_MODES], [`origin`, ORIGIN_MODES], [`subject`, SUBJECT_MODES]] as const) {
        const v = raw[key]

        if (v !== undefined && v !== null && (typeof v !== `string` || !(allowed as readonly string[]).includes(v))) add(`${cb}.${key}`, `invalid_enum`, { ...field(key), options: allowed.join(`, `) })
    }
    if (raw.conclusion !== undefined && raw.conclusion !== null) {
        const items = list(raw, `conclusion`)

        if (!items) add(`${cb}.conclusion`, `invalid_type:list`, field(`conclusion`))
        else {
            {
                const allowed: readonly string[] = evBase === `deployment_status` ? DEPLOY_STATES : CONCLUSIONS

                for (const c of items) if (typeof c !== `string` || !allowed.includes(c)) add(`${cb}.conclusion`, `invalid_enum`, { ...field(`conclusion`), options: allowed.join(`, `) })
            }
            if (items.length && !CONCLUSION_EVENTS.includes(evBase)) add(`${cb}.conclusion`, `conclusion_unsupported_event`)
        }
    }
    if (raw.reviewState !== undefined && raw.reviewState !== null) {
        const items = list(raw, `reviewState`)

        if (!items) add(`${cb}.reviewState`, `invalid_type:list`, field(`reviewState`))
        else {
            for (const c of items) if (typeof c !== `string` || !(REVIEW_STATES as readonly string[]).includes(c)) add(`${cb}.reviewState`, `invalid_enum`, { ...field(`reviewState`), options: REVIEW_STATES.join(`, `) })
            if (items.length && !REVIEW_STATE_EVENTS.includes(evBase)) add(`${cb}.reviewState`, `review_state_unsupported_event`)
        }
    }
    for (const [key, allowed, applies, code] of [
        [`severity`, SEVERITIES, takesSeverity(event), `severity_unsupported_event`],
        [`packageType`, PACKAGE_TYPES, takesPackageType(event), `package_type_unsupported_event`],
    ] as const) {
        if (raw[key] === undefined || raw[key] === null) continue
        const items = list(raw, key)

        if (!items) add(`${cb}.${key}`, `invalid_type:list`, field(key))
        else {
            for (const c of items) if (typeof c !== `string` || !(allowed as readonly string[]).includes(c)) add(`${cb}.${key}`, `invalid_enum`, { ...field(key), options: allowed.join(`, `) })
            if (items.length && !applies) add(`${cb}.${key}`, code)
        }
    }
    if (raw.environment !== undefined && raw.environment !== null && (list(raw, `environment`) ?? []).length && !takesEnvironment(event)) add(`${cb}.environment`, `environment_unsupported_event`)
    if (raw.properties !== undefined && raw.properties !== null && !validProperties(raw.properties)) add(`${cb}.properties`, `properties_invalid`)
    if (Object.prototype.hasOwnProperty.call(raw, `profile`)) out.push(...profileIssues(cb, raw.profile))

    return out
}

/**
 * A properties condition names each repository custom property with the
 * values it may hold, {"team": ["payments"]} (vdb-site github_repo_properties.go).
 */
export const validProperties = (v: unknown): boolean => {
    if (!v || typeof v !== `object` || Array.isArray(v)) return false
    const entries = Object.entries(v as Record<string, unknown>)

    return entries.length > 0 && entries.every(([k, vals]) =>
        k.trim() !== `` && Array.isArray(vals) && vals.some(x => typeof x === `string` && x.trim() !== ``))
}

/** Parses "team=payments, tier=1|2" into a properties condition, or null when empty. */
export const parseProperties = (text: string): Record<string, string[]> | null => {
    const out: Record<string, string[]> = {}
    for (const part of text.split(`,`)) {
        const [k, v] = part.split(`=`).map(s => s?.trim() ?? ``)
        const values = (v ?? ``).split(`|`).map(s => s.trim()).filter(Boolean)
        if (k && values.length) out[k] = values
    }

    return Object.keys(out).length ? out : null
}

/** Writes a properties condition back as "team=payments, tier=1|2". */
export const formatProperties = (p: unknown): string =>
    validProperties(p) ? Object.entries(p as Record<string, string[]>).map(([k, vs]) => `${k}=${vs.join(`|`)}`).join(`, `) : ``

/**
 * Whether a run starting at `triggerNode` reaches a crew (or a draft PR) only after
 * a human node. A fork pull request is untrusted input, so the workflow must stop
 * for a person before a crew checks out and runs its code. `""` checks every trigger.
 */
export const forkSafe = (graph: WorkflowGraph, triggerNode: string): boolean => {
    const triggers = graph.nodes.filter(n => n.type === `trigger`)
    let starts = triggers.filter(n => !triggerNode || n.id === triggerNode).map(n => n.id)

    if (triggerNode && !starts.length) starts = triggers.map(n => n.id)

    const seen = new Set(starts)
    const queue = [...starts]

    while (queue.length) {
        const id = queue.shift() as string

        for (const e of graph.edges) {
            if (e.from !== id || seen.has(e.to)) continue
            seen.add(e.to)

            const n = graph.nodes.find(x => x.id === e.to)

            if (!n || n.type === `human`) continue
            if (n.type === `crew` || (n.type === `output` && n.config.kind === `draft_pr`)) return false
            queue.push(e.to)
        }
    }

    return true
}

/** A trigger config (and each `also` entry) that takes pull requests from forks without a human node first. Returns the paths to flag. */
export const forkTriggerPaths = (graph: WorkflowGraph, indexOf: (n: WorkflowNode) => number): string[] => {
    const out: string[] = []

    const check = (path: string, nodeId: string, c: NodeConfig): void => {
        if (c.kind !== `webhook` || typeof c.event !== `string` || !takesPullRequests(c.event)) return
        if (readConditions(c).origin === `same_repo`) return
        if (!forkSafe(graph, nodeId)) out.push(`${path}.conditions.origin`)
    }

    for (const n of graph.nodes) {
        if (n.type !== `trigger`) continue

        const i = indexOf(n)

        check(`nodes[${i}].config`, n.id, n.config)
        if (Array.isArray(n.config.also)) {
            n.config.also.forEach((a, j) => {
                if (isObject(a)) check(`nodes[${i}].config.also[${j}]`, n.id, a as NodeConfig)
            })
        }
    }

    return out
}

// ── where a crew runs ───────────────────────────────────────────────────────

export const RUN_ON_KINDS = [`auto`, `pix_sandbox`, `self_hosted`] as const
export const RUN_ON_FALLBACKS = [`none`, `auto`] as const

export type HostKind = `pix_sandbox` | `self_hosted`

/** A kind as a group. A self-hosted host is a machine of yours running `belai rc`. */
export const HOST_KIND_LABEL: Record<HostKind, string> = {
    pix_sandbox: `Keleustes Sandbox`,
    self_hosted: `Your machines (belai rc)`,
}

/** A kind beside one host's name: "chris-laptop (belai rc)". */
export const HOST_KIND_SHORT: Record<HostKind, string> = {
    pix_sandbox: `Keleustes Sandbox`,
    self_hosted: `belai rc`,
}

/** A kind before one host's name, as the run page words it. */
const HOST_KIND_ONE: Record<HostKind, string> = {
    pix_sandbox: `Keleustes Sandbox`,
    self_hosted: `your machine (belai rc)`,
}

export interface ParsedRunOn {
    mode: `auto` | `pix_sandbox` | `self_hosted` | `host` | `label`
    ref: string
}

const HOST_UUID_RE = /^[0-9a-fA-F][0-9a-fA-F-]{7,63}$/
const HOST_LABEL_RE = /^[A-Za-z0-9][A-Za-z0-9._ -]{0,63}$/

/** A `runOn` value, read as the server reads it. An unset or unrecognised value is `auto`. */
export const parseRunOn = (value: Maybe): ParsedRunOn => {
    const s = typeof value === `string` ? value : ``

    if (s === `pix_sandbox` || s === `self_hosted`) return { mode: s, ref: `` }
    if (s.startsWith(`host:`) && s.length > 5) return { mode: `host`, ref: s.slice(5) }
    if (s.startsWith(`label:`) && s.length > 6) return { mode: `label`, ref: s.slice(6) }

    return { mode: `auto`, ref: `` }
}

export const isExplicitRunOn = (value: Maybe): boolean => parseRunOn(value).mode !== `auto`

const RUN_ON_HINT = `Choose any host, any Keleustes Sandbox, any of your machines, one host or a host label.`

/** The server's static check of a `runOn` value; `` when it is acceptable. */
export const runOnProblem = (value: Maybe): string => {
    if (value === undefined || value === null) return ``
    if (typeof value !== `string`) return RUN_ON_HINT
    if ((RUN_ON_KINDS as readonly string[]).includes(value)) return ``
    if (value.startsWith(`host:`) && HOST_UUID_RE.test(value.slice(5))) return ``
    if (value.startsWith(`label:`) && HOST_LABEL_RE.test(value.slice(6))) return ``

    return RUN_ON_HINT
}

/** What the host chooser needs of a host: from `BelaiHost`, where a Keleustes Sandbox carries a `sandbox` block. */
export interface RunOnHostSource {
    id: string
    hostname: string
    rcOnline: boolean
    sandbox?: { id: string; name: string; status: string } | null
}

export interface RunOnHost {
    id: string
    name: string
    kind: HostKind
    online: boolean
}

/** The user's hosts as run-on choices: online ones first, sandboxes named by their label (their hostname is always the same). */
export const runOnHosts = (hosts: readonly RunOnHostSource[]): RunOnHost[] =>
    hosts
        .map(h => ({
            id: h.id,
            name: h.sandbox?.name || h.hostname || h.id.slice(0, 8),
            kind: (h.sandbox ? `pix_sandbox` : `self_hosted`) as HostKind,
            online: h.rcOnline,
        }))
        .sort((a, b) => Number(b.online) - Number(a.online) || a.name.localeCompare(b.name))

export interface RunOnOption {
    value: string
    label: string
    disabled?: boolean
}

export interface RunOnOptionsOpts {

    /** List offline hosts too, each with its state. The settings page does; a crew node lists online hosts only. */
    all?: boolean
}

/**
 * The run-on select: auto, any sandbox, any of your machines, then each online
 * host by name. The value a node already holds is kept in the list (a host that has
 * gone offline, a `label:` set in YAML) so the select shows it instead of blanking.
 */
export const runOnOptions = (hosts: readonly RunOnHost[], current: string, opts: RunOnOptionsOpts = {}): RunOnOption[] => {
    const hostLabel = (h: RunOnHost): string => (opts.all
        ? `${h.name} (${HOST_KIND_SHORT[h.kind]}, ${h.online ? `online` : `offline`})`
        : `${h.name} (${HOST_KIND_SHORT[h.kind]})`)

    const rows: RunOnOption[] = [
        { value: `auto`, label: `Any host (auto): any online host that offers the crew and the repository` },
        { value: `pix_sandbox`, label: `Any Keleustes Sandbox` },
        { value: `self_hosted`, label: `Any of your machines (belai rc)` },
        ...hosts.filter(h => opts.all || h.online).map(h => ({ value: `host:${h.id}`, label: hostLabel(h) })),
    ]

    if (current && !rows.some(r => r.value === current)) {
        const p = parseRunOn(current)
        const known = p.mode === `host` ? hosts.find(h => h.id.toLowerCase() === p.ref.toLowerCase()) : undefined

        rows.push({
            value: current,
            label: p.mode === `host`
                ? `${known ? known.name : p.ref.slice(0, 8)} (${known ? HOST_KIND_SHORT[known.kind] : `unknown host`}, ${known?.online ? `online` : `offline`})`
                : p.mode === `label` ? `Host labelled ${p.ref}` : current,
        })
    }

    return rows
}

/**
 * Whether a `runOn` value can land on a Keleustes Sandbox, so the sandbox settings apply:
 * auto and any sandbox can, any of your machines cannot, one host can when it is a
 * sandbox. A label, or a host the list does not know, might be one, so it counts.
 */
export const runOnCanUseSandbox = (value: Maybe, hosts: readonly RunOnHost[] = []): boolean => {
    const p = parseRunOn(value)

    if (p.mode === `self_hosted`) return false
    if (p.mode !== `host`) return true

    const known = hosts.find(h => h.id.toLowerCase() === p.ref.toLowerCase())

    return !known || known.kind === `pix_sandbox`
}

/** One line for the node card: where the crew runs. */
export const runOnText = (value: Maybe, hosts: readonly RunOnHost[] = []): string => {
    const p = parseRunOn(value)

    switch (p.mode) {
    case `pix_sandbox`: return `Keleustes Sandbox`
    case `self_hosted`: return `your machines (belai rc)`
    case `label`: return `host ${p.ref}`
    case `host`: return hosts.find(h => h.id.toLowerCase() === p.ref.toLowerCase())?.name ?? `host ${p.ref.slice(0, 8)}`
    default: return `any online host`
    }
}

/** The step's host as the run page words it: "Keleustes Sandbox: dev box". */
export const hostKindText = (host: { kind?: string; name?: string } | undefined | null): string => {
    if (!host) return ``

    const kind = host.kind === `pix_sandbox` || host.kind === `self_hosted` ? HOST_KIND_ONE[host.kind] : ``

    return [kind, host.name].filter(Boolean).join(`: `)
}

// ── firewall triggers ───────────────────────────────────────────────────────
// A firewall trigger starts a workflow on a package firewall, AI firewall or
// sandbox egress sighting (vdb-site docs/factory.md 14.2). The server decides
// what is new; the trigger names the source, its events and filters.

// github-risk is the fourth source: risky GitHub changes vdb-site records from
// webhooks and the audit log (vdb-site docs/github-risk-rules.md).
// github-posture fires when a GitHub misconfiguration rule with a fix template
// first fails (vdb-site docs/github-posture-rules.md).
export const FIREWALL_SOURCES = [`package-firewall`, `ai-firewall`, `egress`, `github-risk`, `github-posture`, `siem`] as const
export type FirewallSource = typeof FIREWALL_SOURCES[number]

export const FIREWALL_SOURCE_LABEL: Record<FirewallSource, string> = {
    'package-firewall': `Package firewall`,
    'ai-firewall': `AI firewall`,
    egress: `Sandbox egress`,
    'github-risk': `Risky GitHub events`,
    'github-posture': `GitHub misconfigurations`,
    siem: `Guardian triggers`,
}

/** The events each source may name, as vdb-site factoryFirewallEvents lists them. */
export const FIREWALL_EVENTS: Record<FirewallSource, readonly string[]> = {
    'package-firewall': [`package.first_seen`, `package.major_first_seen`, `package.blocked`],
    'ai-firewall': [`ai.capability_first_seen`, `ai.capability_held`, `ai.capability_hold_expired`, `ai.guardrail_repeat`],
    egress: [`egress.host_first_seen`, `egress.denied_repeat`],
    'github-risk': [`github.repo_made_public`,
        `github.repo_named_like_a_dump`,
        `github.first_workflow_change`,
        `github.write_deploy_key`,
        `github.protection_weakened`,
        `github.push_protection_bypassed`,
        `github.admin_added`,
        `github.broad_token_approved`,
        `github.history_rewritten`,
        `github.fork_on_self_hosted`,
        `github.release_retagged`,
        `github.audit_alarm`],
    'github-posture': [`posture.pwn_request`, `posture.script_injection`, `posture.unpinned_actions`, `posture.token_permissions`, `posture.missing_files`, `posture.settings_change`],
    siem: [`siem.fired`],
}

export const FIREWALL_EVENT_LABEL: Record<string, string> = {
    'package.first_seen': `a package the organisation has never used`,
    'package.major_first_seen': `a new major version of a sighted package`,
    'package.blocked': `the package firewall blocked or warned`,
    'ai.capability_first_seen': `a client, MCP server, tool or skill seen for the first time`,
    'ai.capability_held': `a capability held for review`,
    'ai.capability_hold_expired': `a hold that timed out`,
    'ai.guardrail_repeat': `a capability that keeps tripping a guardrail`,
    'egress.host_first_seen': `a host a sandbox asked for the first time`,
    'egress.denied_repeat': `a host a sandbox keeps being refused`,
    'github.repo_made_public': `a private repository made public`,
    'github.repo_named_like_a_dump': `a repository named like a worm's dump of stolen secrets`,
    'github.first_workflow_change': `someone's first workflow change, off the default branch`,
    'github.write_deploy_key': `a deploy key with write access added`,
    'github.protection_weakened': `branch protection or a ruleset removed or weakened`,
    'github.push_protection_bypassed': `secret scanning push protection bypassed`,
    'github.admin_added': `someone made admin or owner`,
    'github.broad_token_approved': `a fine-grained token with write access approved`,
    'github.history_rewritten': `a force push to the default branch, or a tag moved or deleted`,
    'github.fork_on_self_hosted': `a fork's pull request on a workflow with self-hosted runners`,
    'github.release_retagged': `a published release moved to another tag`,
    'github.audit_alarm': `a sensitive change in the organisation audit log`,
    'posture.pwn_request': `a privileged workflow that checks out pull request code`,
    'posture.script_injection': `untrusted input expanded inside a script`,
    'posture.unpinned_actions': `a third-party action not pinned to a commit`,
    'posture.token_permissions': `a workflow token wider than it needs`,
    'posture.missing_files': `SECURITY.md, CODEOWNERS or dependabot.yml missing`,
    'posture.settings_change': `a repository or organisation setting weakened`,
    'siem.fired': `a Guardian trigger fired with rows`,
}

/** The package firewall's ecosystem ids a trigger may narrow to (package-firewall internal/ecosystem). */
export const FIREWALL_ECOSYSTEMS = [`go`,
    `npm`,
    `pypi`,
    `cargo`,
    `gem`,
    `hex`,
    `pub`,
    `maven`,
    `nuget`,
    `composer`,
    `conan`,
    `conda`,
    `cran`,
    `julia`,
    `oci`,
    `debian`,
    `rpm`,
    `alpine`,
    `helm`,
    `chef`,
    `terraform`,
    `aur`,
    `arch`,
    `homebrew`,
    `homebrew-bottle`] as const
export const CAPABILITY_KINDS = [`tool`, `mcp_server`, `skill`, `client`] as const

/** A Guardian fire's category, provider and table (siem worker/src/triggers/model.ts CATEGORY and providerOf). */
export const SIEM_CATEGORIES = [`network`, `dns`, `waf`, `http`, `cloud_audit`, `vulnetix`, `other`] as const
export const SIEM_PROVIDERS = [`aws`, `cloudflare`, `vulnetix`, `mixed`] as const
export const SIEM_TABLES = [`net_events`, `dns_events`, `waf_events`, `http_events`, `cloud_audit`, `product_events`] as const
export const NEW_TO_SCOPES = [`org`, `repo`] as const

const REPO_NAME = /^[A-Za-z0-9_.-]{1,100}\/[A-Za-z0-9_.-]{1,100}$/

const isFirewallSource = (s: string): s is FirewallSource => (FIREWALL_SOURCES as readonly string[]).includes(s)

/** A short line for the node card: what the firewall trigger waits for. */
export const firewallSummary = (config: NodeConfig): string => {
    const source = typeof config.source === `string` && isFirewallSource(config.source) ? config.source : ``
    if (!source) return `firewall`
    const events = strList(config.events)
    const parts = [FIREWALL_SOURCE_LABEL[source]]

    if (events.length) parts.push(events.join(`/`))
    if (config.newTo === `repo`) parts.push(`new to the repository`)
    const eco = strList(config.ecosystems)

    if (eco.length) parts.push(eco.join(`, `))

    return parts.join(` `)
}

/** A firewall trigger's shape checks, with the server's codes (vdb-site firewallConditions). `warnings` are not errors. */
export const firewallIssues = (config: NodeConfig, base: string): { errors: TriggerIssue[]; warnings: TriggerIssue[] } => {
    const errors: TriggerIssue[] = []
    const warnings: TriggerIssue[] = []
    const add = (to: TriggerIssue[], path: string, key: MessageKey, params: MessageParams = {}): void => { to.push({ path, code: codeOf(key), key, params }) }
    const source = typeof config.source === `string` ? config.source : ``

    if (!source) add(errors, `${base}.source`, `required:choice`, { field: fieldLabel(`source`) })
    else if (!isFirewallSource(source)) add(errors, `${base}.source`, `invalid_enum`, { field: fieldLabel(`source`), options: FIREWALL_SOURCES.join(`, `) })
    if (isFirewallSource(source)) {
        const allowed = FIREWALL_EVENTS[source]

        for (const e of strList(config.events)) if (!allowed.includes(e)) add(errors, `${base}.events`, `invalid_enum`, { field: fieldLabel(`events`), options: allowed.join(`, `) })
    }
    const newTo = typeof config.newTo === `string` ? config.newTo : ``

    if (newTo && !(NEW_TO_SCOPES as readonly string[]).includes(newTo)) add(errors, `${base}.newTo`, `invalid_enum`, { field: fieldLabel(`newTo`), options: NEW_TO_SCOPES.join(`, `) })
    if (newTo === `repo`) {
        if (source !== `package-firewall`) add(errors, `${base}.newTo`, `new_to_package_only`)
        else add(warnings, `${base}.newTo`, `new_to_needs_repo_credential`)
    }
    for (const e of strList(config.ecosystems)) if (!(FIREWALL_ECOSYSTEMS as readonly string[]).includes(e)) add(errors, `${base}.ecosystems`, `invalid_enum`, { field: fieldLabel(`ecosystems`), options: FIREWALL_ECOSYSTEMS.join(`, `) })
    for (const k of strList(config.kinds)) if (!(CAPABILITY_KINDS as readonly string[]).includes(k)) add(errors, `${base}.kinds`, `invalid_enum`, { field: fieldLabel(`kinds`), options: CAPABILITY_KINDS.join(`, `) })
    for (const [key, allowed] of [[`categories`, SIEM_CATEGORIES], [`providers`, SIEM_PROVIDERS], [`tables`, SIEM_TABLES]] as const) {
        for (const v of strList(config[key])) if (!(allowed as readonly string[]).includes(v)) add(errors, `${base}.${key}`, `invalid_enum`, { field: fieldLabel(key), options: allowed.join(`, `) })
    }
    for (const [key, need] of [[`ecosystems`, `package-firewall`], [`kinds`, `ai-firewall`], [`sandboxes`, `egress`], [`categories`, `siem`], [`providers`, `siem`], [`triggers`, `siem`], [`tables`, `siem`]] as const) {
        if (strList(config[key]).length && source && source !== need) add(errors, `${base}.${key}`, `firewall_condition_unsupported_source`, { field: fieldLabel(key), source: need })
    }
    const repo = typeof config.ticketRepo === `string` ? config.ticketRepo : ``

    if (repo && !REPO_NAME.test(repo)) add(errors, `${base}.ticketRepo`, `invalid_repo`, { repo })
    const runs = config.maxRunsPerHour

    if (runs !== undefined && runs !== null && (typeof runs !== `number` || !Number.isInteger(runs) || runs < MAX_RUNS_RANGE.min || runs > MAX_RUNS_RANGE.max)) {
        add(errors, `${base}.maxRunsPerHour`, `out_of_range`, { field: fieldLabel(`maxRunsPerHour`), min: MAX_RUNS_RANGE.min, max: MAX_RUNS_RANGE.max })
    }

    return { errors, warnings }
}
