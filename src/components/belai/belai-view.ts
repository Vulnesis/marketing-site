// View helpers for Belai transcripts: the shapes of the records a Belai host
// writes (belai/docs/session-sync.md, "What the session records"), syntax
// highlighting, and the pass that turns committed lines into rows.
//
// Everything here reads what the host wrote. Nothing is composed: a running
// tool is a tool_start the host recorded, a closed question is an ask_answer
// the host recorded.
import hljs from '@/lib/hljs'
import type { BelaiAnswer, BelaiAskKind, BelaiEntry } from '@/composables/useBelaiSessions'
import type { BelaiShellView } from './belai-shell'
import { collectShellViews } from './belai-shell'
import { formatTokens } from '@shared/builtin-quota'

// ── Record shapes ────────────────────────────────────────────────────────

export interface BelaiWireRow {
    op: '+' | '-' | ' ' | '…'
    o?: number
    n?: number
    t?: string
    e?: [number, number][]
}

export interface BelaiWireFile {
    path: string
    created?: boolean
    deleted?: boolean
    binary?: boolean
    truncated?: boolean
    adds: number
    dels: number
    rows?: BelaiWireRow[]
    clipped?: number
}

export interface BelaiWireDiff {
    files?: BelaiWireFile[]
    unavailable?: string
}

export interface BelaiQuestionOption { label: string; description?: string }
export interface BelaiQuestionGroup { context: string; multi?: boolean; options: BelaiQuestionOption[] }
export interface BelaiQuestionnaire { groups: BelaiQuestionGroup[] }

export interface BelaiWireAnswer { group: number; chosen?: number[]; note?: string; skipped?: boolean }

export interface BelaiAsk {
    id: string
    kind: BelaiAskKind
    content: string
    timestamp: number
    tool?: string
    subject?: string
    args?: string
    rule?: string
    diff?: BelaiWireDiff
    questionnaire?: BelaiQuestionnaire
    planName?: string
    planPath?: string
    plan?: string

    /** The plan-review choices the host offers; absent from older hosts, which offer all four. */
    options?: string[]

    /** The models an approval may execute on, the session's own first; absent when the host cannot switch. */
    models?: BelaiPlanModel[]

    /** What each approve route re-sends, in approximate tokens. */
    estimates?: BelaiPlanEstimates

    /** A relay review's handoff note and the direction it was drafted with. */
    relayText?: string
    relayDirection?: string
}

/** A model a plan review offers to execute on (belai webask.PlanModel). */
export interface BelaiPlanModel {
    provider: string
    model: string
    label?: string
    contextWindow?: number
    current?: boolean
    fast?: boolean
}

/**
 * What approving re-sends (belai planest.Estimate): the plan joins the system
 * prompt, so the first execute request misses the cache. `here` re-sends the
 * history and the plan, `new` only the system prompt, tools and plan.
 */
export interface BelaiPlanEstimates { plan: number; base?: number; here?: number; new: number }

export interface BelaiAskResolution {
    source: 'host' | 'web'
    content: string
    closed: boolean
    cancelled: boolean
    declined: boolean
    decision?: string
    planChoice?: string

    /** The model an approved plan executes on, `provider/model`. */
    planModel?: string
    answers?: BelaiWireAnswer[]
    timestamp: number
}

export interface BelaiToolCall { id: string; name: string; args: string }

export interface BelaiToolView {
    id: string
    name: string
    args: string
    startedAt: number
    /** The result line, once it has landed. */
    result?: BelaiEntry
    subagent?: string
}

export interface BelaiDecisionView {
    entry: BelaiEntry
    hidden: boolean
}

export type BelaiRow =
    /** `retry`: the host sent the prompt again after it interrupted its turn (meta.retry_of, a branch switch). */
    | { kind: 'user'; key: string; entry: BelaiEntry; retry: boolean }
    | { kind: 'model'; key: string; entry: BelaiEntry }
    | { kind: 'reasoning'; key: string; entry: BelaiEntry }
    | { kind: 'group'; key: string; tools: BelaiToolView[]; decisions: BelaiDecisionView[]; notes: BelaiEntry[]; order: string[] }
    | { kind: 'shell'; key: string; entry: BelaiEntry; shell: BelaiShellView }
    | { kind: 'ask'; key: string; ask: BelaiAsk; resolution?: BelaiAskResolution }
    | { kind: 'report'; key: string; entry: BelaiEntry }
    | { kind: 'completion'; key: string; entry: BelaiEntry }
    | { kind: 'error'; key: string; entry: BelaiEntry }
    | { kind: 'summary'; key: string; entry: BelaiEntry }
    | { kind: 'turn'; key: string; entry: BelaiEntry }
    | { kind: 'vuln'; key: string; entry: BelaiEntry }
    | { kind: 'permission'; key: string; entry: BelaiEntry; permission: BelaiPermissionView }
    | { kind: 'a2a'; key: string; entry: BelaiEntry; a2a: BelaiA2AView }

