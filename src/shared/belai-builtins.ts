// Belai's builtin agents as the console shows them. The source of truth is the
// open source Belai repository (internal/agentprofile/builtin, crews and
// internal/skills/builtin); the Worker route in src/worker/belai-builtins.ts
// reads those files from GitHub, caches them for an hour and serves the compact
// bundle below. Nothing here is a copy of a profile: this file only describes
// the bundle and checks each file it is built from.

export const BELAI_BUILTINS_PATH = '/belai-builtins'
export const BELAI_REPO = 'Vulnesis/belai'
export const BELAI_REF = 'main'

/** The repository path of the generated index of every builtin file. */
export const BELAI_INDEX_PATH = 'internal/agentprofile/builtins-index.json'

export const BUILTIN_PROFILE_NAME = /^belai:[a-z0-9][a-z0-9-]{0,47}$/
export const BUILTIN_SKILL_NAME = /^belai-[a-z0-9][a-z0-9-]{0,47}$/
const HEX_COLOUR = /^#[0-9a-f]{6}$/
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/
const SHA256 = /^[0-9a-f]{64}$/
const LABEL = /^[a-z0-9][a-z0-9._-]{0,47}$/
const LISTS = new Set(['backlog', 'review', 'done', 'blocked', 'in_progress'])

/** The paths a browser may ask the route for, besides the bundle. Anything else is refused. */
export const AVATAR_PATH = /^internal\/agentprofile\/builtin\/avatars\/[0-9a-f-]{36}\.svg$/
export const SKILL_PATH = /^internal\/skills\/builtin\/belai-[a-z0-9-]{1,48}\/SKILL\.md$/
export const PROFILE_PATH = /^internal\/agentprofile\/builtin\/[a-z0-9-]{1,64}\.json$/
export const CREW_PATH = /^internal\/agentprofile\/crews\/[a-z0-9-]{1,64}\.json$/

export interface BuiltinRoute {
    list: string
    labels: string[]
    drop_labels: string[]
}

export interface BuiltinKanban {
    lists: string[]
    labels: string[]
    assignedOnly: boolean
    onSuccess: BuiltinRoute
    onFailure: BuiltinRoute
    handoffTo: string[]
    handoffLabels: string[]
}

export interface BuiltinProfile {
    name: string
    description: string
    mode: string
    displayName?: string
    palette?: string[]
    avatarId?: string
    skills: string[]
    kanban?: BuiltinKanban
}

export interface BuiltinCrew {
    name: string
    description: string
    members: { profile: string; replicas: number }[]
}

export interface BuiltinSkillRef {
    name: string
    path: string
}

export interface BuiltinsBundle {
    /** Belai's profile schema counter (agentprofile.SchemaVersion) on `ref`. */
    schema: number
    ref: string
    fetchedAt: string

    /** The Belai release the Strix image runs, and its schema when that release has an index. */
    pinned?: { version: string; schema: number | null }
    profiles: BuiltinProfile[]
    crews: BuiltinCrew[]
    skills: BuiltinSkillRef[]
    avatars: string[]

    /** The SHA-256 of each file the route serves under /raw (profiles, crews, skills and avatars), by repository path. */
    hashes: Record<string, string>
}

export interface IndexEntry {
    name: string
    path: string
    sha256: string
}

