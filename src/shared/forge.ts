// Forges: github.com, GitHub Enterprise Server, Gitea, Forgejo and GitLab.
//
// The one place the console knows how each forge spells its links, names a
// pull request and reports what it supports. The capability table is a copy of
// vdb-site `api/internal/forgecap/testdata/forge-capabilities.json`; refresh it
// with the command in vdb-site docs/forge-connections.md ("Capabilities") when
// forgecap changes.
//
// A repository off github.com is named by its repoKey, `host/owner/name` in
// lower case, where the owner may be a GitLab group path. github.com keeps the
// bare `owner/name`. No network, no DOM: every rule has a unit test.

export type ForgeKind = 'github' | 'ghes' | 'gitea' | 'forgejo' | 'gitlab'

export const FORGE_KINDS: readonly ForgeKind[] = ['github', 'ghes', 'gitea', 'forgejo', 'gitlab']

/** The kinds a tenant connects with a forge connection; github.com uses the App. */
export const CONNECTABLE_FORGE_KINDS: readonly ForgeKind[] = ['ghes', 'gitea', 'forgejo', 'gitlab']

export const GITHUB_HOST = 'github.com'

/** A host the tenant has connected, and its kind. */
export interface ForgeHost {
    host: string
    kind: ForgeKind
}

export const isForgeKind = (v: unknown): v is ForgeKind => typeof v === 'string' && (FORGE_KINDS as readonly string[]).includes(v)

const LABELS: Record<ForgeKind, string> = {
    github: 'GitHub',
    ghes: 'GitHub Enterprise Server',
    gitea: 'Gitea',
    forgejo: 'Forgejo',
    gitlab: 'GitLab',
}

/** The forge's name, for copy. An unknown kind reads "forge". */
export const forgeLabel = (kind: string | null | undefined): string => (isForgeKind(kind) ? LABELS[kind] : 'forge')

/** The brand mark under public/icons/tools. GHES uses GitHub's. */
export const forgeIcon = (kind: string | null | undefined): string => {
    const k = isForgeKind(kind) ? kind : 'github'

    return `/icons/tools/${k === 'ghes' ? 'github' : k}.svg`
}

/** "pull request", or "merge request" on GitLab. */
export const prNoun = (kind: string | null | undefined): string => (kind === 'gitlab' ? 'merge request' : 'pull request')

/** The sigil before a pull request's number: `#`, or `!` on GitLab. */
export const prSigil = (kind: string | null | undefined): string => (kind === 'gitlab' ? '!' : '#')

/** A pull request as people write it: `acme/api#12`, or `group/app!12` on GitLab. */
export const prLabelFor = (kind: string | null | undefined, repo: string, n: number): string => `${repo}${prSigil(kind)}${n}`

// ── repository keys ─────────────────────────────────────────────────────────

export interface ForgeRepoRef {
    host: string
    owner: string
    name: string
}

const SEG = /^[A-Za-z0-9._-]{1,100}$/
const HOST = /^[a-z0-9]([a-z0-9.-]{0,251}[a-z0-9])?(:[0-9]{1,5})?$/

