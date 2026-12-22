// The messaging centre as the console sees it (vdb-site docs/messaging.md).
//
// Pure helpers: pattern matching that mirrors the server's (messaging.MatchType),
// the catalogue grouped for the event picker, a new route's defaults, and the
// markdown-lite renderer the template preview uses. The server decides what is
// sent; these steer a person and draw an approximation.
import type { VxTone } from '@/components/kit/VxStatusPill.vue'
import type {
    CatalogueType, ConnectionStatus, DeliveryStatus, DeliveryTier, MessagingProvider, MessagingRoute, MessagingSeverity, RouteDigest, RouteInput, TierMode,
} from '@/composables/useMessaging'

export const PROVIDER_TITLES: Record<MessagingProvider, string> = {
    slack: `Slack`,
    teams: `Microsoft Teams`,
    discord: `Discord`,
    google_chat: `Google Chat`,
    jira: `Jira`,
    github: `GitHub Issues`,
    webhook: `Signed webhook`,
}

export const PROVIDER_ICONS: Record<MessagingProvider, string> = {
    slack: `mdi-slack`,
    teams: `mdi-microsoft-teams`,
    discord: `mdi-forum`,
    google_chat: `mdi-google`,
    jira: `mdi-jira`,
    github: `mdi-github`,
    webhook: `mdi-webhook`,
}

/** The brand glyph for each provider: the bundled BoxIcons logos where they exist, Material Design for the rest. */
export const PROVIDER_MARK_ICONS: Record<MessagingProvider, string> = {
    slack: `bxl-slack`,
    teams: `bxl-microsoft-teams`,
    discord: `bxl-discord`,
    google_chat: `bxl-google`,
    jira: `mdi-jira`,
    github: `mdi-github`,
    webhook: `mdi-webhook`,
}

/**
 * External brand colours behind each provider's mark; do not change. A provider
 * without one (a signed webhook is ours, GitHub draws in its own Primer tokens)
 * takes the console's role tokens in MessagingProviderMark instead.
 */
export const PROVIDER_BRAND: Partial<Record<MessagingProvider, string>> = {
    slack: `#4A154B`, // External brand colour
    teams: `#5B5FC7`, // External brand colour
    discord: `#5865F2`, // External brand colour
    google_chat: `#00832D`, // External brand colour
    jira: `#0052CC`, // External brand colour
}

const CATEGORY_ICONS: [RegExp, string][] = [
    [/scan|upload|finding|vuln/, `mdi-radar`],
    [/pix|sandbox/, `mdi-cube-outline`],
    [/belai|agent|dispatch/, `mdi-robot-outline`],
    [/security|vault|audit|account|member|auth/, `mdi-shield-lock-outline`],
    [/report|digest|summary/, `mdi-file-chart-outline`],
    [/billing|plan/, `mdi-credit-card-outline`],
    [/policy|gate|jail/, `mdi-gavel`],
]

/** A line icon for an event category, by what its key names; a bell when it names nothing known. */
export const categoryIcon = (key: string): string => CATEGORY_ICONS.find(([re]) => re.test(key.toLowerCase()))?.[1] ?? `mdi-bell-outline`

export const SEVERITIES: MessagingSeverity[] = [`info`, `notice`, `warning`, `critical`]

export const SEVERITY_COLORS: Record<MessagingSeverity, string> = {
    info: `grey`,
    notice: `info`,
    warning: `warning`,
    critical: `error`,
}

export const CONNECTION_STATUS_COLORS: Record<ConnectionStatus, string> = {
    active: `success`,
    paused: `grey`,
    broken: `error`,
    credential_revoked: `error`,
}

export const SEVERITY_TONES: Record<MessagingSeverity, VxTone> = {
    info: `muted`,
    notice: `wait`,
    warning: `warn`,
    critical: `err`,
}

export const DELIVERY_TONES: Record<DeliveryStatus, VxTone> = {
    pending: `busy`,
    sending: `busy`,
    sent: `ok`,
    failed: `warn`,
    dead: `err`,
    suppressed: `muted`,
    batched: `muted`,
    shadow: `muted`,
}

export const DELIVERY_STATUS_COLORS: Record<DeliveryStatus, string> = {
    pending: `info`,
    sending: `info`,
    sent: `success`,
    failed: `warning`,
    dead: `error`,
    suppressed: `grey`,
    batched: `secondary`,
    shadow: `grey`,
}

/** Event types whose messages carry a findings report and its thresholds. */
export const FINDINGS_TYPES = [`scan.completed`, `scan.build_broken`, `scan.ingested`, `upload.processed`]

/** The patterns that match typ, as the database's messaging_type_patterns() lists them. */
export const typePatterns = (typ: string): string[] => {
    const parts = typ.split(`.`)
    const out = [typ, `*`]

    for (let i = 1; i < parts.length; i++) out.push(`${parts.slice(0, i).join(`.`)}.*`)

    return out
}

/** Whether any of patterns matches typ. */
export const matchesType = (patterns: string[], typ: string): boolean => {
    const set = new Set(typePatterns(typ))

    return patterns.some(p => set.has(p))
}

