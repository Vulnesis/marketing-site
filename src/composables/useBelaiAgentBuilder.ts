// Belai agent builder: the web side of Belai's agent and crew definitions.
//
// Belai keeps agent profiles and crews as files on each host
// (~/.vulnetix/belai/profiles/{agents,crews}); the website never writes them.
// This module builds a profile in the browser, checks it with the same rules
// Belai's agentprofile.Validate applies, and renders it as the markdown or
// JSON a host loads with `belai agent import FILE`. The host validates again
// on import, strictly: an unknown key is an error there, never ignored.
//
// Drafting from a premise runs on Workers AI in vdb-site (useBelaiAi.ts), which
// checks the reply against the profile spec and sends the model what is wrong. A
// drafted value is untrusted model text: every string is cleaned and capped here
// (parseDraftOffers) before it is shown, and it only reaches the profile when the
// user takes it.
import { attachmentChecks } from './belai-agent-files'
import type { FactDraft } from './belai-facts'
import { factChecks, factsJson } from './belai-facts'

// ── The profile shape (belai internal/agentprofile, JSON keys) ──────────

export type AgentMode = 'single' | 'loop' | 'scheduled' | 'monitor' | 'worker'
export type AgentAutonomy = 'supervised' | 'autonomous'
export type AgentEffort = 'low' | 'medium' | 'high' | 'none'
export type KanbanListName = 'backlog' | 'review' | 'in_progress' | 'blocked' | 'done'
export type Isolation = 'none' | 'worktree' | 'shared'
export type PublishMode = 'none' | 'draft_pr' | 'agent'

export interface KanbanRoute {
    list: KanbanListName | ''
    labels: string[]
    drop_labels: string[]
}

export interface KanbanSpec {
    lists: KanbanListName[]
    labels: string[]
    assigned_only: boolean
    project: string
    on_success: KanbanRoute
    on_failure: KanbanRoute
    handoff_to: string[]
    handoff_labels: string[]
    max_attempts: number
    lease: string
    poll: string
    max_items: number
}

/** A file or directory the harness copies into a worktree (workspace.sync). */
export interface WorkspaceSyncEntry {
    path: string
    access: 'read' | 'write'
}

export interface WorkspaceSpec {
    isolation: Isolation
    base: string
    keep: boolean
    publish: PublishMode
    read_only: boolean
    sync: WorkspaceSyncEntry[]
}

export type Json = string | number | boolean | null | Json[] | { [k: string]: Json }

/**
 * Keys the builder has no control for, kept as read so an edit never strips them
 * from the host's copy: kanban.survey|security|quality|gates|handoff_repos, a
 * facts block the editor cannot hold, and anything a newer Belai adds.
 */
export interface ProfileExtra {
    top: Record<string, Json>
    kanban: Record<string, Json>
    workspace: Record<string, Json>
}

export interface BudgetSpec {
    max_passes_per_item: number
    max_tokens_per_item: number
    max_wall_per_item: string

    /** The estimated model cost per card, in US dollars, at which a claim ends: the real bound for an autonomous worker. */
    max_cost_usd_per_item: number

    /** The share (0.5 to 0.95) of any bound at which the worker is told to wrap up; 0 is Belai's default, 0.85. */
    finalize_at: number
}

export interface MemorySpec {
    enabled: boolean
    max_bytes: number
}

/** Tri-state switch: unset inherits the session's setting. */
export type Tristate = 'inherit' | 'on' | 'off'

/**
 * How an agent writes and what it weighs, as style hints under its prompt
 * (Belai's agentprofile.Personality). The limits are the host's.
 */
export interface Personality {
    report_style: string
    focus: string[]
    vocabulary: string[]
}

export const MAX_DISPLAY_NAME = 64
export const MAX_REPORT_STYLE = 280
export const MAX_FOCUS_ITEMS = 8
export const MAX_FOCUS = 80
export const MAX_VOCABULARY_ITEMS = 20
export const MAX_VOCABULARY = 32
export const PALETTE_SIZE = 4

export interface AgentDraftProfile {
    name: string

    /**
     * The profile's own UUID, kept through a library backup and an install so
     * the name can change without it becoming another profile. Empty until it
     * is first saved to the library.
     */
    id: string

    /** What the console shows. Unique per host, so the library checks it. */
    display_name: string

    /** Empty, or four lowercase #rrggbb colours: primary, secondary, two shades. */
    palette: string[]

    /** The UUID of the generated avatar, once there is one. */
    avatar_id: string
    personality: Personality
    description: string
    identity: string
    system_prompt: string
    mode: AgentMode
    autonomy: AgentAutonomy
    max_iterations: number
    reflection: boolean
    schedule: string
    monitor_condition: string
    provider: string
    model: string
    effort: AgentEffort | ''

    /** Empty means no allowlist: the full tool surface. */
    tools: string[]
    limit_tools: boolean
    guardrails: Tristate
    ask_permission: Tristate
    kanban: KanbanSpec
    workspace: WorkspaceSpec
    budget: BudgetSpec
    memory: MemorySpec

    /** knowledge.paths: files and directories the agent may search, up to 32. */
    knowledge_paths: string[]

    /** facts: what the agent is told about where it works, and what its tools read (belai-facts.ts). */
    facts: FactDraft[]

    /**
     * The files the agent carries to another host: each is stored in the library
     * with the version, under the path the profile lists. They are not part of the
     * profile markdown, so the page saves them beside it.
     */
    files: AgentFileDraft[]
    extra: ProfileExtra
}

/** One attached file. `content` is held until it is uploaded, and dropped from the stored draft after. */
export interface AgentFileDraft {
    /** The path the profile lists for it (a knowledge.paths or workspace.sync path, or a path under a listed directory). */
    path: string
    sha256: string
    sizeBytes: number

    /** The library holds these bytes already. */
    uploaded: boolean
    content?: string
}

