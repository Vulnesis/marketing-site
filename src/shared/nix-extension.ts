// A sandbox extension as the console holds it: one extra Nix package, with the
// registry it comes from, the version wanted and, optionally, the checksum the
// installed store path must have. The same rules as the sandbox Worker
// (sandbox-worker/src/nix-extension.ts) and the API (vdb-site
// pix_sandbox_extensions.go); the console checks them first so a draft says what
// is wrong before it is saved.
//
// An empty version is the image's pinned nixpkgs. Before the structure an
// extension was a bare nixpkgs attribute name; asExtension still reads those.

export const REGISTRIES = ['nixpkgs', 'nixhub', 'flakehub'] as const
export type NixRegistry = (typeof REGISTRIES)[number]

export interface NixExtension {
    name: string
    registry: NixRegistry
    version: string
    /** The SRI narHash the installed store path must have: sha256-<base64>. */
    checksum?: string
}

export const REGISTRY_TITLE: Record<NixRegistry, string> = { nixpkgs: 'nixpkgs', nixhub: 'NixHub', flakehub: 'FlakeHub' }
export const REGISTRY_NOTE: Record<NixRegistry, string> = {
    nixpkgs: 'The image\'s pinned package set',
    nixhub: 'Any released version of a package',
    flakehub: 'A flake release',
}

export const MAX_EXTENSIONS = 64

export const NIX_NAME = /^[A-Za-z0-9_][A-Za-z0-9_.-]{0,127}$/
export const FLAKE_NAME = /^[A-Za-z0-9][A-Za-z0-9_-]{0,38}\/[A-Za-z0-9_][A-Za-z0-9_.-]{0,99}(#[A-Za-z0-9_][A-Za-z0-9_.-]{0,127})?$/
export const EXT_VERSION = /^[0-9A-Za-z][0-9A-Za-z._+-]{0,63}$/
export const NIX_CHECKSUM = /^sha256-[A-Za-z0-9+/]{43}=$/

const isRegistry = (v: unknown): v is NixRegistry => typeof v === 'string' && (REGISTRIES as readonly string[]).includes(v)

/** Why an extension is not valid, in a sentence, or '' when it is. */
export const extensionProblem = (e: NixExtension): string => {
    if (!isRegistry(e.registry)) return 'The registry is nixpkgs, NixHub or FlakeHub.'

    if (e.registry === 'flakehub') {
        if (!FLAKE_NAME.test(e.name) || e.name.includes('..')) return 'A FlakeHub flake is named org/flake, with an optional #output.'
        if (e.version === '') return 'A FlakeHub flake needs a version.'
    } else {
        if (!NIX_NAME.test(e.name) || e.name.includes('..')) return `${e.name || 'An empty entry'} is not a package name.`
        if (e.registry === 'nixhub' && e.version === '') return 'A NixHub package needs a version.'
    }
    if (e.version !== '' && !EXT_VERSION.test(e.version)) return 'A version is letters, digits and . _ + -'
    if (e.checksum !== undefined && !NIX_CHECKSUM.test(e.checksum)) return 'A checksum is a sha256 hash: sha256- and 44 base64 characters.'

    return ''
}

/** What makes two extensions the same package. */
export const extensionKey = (e: Pick<NixExtension, 'registry' | 'name'>): string => `${e.registry}/${e.name}`

/** One stored entry as an extension: an object as it is, a bare string as a nixpkgs attribute at the image's pin. */
export const asExtension = (raw: unknown): NixExtension | null => {
    if (typeof raw === 'string') return { name: raw.trim(), registry: 'nixpkgs', version: '' }
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null

    const o = raw as Record<string, unknown>

    if (typeof o.name !== 'string') return null

    const ext: NixExtension = {
        name: o.name.trim(),
        registry: (o.registry === undefined || o.registry === '' ? 'nixpkgs' : o.registry) as NixRegistry,
        version: typeof o.version === 'string' ? o.version.trim() : '',
    }

    if (typeof o.checksum === 'string' && o.checksum.trim() !== '') ext.checksum = o.checksum.trim()

    return ext
}

/** A list read leniently: entries that are neither a string nor an object are dropped, and a package listed twice stays once. */
export const asExtensions = (raw: unknown): NixExtension[] => {
    if (!Array.isArray(raw)) return []

    const seen = new Set<string>()
    const out: NixExtension[] = []

    for (const item of raw) {
        const e = asExtension(item)

        if (!e || seen.has(extensionKey(e))) continue
        seen.add(extensionKey(e))
        out.push(e)
    }

    return out
}

/** The extension as it is saved: no empty checksum, so two equal lists compare equal. */
export const extensionOut = (e: NixExtension): NixExtension =>
    ({ name: e.name, registry: e.registry, version: e.version, ...(e.checksum ? { checksum: e.checksum } : {}) })

/** How an extension reads in a line: the bare name for nixpkgs at the pin, else name and version, with the registry. */
export const extensionLabel = (e: NixExtension): string =>
    e.registry === 'nixpkgs' && e.version === '' ? e.name : `${e.registry}:${e.name}${e.version ? `@${e.version}` : ''}`

/** The list with `ext` added, or replacing the entry for the same package. */
export const withExtension = (list: NixExtension[], ext: NixExtension): NixExtension[] => {
    const at = list.findIndex(e => extensionKey(e) === extensionKey(ext))

    return at < 0 ? [...list, ext] : list.map((e, i) => (i === at ? ext : e))
}

export const withoutExtension = (list: NixExtension[], ext: Pick<NixExtension, 'registry' | 'name'>): NixExtension[] =>
    list.filter(e => extensionKey(e) !== extensionKey(ext))

/** Bare names (a software bundle's extensions) added as nixpkgs extensions, each package once. */
export const withBareNames = (list: NixExtension[], names: string[]): NixExtension[] =>
    names.reduce((acc, name) => (acc.some(e => e.registry === 'nixpkgs' && e.name === name) ? acc : [...acc, { name, registry: 'nixpkgs' as const, version: '' }]), list)

// ── Suggestions ──────────────────────────────────────────────────────────

/** A suggestion from the sandbox Worker's registry search. */
export interface NixHit {
    registry: NixRegistry
    name: string
    version: string
    description: string
    /** The image's pinned nixpkgs carries it, so it installs without resolving a version. */
    indexed: boolean
    estimatedBytes: number
    /** The image already carries it. Absent from a Worker older than this field. */
    inImage?: boolean
}

/** Levenshtein distance with a transposition counted as one edit. */
export const editDistance = (a: string, b: string): number => {
    const d: number[][] = Array.from({ length: a.length + 1 }, (_, i) => [i, ...new Array<number>(b.length).fill(0)])

    for (let j = 1; j <= b.length; j++) d[0]![j] = j

    for (let i = 1; i <= a.length; i++) {
        for (let j = 1; j <= b.length; j++) {
            d[i]![j] = Math.min(d[i - 1]![j]! + 1, d[i]![j - 1]! + 1, d[i - 1]![j - 1]! + (a[i - 1] === b[j - 1] ? 0 : 1))
            if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i]![j] = Math.min(d[i]![j]!, d[i - 2]![j - 2]! + 1)
        }
    }

    return d[a.length]![b.length]!
}

