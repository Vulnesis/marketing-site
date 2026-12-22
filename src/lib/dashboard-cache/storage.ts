// Persistence for the dashboard cache.
//
// Mirrors the idiom in lib/kv-storage/indexeddb.ts: a connection is opened and
// closed per operation and every read swallows its error. That is not just
// style, purgeDashboardCacheDatabase() depends on it: deleteDatabase() blocks
// forever while any connection is open, so if anyone ever caches the IDBDatabase
// handle here for speed, logging out silently stops purging.

import {
    CACHE_DB_NAME,
    CACHE_DB_VERSION,
    CACHE_INDEX_ORG_DOMAIN,
    CACHE_STORE,
    type DashboardCacheStorage,
    type PersistedEntry,
} from './types'
import type { CacheDomain } from './domains'

const upperBound = (prefix: string): string => `${prefix}￿`

function openDB(): Promise<IDBDatabase> {
    return new Promise((resolve, reject) => {
        const req = indexedDB.open(CACHE_DB_NAME, CACHE_DB_VERSION)

        req.onupgradeneeded = () => {
            const db = req.result

            // The version IS the schema version: on any bump, drop everything
            // rather than migrate. Every row is re-fetchable.
            if (db.objectStoreNames.contains(CACHE_STORE)) db.deleteObjectStore(CACHE_STORE)

            const store = db.createObjectStore(CACHE_STORE, { keyPath: 'k' })

            store.createIndex(CACHE_INDEX_ORG_DOMAIN, ['o', 'd'])
        }
        req.onsuccess = () => resolve(req.result)
        req.onerror = () => reject(req.error)
    })
}

/**
 * Run work against the store and resolve when the TRANSACTION commits, not when
 * one request succeeds. Needed whenever later requests are issued from an
 * earlier request's callback, where the "last" request is not yet known.
 */
function dbTxn(mode: IDBTransactionMode, fn: (store: IDBObjectStore) => void): Promise<void> {
    return openDB().then(db => new Promise<void>((resolve, reject) => {
        const tx = db.transaction(CACHE_STORE, mode)

        tx.oncomplete = () => { db.close()
            resolve() }
        tx.onabort = () => { db.close()
            reject(tx.error) }
        tx.onerror = () => { db.close()
            reject(tx.error) }

        fn(tx.objectStore(CACHE_STORE))
    }))
}