export interface CrewMember {
    profile: string
    replicas: number
}

export interface CrewDraft {
    name: string
    description: string
    members: CrewMember[]
}

export const AGENT_MODES: { value: AgentMode; title: string; hint: string }[] = [
    { value: 'single', title: 'Single', hint: 'One run, then it stops' },
    { value: 'loop', title: 'Loop', hint: 'Repeats until its goal is met or it runs out of iterations' },
    { value: 'scheduled', title: 'Scheduled', hint: 'Runs on a cron schedule' },
    { value: 'monitor', title: 'Monitor', hint: 'Watches for a condition' },
    { value: 'worker', title: 'Worker', hint: 'Claims kanban items and routes them on' },
]
export const AGENT_EFFORTS: AgentEffort[] = ['low', 'medium', 'high', 'none']
export const KANBAN_LIST_NAMES: KanbanListName[] = ['backlog', 'review', 'in_progress', 'blocked', 'done']
export const CLAIMABLE_LISTS: KanbanListName[] = ['backlog', 'review']
export const MAX_CREW_MEMBERS = 8
export const MAX_REPLICAS = 8
export const MAX_MEMORY_BYTES = 64 << 10
const MIN_LEASE_MS = 60_000
const MAX_LEASE_MS = 2 * 60 * 60_000
const MIN_POLL_MS = 5_000

// ── Tools (agentprofile.knownToolNames + extraToolNames) ────────────────

export type ToolGroup = 'repo' | 'change' | 'remote' | 'cloud' | 'commands' | 'board' | 'agents' | 'session'

export interface ToolInfo {
    name: string
    group: ToolGroup

    /** Its result goes through Belai's security classifier. */
    classified?: boolean

    /** It changes things, so it asks without an allow rule. */
    mutating?: boolean

    /** It asks on every call. */
    asks?: boolean
    note: string
}

export const TOOL_GROUPS: { key: ToolGroup; title: string }[] = [
    { key: 'repo', title: 'Reads the repository' },
    { key: 'change', title: 'Changes or runs things' },
    { key: 'remote', title: 'Reaches off the machine' },
    { key: 'cloud', title: 'Cloud and SaaS CLIs' },
    { key: 'commands', title: 'Read-only commands' },
    { key: 'board', title: 'The board' },
    { key: 'agents', title: 'Other agents and memory' },
    { key: 'session', title: 'The session' },
]

export const BELAI_TOOLS: ToolInfo[] = [
    { name: 'Read', group: 'repo', classified: true, note: 'A file\'s contents' },
    { name: 'Grep', group: 'repo', note: 'Matching lines, path:line:text' },
    { name: 'Glob', group: 'repo', note: 'Paths matching a pattern' },
    { name: 'Cd', group: 'repo', note: 'Moves the working directory inside the roots' },
    { name: 'RepoRead', group: 'repo', classified: true, note: 'Files in other local repositories' },
    { name: 'RepoFiles', group: 'repo', note: 'Lists files in other local repositories' },
    { name: 'Repos', group: 'repo', note: 'Lists local repositories' },
    { name: 'Edit', group: 'change', mutating: true, note: 'Edits a file' },
    { name: 'Write', group: 'change', mutating: true, note: 'Writes a file' },
    { name: 'Bash', group: 'change', classified: true, mutating: true, note: 'Runs a command, in the OS sandbox' },
    { name: 'PublishBranch', group: 'change', mutating: true, note: 'Pushes a worker\'s branch and opens a draft PR' },
    { name: 'SkillDraft', group: 'change', asks: true, note: 'Writes a new skill after you approve it' },
    { name: 'ProcessRestart', group: 'change', mutating: true, note: 'Restarts a supervised process with new flags' },
    { name: 'BashOutput', group: 'change', note: 'Reads the output of a background command' },
    { name: 'KillShell', group: 'change', mutating: true, note: 'Stops a background command' },
    { name: 'ProcessList', group: 'change', note: 'Lists supervised processes' },
    { name: 'Screenshot', group: 'change', note: 'Takes a screenshot of a page or the screen' },
    { name: 'Vulnesis', group: 'remote', classified: true, note: 'Vulnesis advisories and package data' },
    { name: 'WebFetch', group: 'remote', classified: true, note: 'Fetches a URL' },
    { name: 'WebSearch', group: 'remote', classified: true, note: 'Searches the web' },
    { name: 'GH', group: 'remote', classified: true, note: 'GitHub through the gh CLI' },
    { name: 'Glab', group: 'remote', classified: true, note: 'GitLab through the glab CLI' },
    { name: 'Git', group: 'change', mutating: true, note: 'Runs git in the working directory' },
    // The native catalogue (belai tools.CatalogueNames): a session offers one only when its binary is installed and signed in.
    { name: 'AWS', group: 'cloud', classified: true, note: 'The aws CLI, as the role the profile declares' },
    { name: 'AZ', group: 'cloud', classified: true, note: 'The az CLI' },
    { name: 'GCloud', group: 'cloud', classified: true, note: 'The gcloud CLI' },
    { name: 'Kubectl', group: 'cloud', classified: true, note: 'The kubectl CLI' },
    { name: 'Terraform', group: 'cloud', classified: true, note: 'Plan, show and validate; it cannot apply' },
    { name: 'Pulumi', group: 'cloud', classified: true, note: 'The pulumi CLI' },
    { name: 'Heroku', group: 'cloud', classified: true, note: 'The heroku CLI' },
    { name: 'Fly', group: 'cloud', classified: true, note: 'The fly CLI' },
    { name: 'Vercel', group: 'cloud', classified: true, note: 'The vercel CLI' },
    { name: 'Netlify', group: 'cloud', classified: true, note: 'The netlify CLI' },
    { name: 'Doctl', group: 'cloud', classified: true, note: 'The doctl CLI' },
    { name: 'Stripe', group: 'cloud', classified: true, note: 'The stripe CLI' },
    { name: 'OnePassword', group: 'cloud', classified: true, note: 'The op CLI' },
    { name: 'Bitwarden', group: 'cloud', classified: true, note: 'The bw CLI' },
    ...['Cat', 'Head', 'Tail', 'File', 'Strings', 'LS', 'Find', 'JQ', 'YQ', 'Sed', 'Awk', 'Cut', 'Sort', 'Uniq', 'WC', 'Tr', 'Paste', 'Join', 'Echo', 'Date', 'Pwd', 'Env', 'Diff', 'Cmp']
        .map((name): ToolInfo => ({ name, group: 'commands', note: `The ${name.toLowerCase()} command, read only` })),
    { name: 'KanbanSearch', group: 'board', classified: true, note: 'Reads board items' },
    { name: 'KanbanUpdate', group: 'board', note: 'Adds a note to an item' },
    { name: 'KanbanMove', group: 'board', note: 'Moves an item; not given to workers' },
    { name: 'KanbanAdd', group: 'board', note: 'Files a new item; wrap-up only' },
    { name: 'KanbanHandoff', group: 'board', note: 'A worker\'s handoff, bound to its claim' },
    { name: 'KanbanVerdict', group: 'board', note: 'A reviewer\'s verdict on a card' },
    { name: 'KanbanGate', group: 'board', note: 'Records an acceptance gate on a card' },
    { name: 'KanbanContract', group: 'board', note: 'Records the clauses of a request card' },
    { name: 'Task', group: 'agents', classified: true, note: 'Runs a subagent' },
    { name: 'SearchSessions', group: 'agents', classified: true, note: 'Searches other sessions\' transcripts' },
    { name: 'ReadSession', group: 'agents', classified: true, note: 'Reads another session\'s transcript' },
    { name: 'SearchMemory', group: 'agents', classified: true, note: 'Searches agents\' memory' },
    { name: 'SubAgentLog', group: 'agents', classified: true, note: 'A supervised process\'s log' },
    { name: 'update_plan', group: 'session', note: 'Keeps a visible plan' },
    { name: 'AskUserQuestion', group: 'session', note: 'Asks you; an unattended worker blocks its item instead' },
    { name: 'Skill', group: 'session', classified: true, note: 'Loads a skill by name' },
    { name: 'ToolSearch', group: 'session', note: 'Loads a deferred tool' },
    { name: 'ExitPlanMode', group: 'session', note: 'Ends plan mode with a plan' },
]

