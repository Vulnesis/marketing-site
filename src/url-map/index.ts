// Resolving an old console path to its address today (table.ts holds the data).
//
// Pure and dependency-free on purpose: the product consoles, the marketing
// site's build, the redirect generator and a Worker all import it.
import { HASH_TABS, HOSTS, HOST_KEYS, LEGACY, QUERY_PAGES, ROUTES } from './table'
import type { HostKey } from './table'

export { HASH_TABS, HOSTS, HOST_KEYS, LEGACY, MOVED, QUERY_PAGES, ROUTES } from './table'
export type { HostKey } from './table'

export interface Target {
    host: HostKey

    /** The path on that host, parameters filled in. */
    path: string

    /** The table key that matched: the page's stable identity. */
    key: string
}

const trim = (path: string): string => (path.length > 1 ? path.replace(/\/+$/, '') : path)

const escapeRe = (s: string): string => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

interface Compiled {
    key: string
    host: HostKey
    to: string
    re: RegExp
    names: string[]

    /** Static segments, so `/campaigns/new` is tried before `/campaigns/:uuid`. */
    rank: number
}

const compile = (key: string, host: HostKey, to: string): Compiled => {
    const names: string[] = []
    const segments = key.split('/')

    const source = segments
        .map(s => {
            if (!s.startsWith(':')) return escapeRe(s)
            names.push(s.slice(1))

            return '([^/]+)'
        })
        .join('/')

    return { key, host, to, re: new RegExp(`^${source}$`), names, rank: segments.filter(s => !s.startsWith(':')).length }
}

const COMPILED: Compiled[] = Object.entries(ROUTES)
    .map(([key, [host, to]]) => compile(key, host, to))
    .sort((a, b) => b.rank - a.rank)

const LEGACY_RULES = Object.entries(LEGACY).map(([pattern, host]) => ({
    pattern,
    host,
    prefix: pattern.endsWith('*') ? pattern.slice(0, -1) : null,
}))

const legacyHost = (path: string): { host: HostKey; key: string } | null => {
    for (const r of LEGACY_RULES) {
        if (r.prefix === null ? path === r.pattern : path.startsWith(r.prefix)) return { host: r.host, key: r.pattern }
    }

    return null
}

/**
 * Where the page at an old path (no query, no hash) lives.
 *
 * A path the table does not name is a www page: the marketing site, the public
 * data pages and anything not under /resolve never moved. An unknown path
 * under /resolve also answers www, where the catch-all page says so; guessing a
 * product for it would hide a typo behind a redirect.
 */
export const locate = (oldPath: string): Target => {
    const path = trim(oldPath)

    for (const c of COMPILED) {
        const m = c.re.exec(path)
        if (!m) continue

        let to = c.to
        c.names.forEach((name, i) => {
            to = to.replace(`:${name}`, m[i + 1]!)
        })

        return { host: c.host, path: to, key: c.key }
    }

    const legacy = legacyHost(path)
    if (legacy) return { host: legacy.host, path, key: legacy.key }

    return { host: 'www', path, key: path }
}

const split = (ref: string): { path: string; query: string; hash: string } => {
    const hashAt = ref.indexOf('#')
    const hash = hashAt === -1 ? '' : ref.slice(hashAt + 1)
    const rest = hashAt === -1 ? ref : ref.slice(0, hashAt)
    const queryAt = rest.indexOf('?')

    return {
        path: queryAt === -1 ? rest : rest.slice(0, queryAt),
        query: queryAt === -1 ? '' : rest.slice(queryAt + 1),
        hash,
    }
}

export interface Resolved extends Target {
    query: string
    hash: string
}

/** `locate` for a whole reference: the query is kept, and a hash that named a tab becomes that tab's page. */
export const resolveRef = (ref: string): Resolved => {
    const { path, query, hash } = split(ref)
    const target = locate(path)
    const tabs = HASH_TABS[target.key]

    if (tabs && hash && Object.hasOwn(tabs, hash)) return { ...target, path: tabs[hash]!, query, hash: '' }

    return { ...target, query, hash }
}

const suffix = (r: { query: string; hash: string }): string => `${r.query ? `?${r.query}` : ''}${r.hash ? `#${r.hash}` : ''}`

/** The absolute URL of an old console reference (`/resolve/billing#addons`, `/resolve/factory-board?lane=review`). */
export const urlFor = (ref: string): string => {
    const r = resolveRef(ref)

    // An old threat-case link that names no malware has nothing to show, and the
    // shared /case address would read it as a scan with no id.
    const path = r.key === '/resolve/malware-threat' && !new URLSearchParams(r.query).has('cveId') ? ROUTES['/resolve/malware']![1] : r.path

    return `https://${HOSTS[r.host]}${path}${suffix(r)}`
}

/** True when the page is served by `host`, so a link to it is an in-app navigation. */
export const isLocal = (ref: string, host: HostKey): boolean => resolveRef(ref).host === host

/**
 * What a console puts in a link: a router path for its own pages, an absolute
 * URL for every other host.
 */
