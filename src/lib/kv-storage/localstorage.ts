import type { KernelMeta, KvStorage } from './types'

const STATE_KEY = 'vdb_kernel_state'
const FILES_KEY = 'vdb_kernel_files'

interface FileStore {
    [path: string]: string
}

function readFiles(): FileStore {
    try {
        const raw = localStorage.getItem(FILES_KEY)
        if (!raw) return {}
        
        return JSON.parse(raw) as FileStore
    }
    catch {
        return {}
    }
}

function writeFiles(files: FileStore): void {
    // Let QuotaExceededError propagate so writeFile() can roll back and report
    // { ok: false }, the caller (kernel) then keeps the file session-only and
    // warns the user instead of silently persisting nothing.
    localStorage.setItem(FILES_KEY, JSON.stringify(files))
}

export class LocalStorageStorage implements KvStorage {
    readonly storageTier = 'localstorage' as const

    async readState(): Promise<KernelMeta | null> {
        try {
            const raw = localStorage.getItem(STATE_KEY)
            if (!raw) return null
            
            return JSON.parse(raw) as KernelMeta
        }
        catch {
            return null
        }
    }

    async writeState(state: KernelMeta): Promise<void> {
        localStorage.setItem(STATE_KEY, JSON.stringify(state))
    }

    async readFile(path: string): Promise<string | null> {
        const files = readFiles()
        
        return files[path] ?? null
    }

    async writeFile(path: string, content: string): Promise<{ ok: boolean; error?: string }> {
        const files = readFiles()

        files[path] = content
        try {
            writeFiles(files)
            
            return { ok: true }
        }
        catch (e) {
            // Rollback the in-memory change
            delete files[path]
            
            return { ok: false, error: (e instanceof DOMException ? e.name : (e as Error).message) }
        }
    }

    async deleteFile(path: string): Promise<void> {
        const files = readFiles()

        delete files[path]
        writeFiles(files)
    }

    async deleteAll(): Promise<void> {
        localStorage.removeItem(STATE_KEY)
        localStorage.removeItem(FILES_KEY)
    }

    async listFiles(): Promise<string[]> {
        const files = readFiles()
        
        return Object.keys(files)
    }

    static async isAvailable(): Promise<boolean> {
        return typeof localStorage !== 'undefined'
    }
}