/** Board tools a main session always has, whatever the allowlist says. */
export const ALWAYS_ON_TOOLS = ['KanbanSearch', 'KanbanUpdate']

/**
 * The tools a read-only agent may have: everything that does not change anything
 * (not flagged mutating, and not one that asks before it writes), and nothing from
 * the cloud and SaaS CLIs, which reach accounts outside the machine.
 */
export const READ_ONLY_TOOLS: string[] = BELAI_TOOLS.filter(t => !t.mutating && !t.asks && t.group !== 'cloud').map(t => t.name)

/** The tools of an allowlist that are MCP tools, which the read-only preset leaves alone. */
const mcpOf = (tools: string[]): string[] => tools.filter(t => t.startsWith('mcp__'))

/** The allowlist the read-only preset gives: the read-only tools, plus any MCP tools already chosen. */
export const withReadOnlyTools = (tools: string[]): string[] => [...READ_ONLY_TOOLS, ...mcpOf(tools)]

/** Whether the allowlist is the read-only preset (in any order, with or without MCP tools). */
export const isReadOnlySelection = (tools: string[]): boolean => {
    const builtin = tools.filter(t => !t.startsWith('mcp__'))

    return builtin.length === READ_ONLY_TOOLS.length && READ_ONLY_TOOLS.every(t => builtin.includes(t))
}

/** How much of a group of tools the allowlist holds. A tool that is always on counts as held. */
export const toolGroupState = (tools: string[], group: { name: string }[]): 'all' | 'some' | 'none' => {
    const held = group.filter(t => tools.includes(t.name) || ALWAYS_ON_TOOLS.includes(t.name)).length

    return held === 0 ? 'none' : held === group.length ? 'all' : 'some'
}

/** The allowlist with every tool of a group added, or removed (a tool that is always on stays). */
export const setToolGroup = (tools: string[], group: { name: string }[], on: boolean): string[] => {
    const names = new Set(group.map(t => t.name))

    if (!on) return tools.filter(t => !names.has(t) || ALWAYS_ON_TOOLS.includes(t))

    return [...tools, ...group.map(t => t.name).filter(n => !tools.includes(n) && !ALWAYS_ON_TOOLS.includes(n))]
}

const KNOWN_TOOLS = new Set(BELAI_TOOLS.map(t => t.name))
const MCP_TOOL = /^mcp__([^_\s/\\][^\s/\\]*?)__([^\s/\\]+)$/
const WRITING_TOOLS = ['Write', 'Edit', 'Bash']

export const belaiKnownTool = (t: string): boolean => KNOWN_TOOLS.has(t) || MCP_TOOL.test(t)

const TOOL_BY_LOWER = new Map(BELAI_TOOLS.map(t => [t.name.toLowerCase(), t.name]))

/**
 * The tool a name means, in Belai's own spelling, or null when Belai has no such
 * tool. A model drafts "Aws" or "gcloud" for AWS and GCloud; Belai looks tools up
 * ignoring case, so the builder does too, and keeps the spelling the host lists.
 */
export const canonicalTool = (t: string): string | null => {
    const name = t.trim()

    if (KNOWN_TOOLS.has(name) || MCP_TOOL.test(name)) return name

    return TOOL_BY_LOWER.get(name.toLowerCase()) ?? null
}

// ── Worker summaries ────────────────────────────────────────────────────