/**
 * How well `query` matches `name`, 0 for no match: exact, prefix, substring, the
 * letters in order (`ripgrp` finds `ripgrep`), then one edit away. Case is
 * ignored. The same ranking as the Worker's, so a list the console re-sorts keeps its order.
 */
export const fuzzyScore = (query: string, name: string): number => {
    const q = query.trim().toLowerCase()
    const n = name.toLowerCase()

    if (q === '') return 0
    if (n === q) return 1000
    if (n.startsWith(q)) return 900 - Math.min(n.length - q.length, 99)

    const at = n.indexOf(q)

    if (at >= 0) return 700 - Math.min(at * 5 + (n.length - q.length), 99)

    let i = 0
    let first = -1
    let end = -1

    for (let k = 0; k < n.length && i < q.length; k++) {
        if (n[k] === q[i]) {
            if (first < 0) first = k
            end = k
            i++
        }
    }
    if (i === q.length) return 400 - Math.min(end - first + 1 - q.length, 99) - Math.min(n.length - q.length, 99) / 10

    return q.length >= 3 && editDistance(q, n.slice(0, q.length + 1)) <= 1 ? 200 - Math.min(n.length, 99) : 0
}

/**
 * Suggestions in the order to show them: best match first, a package the image
 * carries before the same score from elsewhere, and each package once per
 * registry. A hit that matches nothing (a registry's own looser idea of a match)
 * stays, after those that do.
 */
export const rankHits = (query: string, hits: NixHit[]): NixHit[] => {
    const seen = new Set<string>()

    return hits
        .filter(h => !seen.has(extensionKey(h)) && !!seen.add(extensionKey(h)))
        .map((h, i) => ({ h, i, s: fuzzyScore(query, h.name) }))
        .sort((a, b) => b.s - a.s || Number(b.h.indexed) - Number(a.h.indexed) || a.i - b.i)
        .map(x => x.h)
}

/** The extension a suggestion starts as: the image's pin where the registry has one, else the newest version it lists. */
export const extensionFromHit = (h: NixHit): NixExtension =>
    ({ name: h.name, registry: h.registry, version: h.registry === 'nixpkgs' ? '' : h.version })