// ── A2A messaging ────────────────────────────────────────────────────────

/** The transcript entries the harness writes for A2A messaging (agent broadcasts, direct messages, replies, acks). */
export const A2A_ENTRY_TYPES = [
    'a2a_broadcast_out',
    'a2a_broadcast_in',
    'a2a_message_out',
    'a2a_message_in',
    'a2a_reply_out',
    'a2a_reply_in',
    'a2a_ack',
    'a2a_state',
] as const

export type BelaiA2AEntryType = typeof A2A_ENTRY_TYPES[number]

const A2A_SET: ReadonlySet<string> = new Set(A2A_ENTRY_TYPES)

export const isA2AEntry = (e: Pick<BelaiEntry, 'type'>): boolean => A2A_SET.has(e.type)

/** What an A2A row says: sent or received, the act, the peer's Agent Card and the work it is about. */
export interface BelaiA2AView {
    type: BelaiA2AEntryType
    act: 'broadcast' | 'message' | 'reply' | 'ack' | 'state'
    direction: 'out' | 'in' | 'none'
    messageId: string
    contextId: string
    referenceMessageId: string
    peer: { agentId: string; sessionId: string; hostId: string; profile: string }
    work: { repo: string; branch: string; files: string[]; pr: string; ticket: string }

    /** An ack's decision (ignore, adjust, todo, wait, message) and its one-line reason. */
    decision: string
    reason: string

    /** The message text for a message or reply, or the harness summary. */
    text: string

    /** The tools the receiver's side-turn ran while writing a reply (RepoMemoryRead, RepoMemoryWrite), from meta.tools. */
    tools: { name: string; subject: string }[]
}

/** A tool that reads or writes repository memory. */
export const isRepoMemoryTool = (name: string): boolean => /^RepoMemory/.test(name)

const metaText = (e: BelaiEntry, k: string): string => {
    const v = e.meta?.[k]

    if (typeof v === 'string') return v
    if (typeof v === 'number' && Number.isFinite(v)) return String(v)

    return ''
}

/** The A2A view of an a2a_* entry; null for any other entry. */
export const a2aOf = (e: BelaiEntry): BelaiA2AView | null => {
    if (!isA2AEntry(e)) return null
    const type = e.type as BelaiA2AEntryType
    const raw = e.meta?.files
    const files: string[] = Array.isArray(raw) ? raw.filter((f): f is string => typeof f === 'string' && f !== '') : []
    const rawTools = e.meta?.tools
    const tools = (Array.isArray(rawTools) ? rawTools : []).flatMap((t): { name: string; subject: string }[] => {
        if (!t || typeof t !== 'object' || typeof t.name !== 'string' || !t.name) return []

        return [{ name: t.name, subject: typeof t.subject === 'string' ? t.subject : '' }]
    })
    const act: BelaiA2AView['act'] = type === 'a2a_ack' ? 'ack' : type === 'a2a_state' ? 'state' : type.split('_')[1] as 'broadcast' | 'message' | 'reply'
    const direction: BelaiA2AView['direction'] = type.endsWith('_out') ? 'out' : type.endsWith('_in') ? 'in' : 'none'

    return {
        type, act, direction,
        messageId: metaText(e, 'messageId'),
        contextId: metaText(e, 'contextId'),
        referenceMessageId: metaText(e, 'referenceMessageId'),
        peer: { agentId: metaText(e, 'peerAgentId'), sessionId: metaText(e, 'peerSessionId'), hostId: metaText(e, 'peerHostId'), profile: metaText(e, 'peerProfile') },
        work: { repo: metaText(e, 'repo'), branch: metaText(e, 'branch'), files, pr: metaText(e, 'pr'), ticket: metaText(e, 'ticket') },
        decision: metaText(e, 'decision'),
        reason: metaText(e, 'reason'),
        text: e.content ?? '',
        tools,
    }
}

