// The words and rules behind the Sensors page (/resolve/sensor): what a
// hold, an action and a sensor's state are called, how long a hold has left,
// what a sensor can actually enforce, and the body of each decision. Pure, so
// the page and its test share one definition. API: vdb-site
// docs/runtime-sensor-api.md.
import { parseMetrics, type SensorMetrics } from './sensor-metrics'

type PillTone = 'ok' | 'busy' | 'wait' | 'warn' | 'err' | 'muted'

export type RuntimeComputeKind = 'ec2' | 'emr' | 'eks-node' | 'ecs-ec2' | 'ecs-fargate' | 'lambda' | 'host'
export type RuntimeMode = 'monitor' | 'guard' | 'enforce'
export type RuntimeAction = 'allowed' | 'held' | 'blocked' | 'killed' | 'quarantined'
export type RuntimeResolution = '' | 'pending' | 'confirmed_block' | 'false_positive' | 'allowed_once' | 'expired'
export type RuntimeVerdict = 'block' | 'allow' | 'promote' | 'demote' | 'mode'

/** Sensor provisioning (vdb-site docs/sensor-provisioning-api.md); words in src/shared/sensor-provisioning.ts. */
export type TamperState = 'ok' | 'stopped' | 'silent' | 'revoked'

export interface RuntimeCapabilities {
    ebpf?: boolean
    bpfLsm?: boolean
    ptrace?: boolean
    /** The seccomp exec guard (vulnesis-sensor run): refuses execs of the workload it started. */
    seccomp?: boolean
    proxy?: boolean
    dns?: boolean
}

export interface RuntimeSensor {
    uuid: string
    sensorKey: string
    computeKind: RuntimeComputeKind
    resourceArn?: string
    hostname: string
    mode: RuntimeMode
    version: string
    kernelVersion?: string
    capabilities: RuntimeCapabilities
    lastSeenAt: number
    createdAt: number
    rulesCompiled: number
    rulesRejected: number
    rulesBlocking: number

    /** Set once the sensor enrolled through a provisioning profile. */
    deviceUuid?: string

    /** The person who enrolled it; empty for an MDM enroll or a hand-written env file. */
    enrolledBy?: string
    profileName?: string

    /** Absent from a site that predates provisioning. */
    tamperState?: TamperState
    tamperDetail?: string

    /** Where the host's findings are filed, and where its vulnerability analysis is. */
    repoName?: string
    analysisState?: string
    analysedAt?: number

    /** The device's last self-update, as its sensor reported it; null when none. */
    updateState: SensorUpdateState | null

    /** Open findings under repoName; null when the site did not count them. */
    openFindings: number | null

    /** The latest heartbeat's performance figures; null from a sensor or site that sends none. */
    metrics: SensorMetrics | null
}

export interface RuntimeEvent {
    uuid: string
    sensorUuid: string
    hostname: string
    computeKind: RuntimeComputeKind
    ruleTable: string
    ruleUuid: string
    lane: string
    subjectKind: string
    subject: string
    action: RuntimeAction
    holdExpiresAt?: number
    resolution?: RuntimeResolution
    resolvedBy?: string
    detail: Record<string, string | number | boolean | null>
    observedAt: number
}

export interface RuntimeDecisionBody {
    ruleTable: string
    ruleUuid: string
    sensorScope: string
    subject: string
    verdict: RuntimeVerdict
    value?: string
    eventUuid?: string
    until?: number
}

export const COMPUTE_KIND_LABELS: Record<RuntimeComputeKind, string> = {
    'ec2': 'EC2',
    'emr': 'EMR node',
    'eks-node': 'EKS node',
    'ecs-ec2': 'ECS on EC2',
    'ecs-fargate': 'Fargate task',
    'lambda': 'Lambda',
    'host': 'Host',
}

export const MODE_LABELS: Record<RuntimeMode, string> = {
    monitor: 'Monitor',
    guard: 'Guard',
    enforce: 'Enforce',
}

/** What each mode promises, for the mode switch's help line. */
export const MODE_HELP: Record<RuntimeMode, string> = {
    monitor: 'Reports every match. Blocks nothing.',
    guard: 'Holds a match on a rule safe to block until you confirm or release it. Holds lapse to allow.',
    enforce: 'Blocks matches on rules that start in block mode. Everything else is reported.',
}

