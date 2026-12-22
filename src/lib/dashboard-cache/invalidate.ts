// Post-write cache invalidation.
//
// Vue- and Pinia-free on purpose: the write composables import this directly,
// the same way stores/vdb-auth.ts imports purgeDashboardCacheDatabase. Routing
// it through the store instead would put a cycle around the payload map.
//
// NEVER patch a cached row in place instead of purging, not even as an
// optimisation. A suppression can be rule-anchored (`findingUuid IS NULL` plus
// ruleId, repo and category), which moves an unknowable number of findings
// across an unknowable number of repositories. The client cannot compute that
// blast radius, so a full domain purge is the only sound answer.

import { entries, getInflight, inflightKeys, untrackInflight } from './memory'
import type { CacheDomain } from './domains'

type PurgeSink = (domains: readonly CacheDomain[]) => void

let sink: PurgeSink | null = null

/** The Pinia store installs itself here at construction to own the disk half. */
export function __setPurgeSink(fn: PurgeSink | null): void {
    sink = fn
}

/**
 * Forget every cached response in these domains.
 *
 * The memory sweep is synchronous and must stay that way: a writer's `onDone`
 * closure calls loadFindings() on the very next line, and that call has to miss
 * the cache. Disk cleanup is handed to the store and settles behind the paint.
 */
export function purgeDomains(...domains: CacheDomain[]): void {
    if (!domains.length) return

    for (const key of inflightKeys()) {
        const pending = getInflight(key)
        if (!pending || !domains.includes(pending.domain)) continue

        pending.controller.abort()
        untrackInflight(key, pending)
    }

    for (const [key, entry] of [...entries]) {
        if (domains.includes(entry.domain)) entries.delete(key)
    }

    sink?.(domains)
}
