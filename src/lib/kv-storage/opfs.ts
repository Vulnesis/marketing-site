import type { KernelMeta, KvStorage } from './types'

const ROOT_DIR = 'vdb-kernel'
const STATE_FILE = 'state.json'
const FILES_DIR = 'files'

// Kernel files are keyed by their full pseudo-path (e.g.
// "~/projects/my-app/vuln.json"). OPFS filenames cannot contain "/", so the
// path is percent-encoded into a single flat, slash-free filename and decoded
// back in listFiles(). Without this, the very first write fails because the
// path's slashes are an illegal filename, which surfaced as a bogus
// "file too large for persistent storage" warning on the OPFS tier.
export function encodePath(path: string): string {
    return encodeURIComponent(path)
}

export function decodePath(name: string): string {
    try {
        return decodeURIComponent(name)
    }
    catch {
        return name
    }
}

async function getOrCreateDir(parent: FileSystemDirectoryHandle, name: string): Promise<FileSystemDirectoryHandle> {
    try {
        return await parent.getDirectoryHandle(name)
    }
    catch {
        return await parent.getDirectoryHandle(name, { create: true })
    }
}

async function getOrCreateFile(parent: FileSystemDirectoryHandle, name: string): Promise<FileSystemFileHandle> {
    try {
        return await parent.getFileHandle(name)
    }
    catch {
        return await parent.getFileHandle(name, { create: true })
    }
}

async function fileExists(parent: FileSystemDirectoryHandle, name: string): Promise<boolean> {
    try {
        await parent.getFileHandle(name)
        
        return true
    }
    catch {
        return false
    }
}

export class OpaqueFsStorage implements KvStorage {
    readonly storageTier = 'opfs' as const

    private rootPromise: Promise<FileSystemDirectoryHandle> | null = null

    private async root(): Promise<FileSystemDirectoryHandle> {
        if (!this.rootPromise) {
            this.rootPromise = (async () => {
                const opfsRoot = await navigator.storage.getDirectory()
                
                return getOrCreateDir(opfsRoot, ROOT_DIR)
            })()
        }
        
        return this.rootPromise
    }

    private async filesDir(): Promise<FileSystemDirectoryHandle> {
        const r = await this.root()
        
        return getOrCreateDir(r, FILES_DIR)
    }

    async readState(): Promise<KernelMeta | null> {
        try {
            const r = await this.root()
            const handle = await r.getFileHandle(STATE_FILE)
            const file = await handle.getFile()
            const text = await file.text()
            
            return JSON.parse(text) as KernelMeta
        }
        catch {
            return null
        }
    }

    async writeState(state: KernelMeta): Promise<void> {
        const r = await this.root()
        const handle = await getOrCreateFile(r, STATE_FILE)
        const writable = await handle.createWritable()

        await writable.write(JSON.stringify(state))
        await writable.close()
    }

    async readFile(path: string): Promise<string | null> {
        try {
            const dir = await this.filesDir()
            const handle = await dir.getFileHandle(encodePath(path))
            const file = await handle.getFile()

            return await file.text()
        }
        catch {
            return null
        }
    }

    async writeFile(path: string, content: string): Promise<{ ok: boolean; error?: string }> {
        try {
            const dir = await this.filesDir()
            const handle = await getOrCreateFile(dir, encodePath(path))
            const writable = await handle.createWritable()

            await writable.write(content)
            await writable.close()

            return { ok: true }
        }
        catch (e) {
            return { ok: false, error: (e as Error).message }
        }
    }

    async deleteFile(path: string): Promise<void> {
        try {
            const dir = await this.filesDir()

            await dir.removeEntry(encodePath(path))
        }
        catch { /* already gone */ }
    }

    async deleteAll(): Promise<void> {
        try {
            const opfsRoot = await navigator.storage.getDirectory()

            await opfsRoot.removeEntry(ROOT_DIR, { recursive: true })
            this.rootPromise = null
        }
        catch { /* not found */ }
    }

    async listFiles(): Promise<string[]> {
        try {
            const dir = await this.filesDir()
            const names: string[] = []
            for await (const [name] of dir.entries()) {
                names.push(decodePath(name))
            }

            return names
        }
        catch {
            return []
        }
    }

    static async isAvailable(): Promise<boolean> {
        try {
            if (typeof navigator === 'undefined' || !navigator.storage?.getDirectory) return false

            // Probe: try creating a test dir
            const root = await navigator.storage.getDirectory()
            const testDir = await root.getDirectoryHandle('__vdb_probe__', { create: true })

            await root.removeEntry('__vdb_probe__')
            void testDir
            
            return true
        }
        catch {
            return false
        }
    }
}