const ACTION_VIEW: Record<RuntimeAction, { label: string, tone: PillTone }> = {
    allowed: { label: 'Allowed', tone: 'muted' },
    held: { label: 'Held', tone: 'wait' },
    blocked: { label: 'Blocked', tone: 'ok' },
    killed: { label: 'Process stopped', tone: 'ok' },
    quarantined: { label: 'Quarantined', tone: 'ok' },
}

export const actionView = (action: string): { label: string, tone: PillTone } =>
    ACTION_VIEW[action as RuntimeAction] ?? { label: action, tone: 'muted' }

const RESOLUTION_VIEW: Record<Exclude<RuntimeResolution, ''>, { label: string, tone: PillTone }> = {
    pending: { label: 'Waiting on you', tone: 'wait' },
    confirmed_block: { label: 'Block confirmed', tone: 'ok' },
    false_positive: { label: 'False positive', tone: 'muted' },
    allowed_once: { label: 'Allowed once', tone: 'muted' },
    expired: { label: 'Hold lapsed, allowed', tone: 'warn' },
}

export const resolutionView = (resolution: string | undefined): { label: string, tone: PillTone } | null => {
    if (!resolution) return null

    return RESOLUTION_VIEW[resolution as Exclude<RuntimeResolution, ''>] ?? { label: resolution, tone: 'muted' }
}

/** "4m 05s left", or "lapsed" once the clock has run out. */
export const holdRemaining = (holdExpiresAt: number | undefined, now: number): string => {
    if (!holdExpiresAt) return ''
    const ms = holdExpiresAt - now

    if (ms <= 0) return 'lapsed'
    const total = Math.ceil(ms / 1000)
    const minutes = Math.floor(total / 60)
    const seconds = total % 60

    if (minutes >= 60) return `${Math.floor(minutes / 60)}h ${String(minutes % 60).padStart(2, '0')}m left`

    return minutes > 0 ? `${minutes}m ${String(seconds).padStart(2, '0')}s left` : `${seconds}s left`
}

/** Seconds of silence after which a sensor is called stale, then offline. */
const STALE_AFTER = 5 * 60 * 1000
const OFFLINE_AFTER = 30 * 60 * 1000

export const sensorHealth = (lastSeenAt: number, now: number): { label: string, tone: PillTone } => {
    const age = now - lastSeenAt

    if (age < STALE_AFTER) return { label: 'Reporting', tone: 'ok' }
    if (age < OFFLINE_AFTER) return { label: 'Quiet', tone: 'warn' }

    return { label: 'Not reporting', tone: 'err' }
}

/**
 * What a sensor can do on its host, in words. A sensor that cannot enforce
 * says so: guard and enforce on such a host only report, and the page must not
 * imply otherwise.
 */
export const enforcementView = (sensor: Pick<RuntimeSensor, 'capabilities' | 'computeKind'>): { canBlock: boolean, means: string[] } => {
    const c = sensor.capabilities ?? {}
    const means: string[] = []

    if (c.proxy) means.push('requests through its proxy')
    if (c.dns) means.push('DNS lookups')
    if (c.bpfLsm) means.push('process starts and file opens in the kernel')
    else if (c.seccomp) means.push('process starts in the workload it started')
    else if (c.ptrace) means.push('process starts it traces')
    if (c.ebpf && !c.bpfLsm) means.push('detection only for kernel events (no BPF LSM on this kernel)')

    const canBlock = Boolean(c.proxy || c.dns || c.bpfLsm || c.seccomp || c.ptrace)

    return { canBlock, means }
}

export interface FleetSummary {
    total: number
    reporting: number
    byKind: { kind: RuntimeComputeKind, label: string, count: number }[]
    byMode: Record<RuntimeMode, number>
    cannotBlock: number
}

