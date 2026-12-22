// Links into the Safe Harbour workspace (/resolve/safe-harbour), and the
// redirects that keep every old link working (.repo/safe-harbour.md).
//
// The workspace replaced two pages: the dependency curator (/resolve/curator)
// and container curation (/resolve/container-curation and its image pages).
// Emails, pull request bodies, docs and bookmarks still name the old paths, so
// each one redirects for good with its whole query and hash carried. Build a
// link with these helpers, never a hand-written path.
import type { LocationQuery, LocationQueryRaw } from 'vue-router'

export type SafeHarbourLens = 'packages' | 'containers'

export const SAFE_HARBOUR_LENSES: readonly SafeHarbourLens[] = ['packages', 'containers']

export const SAFE_HARBOUR_PATH = '/resolve/safe-harbour'

export const isSafeHarbourLens = (v: unknown): v is SafeHarbourLens =>
    typeof v === 'string' && (SAFE_HARBOUR_LENSES as readonly string[]).includes(v)

export interface SafeHarbourLinkOptions {
    lens?: SafeHarbourLens
    fullName?: string
    ref?: string
    focus?: string
}

export interface SafeHarbourLocation {
    path: string
    query: LocationQueryRaw
}

/** The workspace, on a lens, optionally with a repository open. Packages is the default lens and stays out of the URL. */
export const safeHarbourLink = (opts: SafeHarbourLinkOptions = {}): SafeHarbourLocation => {
    const query: LocationQueryRaw = {}
    if (opts.lens && opts.lens !== 'packages') query.lens = opts.lens
    if (opts.fullName) query.fullName = opts.fullName
    if (opts.ref) query.ref = opts.ref
    if (opts.focus) query.focus = opts.focus

    return { path: SAFE_HARBOUR_PATH, query }
}

/** One container image's page. */
export const safeHarbourImagePath = (uuid: string): string =>
    `${SAFE_HARBOUR_PATH}/image/${encodeURIComponent(uuid)}`

/** The migration guide of one image, toward one alternative when given. */
export const safeHarbourMigratePath = (uuid: string, target?: string): string =>
    `${safeHarbourImagePath(uuid)}/migrate${target ? `?target=${encodeURIComponent(target)}` : ''}`

/** The old paths, which stay registered as redirects and never as pages. */
export const SAFE_HARBOUR_LEGACY_PATHS = [
    '/resolve/curator',
    '/resolve/container-curation',
    '/resolve/container-curation/image/:uuid',
    '/resolve/container-curation/image/:uuid/migrate',
] as const

const LEGACY_IMAGE = /^\/resolve\/container-curation\/image\/([^/]+)(\/migrate)?\/?$/

/**
 * Where an old path lands. The query is carried whole: the curator's fullName,
 * ref, focus, fixture and view, and container curation's recommendation, q and
 * page (the workspace reads the same keys). Null for a path that is not an old
 * one. The hash is the router's to carry.
 */
export const translateSafeHarbourPath = (path: string, query: LocationQuery): { path: string; query: LocationQuery } | null => {
    const clean = path.length > 1 ? path.replace(/\/+$/, '') : path
    if (clean === '/resolve/curator') return { path: SAFE_HARBOUR_PATH, query: { ...query } }
    if (clean === '/resolve/container-curation') return { path: SAFE_HARBOUR_PATH, query: { ...query, lens: 'containers' } }
    const m = LEGACY_IMAGE.exec(clean)
    if (m) return { path: `${SAFE_HARBOUR_PATH}/image/${m[1]}${m[2] ?? ''}`, query: { ...query } }

    return null
}