export interface WorkerSummary {
    name: string
    builtin: boolean
    lists: KanbanListName[]
    labels: string[]
    assignedOnly: boolean
    onSuccess: KanbanRoute
    onFailure: KanbanRoute
    handoffTo: string[]
    handoffLabels: string[]
}

// The builtin workers and crews are read from the Belai repository (see
// useBelaiBuiltins); nothing about them is kept in this file.

const route = (list: KanbanListName | '', labels: string[] = [], drop: string[] = []): KanbanRoute =>
    ({ list, labels, drop_labels: drop })

// ── Defaults ─────────────────────────────────────────────────────────────

export const emptyPersonality = (): Personality => ({ report_style: '', focus: [], vocabulary: [] })

export const emptyExtra = (): ProfileExtra => ({ top: {}, kanban: {}, workspace: {} })

export const emptyProfile = (): AgentDraftProfile => ({
    name: '',
    id: '',
    display_name: '',
    palette: [],
    avatar_id: '',
    personality: emptyPersonality(),
    description: '',
    identity: '',
    system_prompt: '',
    mode: 'single',
    autonomy: 'supervised',
    max_iterations: 0,
    reflection: false,
    schedule: '',
    monitor_condition: '',
    provider: '',
    model: '',
    effort: '',
    tools: [],
    limit_tools: false,
    guardrails: 'inherit',
    ask_permission: 'inherit',
    kanban: {
        lists: ['backlog'],
        labels: [],
        assigned_only: false,
        project: '',
        on_success: route('done'),
        on_failure: route(''),
        handoff_to: [],
        handoff_labels: [],
        max_attempts: 0,
        lease: '',
        poll: '',
        max_items: 0,
    },
    workspace: { isolation: 'none', base: '', keep: false, publish: 'none', read_only: false, sync: [] },
    budget: { max_passes_per_item: 0, max_tokens_per_item: 0, max_wall_per_item: '', max_cost_usd_per_item: 0, finalize_at: 0 },
    memory: { enabled: false, max_bytes: 0 },
    knowledge_paths: [],
    facts: [],
    files: [],
    extra: emptyExtra(),
})

// ── Small parsers shared with Belai ─────────────────────────────────────

const UNSAFE_NAME = /[^a-zA-Z0-9._-]+/g

/** The file stem Belai derives from a profile name. */
export const belaiProfileFileStem = (name: string): string =>
    name.replace(UNSAFE_NAME, '_').replace(/^[._-]+|[._-]+$/g, '')

/** kanban.NormLabels: lower case, [a-z0-9:_-] runs, deduplicated, sorted. */
export const belaiNormLabel = (l: string): string =>
    l.trim().toLowerCase().replace(/[^a-z0-9:_-]+/g, '-').replace(/^-+|-+$/g, '')

const UNITS: Record<string, number> = { ns: 1e-6, us: 1e-3, 'µs': 1e-3, ms: 1, s: 1000, m: 60_000, h: 3_600_000 }

/** Go's time.ParseDuration, in milliseconds; null when it would not parse. */
export const belaiParseDuration = (s: string): number | null => {
    const t = s.trim()
    if (!t) return null
    const re = /(\d+(?:\.\d+)?)(ns|us|µs|ms|s|m|h)/gy
    let total = 0
    let at = 0
    let m: RegExpExecArray | null
    while ((m = re.exec(t)) !== null) {
        total += Number(m[1]) * UNITS[m[2]]
        at = re.lastIndex
    }

    return at === t.length ? total : null
}

// ── Validation (agentprofile.Validate + validateWorker + Crew.Validate) ─

export interface BuilderCheck {
    ok: boolean

    /** Section the check belongs to, for "fix" links. */
    section: BuilderSection
    text: string

    /** A warning holds nothing back; an error blocks saving. */
    level: 'error' | 'warn' | 'ok'
}

export type BuilderSection =
    | 'identity' | 'personalise' | 'behaviour' | 'model' | 'tools' | 'protections'
    | 'kanban' | 'workspace' | 'facts' | 'budget' | 'attachments' | 'crew' | 'files'

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/
const COLOUR = /^#[0-9a-f]{6}$/

/** One line of printable text: no control or format characters, at most `max` characters. */
const cleanLine = (s: string, max: number): boolean =>
    s.length > 0 && [...s].length <= max && s === s.trim() && !/[\p{Cc}\p{Cf}]/u.test(s)

/** The problems with a profile's identity and presentation fields (Belai's validateIdentity). */
export const identityChecks = (p: AgentDraftProfile): string[] => {
    const out: string[] = []
    const lines = (l: string[]): string[] => l.map(x => x.trim()).filter(Boolean)

    if (p.id && !UUID.test(p.id)) out.push('The id must be a lowercase UUID')
    if (p.avatar_id && !UUID.test(p.avatar_id)) out.push('The avatar id must be a lowercase UUID')
    if (p.display_name.trim() && !cleanLine(p.display_name.trim(), MAX_DISPLAY_NAME)) {
        out.push(`The display name is one line of at most ${MAX_DISPLAY_NAME} characters`)
    }
    if (p.palette.length && (p.palette.length !== PALETTE_SIZE || p.palette.some(c => !COLOUR.test(c)))) {
        out.push(`The palette needs ${PALETTE_SIZE} colours as #rrggbb`)
    }

    const pe = p.personality
    if (pe.report_style.trim() && !cleanLine(pe.report_style.trim(), MAX_REPORT_STYLE)) {
        out.push(`The report style is one line of at most ${MAX_REPORT_STYLE} characters`)
    }
    const focus = lines(pe.focus)
    if (focus.length > MAX_FOCUS_ITEMS || focus.some(f => !cleanLine(f, MAX_FOCUS))) {
        out.push(`Focus holds at most ${MAX_FOCUS_ITEMS} lines of ${MAX_FOCUS} characters`)
    }
    const vocab = lines(pe.vocabulary)
    if (vocab.length > MAX_VOCABULARY_ITEMS || vocab.some(v => !cleanLine(v, MAX_VOCABULARY))) {
        out.push(`Vocabulary holds at most ${MAX_VOCABULARY_ITEMS} entries of ${MAX_VOCABULARY} characters`)
    }

    return out
}