/** A pattern is a type, a family ending in .*, or *. */
export const validPattern = (p: string): boolean =>
    p === `*` || /^[a-z][a-z0-9_]*(\.[a-z0-9_]+)*(\.\*)?$/.test(p) && !p.endsWith(`.`)

/** Whether a route listening for patterns gets findings reports. */
export const routeUsesFindings = (patterns: string[]): boolean => FINDINGS_TYPES.some(t => matchesType(patterns, t))

/** Whether patterns reach a sensitive type, as the server decides it. */
export const routeIsSensitive = (patterns: string[], types: CatalogueType[]): boolean =>
    patterns.some(p => p === `*` || p.startsWith(`security.`) || p.startsWith(`vault.`)) ||
    types.some(t => t.sensitive && matchesType(patterns, t.type))

export interface CatalogueGroup {
    key: string
    title: string
    types: CatalogueType[]
}

/** The catalogue in its categories' order, each category's types sorted, families last. */
export const groupCatalogue = (types: CatalogueType[], categories: { key: string; title: string }[]): CatalogueGroup[] => {
    const byKey = new Map<string, CatalogueGroup>()

    for (const c of categories) byKey.set(c.key, { key: c.key, title: c.title, types: [] })
    for (const t of types) {
        if (!byKey.has(t.category)) byKey.set(t.category, { key: t.category, title: t.category, types: [] })
        byKey.get(t.category)?.types.push(t)
    }
    const groups = [...byKey.values()].filter(g => g.types.length > 0)

    for (const g of groups) {
        g.types.sort((a, b) => {
            const fa = a.type.endsWith(`.*`)
            const fb = b.type.endsWith(`.*`)

            return fa === fb ? a.type.localeCompare(b.type) : fa ? 1 : -1
        })
    }

    return groups
}

/** A new route's settings. */
export const emptyRoute = (): RouteInput => ({
    name: ``,
    enabled: true,
    eventTypes: [],
    minSeverity: `info`,
    filters: { scope: {}, findings: {} },
    actorFilter: { mode: `any`, principals: [], kinds: [] },
    mentionPrincipals: [],
    mentionStatic: {},
    templateId: null,
    templateSystemKey: ``,
    templateVersion: null,
    digest: { mode: `immediate` },
    maxPerHour: 60,
    includePII: false,
    allowSensitiveWebhook: false,
    mode: `live`,
    targets: [],
})

/** A saved route as an editable input. */
export const routeToInput = (r: MessagingRoute): RouteInput => ({
    name: r.name,
    enabled: r.enabled,
    eventTypes: [...r.eventTypes],
    minSeverity: r.minSeverity,
    filters: { scope: { ...r.filters.scope }, findings: { ...r.filters.findings } },
    actorFilter: { mode: r.actorFilter.mode || `any`, principals: [...(r.actorFilter.principals ?? [])], kinds: [...(r.actorFilter.kinds ?? [])] },
    mentionPrincipals: [...r.mentionPrincipals],
    mentionStatic: { ...(r.mentionStatic ?? {}) },
    templateId: r.templateId,
    templateSystemKey: r.templateSystemKey,
    templateVersion: r.templateVersion,
    digest: { ...r.digest, ...(r.digest.tiers ? { tiers: { ...r.digest.tiers } } : {}) },
    maxPerHour: r.maxPerHour,
    includePII: r.includePII,
    allowSensitiveWebhook: r.allowSensitiveWebhook,
    mode: r.mode,
    targets: r.targets.map(t => ({ ...t, options: { ...t.options } })),
})

// ── delivery tiers ───────────────────────────────────────────────────────
// The server puts every event in a tier (vdb-site messaging.TierOf): needs you
// (approvals, asks, a blocked card, a spent budget, a paused run), else by
// severity: critical is error, warning is warning, notice and info are info.

export const DELIVERY_TIERS: { tier: DeliveryTier; label: string; hint: string }[] = [
    { tier: `needs_you`, label: `Needs you`, hint: `Approvals, questions, blocked cards, spent budgets` },
    { tier: `error`, label: `Errors`, hint: `Critical events` },
    { tier: `warning`, label: `Warnings`, hint: `Failed runs, worker faults` },
    { tier: `info`, label: `Updates`, hint: `Runs started and finished, agent activity` },
]

export const TIER_MODE_OPTIONS: { value: TierMode; label: string }[] = [
    { value: `instant`, label: `At once` },
    { value: `digest`, label: `In the digest` },
    { value: `off`, label: `Off` },
]

/** What a route does with a tier: its own setting, else what its delivery mode implies (messaging.TierMode). */
export const tierModeOf = (d: RouteDigest, tier: DeliveryTier): TierMode => {
    const own = d.tiers?.[tier]
    if (own === `instant` || own === `digest` || own === `off`) return own

    return d.mode === `window` || d.mode === `daily` ? `digest` : `instant`
}

/** d with tier set to mode. */
export const withTierMode = (d: RouteDigest, tier: DeliveryTier, mode: TierMode): RouteDigest =>
    ({ ...d, tiers: { ...(d.tiers ?? {}), [tier]: mode } })

