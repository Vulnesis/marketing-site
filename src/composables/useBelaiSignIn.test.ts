import { beforeEach, describe, expect, it, vi } from 'vitest'

const load = async (search: string, pkce: boolean) => {
    vi.resetModules()
    window.sessionStorage.clear()
    if (pkce) window.sessionStorage.setItem('pix.sandbox.pkce', '{}')
    window.history.replaceState({}, '', `/resolve/belai-sandboxes${search}`)

    return import('@/composables/useBelaiSignIn')
}

describe('useBelaiSignIn', () => {
    beforeEach(() => window.sessionStorage.clear())

    it('holds a page that reads the token until a returning sign-in has finished', async () => {
        const m = await load('?code=abc&state=s1', true)
        let settled = false

        void m.whenSandboxSignInSettled().then(() => { settled = true })
        await Promise.resolve()
        expect(settled).toBe(false)

        await m.resumeSandboxSignIn(async () => '/resolve/belai-hosts?tab=sandboxes', async () => undefined)
        await m.whenSandboxSignInSettled()
        expect(settled).toBe(true)
    })

    it('ignores a code this tab did not ask for', async () => {
        const stranger = await load('?code=abc&state=s1', false)
        const complete = vi.fn()

        await stranger.resumeSandboxSignIn(complete, async () => undefined)
        await stranger.whenSandboxSignInSettled()
        expect(complete).not.toHaveBeenCalled()

        const bare = await load('', true)

        await bare.resumeSandboxSignIn(complete, async () => undefined)
        expect(complete).not.toHaveBeenCalled()
    })

    it('finishes the sign-in and returns to the page the user was on', async () => {
        const m = await load('?code=abc&state=s1', true)
        const replace = vi.fn(async () => undefined)

        window.sessionStorage.setItem('pix.sandbox.connect-tried', '1')
        await m.resumeSandboxSignIn(async () => '/resolve/belai-hosts?tab=sandboxes&view=egress', replace)
        await m.whenSandboxSignInSettled()

        expect(m.sandboxReturnFailed.value).toBe(false)
        expect(replace).toHaveBeenCalledWith('/resolve/belai-hosts?tab=sandboxes&view=egress')
        expect(window.sessionStorage.getItem('pix.sandbox.connect-tried')).toBeNull()
    })

    it('reports a sign-in that came back without a token, and still clears the code from the URL', async () => {
        const m = await load('?code=abc&state=s1', true)
        const replace = vi.fn(async () => undefined)

        await m.resumeSandboxSignIn(async () => null, replace)

        expect(m.sandboxReturnFailed.value).toBe(true)
        expect(replace).toHaveBeenCalledWith('/resolve/belai-hosts?tab=sandboxes')
    })

    it('runs a return trip once', async () => {
        const m = await load('?code=abc&state=s1', true)
        const complete = vi.fn(async () => '/resolve/factory')

        await m.resumeSandboxSignIn(complete, async () => undefined)
        await m.resumeSandboxSignIn(complete, async () => undefined)

        expect(complete).toHaveBeenCalledTimes(1)
    })

    it('does nothing when there is no return trip', async () => {
        const m = await load('', false)
        const complete = vi.fn()

        await m.resumeSandboxSignIn(complete, async () => undefined)
        await m.whenSandboxSignInSettled()

        expect(complete).not.toHaveBeenCalled()
        expect(m.sandboxReturnFailed.value).toBe(false)
    })

    it('ends the sandbox sign-in, and the silent attempts, with a chosen Vulnesis sign-out, once', async () => {
        const m = await load('', false)

        window.sessionStorage.setItem('pix.sandbox.token', '{"token":"t","expiresAt":1,"refreshToken":"r"}')
        window.sessionStorage.setItem('pix.sandbox.silent-tried', '{"n":1,"at":1}')
        m.markIntentionalSignOut()
        expect(window.sessionStorage.getItem('pix.sandbox.token')).toBeNull()
        expect(window.sessionStorage.getItem('pix.sandbox.silent-tried')).toBeNull()
        expect(m.takeIntentionalSignOut()).toBe(true)
        expect(m.takeIntentionalSignOut()).toBe(false)
    })

    it('treats /resolve/belai-* and the Software Factory pages as Belai pages', async () => {
        const m = await load('', false)

        expect(m.isBelaiPath('/resolve/belai-hosts')).toBe(true)
        expect(m.isBelaiPath('/resolve/factory')).toBe(true)
        expect(m.isBelaiPath('/resolve/factory-board')).toBe(true)
        expect(m.isBelaiPath('/resolve/factoryx')).toBe(false)
        expect(m.isBelaiPath('/resolve/dashboard')).toBe(false)
    })

    it('no longer carries any splash state', async () => {
        const m = await load('?code=abc&state=s1', true)

        for (const gone of ['sandboxPhase', 'sandboxError', 'sandboxReturnTo', 'sessionPhase', 'sessionError', 'readSandboxSnapshot', 'rememberSandbox']) {
            expect(gone in m, gone).toBe(false)
        }
    })
})