/** The arrow an A2A row leads with: sent, received, acknowledged or a state change. */
export const a2aGlyph = (v: Pick<BelaiA2AView, 'act' | 'direction'>): string => {
    if (v.act === 'ack') return '✓'
    if (v.act === 'state') return '◆'
    if (v.act === 'broadcast') return v.direction === 'out' ? '⇉' : '⇇'

    return v.direction === 'out' ? '→' : '←'
}

/** The row's title, in words. */
export const a2aTitle = (v: Pick<BelaiA2AView, 'act' | 'direction'>): string => {
    if (v.act === 'ack') return 'a2a acknowledged'
    if (v.act === 'state') return 'a2a'

    return `a2a ${v.act} ${v.direction === 'out' ? 'sent' : 'received'}`
}

/**
 * An agent's handle as the harness prints it: `@<profile|belai>·<6 hex>`. The hex is the
 * session part of the Agent Card id (`<hostId>:<sessionId>`), so two sessions of one profile differ.
 */
export const a2aHandle = (profile: string, agentId: string, sessionId = ''): string => {
    const name = (profile || 'belai').replace(/^@/, '')
    const tail = (agentId.includes(':') ? agentId.slice(agentId.lastIndexOf(':') + 1) : sessionId || agentId).toLowerCase().replace(/[^0-9a-f]/g, '').slice(0, 6)

    return tail ? `@${name}·${tail}` : `@${name}`
}

/** The DOM id an A2A row carries, so "in reply to" and a link from another session can land on it. */
export const a2aAnchor = (messageId: string): string => (messageId ? `a2a-${messageId.replace(/[^A-Za-z0-9_-]/g, '')}` : '')

/** One rule of a firewall_permission entry, with whether a firewall_permission_applied record says it was applied. */
export interface BelaiPermissionRuleView {
    key: string
    name: string
    ruleType: string
    action: string
    pattern: string
    enabled: boolean
    variant: string
    group: string
    intent: string
    applied: boolean

    /** The reason the last attempt to apply it failed, or ''. */
    error: string
}

/**
 * A firewall_permission entry: AI Firewall rules belai found a prompt asking for. Read-only here; the sandbox's
 * Permissions tab applies them. The firewall_permission_applied records that name it (meta.offer_id) fold into it.
 */
export interface BelaiPermissionView {
    offerId: string
    summary: string
    backend: string
    rules: BelaiPermissionRuleView[]
    notes: string[]
}

// ── Small readers ────────────────────────────────────────────────────────

export const metaStr = (e: BelaiEntry | undefined, k: string): string => {
    const v = e?.meta?.[k]

    return typeof v === 'string' ? v : ''
}

export const metaNum = (e: BelaiEntry | undefined, k: string): number => {
    const v = e?.meta?.[k]

    return typeof v === 'number' ? v : 0
}

export const metaBool = (e: BelaiEntry | undefined, k: string): boolean => e?.meta?.[k] === true

export const toolCallsOf = (e: BelaiEntry): BelaiToolCall[] => {
    const raw = e.meta?.tool_calls
    if (!Array.isArray(raw)) return []

    return raw.flatMap((c): BelaiToolCall[] => {
        if (!c || typeof c !== 'object') return []
        const r = c as Record<string, unknown>
        const id = typeof r.id === 'string' ? r.id : ''

        return id ? [{ id, name: String(r.name ?? ''), args: typeof r.args === 'string' ? r.args : JSON.stringify(r.args ?? {}) }] : []
    })
}

/** A tool row failed: the host marked it ✗, withheld it, or denied it. */
export const toolFailed = (e: BelaiEntry | undefined): boolean => {
    if (!e) return false
    const s = metaStr(e, 'status')

    return s === '✗' || s === 'withheld' || s === 'error' || (e.content ?? '').startsWith('tool result withheld:')
}

const parseArgs = (args: string): Record<string, unknown> => {
    try {
        const v = JSON.parse(args)

        return v && typeof v === 'object' ? v as Record<string, unknown> : {}
    } catch {
        return {}
    }
}

/** The tool a model calls to hand its plan in for review (belai internal/tools/planexit.go). */
export const PLAN_TOOL = 'ExitPlanMode'

/** The Markdown plan an ExitPlanMode call carries, or ''. */
export const planArg = (args: string): string => {
    const v = parseArgs(args).plan

    return typeof v === 'string' ? v : ''
}

/** A plan's `# ` title line, or '' when it has none. */
export const planTitle = (markdown: string): string => {
    const m = /^#\s+(.+)$/m.exec(markdown)

    return m ? m[1].trim() : ''
}