/** One line for a route's delivery: "Needs you at once · warnings in the digest · updates off". */
export const tierSummary = (d: RouteDigest): string => {
    if (!d.tiers || Object.keys(d.tiers).length === 0) return ``
    const word: Record<TierMode, string> = { instant: `at once`, digest: `in the digest`, off: `off` }

    return DELIVERY_TIERS.map((t, i) => `${i === 0 ? t.label : t.label.toLowerCase()} ${word[tierModeOf(d, t.tier)]}`).join(` · `)
}

/** What a route problem a person can fix before saving, or ''. */
export const routeProblem = (r: RouteInput): string => {
    if (!r.name?.trim()) return `Name the route.`
    if (!r.eventTypes?.length) return `Choose at least one event type.`
    const bad = r.eventTypes.find(p => !validPattern(p))

    if (bad) return `${bad} is not an event type or family.`
    if (r.digest?.mode === `daily` && !r.digest.tz) return `A daily digest needs a time zone.`

    return ``
}

// ── markdown-lite ────────────────────────────────────────────────────────

const escapeHTML = (s: string): string =>
    s.replace(/&/g, `&amp;`).replace(/</g, `&lt;`).replace(/>/g, `&gt;`).replace(/"/g, `&quot;`).replace(/'/g, `&#39;`)

const inline = (s: string): string => {
    let out = escapeHTML(s)

    out = out.replace(/`([^`]+)`/g, `<code>$1</code>`)
    out = out.replace(/\*\*([^*]+)\*\*/g, `<strong>$1</strong>`)
    out = out.replace(/(^|[\s(])_([^_]+)_(?=[\s).,;:!?]|$)/g, `$1<em>$2</em>`)

    // Links: https only. The text and URL are already escaped.
    out = out.replace(/\[([^\]]+)\]\((https:\/\/[^\s)]+)\)/g, `<a href="$2" target="_blank" rel="noopener noreferrer">$1</a>`)

    // Mention placeholders the template engine leaves: @{provider:id|display}.
    out = out.replace(/@\{[a-z_]+:[^|}]+\|([^}]*)\}/g, `<span class="mention">@$1</span>`)

    return out
}

/**
 * Renders markdown-lite (the template engine's markup) as HTML for the preview.
 * Everything is escaped first, so the output only ever holds the tags this
 * function writes.
 */
export const renderMarkupLite = (src: string): string => {
    const lines = src.replace(/\r\n/g, `\n`).split(`\n`)
    const out: string[] = []
    let para: string[] = []
    let list: string[] = []
    let code: string[] | null = null

    const flush = (): void => {
        if (para.length) out.push(`<p>${para.map(inline).join(`<br>`)}</p>`)
        if (list.length) out.push(`<ul>${list.map(i => `<li>${inline(i)}</li>`).join(``)}</ul>`)
        para = []
        list = []
    }

    for (const line of lines) {
        if (code) {
            if (line.trim().startsWith('```')) {
                out.push(`<pre><code>${escapeHTML(code.join(`\n`))}</code></pre>`)
                code = null
            } else {
                code.push(line)
            }
            continue
        }
        if (line.trim().startsWith('```')) {
            flush()
            code = []
            continue
        }
        if (line.trim() === ``) {
            flush()
            continue
        }
        const item = /^\s*[-*]\s+(.*)$/.exec(line)

        if (item) {
            if (para.length) {
                out.push(`<p>${para.map(inline).join(`<br>`)}</p>`)
                para = []
            }
            list.push(item[1])
        } else {
            if (list.length) {
                out.push(`<ul>${list.map(i => `<li>${inline(i)}</li>`).join(``)}</ul>`)
                list = []
            }
            para.push(line)
        }
    }
    if (code) out.push(`<pre><code>${escapeHTML(code.join(`\n`))}</code></pre>`)
    flush()

    return out.join(``)
}

/** The template data paths in a preview view, for the token palette. */
export const viewPaths = (view: Record<string, unknown>, prefix = ``, depth = 0): string[] => {
    const out: string[] = []

    for (const [k, v] of Object.entries(view)) {
        const path = `${prefix}.${k}`

        if (v && typeof v === `object` && !Array.isArray(v) && depth < 2) out.push(...viewPaths(v as Record<string, unknown>, path, depth + 1))
        else out.push(path)
    }

    return out.sort()
}

/** Inserts a {{ path }} token into text at pos. */
export const insertToken = (text: string, pos: number, path: string): { text: string; pos: number } => {
    const token = `{{${path}}}`
    const at = Math.max(0, Math.min(pos, text.length))

    return { text: text.slice(0, at) + token + text.slice(at), pos: at + token.length }
}

/** "3 minutes ago" for a unix ms time. */
export const ago = (ms: number, now = Date.now()): string => {
    if (!ms) return `never`
    const m = Math.max(0, Math.round((now - ms) / 60000))

    if (m < 1) return `just now`
    if (m < 60) return `${m} minute${m === 1 ? `` : `s`} ago`
    const h = Math.round(m / 60)

    return h < 48 ? `${h} hour${h === 1 ? `` : `s`} ago` : `${Math.round(h / 24)} days ago`
}
