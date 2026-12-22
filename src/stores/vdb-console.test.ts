import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { useVdbAuthStore } from './vdb-auth'
import { useVdbConsoleStore, visitorVdbCredential, type VdbCommand, type VdbHistoryItem } from './vdb-console'
import { createMemoryStorage } from '@/test/helpers/storage'

// vdb-api resolves the plan from the bearer's org. Every request carries the
// signed-in visitor's own session token; there is no anonymous token, so a
// signed-out visitor is asked to sign in instead.

const base64Url = (value: string): string => (
    btoa(value).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '')
)

const ORG = '11111111-2222-3333-4444-555555555555'

const sessionJwt = (exp: number): string => {
    const claims = { iss: 'urn:vulnetix:vdb', sub: `urn:uuid:${ORG}`, orgId: ORG, accessKey: ORG, exp }

    return `${base64Url(JSON.stringify({ alg: 'HS512', typ: 'JWT' }))}.${base64Url(JSON.stringify(claims))}.signature`
}

const inAnHour = (): number => Math.floor(Date.now() / 1000) + 3600

describe('visitorVdbCredential', () => {
    it('returns the session token on every plan', () => {
        const jwt = sessionJwt(inAnHour())

        expect(visitorVdbCredential(jwt)?.token).toBe(jwt)
    })

    it('never returns an expired token', () => {
        expect(visitorVdbCredential(sessionJwt(Math.floor(Date.now() / 1000) - 1))).toBeNull()
    })

    it('never returns something that is not a session token', () => {
        expect(visitorVdbCredential('not-a-jwt')).toBeNull()
        expect(visitorVdbCredential(null)).toBeNull()
    })
})

describe('the console store token', () => {
    beforeEach(() => {
        setActivePinia(createPinia())
        vi.stubGlobal('fetch', vi.fn(async () => Response.json({})))
    })

    afterEach(() => vi.unstubAllGlobals())

    it('is nothing for a signed-out visitor, who is asked to sign in, and no token is fetched', async () => {
        const store = useVdbConsoleStore()

        expect(await store.fetchToken()).toBe(false)
        expect(store.token).toBeNull()
        expect(store.signInRequired).toBe(true)

        // The development server's own session check is not an API request.
        expect(vi.mocked(fetch).mock.calls.map(c => String(c[0])).filter(u => u.includes('/api/'))).toEqual([])
    })

    it('is the visitor\'s own token on the Community plan too', async () => {
        const auth = useVdbAuthStore()
        const jwt = sessionJwt(inAnHour())

        auth.jwt = jwt
        auth.account = { plan: 'community' } as typeof auth.account

        const store = useVdbConsoleStore()

        expect(await store.fetchToken()).toBe(true)
        expect(store.token).toBe(jwt)
        expect(store.signInRequired).toBe(false)
        expect(fetch).not.toHaveBeenCalled()
    })

    it('reads the stored session itself, for a page that mounts before the app shell has', async () => {
        const jwt = sessionJwt(inAnHour())

        localStorage.setItem('vdb_user_jwt', jwt)

        const store = useVdbConsoleStore()

        expect(await store.fetchToken()).toBe(true)
        expect(store.token).toBe(jwt)
        localStorage.removeItem('vdb_user_jwt')
    })

    it('takes the session a console left in the shared cookie', async () => {
        const jwt = sessionJwt(inAnHour())

        document.cookie = `vdb_token=${jwt}`

        const store = useVdbConsoleStore()

        expect(await store.fetchToken()).toBe(true)
        expect(store.token).toBe(jwt)
        document.cookie = 'vdb_token=; max-age=0'
        localStorage.removeItem('vdb_user_jwt')
    })

    it('follows sign-out: no token is left behind', () => {
        const auth = useVdbAuthStore()

        auth.jwt = sessionJwt(inAnHour())

        const store = useVdbConsoleStore()

        expect(store.token).not.toBeNull()
        auth.jwt = null
        expect(store.token).toBeNull()
        expect(store.signInRequired).toBe(true)
    })
})

// ── Persisted history ──────────────────────────────────────────────────────────