export const fleetSummary = (sensors: RuntimeSensor[], now: number): FleetSummary => {
    const kinds = new Map<RuntimeComputeKind, number>()
    const byMode: Record<RuntimeMode, number> = { monitor: 0, guard: 0, enforce: 0 }
    let reporting = 0
    let cannotBlock = 0

    for (const s of sensors) {
        kinds.set(s.computeKind, (kinds.get(s.computeKind) ?? 0) + 1)
        if (s.mode in byMode) byMode[s.mode]++
        if (sensorHealth(s.lastSeenAt, now).tone === 'ok') reporting++
        if (s.mode !== 'monitor' && !enforcementView(s).canBlock) cannotBlock++
    }

    const byKind = [...kinds.entries()]
        .map(([kind, count]) => ({ kind, label: COMPUTE_KIND_LABELS[kind] ?? kind, count }))
        .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label))

    return { total: sensors.length, reporting, byKind, byMode, cannotBlock }
}

// ── decisions ───────────────────────────────────────────────────────────────

/** Keep this block until a patch lands. 90 days, as a recorded control lasts. */
export const BLOCK_LIFE_MS = 90 * 24 * 60 * 60 * 1000

export const confirmBlock = (event: RuntimeEvent, now: number): RuntimeDecisionBody => ({
    ruleTable: event.ruleTable,
    ruleUuid: event.ruleUuid,
    sensorScope: '*',
    subject: '*',
    verdict: 'block',
    eventUuid: event.uuid,
    until: now + BLOCK_LIFE_MS,
})

/** The rule misfired: allow what it matches, everywhere. */
export const markFalsePositive = (event: RuntimeEvent): RuntimeDecisionBody => ({
    ruleTable: event.ruleTable,
    ruleUuid: event.ruleUuid,
    sensorScope: '*',
    subject: '*',
    verdict: 'allow',
    eventUuid: event.uuid,
})

/** Release this one subject on this one sensor; the rule keeps holding others. */
export const allowOnce = (event: RuntimeEvent): RuntimeDecisionBody => ({
    ruleTable: event.ruleTable,
    ruleUuid: event.ruleUuid,
    sensorScope: event.sensorUuid,
    subject: event.subject,
    verdict: 'allow',
    eventUuid: event.uuid,
})

export const modeChange = (sensorUuid: string, mode: RuntimeMode): RuntimeDecisionBody => ({
    ruleTable: '',
    ruleUuid: '',
    sensorScope: sensorUuid,
    subject: '*',
    verdict: 'mode',
    value: mode,
})

// ── a rule on the fleet ─────────────────────────────────────────────────────

export interface RuntimeRuleStat {
    ruleTable: string
    ruleUuid: string
    sensorsLoaded: number
    sensorsBlocking: number
    sensorsRejected: number
    hits: number
    blocked: number
    falsePositives: number
}

const plural = (n: number, one: string, many: string): string => `${n} ${n === 1 ? one : many}`

/**
 * What a rule is doing on the fleet, in sentences, for the defence inspector.
 * "Protecting" is said only where a sensor compiled the rule and runs it in
 * block mode; a rule loaded in log mode is "watching".
 */
export const ruleStatLines = (stat: RuntimeRuleStat | null): { headline: string, tone: PillTone, lines: string[] } => {
    if (!stat || (stat.sensorsLoaded === 0 && stat.sensorsRejected === 0 && stat.hits === 0)) {
        return { headline: 'Not running on any sensor', tone: 'muted', lines: ['Add it to a feed your sensors subscribe to.'] }
    }

    const lines: string[] = []
    let headline: string
    let tone: PillTone

    if (stat.sensorsBlocking > 0) {
        headline = `Protecting on ${plural(stat.sensorsBlocking, 'sensor', 'sensors')}`
        tone = 'ok'
        const watching = stat.sensorsLoaded - stat.sensorsBlocking

        if (watching > 0) lines.push(`Watching only on ${plural(watching, 'other sensor', 'other sensors')}, where it runs in log mode.`)
    } else if (stat.sensorsLoaded > 0) {
        headline = `Watching on ${plural(stat.sensorsLoaded, 'sensor', 'sensors')}`
        tone = 'wait'
        lines.push('It runs in log mode everywhere, so it reports matches and blocks nothing.')
    } else {
        headline = 'Not running on any sensor'
        tone = 'warn'
    }
    if (stat.sensorsRejected > 0) {
        lines.push(`${plural(stat.sensorsRejected, 'sensor', 'sensors')} could not compile it. The Sensors page says why.`)
    }
    if (stat.hits > 0) {
        lines.push(`In the last 30 days: ${plural(stat.hits, 'match', 'matches')}, ${stat.blocked} blocked, ${plural(stat.falsePositives, 'false positive', 'false positives')}.`)
    } else if (stat.sensorsLoaded > 0) {
        lines.push('No matches in the last 30 days.')
    }

    return { headline, tone, lines }
}

