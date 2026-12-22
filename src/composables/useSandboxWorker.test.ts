import { createPinia, setActivePinia } from 'pinia'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { canRenewToken, SANDBOX_WORKER_URL, storedToken, useSandboxWorker, workerError } from '@/composables/useSandboxWorker'
import { jsonResponse } from '@/test/helpers/json-response'

// The console session: the sandbox renews its token only while this is true.
const vdb = vi.hoisted(() => ({ isAuthenticated: true }))

vi.mock('@/stores/vdb-auth', () => ({ useVdbAuthStore: () => vdb }))

describe('useSandboxWorker', () => {
    const fetchMock = vi.fn()

    beforeEach(() => {
        setActivePinia(createPinia())
        vdb.isAuthenticated = true
        fetchMock.mockReset()
        vi.stubGlobal('fetch', fetchMock)
        window.sessionStorage.clear()
    })
    afterEach(() => vi.unstubAllGlobals())

    it('asks for an Authentik sign-in before any call when no token is held', async () => {
        const api = useSandboxWorker()
        const r = await api.deploy('33333333-3333-4333-8333-333333333333')

        expect(r.needsSignIn).toBe(true)
        expect(fetchMock).not.toHaveBeenCalled()
        expect(api.signedIn()).toBe(false)
    })

    it('sends the stored token as a bearer to the Worker and maps the fixed error codes', async () => {
        window.sessionStorage.setItem('pix.sandbox.token', JSON.stringify({ token: 'ak_tok', expiresAt: Date.now() + 60_000 }))
        fetchMock.mockResolvedValueOnce(jsonResponse({ launch: { id: 'l1', state: 'queued' } }, 202)).mockResolvedValueOnce(jsonResponse({ error: 'sandbox_limit' }, 409))

        const api = useSandboxWorker()
        const ok = await api.deploy('33333333-3333-4333-8333-333333333333')

        expect(ok.data?.launch?.state).toBe('queued')
        expect(fetchMock.mock.calls[0][0]).toBe(`${SANDBOX_WORKER_URL}/v1/sandboxes/33333333-3333-4333-8333-333333333333/deploy`)
        expect(fetchMock.mock.calls[0][1].headers.Authorization).toBe('Bearer ak_tok')

        const limit = await api.purchase('box')

        expect(limit.error).toBe('Your organisation has reached its sandbox limit.')
        expect(fetchMock.mock.calls[1][1].headers['Idempotency-Key']).toBeTruthy()
    })

    it('forgets the token on a 401 and asks to sign in again', async () => {
        window.sessionStorage.setItem('pix.sandbox.token', JSON.stringify({ token: 'old', expiresAt: Date.now() + 60_000 }))
        fetchMock.mockResolvedValueOnce(jsonResponse({ error: 'not_authenticated' }, 401))

        const r = await useSandboxWorker().stop('33333333-3333-4333-8333-333333333333')

        expect(r.needsSignIn).toBe(true)
        expect(storedToken()).toBeNull()
    })

    it('reads the Workers AI catalogue from the admin route with the bearer token', async () => {
        window.sessionStorage.setItem('pix.sandbox.token', JSON.stringify({ token: 'ak_tok', expiresAt: Date.now() + 60_000 }))
        fetchMock.mockResolvedValueOnce(jsonResponse({ models: [{ id: '@cf/x/y', name: 'y', description: 'd', task: 'Text Generation', price: { inPerM: 0.1 } }] }))

        const r = await useSandboxWorker().adminModels()

        expect(fetchMock.mock.calls[0][0]).toBe(`${SANDBOX_WORKER_URL}/admin/workers-ai/models`)
        expect(fetchMock.mock.calls[0][1].headers.Authorization).toBe('Bearer ak_tok')
        expect(r.data?.models[0].price?.inPerM).toBe(0.1)
    })

    it('reads the version history without a sign-in, and reports an unreachable service', async () => {
        fetchMock.mockResolvedValueOnce(jsonResponse({ image: [], target: 'registry/x@sha256:1', belai: [], cli: [], cachedAt: 1 })).mockResolvedValueOnce(jsonResponse({}, 503)).mockRejectedValueOnce(new Error('offline'))

        const api = useSandboxWorker()
        const ok = await api.versions()

        expect(ok.data?.target).toBe('registry/x@sha256:1')
        expect(fetchMock.mock.calls[0][0]).toBe(`${SANDBOX_WORKER_URL}/v1/versions`)
        expect(fetchMock.mock.calls[0][1]).toBeUndefined()
        expect((await api.versions()).error).toBe('The sandbox service is unavailable.')
        expect((await api.versions()).error).toBe('The sandbox service could not be reached.')
    })

    it('drops an expired token', () => {
        window.sessionStorage.setItem('pix.sandbox.token', JSON.stringify({ token: 'old', expiresAt: Date.now() - 1 }))

        expect(storedToken()).toBeNull()
    })

    it('finishes the PKCE flow only for the state it started, and keeps the token for this tab', async () => {
        window.sessionStorage.setItem('pix.sandbox.pkce', JSON.stringify({ verifier: 'v', state: 's1', returnTo: '/resolve/belai-sandboxes?tab=launch' }))
        fetchMock.mockResolvedValueOnce(jsonResponse({ issuer: 'i', clientId: 'c', authorizeUrl: 'https://auth/authorize/', tokenUrl: 'https://auth/token/', scope: 'openid' }))
            .mockResolvedValueOnce(jsonResponse({ access_token: 'ak_new', expires_in: 300 }))

        const api = useSandboxWorker()

        expect(await api.completeSignIn(new URLSearchParams({ code: 'abc', state: 'wrong' }))).toBeNull()
        window.sessionStorage.setItem('pix.sandbox.pkce', JSON.stringify({ verifier: 'v', state: 's1', returnTo: '/resolve/belai-sandboxes?tab=launch' }))

        expect(await api.completeSignIn(new URLSearchParams({ code: 'abc', state: 's1' }))).toBe('/resolve/belai-sandboxes?tab=launch')
        expect(storedToken()).toBe('ak_new')

        const body = fetchMock.mock.calls[1][1].body as URLSearchParams

        expect(body.get('code_verifier')).toBe('v')
        expect(body.get('grant_type')).toBe('authorization_code')
    })

    describe('renewing the token', () => {
        const ID = '33333333-3333-4333-8333-333333333333'
        const cfg = { issuer: 'i', clientId: 'c', authorizeUrl: 'https://auth/authorize/', tokenUrl: 'https://auth/token/', scope: 'openid' }
        const held = (extra: Record<string, unknown> = {}): void => window.sessionStorage.setItem('pix.sandbox.token', JSON.stringify({ token: 'old', expiresAt: Date.now() - 1000, refreshToken: 'r1', ...extra }))

        it('swaps the refresh token for a new access token, without a redirect, once the old one has lapsed', async () => {
            held()
            fetchMock.mockResolvedValueOnce(jsonResponse(cfg)).mockResolvedValueOnce(jsonResponse({ access_token: 'new', refresh_token: 'r2', expires_in: 3600 })).mockResolvedValueOnce(jsonResponse({ total: 1 }))

            const api = useSandboxWorker()

            expect(api.signedIn()).toBe(true)
            expect((await api.disk(ID)).data).toEqual({ total: 1 })

            const body = fetchMock.mock.calls[1][1].body as URLSearchParams

            expect(body.get('grant_type')).toBe('refresh_token')
            expect(body.get('refresh_token')).toBe('r1')
            expect(fetchMock.mock.calls[2][1].headers.Authorization).toBe('Bearer new')
            expect(storedToken()).toBe('new')
            expect(JSON.parse(window.sessionStorage.getItem('pix.sandbox.token') ?? '{}').refreshToken).toBe('r2')
        })

        it('renews once for calls made together', async () => {
            held()
            fetchMock.mockResolvedValueOnce(jsonResponse(cfg)).mockResolvedValueOnce(jsonResponse({ access_token: 'new', expires_in: 3600 })).mockResolvedValue(jsonResponse({}))

            const api = useSandboxWorker()

            await Promise.all([api.disk(ID), api.image(ID)])

            expect(fetchMock.mock.calls.filter(c => c[0] === 'https://auth/token/')).toHaveLength(1)

            // No new refresh token came back: the old one is kept.
            expect(canRenewToken()).toBe(true)
        })

        it('does not renew once the Vulnesis session has ended', async () => {
            held()
            vdb.isAuthenticated = false

            const api = useSandboxWorker()

            expect(api.signedIn()).toBe(false)
            expect((await api.disk(ID)).needsSignIn).toBe(true)
            expect(fetchMock).not.toHaveBeenCalled()
        })

        it('renews and retries once when the Worker refuses a token that looked valid', async () => {
            held({ expiresAt: Date.now() + 600_000 })
            fetchMock.mockResolvedValueOnce(jsonResponse({ error: 'not_authenticated' }, 401)).mockResolvedValueOnce(jsonResponse(cfg))
                .mockResolvedValueOnce(jsonResponse({ access_token: 'new', expires_in: 3600 })).mockResolvedValueOnce(jsonResponse({ total: 2 }))

            const r = await useSandboxWorker().disk(ID)

            expect(r.data).toEqual({ total: 2 })
            expect(fetchMock.mock.calls[3][1].headers.Authorization).toBe('Bearer new')
        })

        it('ends the sandbox sign-in when Authentik refuses the refresh token', async () => {
            held()
            fetchMock.mockResolvedValueOnce(jsonResponse(cfg)).mockResolvedValueOnce(jsonResponse({ error: 'invalid_grant' }, 400))

            const r = await useSandboxWorker().disk(ID)

            expect(r.needsSignIn).toBe(true)
            expect(window.sessionStorage.getItem('pix.sandbox.token')).toBeNull()
        })

        it('keeps the refresh token through a network failure', async () => {
            held()
            fetchMock.mockResolvedValueOnce(jsonResponse(cfg)).mockRejectedValueOnce(new Error('offline'))

            const r = await useSandboxWorker().disk(ID)

            expect(r.needsSignIn).toBe(true)
            expect(canRenewToken()).toBe(true)
        })
    })

    it('has a sentence for every fixed code', () => {
        for (const c of ['manager_required', 'sandbox_limit', 'checkouts_pending', 'not_payable', 'no_subscription', 'name_required', 'no_launch', 'launch_not_found', 'launch_not_ready', 'evidence_missing', 'evidence_corrupt', 'evidence_conflict']) {
            expect(workerError(c)).not.toContain('refused:')
        }
        expect(workerError('weird_code')).toContain('weird_code')
    })

    describe('evidence packs', () => {
        const ID = '33333333-3333-4333-8333-333333333333'
        const LAUNCH = '44444444-4444-4444-8444-444444444444'
        const signedIn = (): void => window.sessionStorage.setItem('pix.sandbox.token', JSON.stringify({ token: 'ak_tok', expiresAt: Date.now() + 60_000 }))

        it('reads the history and asks for the current instance\'s pack when none is named', async () => {
            signedIn()
            fetchMock.mockResolvedValueOnce(jsonResponse({ currentLaunchUuid: LAUNCH, launches: [] })).mockResolvedValueOnce(jsonResponse({ evidence: { launchUuid: LAUNCH } }, 201))
                .mockResolvedValueOnce(jsonResponse({ evidence: { launchUuid: LAUNCH } }))

            const api = useSandboxWorker()

            expect((await api.evidenceHistory(ID)).data?.currentLaunchUuid).toBe(LAUNCH)
            expect(fetchMock.mock.calls[0][0]).toBe(`${SANDBOX_WORKER_URL}/v1/sandboxes/${ID}/evidence`)

            await api.createEvidence(ID)
            expect(fetchMock.mock.calls[1][1].method).toBe('POST')
            expect(fetchMock.mock.calls[1][1].body).toBe('{}')

            await api.createEvidence(ID, LAUNCH)
            expect(JSON.parse(fetchMock.mock.calls[2][1].body)).toEqual({ launchUuid: LAUNCH })
        })

        it('downloads a file with the bearer token and saves it under the name the Worker gave', async () => {
            signedIn()

            const create = vi.fn(() => 'blob:evidence')
            const revoke = vi.fn()
            const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => undefined)

            // jsdom has no object URLs; put the stubs back after, so the real class is left as found.
            const original = { create: URL.createObjectURL, revoke: URL.revokeObjectURL }

            URL.createObjectURL = create
            URL.revokeObjectURL = revoke
            try {
                fetchMock.mockResolvedValueOnce(new Response('PK', { status: 200, headers: { 'Content-Disposition': 'attachment; filename="pix-sandbox-evidence-bbbbbbbb-launch-3.zip"', 'X-Evidence-Sha256': 'ab'.repeat(32) } }))

                const r = await useSandboxWorker().downloadEvidence(ID, LAUNCH, 'pack')

                expect(fetchMock.mock.calls[0][0]).toBe(`${SANDBOX_WORKER_URL}/v1/sandboxes/${ID}/evidence/${LAUNCH}/pack`)
                expect(fetchMock.mock.calls[0][1].headers.Authorization).toBe('Bearer ak_tok')
                expect(r.data).toEqual({ filename: 'pix-sandbox-evidence-bbbbbbbb-launch-3.zip', sha256: 'ab'.repeat(32), bytes: 2 })
                expect(create).toHaveBeenCalledOnce()
                expect(click).toHaveBeenCalledOnce()
                expect(revoke).toHaveBeenCalledWith('blob:evidence')
            } finally {
                URL.createObjectURL = original.create
                URL.revokeObjectURL = original.revoke
                click.mockRestore()
            }
        })

        it('saves nothing and says why when the Worker refuses', async () => {
            signedIn()

            const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => undefined)

            fetchMock.mockResolvedValueOnce(jsonResponse({ error: 'evidence_corrupt' }, 500))

            const r = await useSandboxWorker().downloadEvidence(ID, LAUNCH, 'pdf')

            expect(r.error).toContain('no longer matches its recorded checksum')
            expect(click).not.toHaveBeenCalled()
            click.mockRestore()
        })

        it('asks to sign in without a token and forgets an expired one', async () => {
            expect((await useSandboxWorker().downloadEvidence(ID, LAUNCH, 'cdx')).needsSignIn).toBe(true)
            expect(fetchMock).not.toHaveBeenCalled()

            signedIn()
            fetchMock.mockResolvedValueOnce(jsonResponse({ error: 'not_authenticated' }, 401))

            const r = await useSandboxWorker().downloadEvidence(ID, LAUNCH, 'cdx')

            expect(r.needsSignIn).toBe(true)
            expect(storedToken()).toBeNull()
        })
    })
})