/**
 * The one argument a tool row shows beside its name, like the TUI's
 * formatToolInvocation: the command, the path, the pattern or the URL.
 */
export const toolSubject = (name: string, args: string): string => {
    if (name === PLAN_TOOL) return planTitle(planArg(args)) || 'plan'
    const a = parseArgs(args)
    for (const k of ['command', 'file_path', 'path', 'pattern', 'url', 'query', 'description', 'name']) {
        const v = a[k]
        if (typeof v === 'string' && v.trim()) return v.replace(/\s+/g, ' ').trim()
    }
    const first = Object.values(a).find(v => typeof v === 'string')

    return typeof first === 'string' ? first.replace(/\s+/g, ' ').trim() : (name === '' ? args : '')
}

export const toolPath = (args: string): string => {
    const a = parseArgs(args)
    const p = a.file_path ?? a.path

    return typeof p === 'string' ? p : ''
}

export const prettyJSON = (s: string): string => {
    try { return JSON.stringify(JSON.parse(s), null, 2) } catch { return s }
}

export const diffOf = (e: BelaiEntry | undefined): BelaiWireDiff | undefined => {
    const d = e?.meta?.diff

    return d && typeof d === 'object' ? d as BelaiWireDiff : undefined
}

export const askOf = (e: BelaiEntry): BelaiAsk => {
    const m = e.meta ?? {}
    const s = (k: string) => (typeof m[k] === 'string' ? m[k] as string : undefined)

    return {
        id: e.id,
        kind: (s('kind') ?? 'clarify') as BelaiAskKind,
        content: e.content ?? '',
        timestamp: e.timestamp,
        tool: s('tool'),
        subject: s('subject'),
        args: s('args'),
        rule: s('rule'),
        diff: m.diff && typeof m.diff === 'object' ? m.diff as BelaiWireDiff : undefined,
        questionnaire: m.questionnaire && typeof m.questionnaire === 'object' ? m.questionnaire as BelaiQuestionnaire : undefined,
        planName: s('plan_name'),
        planPath: s('plan_path'),
        plan: s('plan'),
        options: Array.isArray(m.options) ? (m.options as unknown[]).filter((o): o is string => typeof o === 'string') : undefined,
        models: planModelsOf(m.models),
        estimates: planEstimatesOf(m.estimates),
        ...relayOf(m.relay),
    }
}

/** A relay review's note (belai rc recordRelay: `relay: {text, direction}`). */
const relayOf = (v: unknown): Pick<BelaiAsk, 'relayText' | 'relayDirection'> => {
    if (!v || typeof v !== 'object') return {}
    const r = v as Record<string, unknown>

    return {
        relayText: typeof r.text === 'string' ? r.text : undefined,
        relayDirection: typeof r.direction === 'string' && r.direction ? r.direction : undefined,
    }
}

const num = (v: unknown): number | undefined => (typeof v === 'number' && Number.isFinite(v) && v >= 0 ? v : undefined)

/** The models a plan-review ask offers, dropping anything malformed. */
const planModelsOf = (v: unknown): BelaiPlanModel[] | undefined => {
    if (!Array.isArray(v)) return undefined
    const out: BelaiPlanModel[] = []
    for (const raw of v) {
        if (!raw || typeof raw !== 'object') continue
        const r = raw as Record<string, unknown>
        if (typeof r.provider !== 'string' || typeof r.model !== 'string' || !r.provider || !r.model) continue
        out.push({
            provider: r.provider,
            model: r.model,
            label: typeof r.label === 'string' && r.label ? r.label : undefined,
            contextWindow: num(r.context_window) || undefined,
            current: r.current === true,
            fast: r.fast === true,
        })
    }

    return out.length ? out : undefined
}

const planEstimatesOf = (v: unknown): BelaiPlanEstimates | undefined => {
    if (!v || typeof v !== 'object') return undefined
    const r = v as Record<string, unknown>
    const plan = num(r.plan)
    const fresh = num(r.new)
    if (plan === undefined || fresh === undefined) return undefined

    return { plan, base: num(r.base) || undefined, here: num(r.here) || undefined, new: fresh }
}

/** The plan-review choices an ask offers: the host's list, or all four from a host that sent none. */
export const planOptionsOf = (ask: BelaiAsk): string[] =>
    ask.options?.length ? ask.options : ['approve_here', 'approve_new', 'refine', 'stay']

export const planModelKey = (m: Pick<BelaiPlanModel, 'provider' | 'model'>): string => `${m.provider}/${m.model}`