// ── a package in memory ─────────────────────────────────────────────────────

export interface RuntimePackageRow {
    sensorUuid: string
    hostname: string
    computeKind: RuntimeComputeKind
    resourceArn?: string
    name: string
    version: string
    ecosystem: string
    state: 'loaded' | 'stale-loaded'
    processes: number
    examples: string[]
    reportedAt: number
}

/**
 * Whether a finding's package is in memory, in words. An empty answer means
 * no sensor reported it loaded, which is not the same as not installed, and
 * the words say so.
 */
export const packageEvidenceView = (rows: RuntimePackageRow[]): { headline: string, tone: PillTone, lines: string[] } => {
    if (rows.length === 0) {
        return {
            headline: 'No sensor reports it loaded',
            tone: 'muted',
            lines: ['Either nothing running maps it, or no sensor watches the hosts it is on.'],
        }
    }
    const stale = rows.filter(r => r.state === 'stale-loaded')
    const hosts = new Set(rows.map(r => r.hostname || r.sensorUuid)).size
    const lines: string[] = []

    if (stale.length > 0) {
        lines.push(`${plural(stale.length, 'host runs', 'hosts run')} a copy that was replaced on disk. Restart the processes there: an upgrade on disk does not reach code already in memory.`)
    }
    const execs = [...new Set(rows.flatMap(r => r.examples))].slice(0, 5)

    if (execs.length > 0) lines.push(`Mapped by ${execs.join(', ')}.`)

    return {
        headline: `Loaded on ${plural(hosts, 'host', 'hosts')}`,
        tone: stale.length > 0 ? 'warn' : 'err',
        lines,
    }
}

// ── parsing ─────────────────────────────────────────────────────────────────

export const parsePackages = (body: Json | null | undefined): RuntimePackageRow[] => {
    const list = obj(body ?? null).packages

    if (!Array.isArray(list)) return []

    return list.map(raw => {
        const p = obj(raw)

        return {
            sensorUuid: str(p.sensorUuid),
            hostname: str(p.hostname),
            computeKind: str(p.computeKind) as RuntimeComputeKind,
            resourceArn: str(p.resourceArn) || undefined,
            name: str(p.name),
            version: str(p.version),
            ecosystem: str(p.ecosystem),
            state: (str(p.state) === 'stale-loaded' ? 'stale-loaded' : 'loaded') as RuntimePackageRow['state'],
            processes: num(p.processes),
            examples: Array.isArray(p.examples) ? p.examples.filter((x): x is string => typeof x === 'string') : [],
            reportedAt: num(p.reportedAt),
        }
    }).filter(p => p.sensorUuid !== '')
}

export const parseRuleStats = (body: Json | null | undefined): RuntimeRuleStat[] => {
    const list = obj(body ?? null).rules

    if (!Array.isArray(list)) return []

    return list.map(raw => {
        const s = obj(raw)

        return {
            ruleTable: str(s.ruleTable),
            ruleUuid: str(s.ruleUuid),
            sensorsLoaded: num(s.sensorsLoaded),
            sensorsBlocking: num(s.sensorsBlocking),
            sensorsRejected: num(s.sensorsRejected),
            hits: num(s.hits),
            blocked: num(s.blocked),
            falsePositives: num(s.falsePositives),
        }
    }).filter(s => s.ruleUuid !== '')
}

type Json = string | number | boolean | null | Json[] | { [k: string]: Json }