function dbOp<T>(mode: IDBTransactionMode, fn: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> {
    return openDB().then(db => new Promise<T>((resolve, reject) => {
        const tx = db.transaction(CACHE_STORE, mode)
        const store = tx.objectStore(CACHE_STORE)
        const req = fn(store)

        tx.oncomplete = () => db.close()
        tx.onabort = () => db.close()

        req.onsuccess = () => resolve(req.result)
        req.onerror = () => reject(req.error)
    }))
}

export class IndexedDbDashboardCache implements DashboardCacheStorage {
    readonly tier = 'indexeddb' as const

    async getByPrefix(prefix: string): Promise<PersistedEntry[]> {
        try {
            const range = IDBKeyRange.bound(prefix, upperBound(prefix))
            
            return await dbOp<PersistedEntry[]>('readonly', store => store.getAll(range))
        }
        catch {
            return []
        }
    }

    async putMany(rows: readonly PersistedEntry[]): Promise<void> {
        if (!rows.length) return

        try {
            // One transaction for the whole batch: the writer coalesces a paint's
            // worth of responses into a single commit. Awaiting only the last
            // request is safe, the transaction commits them all or none.
            await dbOp('readwrite', store => {
                let last = store.put(rows[0])
                for (let i = 1; i < rows.length; i++) last = store.put(rows[i])

                return last
            })
        }
        catch { /* quota, private browsing, disabled storage: stay in memory */ }
    }

    async deleteMany(keys: readonly string[]): Promise<void> {
        if (!keys.length) return

        try {
            await dbOp('readwrite', store => {
                let last = store.delete(keys[0])
                for (let i = 1; i < keys.length; i++) last = store.delete(keys[i])

                return last
            })
        }
        catch { /* gone */ }
    }

    async deleteByPrefix(prefix: string): Promise<void> {
        try {
            const range = IDBKeyRange.bound(prefix, upperBound(prefix))

            await dbOp('readwrite', store => store.delete(range))
        }
        catch { /* gone */ }
    }

    /**
     * Forget every row this org holds in these domains.
     *
     * getAllKeys over the [org, domain] index returns primary keys only: the
     * payloads are never read back into JS. This runs on the interaction path of
     * every triage click, so reading rows to filter them would mean structured-
     * cloning up to a full 8MiB budget of list payloads per write.
     */
    async deleteByDomains(org: string, domains: readonly CacheDomain[]): Promise<void> {
        if (!org || !domains.length) return

        try {
            // Transaction-scoped: the deletes are issued from the getAllKeys
            // callbacks, so only the commit tells us the purge actually landed.
            await dbTxn('readwrite', store => {
                const index = store.index(CACHE_INDEX_ORG_DOMAIN)

                for (const domain of domains) {
                    const keys = index.getAllKeys(IDBKeyRange.only([org, domain]))

                    keys.onsuccess = () => {
                        for (const key of keys.result) store.delete(key as string)
                    }
                }
            })
        }
        catch { /* index missing on a pre-v2 database; the version bump dropped it anyway */ }
    }

    async clear(): Promise<void> {
        try {
            await dbOp('readwrite', store => store.clear())
        }
        catch { /* gone */ }
    }

    static isAvailable(): boolean {
        return typeof indexedDB !== 'undefined'
    }
}

/** Used in tests (happy-dom has no IndexedDB) and wherever IDB is unavailable. */
export class MemoryDashboardCache implements DashboardCacheStorage {
    readonly tier = 'memory' as const

    private rows = new Map<string, PersistedEntry>()

    getByPrefix(prefix: string): Promise<PersistedEntry[]> {
        const out: PersistedEntry[] = []
        for (const [key, row] of this.rows) {
            if (key.startsWith(prefix)) out.push(row)
        }

        return Promise.resolve(out)
    }

    putMany(rows: readonly PersistedEntry[]): Promise<void> {
        for (const row of rows) this.rows.set(row.k, row)

        return Promise.resolve()
    }

    deleteMany(keys: readonly string[]): Promise<void> {
        for (const key of keys) this.rows.delete(key)

        return Promise.resolve()
    }

    deleteByPrefix(prefix: string): Promise<void> {
        for (const key of [...this.rows.keys()]) {
            if (key.startsWith(prefix)) this.rows.delete(key)
        }

        return Promise.resolve()
    }

    deleteByDomains(org: string, domains: readonly CacheDomain[]): Promise<void> {
        for (const [key, row] of [...this.rows]) {
            if (row.o === org && domains.includes(row.d)) this.rows.delete(key)
        }

        return Promise.resolve()
    }

    clear(): Promise<void> {
        this.rows.clear()

        return Promise.resolve()
    }
}

let instance: DashboardCacheStorage | null = null

export function createDashboardCacheStorage(): DashboardCacheStorage {
    if (instance) return instance

    instance = IndexedDbDashboardCache.isAvailable()
        ? new IndexedDbDashboardCache()
        : new MemoryDashboardCache()

    return instance
}

/** Tests only: inject an adapter, or pass null to fall back to detection. */
export function __setDashboardCacheStorage(storage: DashboardCacheStorage | null): void {
    instance = storage
}

/**
 * Drop the whole database. Called from logout(), which is also the reactive 401
 * handler, so this must be O(1), idempotent, and incapable of throwing.
 */
export function purgeDashboardCacheDatabase(): void {
    if (instance && instance.tier === 'memory') void instance.clear()

    try {
        if (typeof indexedDB === 'undefined') return

        const req = indexedDB.deleteDatabase(CACHE_DB_NAME)

        req.onerror = () => { /* another tab holds it open; nothing to do */ }
        req.onblocked = () => { /* ditto */ }
    }
    catch { /* storage disabled */ }
}