/** The model an ask executes on by default: the session's own, or the first offered. */
export const planDefaultModel = (ask: BelaiAsk): BelaiPlanModel | undefined =>
    ask.models?.find(m => m.current) ?? ask.models?.[0]

/** How an approve route's estimate reads against a context window. */
export interface BelaiPlanRouteNote { text: string; tone: 'low' | 'warn' | 'over' }

const PLAN_WARN_PCT = 80

/** The estimate beside an approve route, e.g. "≈ 84K tok · 8% of 1M". */
export const planRouteNote = (tokens: number | undefined, window: number | undefined): BelaiPlanRouteNote | null => {
    if (!tokens) return null
    const text = `≈ ${formatTokens(tokens)} tok`
    if (!window) return { text, tone: 'low' }
    if (tokens > window) return { text: `${text} · won't fit ${formatTokens(window)}`, tone: 'over' }
    const pct = Math.floor((tokens * 100) / window)

    return {
        text: `${text} · ${pct < 1 ? '<1' : pct}% of ${formatTokens(window)}`,
        tone: pct >= PLAN_WARN_PCT ? 'warn' : 'low',
    }
}

/** A plan-review answer (belai webask.ParsePlanAnswer). */
export type BelaiPlanAnswerPayload = {
    choice: string
    notes?: string
    model?: { provider: string; model: string }
}

/** The answer payload's model: only one that differs from the session's own. */
export const planAnswerModel = (ask: BelaiAsk, key: string): { provider: string; model: string } | undefined => {
    const pick = ask.models?.find(m => planModelKey(m) === key)
    if (!pick || pick.current) return undefined

    return { provider: pick.provider, model: pick.model }
}

const resolutionOf = (e: BelaiEntry): BelaiAskResolution => ({
    source: metaStr(e, 'source') === 'web' ? 'web' : 'host',
    content: e.content ?? '',
    closed: metaBool(e, 'closed'),
    cancelled: metaBool(e, 'cancelled'),
    declined: metaBool(e, 'declined'),
    decision: metaStr(e, 'decision') || undefined,
    planChoice: metaStr(e, 'plan_choice') || undefined,
    planModel: metaStr(e, 'plan_model') || undefined,
    answers: Array.isArray(e.meta?.answers) ? e.meta!.answers as BelaiWireAnswer[] : undefined,
    timestamp: e.timestamp,
})

// ── AI Firewall permissions ──────────────────────────────────────────────

type PermissionField = string | number | boolean | null | undefined

const fieldStr = (o: Record<string, PermissionField>, k: string): string => (typeof o[k] === 'string' ? o[k] as string : '')

/** Whether firewall_permission_applied records say a rule was applied, and the last error if not; by offer id, then rule key. */
type PermissionApplied = Map<string, Map<string, { ok: boolean; error: string }>>

const appliedOf = (entries: BelaiEntry[]): PermissionApplied => {
    const out: PermissionApplied = new Map()
    for (const e of entries) {
        if (e.type !== 'firewall_permission_applied') continue
        const offer = metaStr(e, 'offer_id')
        const rule = metaStr(e, 'rule_key')
        if (!offer || !rule) continue
        const error = metaStr(e, 'error')
        const byRule = out.get(offer) ?? new Map<string, { ok: boolean; error: string }>()
        // A later success clears an earlier failure; a later failure does not undo a success.
        const was = byRule.get(rule)
        byRule.set(rule, { ok: (was?.ok ?? false) || !error, error: error && !was?.ok ? error : '' })
        out.set(offer, byRule)
    }

    return out
}

/** Reads a firewall_permission entry's meta; null when it carries no offer id. Rules that are not objects are dropped. */
export const permissionOf = (e: BelaiEntry, applied: PermissionApplied = new Map()): BelaiPermissionView | null => {
    const offerId = metaStr(e, 'offer_id')
    if (!offerId) return null
    const marks = applied.get(offerId)
    const raw = e.meta?.rules
    const rules: BelaiPermissionRuleView[] = []
    for (const r of Array.isArray(raw) ? raw : []) {
        if (typeof r !== 'object' || r === null || Array.isArray(r)) continue
        const o = r as Record<string, PermissionField>
        const key = fieldStr(o, 'key')
        const mark = key ? marks?.get(key) : undefined
        rules.push({
            key, name: fieldStr(o, 'name'), ruleType: fieldStr(o, 'ruleType'), action: fieldStr(o, 'action'),
            pattern: fieldStr(o, 'pattern'), enabled: o.enabled === true, variant: fieldStr(o, 'variant'),
            group: fieldStr(o, 'group'), intent: fieldStr(o, 'intent'), applied: !!mark?.ok, error: mark?.error ?? '',
        })
    }
    const notes = Array.isArray(e.meta?.notes) ? (e.meta!.notes as PermissionField[]).filter((n): n is string => typeof n === 'string' && !!n.trim()) : []

    return { offerId, summary: e.content ?? '', backend: metaStr(e, 'backend'), rules, notes }
}

