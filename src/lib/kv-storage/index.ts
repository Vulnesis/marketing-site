import type { KvStorage } from './types'
import { OpaqueFsStorage } from './opfs'
import { IndexedDbStorage } from './indexeddb'
import { LocalStorageStorage } from './localstorage'

export type { KvStorage, KernelMeta } from './types'

export async function createStorage(): Promise<KvStorage> {
    // Tier 1: OPFS
    if (await OpaqueFsStorage.isAvailable()) {
        return new OpaqueFsStorage()
    }

    // Tier 2: IndexedDB
    if (await IndexedDbStorage.isAvailable()) {
        return new IndexedDbStorage()
    }

    // Tier 3: localStorage
    return new LocalStorageStorage()
}