const writes = (p: AgentDraftProfile): boolean =>
    !p.limit_tools || p.tools.some(t => WRITING_TOOLS.includes(t))

export const validateAgentProfile = (p: AgentDraftProfile): BuilderCheck[] => {
    const out: BuilderCheck[] = []
    const err = (section: BuilderSection, text: string): void => { out.push({ ok: false, level: 'error', section, text }) }
    const ok = (section: BuilderSection, text: string): void => { out.push({ ok: true, level: 'ok', section, text }) }
    const warn = (section: BuilderSection, text: string): void => { out.push({ ok: false, level: 'warn', section, text }) }

    for (const c of identityChecks(p)) err('personalise', c)
    out.push(...attachmentChecks(p))
    out.push(...factChecks(p.facts))

    const name = p.name.trim()
    if (!name) err('identity', 'A name is required')
    else if (!belaiProfileFileStem(name)) err('identity', `"${name}" has no usable characters for a file name`)
    else if (name.startsWith('belai:')) err('identity', 'Names starting belai: are reserved for built-in profiles')
    else ok('identity', `Name is free of the belai: prefix, saved as ${belaiProfileFileStem(name)}.md`)
    if (!p.description.trim()) err('identity', 'A description is required')
    if (!p.system_prompt.trim()) err('identity', 'A system prompt is required')

    if (p.mode === 'scheduled' && !p.schedule.trim()) err('behaviour', 'A scheduled agent needs a schedule')
    if (p.mode === 'monitor' && !p.monitor_condition.trim()) err('behaviour', 'A monitor needs a condition')
    if (p.max_iterations < 0) err('behaviour', 'Max iterations must not be negative')

    for (const t of p.limit_tools ? p.tools : []) {
        if (!belaiKnownTool(t)) err('tools', `Unknown tool "${t}"`)
    }
    if (p.limit_tools && p.tools.length === 0) warn('tools', 'An empty allowlist leaves only the board tools')

    const loops = p.mode === 'loop' || p.mode === 'scheduled' || p.mode === 'monitor' || p.mode === 'worker'
    if (p.guardrails === 'off' && p.autonomy === 'autonomous' && loops && p.max_iterations <= 0) {
        err('protections', 'Guardrails off, autonomous and looping needs max iterations')
    }

    if (p.mode !== 'worker') {
        if (p.guardrails !== 'off') ok('protections', 'Guardrails stay on')

        return out
    }

    // Worker blocks.
    const k = p.kanban
    for (const l of k.lists) {
        if (!CLAIMABLE_LISTS.includes(l)) err('kanban', `A worker claims from backlog or review, not ${l}`)
    }
    if (!k.on_success.list) err('kanban', 'Where a finished item goes (on success) is required')
    for (const a of k.handoff_to) {
        if (!/^[A-Za-z0-9._:-]{1,64}$/.test(a)) err('kanban', `"${a}" is not a profile name`)
    }
    for (const l of k.handoff_labels) {
        if (belaiNormLabel(l) !== l) err('kanban', `Handoff label "${l}" must be lower case [a-z0-9:_-]`)
    }
    if (k.lease) {
        const d = belaiParseDuration(k.lease)
        if (d === null || d < MIN_LEASE_MS || d > MAX_LEASE_MS) err('kanban', 'The lease is a duration from 1m to 2h')
    }
    if (k.poll) {
        const d = belaiParseDuration(k.poll)
        if (d === null || d < MIN_POLL_MS) err('kanban', 'Poll is a duration of at least 5s')
    }
    if (k.max_attempts < 0 || k.max_items < 0) err('kanban', 'Max attempts and max items must not be negative')

    const w = p.workspace
    if ((w.publish === 'draft_pr' || w.publish === 'agent') && w.isolation !== 'worktree') {
        err('workspace', 'Publishing needs worktree isolation: a branch to publish')
    }
    if (w.read_only && (w.isolation !== 'worktree' || w.keep || w.publish !== 'none')) {
        err('workspace', 'Read-only needs worktree isolation, and cannot keep the worktree or publish')
    }
    if (w.base.trim().startsWith('-')) err('workspace', 'The base must be a commit or branch, not an option')

    const b = p.budget
    if (b.max_passes_per_item < 0 || b.max_tokens_per_item < 0 || b.max_cost_usd_per_item < 0) err('budget', 'Budget values must not be negative')
    if (b.max_cost_usd_per_item > 10000) err('budget', 'Cost per item is at most $10,000')
    if (b.finalize_at !== 0 && (b.finalize_at < 0.5 || b.finalize_at > 0.95)) err('budget', 'Wrap up at is a share from 0.5 to 0.95, or 0 for the default')
    if (b.max_wall_per_item) {
        const d = belaiParseDuration(b.max_wall_per_item)
        if (d === null || d <= 0) err('budget', 'Wall time per item must be a positive duration')
    }
    if (p.memory.max_bytes < 0 || p.memory.max_bytes > MAX_MEMORY_BYTES) err('budget', `Memory is at most ${MAX_MEMORY_BYTES} bytes`)

    if (p.guardrails === 'off') err('protections', 'A worker cannot turn guardrails off')
    else ok('protections', 'Guardrails stay on')
    if (p.autonomy === 'autonomous' && b.max_passes_per_item <= 0 && b.max_cost_usd_per_item <= 0) err('budget', 'An autonomous worker needs a cost limit or max passes per item')
    if (writes(p) && w.isolation === 'none') err('workspace', 'A worker that can write needs worktree or shared isolation')
    else if (writes(p)) ok('workspace', `Writes happen in ${w.isolation === 'worktree' ? 'a worktree per item' : 'the repository itself'}`)
    if (p.autonomy === 'autonomous' && (!p.limit_tools || p.tools.includes('Bash'))) {
        warn('protections', 'An autonomous worker with Bash needs a working OS sandbox on the host')
    }

    return out
}