// ── Rows ─────────────────────────────────────────────────────────────────

/** Lines that are state, not transcript: the page reads them elsewhere. */
const STATE_TYPES = new Set(['session_meta', 'session_name', 'plan_state', 'todo_list', 'goal_state', 'intel_state', 'invalid'])

/**
 * Turn committed lines into rows, in host order. Consecutive tool rows,
 * decisions and plain notes merge into one "belai" group, as the TUI merges
 * them into one panel. A tool shows where it started (tool_start) when the
 * host recorded that, and its result lands on the same row.
 */
export const buildRows = (entries: BelaiEntry[], showHidden: boolean): BelaiRow[] => {
    const results = new Map<string, BelaiEntry>()
    const started = new Set<string>()
    const resolutions = new Map<string, BelaiAskResolution>()
    const callArgs = new Map<string, BelaiToolCall>()
    for (const e of entries) {
        if (e.type === 'tool') {
            const id = metaStr(e, 'tool_call_id')
            if (id && !results.has(id)) results.set(id, e)
        } else if (e.type === 'tool_start') {
            started.add(metaStr(e, 'tool_call_id'))
        } else if (e.type === 'ask_answer') {
            const id = metaStr(e, 'ask_id')
            if (id) resolutions.set(id, resolutionOf(e))
        } else if (e.type === 'assistant') {
            for (const c of toolCallsOf(e)) callArgs.set(c.id, c)
        }
    }

    // A shell line is one row at its first entry, however many entries it took.
    const shells = new Map(collectShellViews(entries).map(s => [s.entry.seq, s]))
    const shellSeen = new Set<string>()
    // An applied record folds into its offer by meta.offer_id, as an ask_answer pairs with its ask.
    const permissionsApplied = appliedOf(entries)

    const rows: BelaiRow[] = []
    let group: Extract<BelaiRow, { kind: 'group' }> | null = null
    const openGroup = (key: string) => {
        if (!group) {
            group = { kind: 'group', key: `g${key}`, tools: [], decisions: [], notes: [], order: [] }
            rows.push(group)
        }

        return group
    }
    const closeGroup = () => { group = null }

    for (const e of entries) {
        if (STATE_TYPES.has(e.type)) continue
        const key = String(e.seq)
        switch (e.type) {
            case 'tool_start': {
                const id = metaStr(e, 'tool_call_id')
                const g = openGroup(key)
                g.tools.push({
                    id, name: metaStr(e, 'tool_name'), args: metaStr(e, 'tool_args'),
                    startedAt: metaNum(e, 'started_at') || e.timestamp, result: results.get(id),
                })
                g.order.push(`t${g.tools.length - 1}`)
                break
            }
            case 'tool': {
                const id = metaStr(e, 'tool_call_id')
                if (id && started.has(id) && !e.subagent_id) break
                const g = openGroup(key)
                const call = callArgs.get(id)
                g.tools.push({
                    id: id || key, name: metaStr(e, 'tool_name') || call?.name || 'tool',
                    args: metaStr(e, 'tool_args') || call?.args || '',
                    startedAt: e.timestamp, result: e, subagent: e.subagent_id,
                })
                g.order.push(`t${g.tools.length - 1}`)
                break
            }
            case 'rolemanager': {
                const hidden = metaBool(e, 'hidden')
                if (hidden && !showHidden) break
                const g = openGroup(key)
                g.decisions.push({ entry: e, hidden })
                g.order.push(`d${g.decisions.length - 1}`)
                break
            }
            case 'system': {
                const text = e.content ?? ''
                if (/^(agent error|error):/i.test(text)) {
                    closeGroup()
                    rows.push({ kind: 'error', key, entry: e })
                    break
                }
                const g = openGroup(key)
                g.notes.push(e)
                g.order.push(`n${g.notes.length - 1}`)
                break
            }
            case 'user':
                // The turn the host raised for a failed shell line: the line's own
                // row says it is being read, and the model's answer follows.
                if (metaStr(e, 'source') === 'shell') break
                closeGroup()
                rows.push({ kind: 'user', key, entry: e, retry: metaStr(e, 'retry_of') !== '' })
                break
            case 'assistant':
                // A step with only tool calls has nothing to say: its calls
                // are the rows around it.
                if (!(e.content ?? '').trim()) break
                closeGroup()
                rows.push({ kind: 'model', key, entry: e })
                break
            case 'reasoning':
                if (!(e.content ?? '').trim()) break
                closeGroup()
                rows.push({ kind: 'reasoning', key, entry: e })
                break
            case 'shell_run':
            case 'shell_out':
            case 'shell': {
                const at = shells.get(e.seq)
                if (!at || shellSeen.has(at.view.id)) break
                shellSeen.add(at.view.id)
                closeGroup()
                rows.push({ kind: 'shell', key, entry: at.entry, shell: at.view })
                break
            }
            case 'ask':
                closeGroup()
                rows.push({ kind: 'ask', key, ask: askOf(e), resolution: resolutions.get(e.id) })
                break
            case 'ask_answer':
            case 'firewall_permission_applied':
                break
            case 'firewall_permission': {
                const permission = permissionOf(e, permissionsApplied)
                if (!permission) {
                    const g = openGroup(key)
                    g.notes.push(e)
                    g.order.push(`n${g.notes.length - 1}`)
                    break
                }
                closeGroup()
                rows.push({ kind: 'permission', key, entry: e, permission })
                break
            }
            case 'report':
                closeGroup()
                rows.push({ kind: 'report', key, entry: e })
                break
            case 'a2a_broadcast_out':
            case 'a2a_broadcast_in':
            case 'a2a_message_out':
            case 'a2a_message_in':
            case 'a2a_reply_out':
            case 'a2a_reply_in':
            case 'a2a_ack':
            case 'a2a_state':
                // A2A messaging is its own block, never a note in the belai group, so it can take its own colour and be hidden.
                closeGroup()
                rows.push({ kind: 'a2a', key, entry: e, a2a: a2aOf(e)! })
                break
            case 'completion':
                closeGroup()
                rows.push({ kind: 'completion', key, entry: e })
                break
            case 'summary':
                closeGroup()
                rows.push({ kind: 'summary', key, entry: e })
                break
            case 'vuln':
                // The host's vulnerability card (internal/vulnid), written when
                // a turn ends: its own block, never a note in the belai group.
                closeGroup()
                rows.push({ kind: 'vuln', key, entry: e })
                break
            case 'turn_state': {
                const st = metaStr(e, 'state')
                if (st === 'error' || st === 'interrupted') {
                    closeGroup()
                    rows.push({ kind: 'turn', key, entry: e })
                }
                break
            }
            default: {
                const g = openGroup(key)
                g.notes.push(e)
                g.order.push(`n${g.notes.length - 1}`)
            }
        }
    }

    return rows
}