// What 'vdb_console_history' holds is a storage contract: page reloads and
// sessions written by older builds read it back. These tests pin the format
// the store writes today (JSON { idCounter, items } capped at 50, newest
// first) and the legacy bare array it still reads, without changing any
// behaviour.
const HISTORY_KEY = 'vdb_console_history'

const historyCommand = (raw: string): VdbCommand => ({
    command: 'search',
    args: [raw],
    flags: {},
    raw,
})

const historyItem = (id: number, raw: string): VdbHistoryItem => ({
    id,
    command: historyCommand(raw),
    response: null,
    terminalLogs: [],
    timestamp: 0,
    success: true,
})

describe('the persisted command history', () => {
    // A fresh in-memory Storage per test: the store reads the global
    // localStorage directly, and what the environment ships (happy-dom, or the
    // Node fallback in test/setup.ts) must not leak between tests.

    beforeEach(() => {
        vi.stubGlobal('localStorage', createMemoryStorage())
        setActivePinia(createPinia())
    })

    afterEach(() => vi.unstubAllGlobals())

    it('persists { idCounter, items } capped at 50 entries, newest first', () => {
        const store = useVdbConsoleStore()

        for (let i = 1; i <= 55; i++) {
            store.addHistoryItem(historyCommand(`run-${i}`), null, [], true)
        }

        const saved = JSON.parse(localStorage.getItem(HISTORY_KEY)!) as { idCounter: number; items: VdbHistoryItem[] }

        expect(saved.idCounter).toBe(55)
        expect(saved.items).toHaveLength(50)
        expect(saved.items[0].command.raw).toBe('run-55')
        expect(saved.items[49].command.raw).toBe('run-6')
    })

    it('hydrates the { idCounter, items } shape and continues its counter', () => {
        localStorage.setItem(HISTORY_KEY, JSON.stringify({
            idCounter: 3,
            items: [historyItem(3, 'search c'), historyItem(2, 'search b'), historyItem(1, 'search a')],
        }))

        const store = useVdbConsoleStore()

        expect(store.history.map(h => h.command.raw)).toEqual(['search c', 'search b', 'search a'])

        store.addHistoryItem(historyCommand('search d'), null, [], true)
        expect(store.history[0].id).toBe(4)
    })

    it('hydrates the legacy bare-array shape and resumes its counter from the max id', () => {
        localStorage.setItem(HISTORY_KEY, JSON.stringify([historyItem(7, 'vuln CVE-2'), historyItem(2, 'vuln CVE-1')]))

        const store = useVdbConsoleStore()

        expect(store.history.map(h => h.id)).toEqual([7, 2])

        store.addHistoryItem(historyCommand('vuln CVE-3'), null, [], true)
        expect(store.history[0].id).toBe(8)
    })

    it('resumes the id counter from the max item id when idCounter is absent', () => {
        localStorage.setItem(HISTORY_KEY, JSON.stringify({ items: [historyItem(9, 'search x'), historyItem(4, 'search y')] }))

        const store = useVdbConsoleStore()

        store.addHistoryItem(historyCommand('search z'), null, [], true)
        expect(store.history[0].id).toBe(10)
    })

    it('caps an over-long stored history to the 50 newest on hydrate', () => {
        const stored = Array.from({ length: 60 }, (_, i) => historyItem(60 - i, `search ${60 - i}`))

        localStorage.setItem(HISTORY_KEY, JSON.stringify({ idCounter: 60, items: stored }))

        const store = useVdbConsoleStore()

        expect(store.history).toHaveLength(50)
        expect(store.history[0].id).toBe(60)
        expect(store.history[49].id).toBe(11)
    })

    it('ignores corrupt JSON in storage instead of throwing', () => {
        localStorage.setItem(HISTORY_KEY, '{not json')

        const store = useVdbConsoleStore()

        expect(store.history).toEqual([])

        // The corrupt blob does not poison later writes: a new entry replaces it.
        store.addHistoryItem(historyCommand('search cve'), null, [], true)

        const saved = JSON.parse(localStorage.getItem(HISTORY_KEY)!) as { idCounter: number; items: VdbHistoryItem[] }

        expect(saved.items).toHaveLength(1)
    })
})
