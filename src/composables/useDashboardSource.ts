// Shared fetch layer for dashboard widgets. It namespaces cache entries by the
// authenticated org, coalesces duplicate work, bounds concurrency and cache
// size, and cancels obsolete queued/network requests after scope changes.
//
// Responses survive a reload: values live in lib/dashboard-cache/memory.ts and
// are persisted per org by stores/dashboard-cache.ts. A cached response under
// TWELVE_HOURS_MS is painted with no network request at all; an older one is
// painted anyway and refreshed in the background, which is what `revalidating`
// reports to the widget frame.

import { getActivePinia } from 'pinia'
import { onScopeDispose, ref, watch, type Ref } from 'vue'
import { useVdbAuthStore } from '@/stores/vdb-auth'
import { useDashboardCacheStore } from '@/stores/dashboard-cache'
import { useDashboardLayoutStore } from '@/stores/dashboard-layout'
import { useRevalidatingRegistry } from '@/composables/useRevalidating'
import type { SourceKey } from '@/lib/dashboard-cache/keys'
import { now } from '@/lib/dashboard-cache/clock'
import type { CacheDomain } from '@/lib/dashboard-cache/domains'
import {
    clearMemory,
    entries,
    getInflight,
    inflightKeys,
    prune,
    touch,
    trackInflight,
    untrackInflight,
    type CacheEntry,
    type InflightEntry,
} from '@/lib/dashboard-cache/memory'
import { TWELVE_HOURS_MS } from '@/lib/dashboard-cache/types'
import { abortError, acquire, isFresh, makeEntry, release } from '@/lib/dashboard-cache/swr'

type CacheValue = object | string | number | boolean | null

/** Matches the FetchResult envelope used by useFindings/useScannerResults. */
export interface SourceResult<T extends CacheValue> {
    data?: T
    error?: string
    notFound?: boolean
    notImplemented?: boolean
}

export interface SourceState<T extends CacheValue> {
    data: Ref<T | null>
    loading: Ref<boolean>
    error: Ref<string | null>
    notImplemented: Ref<boolean>

    /** True once a fetch has completed (successfully or not). */
    loaded: Ref<boolean>

    /** Showing cached data while a background refresh runs. */
    revalidating: Ref<boolean>

    /** Reading the persisted cache; no fetch decision has been made yet. */
    hydrating: Ref<boolean>

    /** A background refresh failed. The displayed data is still the last good one. */
    revalidateError: Ref<string | null>

    /** When the displayed data was fetched, epoch ms. */
    updatedAt: Ref<number | null>
    reload: () => Promise<void>
}

interface DashboardSourceOptions {
    immediate?: boolean
    enabled?: boolean | (() => boolean)
    namespace?: string | (() => string)

    /**
     * Which data model this response belongs to, so a write can purge it.
     * Defaults to 'other' (nothing invalidates it), which fails safe: a wrong
     * default of 'findings' would purge unrelated widgets on every triage.
     */
    domain?: CacheDomain

    /**
     * How long a response counts as current. 0 means "paint what is cached,
     * then always refresh" — the worklist rule. Defaults to TWELVE_HOURS_MS.
     */
    maxAge?: number | (() => number)

    /** Which force-refresh scope this source belongs to. Defaults to the selected repo. */
    scope?: string | (() => string)

    /**
     * Refresh stale data in the background. Defaults to true for sources that
     * fetch on mount, and false for compute-gated ones: `cost: 'heavy'` widgets
     * sit behind a 25s server guard and must never fetch unasked.
     */
    autoRevalidate?: boolean | (() => boolean)
}

let nextOwnerId = 1

/** Drop every cached response. Intended for logout/account transitions. */
export const invalidateDashboardSources = (): void => {
    clearMemory()
}

export const invalidateDashboardSource = (key: string): void => {
    const suffix = `:${key}`
    for (const cacheKey of [...entries.keys(), ...inflightKeys()]) {
        if (cacheKey !== key && !cacheKey.endsWith(suffix)) continue

        const pending = getInflight(cacheKey)
        if (pending) {
            pending.controller.abort()
            untrackInflight(cacheKey, pending)
        }
        entries.delete(cacheKey)
    }
}

/**
 * Fetch `key` at most once per freshness window across all callers.
 *
 * The optional AbortSignal lets HTTP helpers cancel work after a reactive key
 * changes. Existing zero-argument fetchers remain valid and still gain stale
 * result suppression and queue cancellation.
 */
