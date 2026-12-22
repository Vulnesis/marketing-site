/**
 * Creates a fresh in-memory Storage instance for tests.
 *
 * Some environments (Node 22 without happy-dom, or newer Node versions with an
 * uninitialized experimental localStorage) do not expose a usable global
 * Storage. Tests that stub `localStorage` can use this helper to get a fresh,
 * Storage-compliant object every time.
 */
export const createMemoryStorage = (): Storage => {
    const data = new Map<string, string>()

    return {
        get length(): number { return data.size },
        key: (i: number): string | null => [...data.keys()][i] ?? null,
        getItem: (k: string): string | null => data.get(k) ?? null,
        setItem: (k: string, v: string): void => { data.set(k, String(v)) },
        removeItem: (k: string): void => { data.delete(k) },
        clear: (): void => { data.clear() },
    } satisfies Storage
}

/**
 * Installs a fresh `createMemoryStorage()` as `globalThis.localStorage` and
 * returns it. Call it at module level before importing code that reads
 * localStorage on load, or in a describe block; `clear()` it in beforeEach.
 * It is a real store, not a no-op mock, so a broken persist path fails.
 */
export const installMemoryLocalStorage = (): Storage => {
    const storage = createMemoryStorage()

    Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: storage })

    return storage
}
