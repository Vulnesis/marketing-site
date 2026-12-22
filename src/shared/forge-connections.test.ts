import { describe, expect, it } from 'vitest'
import type { ForgeConnection } from './forge-connections'
import { forgeConnectBody, forgeConnStatus, forgeHostsOf, forgeTokenPage, validateForgeConnect } from './forge-connections'

const conn = (over: Partial<ForgeConnection> = {}): ForgeConnection => ({
    uuid: 'u1', connectionKey: -1, kind: 'gitea', host: 'git.example.com', hostUrl: 'https://git.example.com', apiBase: 'https://git.example.com/api/v1',
    authMode: 'token', accountLogin: 'acme', accountType: 'Organization', botLogin: 'vx-bot', botUserId: 3, botEmail: 'vx-bot@noreply.git.example.com',
    version: '1.22.0', status: 'active', lastCheckedAt: 0, reposSyncedAt: 0, createdAt: 0, label: 'Gitea', prNoun: 'pull request', capabilities: {},
    ...over,
})

describe('the connect form', () => {
    it('needs a host that is not github.com and the secret of its kind', () => {
        expect(validateForgeConnect({ kind: 'gitea', host: '' }).host).toBeDefined()
        expect(validateForgeConnect({ kind: 'gitea', host: 'github.com', token: 't' }).host).toMatch(/GitHub App/)
        expect(validateForgeConnect({ kind: 'gitea', host: 'git.example.com' }).token).toMatch(/Gitea/)
        expect(validateForgeConnect({ kind: 'gitea', host: 'git.example.com', token: 't' })).toEqual({})
        const ghes = validateForgeConnect({ kind: 'ghes', host: 'ghe.corp' })

        expect(Object.keys(ghes).sort()).toEqual(['appId', 'installationId', 'privateKey'])
        expect(validateForgeConnect({ kind: 'ghes', host: 'ghe.corp', appId: 1, installationId: 2, privateKey: '-----BEGIN RSA PRIVATE KEY-----\nx' })).toEqual({})
        expect(validateForgeConnect({ kind: 'gitlab', host: 'gitlab.com', token: 't', accountLogin: 'group/sub' })).toEqual({})
        expect(validateForgeConnect({ kind: 'gitlab', host: 'gitlab.com', token: 't', accountLogin: 'a b' }).accountLogin).toBeDefined()
    })

    it('sends only the fields of its kind, with the host normalised', () => {
        expect(forgeConnectBody({ kind: 'forgejo', host: ' https://Codeberg.org/ ', token: ' t ', privateKey: 'x' }))
            .toEqual({ kind: 'forgejo', host: 'codeberg.org', token: 't' })
        expect(forgeConnectBody({ kind: 'ghes', host: 'ghe.corp', appId: 1, installationId: 2, privateKey: 'k', token: 'no' }))
            .toEqual({ kind: 'ghes', host: 'ghe.corp', appId: 1, appSlug: undefined, privateKey: 'k', installationId: 2 })
    })

    it('points at the token page of each forge', () => {
        expect(forgeTokenPage('gitea', 'git.example.com')).toBe('https://git.example.com/user/settings/applications')
        expect(forgeTokenPage('gitlab', 'gitlab.com')).toBe('https://gitlab.com/-/user_settings/personal_access_tokens')
        expect(forgeTokenPage('gitea', 'not a host')).toBeNull()
    })
})

describe('connections', () => {
    it('are the hosts a page may link to, without a deleted one', () => {
        expect(forgeHostsOf([conn(), conn({ uuid: 'u2', host: 'old.example', status: 'deleted' })])).toEqual([{ host: 'git.example.com', kind: 'gitea' }])
        expect(forgeHostsOf(null)).toEqual([])
    })

    it('say when the token was refused or a call failed', () => {
        expect(forgeConnStatus(conn()).tone).toBe('ok')
        expect(forgeConnStatus(conn({ status: 'lost_access' })).tone).toBe('err')
        expect(forgeConnStatus(conn({ lastError: 'HTTP 502' })).text).toContain('HTTP 502')
    })
})

describe('a forge sign-in coming back', () => {
    it('is finished only when this browser started one and the redirect carries code and state', async () => {
        const { forgeOAuthReturn } = await import('./forge-connections')

        expect(forgeOAuthReturn({ code: 'c', state: 's' }, 'conn-1')).toEqual({ code: 'c', state: 's' })
        expect(forgeOAuthReturn({ code: 'c', state: 's' }, null)).toBeNull()
        expect(forgeOAuthReturn({ code: 'c' }, 'conn-1')).toBeNull()
        expect(forgeOAuthReturn({ code: ['c'], state: 's' }, 'conn-1')).toBeNull()
    })
})