export const validateCrew = (c: CrewDraft, workers: string[]): BuilderCheck[] => {
    const out: BuilderCheck[] = []
    const err = (text: string): void => { out.push({ ok: false, level: 'error', section: 'crew', text }) }
    if (!c.name.trim() || !belaiProfileFileStem(c.name)) err('A crew needs a name')
    else if (c.name.startsWith('belai:')) err('Names starting belai: are reserved for built-in crews')
    if (c.members.length === 0 || c.members.length > MAX_CREW_MEMBERS) err(`A crew has 1 to ${MAX_CREW_MEMBERS} members`)
    for (const m of c.members) {
        if (m.replicas < 1 || m.replicas > MAX_REPLICAS) err(`${m.profile}: replicas run 1 to ${MAX_REPLICAS}`)
        if (!workers.includes(m.profile)) err(`${m.profile} is not a worker profile`)
    }
    if (out.length === 0) out.push({ ok: true, level: 'ok', section: 'crew', text: `${crewWorkers(c)} workers across ${c.members.length} members` })

    return out
}

export const crewWorkers = (c: CrewDraft): number => c.members.reduce((n, m) => n + Math.max(1, m.replicas), 0)

// ── Relationships ────────────────────────────────────────────────────────

export const workerSummary = (p: AgentDraftProfile): WorkerSummary => ({
    name: p.name.trim() || '(this agent)',
    builtin: false,
    lists: p.kanban.lists.length ? p.kanban.lists : ['backlog'],
    labels: p.kanban.labels,
    assignedOnly: p.kanban.assigned_only,
    onSuccess: p.kanban.on_success,
    onFailure: p.kanban.on_failure,
    handoffTo: p.kanban.handoff_to,
    handoffLabels: p.kanban.handoff_labels,
})

const subset = (a: string[], b: string[]): boolean => a.every(x => b.includes(x))

/**
 * Two workers race for the same items when they claim from a common list and
 * one's labels are a subset of the other's: every item the stricter worker
 * would take, the looser one can take too. assigned_only removes the race.
 */
export const claimConflicts = (me: WorkerSummary, others: WorkerSummary[]): WorkerSummary[] =>
    me.assignedOnly
        ? []
        : others.filter(o => o.name !== me.name && !o.assignedOnly &&
            o.lists.some(l => me.lists.includes(l)) &&
            (subset(me.labels, o.labels) || subset(o.labels, me.labels)))

/** Who claims each label: from the workers' claim labels. */
export const labelClaimers = (workers: WorkerSummary[]): Map<string, string[]> => {
    const out = new Map<string, string[]>()
    for (const w of workers) {
        for (const l of w.labels) out.set(l, [...(out.get(l) ?? []), w.name])
    }

    return out
}

/** Labels a route or handoff sends items to that no worker claims. */
export const unclaimedRouteLabels = (workers: WorkerSummary[]): string[] => {
    const claimed = new Set(workers.flatMap(w => w.labels))

    const sent = workers.flatMap(w => [
        ...(w.onSuccess.list === 'done' ? [] : w.onSuccess.labels),
        ...(w.onFailure.list === 'done' ? [] : w.onFailure.labels),
        ...w.handoffLabels,
    ])

    return [...new Set(sent.filter(l => !claimed.has(l)))].sort()
}

// ── Output ───────────────────────────────────────────────────────────────

const compactRoute = (r: KanbanRoute): Json | undefined => {
    if (!r.list) return undefined
    const o: Record<string, Json> = { list: r.list }
    if (r.labels.length) o.labels = r.labels
    if (r.drop_labels.length) o.drop_labels = r.drop_labels

    return o
}

/** The personality as Belai's JSON, or undefined when it says nothing. */
const personalityJson = (pe: Personality): Json | undefined => {
    const o: Record<string, Json> = {}
    const lines = (l: string[]): string[] => l.map(x => x.trim()).filter(Boolean)

    if (pe.report_style.trim()) o.report_style = pe.report_style.trim()
    if (lines(pe.focus).length) o.focus = lines(pe.focus)
    if (lines(pe.vocabulary).length) o.vocabulary = lines(pe.vocabulary)

    return Object.keys(o).length ? o : undefined
}