// ── Plans ────────────────────────────────────────────────────────────────

/** One plan the model handed in, as the plan view shows it. */
export interface BelaiPlanDoc {

    /** The plan_review ask id, or `tool:<call id>` for a plan with no review recorded. */
    key: string
    title: string
    markdown: string
    path?: string

    /** The ExitPlanMode call that handed it in, when the transcript has it. */
    callId?: string

    /** The review that asks about it, when the host recorded one. */
    ask?: BelaiAsk
    resolution?: BelaiAskResolution
    at: number
}

/**
 * Every plan in host order. A plan_review ask carries the plan the host wrote
 * to disk, so it wins over the ExitPlanMode call before it; a call with no
 * review after it (an older host, or a share without asks) still counts.
 */
export const plansOf = (entries: BelaiEntry[]): BelaiPlanDoc[] => {
    const resolutions = new Map<string, BelaiAskResolution>()
    for (const e of entries) {
        if (e.type === 'ask_answer') {
            const id = metaStr(e, 'ask_id')
            if (id) resolutions.set(id, resolutionOf(e))
        }
    }

    const out: BelaiPlanDoc[] = []
    let pending: BelaiPlanDoc | null = null
    const flush = () => {
        if (pending) out.push(pending)
        pending = null
    }
    for (const e of entries) {
        if (e.type === 'assistant') {
            for (const c of toolCallsOf(e)) {
                if (c.name !== PLAN_TOOL) continue
                const markdown = planArg(c.args)
                if (!markdown.trim()) continue
                flush()
                pending = { key: `tool:${c.id}`, title: planTitle(markdown) || 'Plan', markdown, callId: c.id, at: e.timestamp }
            }
        } else if (e.type === 'ask' && metaStr(e, 'kind') === 'plan_review') {
            const ask = askOf(e)
            const prev: BelaiPlanDoc | null = pending
            pending = null
            const markdown = ask.plan?.trim() ? ask.plan : (prev?.markdown ?? '')
            if (!markdown.trim()) continue
            out.push({
                key: ask.id,
                title: planTitle(markdown) || ask.planName || 'Plan',
                markdown,
                path: ask.planPath,
                callId: prev?.callId,
                ask,
                resolution: resolutions.get(ask.id),
                at: e.timestamp,
            })
        }
    }
    flush()

    return out
}