const str = (v: Json | undefined): string => (typeof v === 'string' ? v : '')
const num = (v: Json | undefined): number => (typeof v === 'number' && Number.isFinite(v) ? v : 0)
const obj = (v: Json | undefined): Record<string, Json> =>
    (v !== null && typeof v === 'object' && !Array.isArray(v) ? v : {})

const flatDetail = (v: Json | undefined): Record<string, string | number | boolean | null> => {
    const out: Record<string, string | number | boolean | null> = {}

    for (const [k, value] of Object.entries(obj(v))) {
        if (value === null) out[k] = null
        else if (typeof value !== 'object') out[k] = value
    }

    return out
}

const TAMPER_STATES: readonly TamperState[] = ['ok', 'stopped', 'silent', 'revoked']

export const parseSensors = (body: Json | null | undefined): RuntimeSensor[] => {
    const list = obj(body ?? null).sensors

    if (!Array.isArray(list)) return []

    return list.map(raw => {
        const s = obj(raw)
        const caps = obj(s.capabilities)
        const mode = str(s.mode) as RuntimeMode

        return {
            uuid: str(s.uuid),
            sensorKey: str(s.sensorKey),
            computeKind: str(s.computeKind) as RuntimeComputeKind,
            resourceArn: str(s.resourceArn) || undefined,
            hostname: str(s.hostname),
            mode: mode in MODE_LABELS ? mode : 'monitor',
            version: str(s.version),
            kernelVersion: str(s.kernelVersion) || undefined,
            capabilities: {
                ebpf: caps.ebpf === true,
                bpfLsm: caps.bpfLsm === true,
                ptrace: caps.ptrace === true,
                seccomp: caps.seccomp === true,
                proxy: caps.proxy === true,
                dns: caps.dns === true,
            },
            lastSeenAt: num(s.lastSeenAt),
            createdAt: num(s.createdAt),
            rulesCompiled: num(s.rulesCompiled),
            rulesRejected: num(s.rulesRejected),
            rulesBlocking: num(s.rulesBlocking),
            deviceUuid: str(s.deviceUuid) || undefined,
            enrolledBy: str(s.enrolledBy) || undefined,
            profileName: str(s.profileName) || undefined,
            tamperState: TAMPER_STATES.includes(str(s.tamperState) as TamperState) ? str(s.tamperState) as TamperState : undefined,
            tamperDetail: str(s.tamperDetail) || undefined,
            metrics: parseMetrics(s.metrics),
            repoName: str(s.repoName) || undefined,
            analysisState: str(s.analysisState) || undefined,
            analysedAt: num(s.analysedAt) || undefined,
            updateState: parseUpdateState(s.updateState),
            openFindings: typeof s.openFindings === 'number' ? s.openFindings : null,
        }
    }).filter(s => s.uuid !== '')
}

const PASS_LABELS: Record<string, string> = {
    inventory: 'inventory',
    feeds: 'rule feeds',
    config: 'profile config',
    hostchecks: 'host checks',
    events: 'event posts',
}

/**
 * One line on what a sensor costs its host: memory, average CPU over its
 * uptime (of one core), and the last inventory's run time. A pass whose last
 * run failed is named with its error, since a sensor failing quietly looks
 * the same as one with nothing to say.
 */
export const sensorFootprint = (m: SensorMetrics | null | undefined): { line: string, failing: string[] } | null => {
    if (!m) return null
    const parts = [`${Math.round(m.rssBytes / (1024 * 1024))} MB memory`]
    if (m.uptimeSec > 0) {
        const pct = (m.cpuSec / m.uptimeSec) * 100
        parts.push(`${pct < 0.1 ? 'under 0.1' : pct.toFixed(1)}% CPU`)
    }
    const inv = m.passes.inventory
    if (inv?.runs) parts.push(`inventory ${inv.durationMs < 1000 ? `${inv.durationMs} ms` : `${(inv.durationMs / 1000).toFixed(1)} s`}`)
    const failing = Object.entries(m.passes)
        .filter(([, p]) => !p.ok && p.runs > 0)
        .map(([name, p]) => `${PASS_LABELS[name] ?? name} failing${p.error ? `: ${p.error}` : ''}`)

    return { line: parts.join(' \u00b7 '), failing }
}

