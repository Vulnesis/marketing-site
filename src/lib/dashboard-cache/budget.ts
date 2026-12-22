// How much of the dashboard we are willing to keep on the user's disk.
//
// Pure and Vue-free: the interesting behaviour is which entries get dropped when
// an org exceeds its budget, and that is worth testing directly.

import type { PersistedEntry } from './types'

/** Bigger than this and the payload stays in memory but never hits disk. */
export const MAX_ENTRY_BYTES = 262_144

/** ~85 org-wide widgets plus a couple of repo scopes' worth. */
export const MAX_ENTRIES_PER_ORG = 300

export const MAX_BYTES_PER_ORG = 8_388_608

export interface BudgetCaps {
    maxEntries?: number
    maxBytes?: number
}

type Sized = Pick<PersistedEntry, 'k' | 'u' | 'b'>

/**
 * Approximate serialised size. JSON.stringify is not what IndexedDB stores (it
 * uses structured clone) but it is the cheapest stable proxy, and it is called
 * once per write on an idle tick, never on the paint path.
 */
export function approxBytes(value: unknown): number {
    if (value === undefined) return 0

    try {
        return JSON.stringify(value)?.length ?? 0
    }
    catch {
        // Cyclic or otherwise unserialisable: treat as too big to persist.
        return MAX_ENTRY_BYTES + 1
    }
}

export function isPersistable(bytes: number): boolean {
    return bytes <= MAX_ENTRY_BYTES
}

/**
 * Keys to delete so the org fits both caps, least-recently-used first.
 *
 * LRU is by `u` (last used), not `at` (fetched at): a widget the user looks at
 * every day should outlive one they enabled once, even if both were fetched in
 * the same minute.
 */
export function selectEvictions(rows: readonly Sized[], caps: BudgetCaps = {}): string[] {
    const maxEntries = caps.maxEntries ?? MAX_ENTRIES_PER_ORG
    const maxBytes = caps.maxBytes ?? MAX_BYTES_PER_ORG

    let count = rows.length
    let bytes = 0
    for (const row of rows) bytes += row.b

    if (count <= maxEntries && bytes <= maxBytes) return []

    // Oldest use first, so the tail of this list is what we keep.
    const ordered = [...rows].sort((a, b) => a.u - b.u)

    const doomed: string[] = []
    for (const row of ordered) {
        if (count <= maxEntries && bytes <= maxBytes) break
        doomed.push(row.k)
        count--
        bytes -= row.b
    }

    return doomed
}