/** The plan an ExitPlanMode call belongs to, by its tool call id. */
export const planKeyForCall = (plans: BelaiPlanDoc[], callId: string): string =>
    plans.find(p => p.callId === callId)?.key ?? ''

/** The newest answer the page sent for each ask. */
export const latestAnswers = (answers: Iterable<BelaiAnswer>): Map<string, BelaiAnswer> => {
    const out = new Map<string, BelaiAnswer>()
    for (const a of answers) {
        const cur = out.get(a.askId)
        if (!cur || a.createdAt >= cur.createdAt) out.set(a.askId, a)
    }

    return out
}

// ── Highlighting ─────────────────────────────────────────────────────────

const EXT_LANG: Record<string, string> = {
    go: 'go', ts: 'typescript', tsx: 'typescript', js: 'javascript', jsx: 'javascript', mjs: 'javascript', cjs: 'javascript',
    vue: 'xml', html: 'xml', xml: 'xml', svg: 'xml', py: 'python', rb: 'ruby', rs: 'rust', java: 'java', kt: 'kotlin',
    c: 'c', h: 'c', cc: 'cpp', cpp: 'cpp', hpp: 'cpp', cs: 'csharp', php: 'php', swift: 'swift', scala: 'scala',
    sh: 'bash', bash: 'bash', zsh: 'bash', fish: 'bash', ps1: 'powershell', sql: 'sql', json: 'json', jsonl: 'json',
    yaml: 'yaml', yml: 'yaml', toml: 'ini', ini: 'ini', md: 'markdown', css: 'css', scss: 'scss', less: 'less',
    tf: 'hcl', hcl: 'hcl', dockerfile: 'dockerfile', makefile: 'makefile', mk: 'makefile', lua: 'lua', ex: 'elixir',
    exs: 'elixir', erl: 'erlang', hs: 'haskell', dart: 'dart', r: 'r', pl: 'perl', proto: 'protobuf', graphql: 'graphql',
}

/** The highlight.js language for a path, or '' when there is none. */
export const langForPath = (path: string): string => {
    const base = path.split('/').pop()?.toLowerCase() ?? ''
    if (base === 'dockerfile' || base.startsWith('dockerfile.')) return 'dockerfile'
    if (base === 'makefile' || base === 'justfile') return 'makefile'
    const ext = base.includes('.') ? base.split('.').pop()! : ''
    const lang = EXT_LANG[ext] ?? ext

    return lang && hljs.getLanguage(lang) ? lang : ''
}

const escapeHTML = (s: string): string =>
    s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

/** Highlighted HTML for a block of code; plain escaped text without a language. */
export const highlightBlock = (code: string, lang: string): string => {
    if (!lang || code.length > 256 * 1024) return escapeHTML(code)
    try {
        return hljs.highlight(code, { language: lang, ignoreIllegals: true }).value
    } catch {
        return escapeHTML(code)
    }
}

/**
 * Highlighted HTML per line. The block is highlighted once so a line keeps
 * the context it had (a string or comment that spans lines), then split with
 * any open spans closed and reopened across the break.
 */
export const highlightLines = (code: string, lang: string): string[] => {
    const html = highlightBlock(code, lang)
    const out: string[] = []
    const open: string[] = []
    let line = ''
    const re = /(<span[^>]*>)|(<\/span>)|(\n)|([^<\n]+|<)/g
    let m: RegExpExecArray | null
    while ((m = re.exec(html))) {
        if (m[1]) { open.push(m[1]); line += m[1] }
        else if (m[2]) { open.pop(); line += m[2] }
        else if (m[3]) {
            out.push(line + '</span>'.repeat(open.length))
            line = open.join('')
        } else line += m[4]
    }
    out.push(line + '</span>'.repeat(open.length))

    return out
}

export { escapeHTML }
