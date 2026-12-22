export interface KernelMeta {
    cwd: string
    home: string
    fileCount: number
    MAX_FILES: number
    lastAccessed: Record<string, number>

    /** When each file was first written, used by the `file` command.
     * Optional for backward-compat with state written before this field. */
    createdAt?: Record<string, number>
}

export interface KvStorage {
    readonly storageTier: 'opfs' | 'indexeddb' | 'localstorage'
    readState(): Promise<KernelMeta | null>
    writeState(state: KernelMeta): Promise<void>
    readFile(path: string): Promise<string | null>
    writeFile(path: string, content: string): Promise<{ ok: boolean; error?: string }>
    deleteFile(path: string): Promise<void>
    deleteAll(): Promise<void>
    listFiles(): Promise<string[]>
}