/** The profile as Belai's JSON, empty and default fields left out. */
export const profileJson = (p: AgentDraftProfile): Record<string, Json> => {
    const o: Record<string, Json> = { name: p.name.trim() }

    // Identity and presentation lead, as Belai writes them.
    if (p.id) o.id = p.id
    if (p.display_name.trim()) o.display_name = p.display_name.trim()
    if (p.palette.length) o.palette = [...p.palette]
    if (p.avatar_id) o.avatar_id = p.avatar_id

    const personality = personalityJson(p.personality)
    if (personality) o.personality = personality
    o.description = p.description.trim()

    if (p.identity.trim()) o.identity = p.identity.trim()
    o.system_prompt = p.system_prompt.trim()
    if (p.limit_tools) o.tools = [...p.tools]
    o.mode = p.mode
    if (p.schedule.trim() && (p.mode === 'scheduled' || p.mode === 'worker')) o.schedule = p.schedule.trim()
    if (p.mode === 'monitor' && p.monitor_condition.trim()) o.monitor_condition = p.monitor_condition.trim()
    if (p.reflection) o.reflection = true
    if (p.max_iterations > 0) o.max_iterations = p.max_iterations
    o.autonomy = p.autonomy
    if (p.provider.trim()) o.provider = p.provider.trim()
    if (p.model.trim()) o.model = p.model.trim()
    if (p.effort) o.effort = p.effort
    if (p.guardrails !== 'inherit') o.guardrails = p.guardrails === 'on'
    if (p.ask_permission !== 'inherit') o.ask_permission = p.ask_permission === 'on'
    const facts = factsJson(p.facts)
    if (facts) o.facts = facts
    if (p.knowledge_paths.length) o.knowledge = { paths: [...p.knowledge_paths] }
    for (const [key, value] of Object.entries(p.extra.top)) {
        if (!(key in o)) o[key] = value
    }
    if (p.mode !== 'worker') return o

    const k = p.kanban
    const kanban: Record<string, Json> = {}
    if (k.lists.length) kanban.lists = k.lists
    if (k.labels.length) kanban.labels = k.labels
    if (k.assigned_only) kanban.assigned_only = true
    if (k.project.trim()) kanban.project = k.project.trim()
    kanban.on_success = compactRoute(k.on_success) ?? { list: '' }

    const fail = compactRoute(k.on_failure)
    if (fail) kanban.on_failure = fail
    if (k.handoff_to.length) kanban.handoff_to = k.handoff_to
    if (k.handoff_labels.length) kanban.handoff_labels = k.handoff_labels
    if (k.max_attempts > 0) kanban.max_attempts = k.max_attempts
    if (k.lease.trim()) kanban.lease = k.lease.trim()
    if (k.poll.trim()) kanban.poll = k.poll.trim()
    if (k.max_items > 0) kanban.max_items = k.max_items
    for (const [key, value] of Object.entries(p.extra.kanban)) {
        if (!(key in kanban)) kanban[key] = value
    }
    o.kanban = kanban

    const w = p.workspace
    const wsExtra = p.extra.workspace
    if (w.isolation !== 'none' || w.publish !== 'none' || w.base.trim() || w.keep || w.read_only || w.sync.length || Object.keys(wsExtra).length) {
        const ws: Record<string, Json> = { isolation: w.isolation }
        if (w.base.trim()) ws.base = w.base.trim()
        if (w.keep) ws.keep = true
        if (w.read_only) ws.read_only = true
        if (w.publish !== 'none') ws.publish = w.publish
        if (w.sync.length) ws.sync = w.sync.map(e => ({ path: e.path, access: e.access }))
        for (const [key, value] of Object.entries(wsExtra)) {
            if (!(key in ws)) ws[key] = value
        }
        o.workspace = ws
    }
    const b = p.budget
    const budget: Record<string, Json> = {}
    if (b.max_passes_per_item > 0) budget.max_passes_per_item = b.max_passes_per_item
    if (b.max_tokens_per_item > 0) budget.max_tokens_per_item = b.max_tokens_per_item
    if (b.max_wall_per_item.trim()) budget.max_wall_per_item = b.max_wall_per_item.trim()
    if (b.max_cost_usd_per_item > 0) budget.max_cost_usd_per_item = b.max_cost_usd_per_item
    if (b.finalize_at > 0) budget.finalize_at = b.finalize_at
    if (Object.keys(budget).length) o.budget = budget
    if (p.memory.enabled) o.memory = p.memory.max_bytes > 0 ? { enabled: true, max_bytes: p.memory.max_bytes } : { enabled: true }

    return o
}

/**
 * The profile as a markdown agent definition: front-matter of the JSON keys,
 * the system prompt as the body. Every value is written in JSON form, which
 * YAML reads as flow style, so no string needs YAML quoting rules.
 */
export const profileMarkdown = (p: AgentDraftProfile): string => {
    const o = profileJson(p)
    const body = String(o.system_prompt ?? '')

    delete o.system_prompt

    const lines = Object.entries(o).map(([k, v]) => `${k}: ${JSON.stringify(v)}`)

    return `---\n${lines.join('\n')}\n---\n${body}\n`
}

export const crewJson = (c: CrewDraft): Record<string, Json> => ({
    name: c.name.trim(),
    description: c.description.trim(),
    members: c.members.map(m => ({ profile: m.profile, replicas: Math.max(1, m.replicas) })),
})

// ── Drafts from a premise ───────────────────────────────────────────────

/**
 * Paths a draft may fill. Anything else in a model's reply is ignored. This is the
 * same list as Fields in vdb-site internal/agentspec and belai internal/agentdraft.
 */
export const DRAFT_FIELDS = [
    'name',
    'description',
    'identity',
    'system_prompt',
    'mode',
    'autonomy',
    'max_iterations',
    'reflection',
    'schedule',
    'monitor_condition',
    'effort',
    'tools',
    'kanban.lists',
    'kanban.labels',
    'kanban.on_success',
    'kanban.on_failure',
    'kanban.handoff_to',
    'kanban.handoff_labels',
    'kanban.max_attempts',
    'kanban.lease',
    'workspace.isolation',
    'workspace.publish',
    'budget.max_passes_per_item',
    'budget.max_wall_per_item',
    'memory.enabled',
] as const
export type DraftField = typeof DRAFT_FIELDS[number]

export interface DraftOffer {
    field: DraftField
    value: string | number | boolean | string[] | KanbanRoute
    why: string
}

/**
 * Where an offer stands: waiting (open), taken, dropped (the field went back
 * to what it was), or edited (you changed the offered value, so it is yours).
 */
export type OfferStatus = 'open' | 'taken' | 'dropped' | 'edited'

export interface OfferView {
    status: OfferStatus
    why: string

    /** Set when the offer arrived after you had set the field yourself. */
    alt?: string
}

export interface CrewOffer {
    kind: 'new_crew' | 'fill_gap'
    title: string
    why: string
    crew?: CrewDraft
}

// Delimiter markup, ANSI escapes, control and bidi runes: the same classes
// Belai's CleanPrompt strips from anything the web hands it.
const MARKUP = /<\/?[a-z][\w-]*(?:\s[^>]*)?>/gi
const ANSI = /\u001b\[[0-9;?]*[ -/]*[@-~]/g
const CONTROL = /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f‎‏‪-‮⁦-⁩]/g