export const useDashboardSource = <T extends CacheValue>(
    keyInput: string | SourceKey | (() => string | SourceKey),
    fetcher: (signal: AbortSignal) => Promise<SourceResult<T>>,
    opts: DashboardSourceOptions = {},
): SourceState<T> => {
    const data = ref<T | null>(null) as Ref<T | null>
    const loading = ref(false)
    const error = ref<string | null>(null)
    const notImplemented = ref(false)
    const loaded = ref(false)
    const revalidating = ref(false)
    const hydrating = ref(false)
    const revalidateError = ref<string | null>(null)
    const updatedAt = ref<number | null>(null)

    const pinia = getActivePinia()
    const auth = pinia ? useVdbAuthStore() : null
    const cacheStore = pinia ? useDashboardCacheStore() : null
    const layout = pinia ? useDashboardLayoutStore() : null
    const registry = useRevalidatingRegistry()

    registry?.register(revalidating, updatedAt)

    const ownerId = nextOwnerId++
    // A key builder from lib/dashboard-cache/keys.ts carries `persist: false` for a
    // free-text search, which then stays in memory and is never written to IndexedDB.
    // A bare string is always persisted.
    const sourceOf = (): SourceKey => {
        const raw = typeof keyInput === 'function' ? keyInput() : keyInput

        return typeof raw === 'string' ? { key: raw, persist: true } : raw
    }
    const keyOf = (): string => sourceOf().key

    const enabledOf = (): boolean => typeof opts.enabled === 'function'
        ? opts.enabled()
        : opts.enabled !== false

    const namespaceOf = (): string => {
        const explicit = typeof opts.namespace === 'function' ? opts.namespace() : opts.namespace

        return explicit || auth?.orgId || 'anonymous'
    }

    const qualifiedKeyOf = (): string => `${namespaceOf()}:${keyOf()}`

    const scopeOf = (): string => {
        const explicit = typeof opts.scope === 'function' ? opts.scope() : opts.scope

        return explicit ?? layout?.selectedRepo ?? ''
    }

    const autoRevalidateOf = (): boolean => {
        if (typeof opts.autoRevalidate === 'function') return opts.autoRevalidate()
        if (typeof opts.autoRevalidate === 'boolean') return opts.autoRevalidate

        return opts.immediate !== false
    }

    const stampOf = (): number => cacheStore?.scopeStamp(scopeOf()) ?? 0
    const domain: CacheDomain = opts.domain ?? 'other'
    const maxAgeOf = (): number => {
        if (typeof opts.maxAge === 'function') return opts.maxAge()

        return opts.maxAge ?? TWELVE_HOURS_MS
    }

    let disposed = false
    let generation = 0
    let activated = opts.immediate !== false
    let previousKey = qualifiedKeyOf()

    const abortOwnedRequest = (key: string): void => {
        const pending = getInflight(key)
        if (!pending?.owners.has(ownerId)) return

        pending.owners.delete(ownerId)
        if (pending.owners.size === 0) pending.controller.abort()
    }

    onScopeDispose(() => {
        disposed = true
        generation++
        abortOwnedRequest(previousKey)
        cacheStore?.clearLive(previousKey)
        registry?.unregister(revalidating)
    })

    const apply = (key: string, requestGeneration: number, entry: CacheEntry): void => {
        if (disposed || requestGeneration !== generation || key !== qualifiedKeyOf()) return

        data.value = (entry.value ?? null) as T | null
        error.value = entry.error ?? null
        notImplemented.value = Boolean(entry.notImplemented)
        updatedAt.value = entry.error ? updatedAt.value : entry.at
        loaded.value = true
        loading.value = false
    }

    const store = (key: string, fields: Partial<CacheEntry>, persist: boolean): void => {
        const at = now()
        const settled = makeEntry(fields, domain, scopeOf(), at)

        entries.set(key, settled)
        touch(key, at)

        // Errors are cached briefly to damp retries, but never written to disk.
        if (!settled.error) cacheStore?.put(key, settled, persist)
    }

    /**
     * Run the request behind `key`.
     *
     * `outcome.failure` is set when the request failed while `hit` is still on
     * screen: that value must survive its own failed refresh, fetched-at
     * intact, so the caller reports the failure separately rather than
     * replacing the data. It is written into a holder rather than returned, so
     * this promise can BE the in-flight promise: chaining a `.then` onto it
     * would delay every settle by an extra microtask.
     */
    const fetchInto = async (
        key: string,
        persist: boolean,
        hit: CacheEntry | undefined,
        record: InflightEntry,
        outcome: { failure: string | null },
    ): Promise<void> => {
        const { controller } = record
        let acquired = false

        try {
            await acquire(controller.signal)
            acquired = true

            const response = await fetcher(controller.signal)
            if (controller.signal.aborted) throw abortError()

            // A newer request owns this key: do not overwrite its result.
            if (getInflight(key) !== record) return
            if (response.error && hit) { outcome.failure = response.error

                return }

            store(key, {
                value: response.data,
                error: response.error,
                notImplemented: response.notImplemented ?? response.notFound,
            }, persist)
        }
        catch (errorValue) {
            if (controller.signal.aborted || (errorValue instanceof Error && errorValue.name === 'AbortError')) return

            const message = errorValue instanceof Error ? errorValue.message : 'Network error'
            if (hit) { outcome.failure = message

                return }

            if (getInflight(key) !== record) return

            store(key, { error: message }, persist)
        }
        finally {
            if (acquired) release()
        }
    }

    const run = async (force: boolean): Promise<void> => {
        if (force) activated = true
        if (!activated) return
        if (!enabledOf()) {
            loading.value = false
            revalidating.value = false

            return
        }

        // Hydration barrier. The persisted cache is read once, in bulk, so the
        // fresh/stale decision below is never made against an empty cache and
        // the whole grid cannot stampede the network while the read is in
        // flight. Synchronous when there is no Pinia, or once hydration is done.
        if (cacheStore?.hydrating) {
            hydrating.value = true
            await cacheStore.ready()
            hydrating.value = false
            if (disposed) return
        }

        const key = qualifiedKeyOf()
        const persist = sourceOf().persist
        const requestGeneration = ++generation
        const hit = entries.get(key)

        // Paint whatever we already have before deciding anything else.
        if (hit) {
            touch(key, now())
            apply(key, requestGeneration, hit)
            cacheStore?.markLive(key, hit.at)
        }

        // A manual reload still joins identical in-flight work. Starting a
        // second request here would recreate the cold-miss thundering herd.
        const pending = getInflight(key)
        if (pending) {
            pending.owners.add(ownerId)
            if (hit) revalidating.value = true
            else loading.value = true

            await pending.promise
            revalidating.value = false

            const settled = entries.get(key)
            if (settled) apply(key, requestGeneration, settled)

            return
        }

        // maxAge 0 is never fresh, so a worklist source falls through to the
        // stale-paint-and-revalidate path below. A forced refresh stamps the
        // scope, which retires every earlier entry without enumerating keys.
        if (!force && hit && isFresh(hit, maxAgeOf(), stampOf())) return

        // Stale, but this source never refreshes on its own.
        if (!force && hit && !autoRevalidateOf()) return

        if (hit) {
            revalidating.value = true
            revalidateError.value = null
        }
        else {
            loading.value = true
            error.value = null
        }

        const record: InflightEntry = {
            controller: new AbortController(),
            owners: new Set([ownerId]),
            domain,
            promise: Promise.resolve(),
        }

        const outcome = { failure: null as string | null }

        record.promise = fetchInto(key, persist, hit, record, outcome)

        trackInflight(key, record)
        prune()
        await record.promise

        untrackInflight(key, record)

        revalidating.value = false
        revalidateError.value = outcome.failure

        const settled = entries.get(key)
        if (settled) {
            apply(key, requestGeneration, settled)
            if (!settled.error) cacheStore?.markLive(key, settled.at)
        }
    }

    /**
     * Cache-only pass for a dormant (`immediate: false`) source.
     *
     * Dormant means "issues no request", not "ignores the cache": a heavy widget
     * the user computed on an earlier visit should come back from disk without
     * the Compute button, and without paying its 25s endpoint again.
     */
    const adopt = async (): Promise<void> => {
        if (!enabledOf()) return

        if (cacheStore?.hydrating) {
            hydrating.value = true
            await cacheStore.ready()
            hydrating.value = false
            if (disposed) return
        }

        const key = qualifiedKeyOf()
        const hit = entries.get(key)
        if (!hit || hit.error) return

        const requestGeneration = ++generation

        touch(key, now())
        apply(key, requestGeneration, hit)
        cacheStore?.markLive(key, hit.at)
    }

    if (opts.immediate !== false && enabledOf()) void run(false)
    else void adopt()

    if (typeof keyInput === 'function' || typeof opts.enabled === 'function'
        || typeof opts.namespace === 'function' || auth || cacheStore) {
        watch(
            () => [qualifiedKeyOf(), enabledOf(), stampOf()] as const,
            ([key, enabled], [oldKey]) => {
                if (key !== oldKey) {
                    abortOwnedRequest(oldKey)
                    cacheStore?.clearLive(oldKey)
                }
                previousKey = key
                if (enabled && activated) void run(false)
                else if (enabled) void adopt()
                else {
                    generation++
                    loading.value = false
                    revalidating.value = false
                    abortOwnedRequest(key)
                }
            },
        )
    }

    return {
        data,
        loading,
        error,
        notImplemented,
        loaded,
        revalidating,
        hydrating,
        revalidateError,
        updatedAt,
        reload: (): Promise<void> => run(true),
    }
}