/** A host as the factory stores it: lower case, no scheme, no trailing slash; null when it is not one. */
export const normHost = (raw: string | null | undefined): string | null => {
    let h = (raw ?? '').trim().toLowerCase()
    h = h.replace(/^https?:\/\//, '').replace(/\/+$/, '')

    return HOST.test(h) ? h : null
}

/**
 * Splits a repository name: `owner/name` is on github.com, `host/owner/name`
 * (the owner may hold more `/`) is elsewhere. A first segment is a host when it
 * holds a dot or a port, which no GitHub owner can. Null for anything else.
 */
export const parseRepoKey = (key: string | null | undefined): ForgeRepoRef | null => {
    const parts = (key ?? '').trim().split('/')
    if (parts.length < 2 || parts.some(p => !SEG.test(p) && !HOST.test(p)) || parts.some(p => p === '.' || p === '..')) return null
    if (parts.length === 2) {
        // A GitHub owner is letters, digits and dashes: a dotted first segment is a host with no repository.
        if (!/^[A-Za-z0-9][A-Za-z0-9-]{0,38}$/.test(parts[0]) || !SEG.test(parts[1])) return null

        return { host: GITHUB_HOST, owner: parts[0], name: parts[1] }
    }
    const host = normHost(parts[0])
    if (!host || !/[.:]/.test(host) || parts.slice(1).some(p => !SEG.test(p))) return null

    return { host, owner: parts.slice(1, -1).join('/'), name: parts[parts.length - 1] }
}

/** The repoKey of a repository: `owner/name` on github.com, `host/owner/name` elsewhere, lower case. */
export const repoKeyOf = (r: ForgeRepoRef): string => {
    const base = `${r.owner}/${r.name}`.toLowerCase()

    return r.host.toLowerCase() === GITHUB_HOST ? base : `${r.host.toLowerCase()}/${base}`
}

/** Whether a repository name is off github.com. */
export const isOffGithub = (key: string | null | undefined): boolean => {
    const r = parseRepoKey(key)

    return !!r && r.host !== GITHUB_HOST
}

/** The kind of a host: github.com is GitHub; any other comes from the tenant's connections. */
export const forgeKindOf = (host: string | null | undefined, hosts: readonly ForgeHost[]): ForgeKind | null => {
    const h = normHost(host)
    if (!h) return null
    if (h === GITHUB_HOST) return 'github'

    return hosts.find(x => normHost(x.host) === h)?.kind ?? null
}

// ── links ───────────────────────────────────────────────────────────────────

const enc = (path: string): string => path.split('/').map(encodeURIComponent).join('/')

/** The repository's web page. */
export const forgeRepoUrl = (r: ForgeRepoRef): string => `https://${r.host}/${enc(r.owner)}/${encodeURIComponent(r.name)}`

/** A pull request's page: /pull/N on GitHub, /pulls/N on Gitea and Forgejo, /-/merge_requests/N on GitLab. */
export const forgePrUrl = (kind: ForgeKind, r: ForgeRepoRef, n: number): string => {
    const base = forgeRepoUrl(r)
    if (kind === 'gitlab') return `${base}/-/merge_requests/${n}`
    if (kind === 'gitea' || kind === 'forgejo') return `${base}/pulls/${n}`

    return `${base}/pull/${n}`
}

/** An issue's page: /-/issues/N on GitLab, /issues/N elsewhere. */
export const forgeIssueUrl = (kind: ForgeKind, r: ForgeRepoRef, n: number): string =>
    `${forgeRepoUrl(r)}${kind === 'gitlab' ? '/-' : ''}/issues/${n}`

/** A commit's page: /-/commit/SHA on GitLab, /commit/SHA elsewhere. */
export const forgeCommitUrl = (kind: ForgeKind, r: ForgeRepoRef, sha: string): string =>
    `${forgeRepoUrl(r)}${kind === 'gitlab' ? '/-' : ''}/commit/${encodeURIComponent(sha)}`

/** A user's profile page. */
export const forgeUserUrl = (host: string, login: string): string => `https://${host}/${encodeURIComponent(login)}`

/**
 * A link a page may render as an href, or null. Links come from data other
 * systems wrote, so only https to github.com or to a host the tenant connected,
 * with no credentials in it, is ever a link. A port is part of the host.
 */
export const safeForgeLink = (link: string | null | undefined, hosts: readonly (ForgeHost | string)[]): string | null => {
    if (!link) return null
    try {
        const u = new URL(link)
        if (u.protocol !== 'https:' || u.username !== '' || u.password !== '') return null
        const host = u.host.toLowerCase()
        if (host === GITHUB_HOST) return u.href
        const allowed = hosts.some(h => normHost(typeof h === 'string' ? h : h.host) === host)

        return allowed ? u.href : null
    } catch {
        return null
    }
}

/**
 * The pull request link for a `prRef`: `acme/api#219` on github.com, or
 * `host/owner/name#N` on a connected forge (`!N` is read too). Null for
 * anything else, and for a host the tenant has not connected.
 */
export const forgePrLink = (prRef: string | null | undefined, hosts: readonly ForgeHost[]): string | null => {
    const m = /^(.+?)[#!](\d{1,9})$/.exec((prRef ?? '').trim())
    if (!m) return null
    const r = parseRepoKey(m[1])
    if (!r) return null
    const kind = forgeKindOf(r.host, hosts)
    if (!kind) return null

    return safeForgeLink(forgePrUrl(kind, r, Number(m[2])), hosts)
}

// ── capabilities ────────────────────────────────────────────────────────────

export type ForgeSupportLevel = 'native' | 'emulated' | 'unavailable'

export interface ForgeSupport {
    level: ForgeSupportLevel
    note?: string
}

export interface ForgeCapability {
    id: string
    label: string
    summary: string
    support: Record<ForgeKind, ForgeSupport>
}

export interface ForgeCapabilityDoc {
    kinds: { id: ForgeKind; label: string; dialect: string; prNoun: string }[]
    capabilities: ForgeCapability[]
    events: Record<string, Record<ForgeKind, ForgeSupport>>
}

// import.meta.glob reads the JSON without a default import, which tsc refuses for this repo's config.
export const FORGE_CAPABILITIES: ForgeCapabilityDoc = (Object.values(
    import.meta.glob('./forge-capabilities.json', { eager: true, import: 'default' }),
)[0] ?? { kinds: [], capabilities: [], events: {} }) as ForgeCapabilityDoc

const UNKNOWN: ForgeSupport = { level: 'unavailable', note: 'Not in the capability table.' }

/** How a forge supports a capability. GitHub is always native. */
export const forgeSupport = (capability: string, kind: ForgeKind): ForgeSupport =>
    FORGE_CAPABILITIES.capabilities.find(c => c.id === capability)?.support[kind] ?? (kind === 'github' ? { level: 'native' } : UNKNOWN)

/** How a forge delivers a GitHub-named event a trigger listens for. */
export const forgeEventSupport = (event: string, kind: ForgeKind): ForgeSupport => {
    if (kind === 'github') return { level: 'native' }

    return FORGE_CAPABILITIES.events[event]?.[kind] ?? UNKNOWN
}

/**
 * Why an event cannot fire on any of the given forges, or null when every one
 * delivers it (natively or emulated). The text names each forge that lacks it.
 */
export const eventUnavailableReason = (event: string, kinds: readonly ForgeKind[]): string | null => {
    const missing = [...new Set(kinds)].filter(k => forgeEventSupport(event, k).level === 'unavailable')
    if (!missing.length) return null
    const notes = missing.map(k => {
        const n = forgeEventSupport(event, k).note

        return n ? `${forgeLabel(k)}: ${n}` : forgeLabel(k)
    })

    return `Not available on ${notes.join('; ')}`
}