export interface BuiltinsIndex {
    schema: number
    profiles: IndexEntry[]
    crews: IndexEntry[]
    skills: IndexEntry[]
    avatars: IndexEntry[]
}

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v)
const str = (v: unknown, max = 600): string => (typeof v === 'string' && v.length <= max ? v : '')
const strs = (v: unknown, max = 24): string[] => (Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string' && LABEL.test(x)).slice(0, max) : [])

function parseEntries(v: unknown, pathRe: RegExp, nameOk: (n: string) => boolean): IndexEntry[] | null {
    if (!Array.isArray(v) || v.length > 100) return null
    const out: IndexEntry[] = []
    for (const e of v) {
        if (!isRecord(e)) return null
        const { name, path, sha256 } = e as Record<string, unknown>
        if (typeof name !== 'string' || typeof path !== 'string' || typeof sha256 !== 'string') return null
        if (!nameOk(name) || !pathRe.test(path) || !SHA256.test(sha256)) return null
        out.push({ name, path, sha256 })
    }
    return out
}

/** Reads the generated index. Anything out of shape refuses the whole index. */
export function parseIndex(raw: unknown): BuiltinsIndex | null {
    if (!isRecord(raw) || typeof raw.schema !== 'number' || !Number.isInteger(raw.schema) || raw.schema < 1 || raw.schema > 1000) return null
    const profiles = parseEntries(raw.profiles, PROFILE_PATH, n => BUILTIN_PROFILE_NAME.test(n))
    const crews = parseEntries(raw.crews, CREW_PATH, n => BUILTIN_PROFILE_NAME.test(n))
    const skills = parseEntries(raw.skills, SKILL_PATH, n => BUILTIN_SKILL_NAME.test(n))
    const avatars = parseEntries(raw.avatars, AVATAR_PATH, n => UUID.test(n))
    if (!profiles || !crews || !skills || !avatars) return null

    return { schema: raw.schema, profiles, crews, skills, avatars }
}

function parseRoute(v: unknown): BuiltinRoute {
    const r = isRecord(v) ? v : {}
    const list = typeof r.list === 'string' && LISTS.has(r.list) ? r.list : ''

    return { list, labels: strs(r.labels), drop_labels: strs(r.drop_labels) }
}

/** Reads one builtin profile file into the fields the console shows. */
export function parseProfile(raw: unknown): BuiltinProfile | null {
    if (!isRecord(raw)) return null
    const name = str(raw.name, 60)
    if (!BUILTIN_PROFILE_NAME.test(name)) return null
    const out: BuiltinProfile = {
        name,
        description: str(raw.description),
        mode: str(raw.mode, 20),
        skills: Array.isArray(raw.skills) ? raw.skills.filter((s): s is string => typeof s === 'string' && BUILTIN_SKILL_NAME.test(s)).slice(0, 8) : [],
    }
    const dn = str(raw.display_name, 64)

    if (dn) out.displayName = dn
    if (Array.isArray(raw.palette) && raw.palette.length === 4 && raw.palette.every(c => typeof c === 'string' && HEX_COLOUR.test(c))) out.palette = raw.palette as string[]
    if (typeof raw.avatar_id === 'string' && UUID.test(raw.avatar_id)) out.avatarId = raw.avatar_id
    const k = raw.kanban

    if (isRecord(k)) {
        out.kanban = {
            lists: strs(k.lists),
            labels: strs(k.labels),
            assignedOnly: k.assigned_only === true,
            onSuccess: parseRoute(k.on_success),
            onFailure: parseRoute(k.on_failure),
            handoffTo: Array.isArray(k.handoff_to) ? k.handoff_to.filter((n): n is string => typeof n === 'string' && BUILTIN_PROFILE_NAME.test(n)).slice(0, 12) : [],
            handoffLabels: strs(k.handoff_labels),
        }
    }

    return out
}

/** Reads one builtin crew file. */
export function parseCrew(raw: unknown): BuiltinCrew | null {
    if (!isRecord(raw)) return null
    const name = str(raw.name, 60)
    if (!BUILTIN_PROFILE_NAME.test(name) || !Array.isArray(raw.members)) return null
    const members: BuiltinCrew['members'] = []

    for (const m of raw.members.slice(0, 16)) {
        if (!isRecord(m) || typeof m.profile !== 'string' || !BUILTIN_PROFILE_NAME.test(m.profile)) return null
        const n = typeof m.replicas === 'number' && Number.isInteger(m.replicas) && m.replicas >= 1 && m.replicas <= 16 ? m.replicas : 1

        members.push({ profile: m.profile, replicas: n })
    }

    return { name, description: str(raw.description), members }
}

const parseBundleRoute = (v: unknown): BuiltinRoute | null => {
    if (!isRecord(v) || typeof v.list !== 'string' || (v.list !== '' && !LISTS.has(v.list))) return null

    return { list: v.list, labels: strs(v.labels), drop_labels: strs(v.drop_labels) }
}

const parseBundleProfile = (v: unknown): BuiltinProfile | null => {
    if (!isRecord(v) || typeof v.name !== 'string' || !BUILTIN_PROFILE_NAME.test(v.name)) return null
    const out: BuiltinProfile = {
        name: v.name,
        description: str(v.description),
        mode: str(v.mode, 20),
        skills: Array.isArray(v.skills) ? v.skills.filter((s): s is string => typeof s === 'string' && BUILTIN_SKILL_NAME.test(s)).slice(0, 8) : [],
    }

    if (typeof v.displayName === 'string' && v.displayName.length <= 64) out.displayName = v.displayName
    if (Array.isArray(v.palette) && v.palette.length === 4 && v.palette.every(c => typeof c === 'string' && HEX_COLOUR.test(c))) out.palette = v.palette as string[]
    if (typeof v.avatarId === 'string' && UUID.test(v.avatarId)) out.avatarId = v.avatarId
    if (isRecord(v.kanban)) {
        const k = v.kanban
        const ok = parseBundleRoute(k.onSuccess)
        const of = parseBundleRoute(k.onFailure)

        if (!ok || !of) return null
        out.kanban = {
            lists: strs(k.lists),
            labels: strs(k.labels),
            assignedOnly: k.assignedOnly === true,
            onSuccess: ok,
            onFailure: of,
            handoffTo: Array.isArray(k.handoffTo) ? k.handoffTo.filter((n): n is string => typeof n === 'string' && BUILTIN_PROFILE_NAME.test(n)).slice(0, 12) : [],
            handoffLabels: strs(k.handoffLabels),
        }
    }

    return out
}

/** Reads the bundle the route serves. Anything out of shape refuses the whole bundle. */
export function parseBundle(raw: unknown): BuiltinsBundle | null {
    if (!isRecord(raw) || typeof raw.schema !== 'number' || !Number.isInteger(raw.schema) || raw.schema < 1 || raw.schema > 1000) return null
    if (!Array.isArray(raw.profiles) || !Array.isArray(raw.crews) || !Array.isArray(raw.skills) || !Array.isArray(raw.avatars)) return null
    if (raw.profiles.length > 100 || raw.crews.length > 50 || raw.skills.length > 100 || raw.avatars.length > 100) return null
    const profiles = raw.profiles.map(parseBundleProfile)

    if (profiles.some(p => !p)) return null
    const crews = raw.crews.map(parseCrew)

    if (crews.some(c => !c)) return null
    const skills: BuiltinSkillRef[] = []

    for (const s of raw.skills) {
        if (!isRecord(s) || typeof s.name !== 'string' || typeof s.path !== 'string' || !BUILTIN_SKILL_NAME.test(s.name) || !SKILL_PATH.test(s.path)) return null
        skills.push({ name: s.name, path: s.path })
    }
    if (!raw.avatars.every((a): a is string => typeof a === 'string' && UUID.test(a))) return null
    const out: BuiltinsBundle = {
        schema: raw.schema,
        ref: str(raw.ref, 60),
        fetchedAt: str(raw.fetchedAt, 40),
        profiles: profiles as BuiltinProfile[],
        crews: crews as BuiltinCrew[],
        skills,
        avatars: raw.avatars,
        hashes: {},
    }

    if (isRecord(raw.hashes)) {
        for (const [path, sha] of Object.entries(raw.hashes)) {
            if ((SKILL_PATH.test(path) || AVATAR_PATH.test(path) || PROFILE_PATH.test(path) || CREW_PATH.test(path)) && typeof sha === 'string' && SHA256.test(sha)) out.hashes[path] = sha
        }
    }

    if (isRecord(raw.pinned) && typeof raw.pinned.version === 'string' && /^v\d+\.\d+\.\d+$/.test(raw.pinned.version)) {
        const s = raw.pinned.schema

        out.pinned = { version: raw.pinned.version, schema: typeof s === 'number' && Number.isInteger(s) && s >= 1 ? s : null }
    }

    return out
}

// ── marketing counts ────────────────────────────────────────────────────────────────
//
// The live bundle is fetched at run time, so a page that is rendered for crawlers
// cannot read it. These are the counts marketing copy states, read from Belai's
// generated index (internal/agentprofile/builtins-index.json, schema 4) at
// Vulnesis/belai commit 86b34c9b on 2026-11-23: 58 profiles, 6 crews, 6 skills.
// Every page that says how many built-in agents or crews there are reads this
// constant, and belai-builtins.test.ts pins it. When Belai adds or removes a
// builtin, update the numbers and names here, AGENT_PROBLEMS and AGENT_LOOKS in
// agent-roster.ts, and the copy follows.

export const BELAI_BUILTIN_COUNTS = {
    profiles: 58,
    crews: 6,
    skills: 6,

    /** The belai:deps-* profiles: one per group of package ecosystems. */
    dependencyProfiles: 12,
} as const

/** The crew names in the order Belai's index lists them. */
export const BELAI_BUILTIN_CREWS = [`belai:bug`, `belai:delivery`, `belai:feature`, `belai:maintenance`, `belai:security`, `belai:ui`] as const

/** Every builtin profile, in the order Belai's index lists them. */
export const BELAI_BUILTIN_PROFILES = [
    `belai:ai-capability-reviewer`,
    `belai:alert-triager`,
    `belai:builder`,
    `belai:ci-explainer`,
    `belai:cli-runner`,
    `belai:cli-runner-write`,
    `belai:conflict-resolver`,
    `belai:container-fixer`,
    `belai:debug`,
    `belai:defend-writer`,
    `belai:dep-scope`,
    `belai:dep-strategist`,
    `belai:deps-apple`,
    `belai:deps-ci`,
    `belai:deps-containers`,
    `belai:deps-dotnet`,
    `belai:deps-go`,
    `belai:deps-javascript`,
    `belai:deps-jvm`,
    `belai:deps-other`,
    `belai:deps-php`,
    `belai:deps-python`,
    `belai:deps-ruby`,
    `belai:deps-rust`,
    `belai:designer`,
    `belai:egress-reviewer`,
    `belai:fanout`,
    `belai:flaky-hunter`,
    `belai:github-investigator`,
    `belai:guardian-aws-investigator`,
    `belai:guardian-cloudflare-investigator`,
    `belai:guardian-remediator`,
    `belai:iac-fixer`,
    `belai:license-fixer`,
    `belai:lint-fixer`,
    `belai:package-reviewer`,
    `belai:patcher`,
    `belai:plan-handoff`,
    `belai:planner`,
    `belai:pqc-fixer`,
    `belai:pr-reviewer`,
    `belai:pr-steward`,
    `belai:release-steward`,
    `belai:repo-onboarder`,
    `belai:repro`,
    `belai:reviewer`,
    `belai:scout`,
    `belai:secret-triager`,
    `belai:tea-publisher`,
    `belai:test-fixer`,
    `belai:ticket-writer`,
    `belai:triage`,
    `belai:triage-vulns`,
    `belai:verifier`,
    `belai:vuln-scout`,
    `belai:vulnetix-scanner`,
    `belai:workflow-fixer`,
    `belai:workflow-hardener`,
] as const

/** "58 built-in agents" as marketing copy says it. */
export const BELAI_AGENT_COUNT_TEXT = `${BELAI_BUILTIN_COUNTS.profiles} built-in agents`

/** "6 crews" as marketing copy says it. */
export const BELAI_CREW_COUNT_TEXT = `${BELAI_BUILTIN_COUNTS.crews} crews`
