import { createPinia, setActivePinia } from 'pinia'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { BELAI_DISPATCH_STATUS_LABELS, belaiSessionProfile, belaiTitleBare, useBelaiSessions } from './useBelaiSessions'

function mockFetch(body: unknown, status = 200) {
    const fn = vi.fn(async (_url: string, _init?: RequestInit) => new Response(JSON.stringify(body), {
        status,
        headers: { 'content-type': 'application/json' },
    }))
    vi.stubGlobal('fetch', fn)

    return fn
}

describe('belai remote control api', () => {
    beforeEach(() => setActivePinia(createPinia()))
    afterEach(() => vi.unstubAllGlobals())

    it('lists hosts', async () => {
        const fetch = mockFetch({ hosts: [{ id: 'h1', rcOnline: true, rcDirs: [{ path: '/src/app', name: 'app', source: 'trusted' }] }] })
        const res = await useBelaiSessions().hosts()
        expect(fetch.mock.calls[0][0]).toBe('/api/site/v1/belai/hosts')
        expect(res.data?.hosts[0].rcDirs[0].path).toBe('/src/app')
    })

    it('asks a host to start a session with the directory, mode and prompt only', async () => {
        const fetch = mockFetch({ dispatch: { id: 'd1', status: 'pending' } }, 201)
        const res = await useBelaiSessions().dispatch('h 1', { cwd: '/src/app', mode: 'plan', prompt: 'fix it' })
        const [url, init] = fetch.mock.calls[0]
        expect(url).toBe('/api/site/v1/belai/hosts/h%201/dispatches')
        expect(init?.method).toBe('POST')
        expect(JSON.parse(String(init?.body))).toEqual({ cwd: '/src/app', mode: 'plan', prompt: 'fix it' })
        expect(res.data?.dispatch.status).toBe('pending')
    })

    it('asks a host to start on a branch in a worktree', async () => {
        const fetch = mockFetch({ dispatch: { id: 'd1', status: 'pending' } }, 201)
        await useBelaiSessions().dispatch('h1', { cwd: '/src/app', mode: '', prompt: 'x', branch: 'feat/a', workspace: 'acme/app/feat-a' })
        expect(JSON.parse(String(fetch.mock.calls[0][1]?.body))).toEqual({
            cwd: '/src/app', mode: '', prompt: 'x', branch: 'feat/a', workspace: 'acme/app/feat-a',
        })
    })

    it('asks a live session to check out a branch', async () => {
        const fetch = mockFetch({ command: { id: 'c1', status: 'pending', checkout: 'feat/a', interrupt: false } }, 201)
        const res = await useBelaiSessions().checkoutBranch('s 1', 'feat/a', false)
        const [url, init] = fetch.mock.calls[0]
        expect(url).toBe('/api/site/v1/belai/sessions/s%201/commands')
        expect(init?.method).toBe('POST')
        expect(JSON.parse(String(init?.body))).toEqual({ checkout: 'feat/a', interrupt: false })
        expect(res.data?.command.checkout).toBe('feat/a')
    })

    it('surfaces the host refusal the server returns', async () => {
        mockFetch({ error: 'this host does not offer that directory' }, 409)
        const res = await useBelaiSessions().dispatch('h1', { cwd: '/etc', mode: '', prompt: 'x' })
        expect(res.error).toBe('this host does not offer that directory')
    })

    it('follows, cancels and stops', async () => {
        const fetch = mockFetch({ ok: true })
        const api = useBelaiSessions()
        await api.getDispatch('d1')
        await api.cancelDispatch('d1')
        await api.stopSession('s1')
        expect(fetch.mock.calls.map(c => [c[0], c[1]?.method ?? 'GET'])).toEqual([
            ['/api/site/v1/belai/dispatches/d1', 'GET'],
            ['/api/site/v1/belai/dispatches/d1', 'DELETE'],
            ['/api/site/v1/belai/sessions/s1/stop', 'POST'],
        ])
    })

    it('labels every request state', () => {
        for (const s of ['pending', 'delivered', 'started', 'stopped', 'refused', 'expired', 'cancelled'] as const)
            expect(BELAI_DISPATCH_STATUS_LABELS[s]).toBeTruthy()
    })
})

describe('a session by its agent', () => {
    const s = (name: string, activeProfile?: string) => ({ id: 'abcdef0123456789', name, projectName: 'belai', activeProfile })

    it('takes the profile the host reported', () => {
        expect(belaiSessionProfile(s('Fix the bug', 'belai:patcher'))).toBe('belai:patcher')
        // The host's value wins over a name that happens to start with another profile.
        expect(belaiSessionProfile(s('belai:scout · K-3f9a2c Look', 'belai:patcher'))).toBe('belai:patcher')
    })

    it('falls back to the belai: prefix of a worker session name', () => {
        expect(belaiSessionProfile(s('belai:patcher · K-3f9a2c Bump lodash'))).toBe('belai:patcher')
    })

    it('finds no profile in an ordinary session', () => {
        expect(belaiSessionProfile(s('Fix the bug'))).toBe('')
        expect(belaiSessionProfile(s('notes · K-3f9a2c'))).toBe('')
        expect(belaiSessionProfile(s('belai:patcher'))).toBe('')
    })

    it('drops the worker prefix from the title and keeps every other title whole', () => {
        expect(belaiTitleBare(s('belai:patcher · K-3f9a2c Bump lodash'))).toBe('K-3f9a2c Bump lodash')
        expect(belaiTitleBare(s('Fix the bug', 'belai:patcher'))).toBe('Fix the bug')
        expect(belaiTitleBare(s('', 'belai:patcher'))).toBe('belai')
        expect(belaiTitleBare({ id: 'abcdef0123456789', name: '', projectName: '' })).toBe('abcdef01')
    })
})