/** Cleans and caps model-written text before it is shown or kept. */
export const cleanDraftText = (s: unknown, cap = 4000): string =>
    typeof s === 'string' ? s.replace(ANSI, '').replace(MARKUP, '').replace(CONTROL, '').trim().slice(0, cap) : ''

const cleanList = (v: unknown, keep: (s: string) => boolean): string[] =>
    Array.isArray(v) ? [...new Set(v.map(x => cleanDraftText(x, 80)).filter(keep))].slice(0, 32) : []

const cleanRoute = (v: unknown): KanbanRoute | null => {
    if (!v || typeof v !== 'object') return null
    const r = v as Record<string, unknown>
    const list = cleanDraftText(r.list, 20) as KanbanListName
    if (list && !KANBAN_LIST_NAMES.includes(list)) return null

    return {
        list,
        labels: cleanList(r.labels, l => belaiNormLabel(l) === l && l !== ''),
        drop_labels: cleanList(r.drop_labels, l => belaiNormLabel(l) === l && l !== ''),
    }
}

/**
 * Turns a draft reply into offers, dropping anything malformed. A value
 * that fails its field's shape is left out rather than coerced.
 */
export const parseDraftOffers = (raw: unknown): DraftOffer[] => {
    if (!raw || typeof raw !== 'object') return []
    const fields = (raw as { fields?: unknown }).fields
    if (!fields || typeof fields !== 'object') return []
    const out: DraftOffer[] = []
    for (const field of DRAFT_FIELDS) {
        const entry = (fields as Record<string, unknown>)[field]
        if (!entry || typeof entry !== 'object') continue
        const { value, why } = entry as { value?: unknown; why?: unknown }
        const reason = cleanDraftText(why, 240)
        let leftOut = ''
        let v: DraftOffer['value'] | null = null
        switch (field) {
        case 'mode':
            v = AGENT_MODES.some(m => m.value === value) ? value as AgentMode : null
            break
        case 'autonomy':
            v = value === 'supervised' || value === 'autonomous' ? value : null
            break
        case 'effort':
            v = AGENT_EFFORTS.includes(value as AgentEffort) ? value as AgentEffort : null
            break
        case 'workspace.isolation':
            v = value === 'none' || value === 'worktree' || value === 'shared' ? value : null
            break
        case 'workspace.publish':
            v = value === 'none' || value === 'draft_pr' || value === 'agent' ? value : null
            break
        case 'reflection':
        case 'memory.enabled':
            v = typeof value === 'boolean' ? value : null
            break
        case 'max_iterations':
        case 'kanban.max_attempts':
        case 'budget.max_passes_per_item':
            v = Number.isInteger(value) && (value as number) >= 0 && (value as number) <= 1000 ? value as number : null
            break
        case 'tools': {
            // A name Belai has no tool for is left out, and the offer says so: a
            // silent drop would leave an agent without a tool nobody knows is gone.
            const names = Array.isArray(value) ? value.map(x => cleanDraftText(x, 80)).filter(Boolean) : []
            const kept = [...new Set(names.map(canonicalTool).filter((x): x is string => x !== null))].slice(0, 32)
            const left = [...new Set(names.filter(n => canonicalTool(n) === null))]

            v = kept
            if (left.length) leftOut = ` Left out, because Belai has no tool by these names: ${left.slice(0, 8).join(', ')}.`
            break
        }
        case 'kanban.lists':
            v = cleanList(value, l => CLAIMABLE_LISTS.includes(l as KanbanListName))
            break
        case 'kanban.labels':
        case 'kanban.handoff_labels':
            v = cleanList(value, l => l !== '' && belaiNormLabel(l) === l)
            break
        case 'kanban.handoff_to':
            v = cleanList(value, a => /^[A-Za-z0-9._:-]{1,64}$/.test(a))
            break
        case 'kanban.on_success':
        case 'kanban.on_failure':
            v = cleanRoute(value)
            break
        case 'kanban.lease':
        case 'budget.max_wall_per_item':
            v = belaiParseDuration(cleanDraftText(value, 20)) !== null ? cleanDraftText(value, 20) : null
            break
        default:
            v = cleanDraftText(value, field === 'system_prompt' ? 8000 : 1000) || null
        }
        if (v !== null) out.push({ field, value: v, why: `${reason}${leftOut}`.trim() })
    }

    return out
}

export const parseCrewOffers = (raw: unknown): CrewOffer[] => {
    if (!raw || typeof raw !== 'object') return []
    const crews = (raw as { crews?: unknown }).crews
    if (!Array.isArray(crews)) return []

    return crews.slice(0, 4).flatMap((c): CrewOffer[] => {
        if (!c || typeof c !== 'object') return []
        const r = c as Record<string, unknown>
        const kind = r.kind === 'new_crew' || r.kind === 'fill_gap' ? r.kind : null
        const title = cleanDraftText(r.title, 120)
        if (!kind || !title) return []
        const crew = r.crew && typeof r.crew === 'object' ? r.crew as Record<string, unknown> : null

        const members = Array.isArray(crew?.members)
            ? (crew!.members as unknown[]).flatMap((m): CrewMember[] => {
                const mm = m as Record<string, unknown>
                const profile = cleanDraftText(mm?.profile, 64)
                const replicas = Number.isInteger(mm?.replicas) ? Math.min(MAX_REPLICAS, Math.max(1, mm.replicas as number)) : 1

                return /^[A-Za-z0-9._:-]{1,64}$/.test(profile) ? [{ profile, replicas }] : []
            }).slice(0, MAX_CREW_MEMBERS)
            : []

        return [{
            kind,
            title,
            why: cleanDraftText(r.why, 240),
            crew: crew ? { name: cleanDraftText(crew.name, 64), description: cleanDraftText(crew.description, 240), members } : undefined,
        }]
    })
}
