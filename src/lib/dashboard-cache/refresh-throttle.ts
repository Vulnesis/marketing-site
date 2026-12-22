// The hourly force-refresh token, and (the same number) the staleness stamp.
//
// One localStorage key holds { [orgId]: { [scope]: epochMs } }: one read at
// store init, one write per click, one thing to purge on logout, and it cannot
// litter storage with a key per repository the user has ever opened. Same
// hand-rolled read/try/catch idiom as stores/dashboard-layout.ts, there is no
// pinia-persist plugin in this app.
//
// The stamp does double duty. A scope's entries are fresh only while
// `entry.at >= stamp`, so spending the token marks every entry in that scope
// stale without enumerating a single key: mounted widgets react through their
// watch, and widgets still below the fold go stale when they lazily mount.

import { now } from './clock'

export const REFRESH_COOLDOWN_MS = 3_600_000

export const REFRESH_STAMPS_KEY = 'vdb/dashboard-refresh'

/** Stamps outlive their usefulness after a day; drop them so the record cannot grow. */
const STAMP_TTL_MS = 86_400_000

const ANONYMOUS = 'anonymous'

/** scope -> epoch ms of the last forced refresh. '' is the org-wide scope. */
export type ScopeStamps = Record<string, number>

/** org -> its scope stamps. */
export type RefreshStamps = Record<string, ScopeStamps>

const orgKey = (orgId: string | null): string => orgId || ANONYMOUS

function coerce(raw: unknown): RefreshStamps {
    if (!raw || typeof raw !== 'object') return {}

    const out: RefreshStamps = {}
    for (const [org, scopes] of Object.entries(raw as Record<string, unknown>)) {
        if (!scopes || typeof scopes !== 'object') continue

        const inner: ScopeStamps = {}
        for (const [scope, at] of Object.entries(scopes as Record<string, unknown>)) {
            if (typeof at === 'number' && Number.isFinite(at)) inner[scope] = at
        }
        out[org] = inner
    }

    return out
}

export function readRefreshStamps(): RefreshStamps {
    try {
        const raw = localStorage.getItem(REFRESH_STAMPS_KEY)
        if (raw) return pruneStamps(coerce(JSON.parse(raw)), now())
    }
    catch { /* SSR / restricted storage / corrupt value */ }

    return {}
}

export function writeRefreshStamps(next: RefreshStamps): void {
    try { localStorage.setItem(REFRESH_STAMPS_KEY, JSON.stringify(next)) }
    catch { /* quota / disabled; the token simply stops surviving reloads */ }
}

/** Drop stamps older than a day, and orgs left with none. */
export function pruneStamps(raw: RefreshStamps, at: number): RefreshStamps {
    const out: RefreshStamps = {}
    for (const [org, scopes] of Object.entries(raw)) {
        const kept: ScopeStamps = {}
        for (const [scope, stamp] of Object.entries(scopes)) {
            if (at - stamp < STAMP_TTL_MS) kept[scope] = stamp
        }
        if (Object.keys(kept).length) out[org] = kept
    }

    return out
}

export function stampsForOrg(orgId: string | null): ScopeStamps {
    return readRefreshStamps()[orgKey(orgId)] ?? {}
}

/** Record a forced refresh, returning the org's updated stamps. */
export function stampScope(orgId: string | null, scope: string, at: number): ScopeStamps {
    const all = readRefreshStamps()
    const org = orgKey(orgId)
    const scopes: ScopeStamps = { ...all[org], [scope]: at }

    writeRefreshStamps({ ...all, [org]: scopes })

    return scopes
}

/** Omit `orgId` to clear every org, which is what logout does. */
export function clearRefreshStamps(orgId?: string | null): void {
    if (orgId === undefined) {
        try { localStorage.removeItem(REFRESH_STAMPS_KEY) }
        catch { /* noop */ }

        return
    }

    const all = readRefreshStamps()

    delete all[orgKey(orgId)]
    writeRefreshStamps(all)
}

export function canRefresh(stamps: ScopeStamps, scope: string, at: number): boolean {
    return at - (stamps[scope] ?? 0) >= REFRESH_COOLDOWN_MS
}

/** When the next token becomes available. In the past means "available now". */
export function nextRefreshAt(stamps: ScopeStamps, scope: string): number {
    return (stamps[scope] ?? 0) + REFRESH_COOLDOWN_MS
}