export const parseEvents = (body: Json | null | undefined): RuntimeEvent[] => {
    const list = obj(body ?? null).events

    if (!Array.isArray(list)) return []

    return list.map(raw => {
        const e = obj(raw)

        return {
            uuid: str(e.uuid),
            sensorUuid: str(e.sensorUuid),
            hostname: str(e.hostname),
            computeKind: str(e.computeKind) as RuntimeComputeKind,
            ruleTable: str(e.ruleTable),
            ruleUuid: str(e.ruleUuid),
            lane: str(e.lane),
            subjectKind: str(e.subjectKind),
            subject: str(e.subject),
            action: str(e.action) as RuntimeAction,
            holdExpiresAt: num(e.holdExpiresAt) || undefined,
            resolution: (str(e.resolution) || undefined) as RuntimeResolution | undefined,
            resolvedBy: str(e.resolvedBy) || undefined,
            detail: flatDetail(e.detail),
            observedAt: num(e.observedAt),
        }
    }).filter(e => e.uuid !== '')
}

/** A device's last self-update, as the guard recorded it. */
export interface SensorUpdateState {
    state: 'pending' | 'ok' | 'rolled_back' | 'failed'
    from: string
    to: string
    reason: string
}

const UPDATE_STATES = ['pending', 'ok', 'rolled_back', 'failed'] as const

export const parseUpdateState = (raw: Json | undefined): SensorUpdateState | null => {
    const o = obj(raw ?? null)
    const state = str(o.state)

    if (!(UPDATE_STATES as readonly string[]).includes(state)) return null

    return { state: state as SensorUpdateState['state'], from: str(o.from), to: str(o.to), reason: str(o.reason) }
}

export interface HostPill {
    tone: 'ok' | 'busy' | 'wait' | 'warn' | 'err' | 'muted'
    label: string
    title: string
}

/** What the sensor list says about a host's findings, its analysis and its last update. */
export const hostPills = (s: Pick<RuntimeSensor, 'openFindings' | 'analysisState' | 'updateState'>): HostPill[] => {
    const out: HostPill[] = []

    if (s.openFindings !== null) {
        out.push(s.openFindings > 0
            ? { tone: 'warn', label: `${s.openFindings} open ${s.openFindings === 1 ? 'finding' : 'findings'}`, title: 'Open findings on this host\'s packages.' }
            : { tone: 'ok', label: 'No open findings', title: 'No open findings on this host\'s checked packages.' })
    }
    switch (s.analysisState) {
    case 'queued':
    case 'running':
        out.push({ tone: 'busy', label: 'Being checked', title: 'The host\'s packages are being checked for vulnerabilities.' })
        break
    case 'failed':
        out.push({ tone: 'err', label: 'Check failed', title: 'The last vulnerability check failed; it is retried automatically.' })
        break
    case 'too_large':
    case 'unsupported':
        out.push({ tone: 'wait', label: 'Not checked', title: 'This host\'s packages cannot be checked for vulnerabilities. Open Packages for the reason.' })
        break
    }
    const u = s.updateState

    if (u?.state === 'rolled_back') {
        out.push({ tone: 'err', label: `Rolled back ${u.to}`, title: `The update from ${u.from} to ${u.to} was rolled back${u.reason ? `: ${u.reason}` : ''}. ${u.to} is not taken again; a newer release is.` })
    } else if (u?.state === 'failed') {
        out.push({ tone: 'err', label: 'Update failed', title: `The update from ${u.from} to ${u.to} failed${u.reason ? `: ${u.reason}` : ''}.` })
    } else if (u?.state === 'pending') {
        out.push({ tone: 'busy', label: `Updating to ${u.to}`, title: `Updating from ${u.from} to ${u.to}; it counts once the new version reports.` })
    }

    return out
}

/** The runtime package ecosystem an OS purl names (deb, rpm, apk, arch), or '' for any other purl. */
export const runtimeEcosystem = (purl: string): string => {
    const m = /^pkg:(deb|rpm|apk|alpm)\//i.exec(purl.trim())

    if (!m) return ''
    const t = m[1].toLowerCase()

    return t === 'alpm' ? 'arch' : t
}
