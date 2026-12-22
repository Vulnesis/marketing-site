import type { KernelMeta, KvStorage } from './types'

const DB_NAME = 'vdb-kernel'
const DB_VERSION = 1
const STATE_KEY = '__state__'

function openDB(): Promise<IDBDatabase> {
    return new Promise((resolve, reject) => {
        const req = indexedDB.open(DB_NAME, DB_VERSION)

        req.onupgradeneeded = () => {
            const db = req.result
            if (!db.objectStoreNames.contains('files')) {
                db.createObjectStore('files')
            }
        }
        req.onsuccess = () => resolve(req.result)
        req.onerror = () => reject(req.error)
    })
}

function dbOp<T>(mode: IDBTransactionMode, fn: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> {
    return openDB().then(db => {
        return new Promise<T>((resolve, reject) => {
            const tx = db.transaction('files', mode)
            const store = tx.objectStore('files')
            const req = fn(store)

            req.onsuccess = () => resolve(req.result)
            req.onerror = () => reject(req.error)
            tx.oncomplete = () => db.close()
        })
    })
}

export class IndexedDbStorage implements KvStorage {
    readonly storageTier = 'indexeddb' as const

    async readState(): Promise<KernelMeta | null> {
        try {
            const raw = await dbOp('readonly', store => store.get(STATE_KEY))
            if (!raw) return null
            
            return JSON.parse(raw as string) as KernelMeta
        }
        catch {
            return null
        }
    }

    async writeState(state: KernelMeta): Promise<void> {
        await dbOp('readwrite', store => store.put(JSON.stringify(state), STATE_KEY))
    }

    async readFile(path: string): Promise<string | null> {
        try {
            const raw = await dbOp('readonly', store => store.get(path))
            if (!raw) return null
            
            return raw as string
        }
        catch {
            return null
        }
    }

    async writeFile(path: string, content: string): Promise<{ ok: boolean; error?: string }> {
        try {
            await dbOp('readwrite', store => store.put(content, path))
            
            return { ok: true }
        }
        catch (e) {
            return { ok: false, error: (e as Error).message }
        }
    }

    async deleteFile(path: string): Promise<void> {
        try {
            await dbOp('readwrite', store => store.delete(path))
        }
        catch { /* gone */ }
    }

    async deleteAll(): Promise<void> {
        try {
            await dbOp('readwrite', store => store.clear())
        }
        catch { /* can't clear */ }
    }

    async listFiles(): Promise<string[]> {
        try {
            const keys = await dbOp('readonly', store => store.getAllKeys())
            
            return (keys as string[]).filter(k => k !== STATE_KEY)
        }
        catch {
            return []
        }
    }

    static async isAvailable(): Promise<boolean> {
        try {
            if (typeof indexedDB === 'undefined') return false

            // Probe: open and close
            const db = await openDB()

            db.close()
            
            return true
        }
        catch {
            return false
        }
    }
}