export const linkFor = (ref: string, host: HostKey): { local: true; to: string } | { local: false; href: string } => {
    const r = resolveRef(ref)

    return r.host === host
        ? { local: true, to: `${r.path}${suffix(r)}` }
        : { local: false, href: `https://${HOSTS[r.host]}${r.path}${suffix(r)}` }
}

/** The host key for a hostname (`factory.vulnes.is`), or null for one that is not a console. */
export const hostKeyOf = (hostname: string): HostKey | null => HOST_KEYS.find(k => HOSTS[k] === hostname.toLowerCase()) ?? null

export interface ConsoleRoute {
    /** The path on this host (a vue-router pattern). */
    path: string

    /** The old path: the page's identity, and the key of its component. */
    key: string
}

/** Every page a host serves, in table order. Tab pages (HASH_TABS) are included once each. */
export const routesFor = (host: HostKey): ConsoleRoute[] => {
    const routes: ConsoleRoute[] = []
    const seen = new Set<string>()

    for (const [key, [h, path]] of Object.entries(ROUTES)) {
        if (h !== host) continue
        routes.push({ path, key })
        seen.add(path)

        for (const tabPath of Object.values(HASH_TABS[key] ?? {})) {
            if (seen.has(tabPath)) continue
            seen.add(tabPath)
            routes.push({ path: tabPath, key })
        }
    }

    return routes
}

/** The old paths a console keeps as redirects of its own (LEGACY), as given in the table. */
export const legacyFor = (host: HostKey): string[] => Object.entries(LEGACY).filter(([, h]) => h === host).map(([p]) => p)

/**
 * A console's own tab redirect: at the page that used to hold tabs, a hash
 * naming one is that tab's page. Returns null when there is nothing to do.
 */
export const hashRedirect = (host: HostKey, path: string, hash: string): string | null => {
    const name = hash.replace(/^#/, '')
    if (!name) return null

    for (const [key, tabs] of Object.entries(HASH_TABS)) {
        const [h, base] = ROUTES[key]!
        if (h !== host || trim(path) !== base || !Object.hasOwn(tabs, name)) continue

        return tabs[name] === base ? null : tabs[name]!
    }

    return null
}

export interface RedirectRule {
    /** The old path on www.vulnes.is; `:name` segments match one segment, a trailing `*` the rest. */
    from: string
    host: HostKey
    toHost: string

    /** The new path, with the same `:name` segments. For a `*` rule the old path is kept whole. */
    to: string
    keepPath: boolean
}

/** Every permanent redirect www.vulnes.is owes: one per page that left it. */
export const redirectRules = (): RedirectRule[] => [
    ...Object.entries(ROUTES)
        .filter(([, [host]]) => host !== 'www')
        .map(([from, [host, to]]) => ({ from, host, toHost: HOSTS[host], to, keepPath: false })),
    ...Object.entries(LEGACY).map(([from, host]) => ({ from, host, toHost: HOSTS[host], to: from, keepPath: true })),
]

// ── The other direction: an address on a console back to the page's old path ──
//
// Inside a console the router still knows every page by its old path: that is
// what menu entries, match rules and thousands of links are written in. Only
// the address bar shows the new address. `toInternal` reads an address,
// `linkFor` writes one (src/console/history.ts sits between the two).

const REVERSE: Record<string, Compiled[]> = {}

const reverseFor = (host: HostKey): Compiled[] => {
    if (REVERSE[host]) return REVERSE[host]

    const rows: Compiled[] = []
    for (const [key, [h, to]] of Object.entries(ROUTES)) {
        if (h !== host || QUERY_PAGES[key]) continue

        // compile(new pattern) with the old key as its target
        rows.push(compile(to, h, key))
        for (const [tab, tabPath] of Object.entries(HASH_TABS[key] ?? {})) {
            if (tabPath !== to && !rows.some(r => r.key === tabPath)) rows.push(compile(tabPath, h, `${key}#${tab}`))
        }
    }

    return (REVERSE[host] = rows.sort((a, b) => b.rank - a.rank))
}

/**
 * The old reference for an address on `host` (path, query and hash, no origin).
 * A tab page (HASH_TABS) comes back as its page and hash: the tab's path is
 * `<old path>#<tab>`. An address the table does not know is
 * returned as it came, so an old path typed on a console still finds its page.
 */
export const toInternal = (host: HostKey, ref: string): string => {
    const { path, query, hash } = split(ref)
    const clean = trim(path)
    const params = new URLSearchParams(query)

    for (const [key, name] of Object.entries(QUERY_PAGES)) {
        const [h, to] = ROUTES[key]!

        if (h === host && to === clean && params.has(name) && !params.has('id')) return `${key}${suffix({ query, hash })}`
    }

    for (const c of reverseFor(host)) {
        const m = c.re.exec(clean)
        if (!m) continue

        let to = c.to
        c.names.forEach((name, i) => {
            to = to.replace(`:${name}`, m[i + 1]!)
        })

        const tabAt = to.indexOf('#')
        const tab = tabAt === -1 ? '' : to.slice(tabAt + 1)
        const page = tabAt === -1 ? to : to.slice(0, tabAt)

        // A tab page has no hash of its own to give: the tab is the hash.
        return `${page}${suffix({ query, hash: tab || hash })}`
    }

    return ref
}
