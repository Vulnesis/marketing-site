import { describe, expect, it } from 'vitest'
import {
    CONNECTABLE_FORGE_KINDS, FORGE_CAPABILITIES, FORGE_KINDS, eventUnavailableReason, forgeCommitUrl, forgeEventSupport, forgeIcon, forgeIssueUrl,
    forgeKindOf, forgeLabel, forgePrLink, forgePrUrl, forgeSupport, isOffGithub, normHost, parseRepoKey, prLabelFor, prNoun, repoKeyOf, safeForgeLink,
} from './forge'
import type { ForgeHost } from './forge'

const HOSTS: ForgeHost[] = [
    { host: 'codeberg.org', kind: 'forgejo' },
    { host: 'git.example.com:3000', kind: 'gitea' },
    { host: 'gitlab.example.com', kind: 'gitlab' },
    { host: 'ghe.corp', kind: 'ghes' },
]

describe('repository keys', () => {
    it('reads owner/name as github.com and host/owner/name elsewhere', () => {
        expect(parseRepoKey('acme/api')).toEqual({ host: 'github.com', owner: 'acme', name: 'api' })
        expect(parseRepoKey('codeberg.org/acme/app')).toEqual({ host: 'codeberg.org', owner: 'acme', name: 'app' })
        expect(parseRepoKey('gitlab.example.com/group/sub/app')).toEqual({ host: 'gitlab.example.com', owner: 'group/sub', name: 'app' })
        expect(parseRepoKey('git.example.com:3000/acme/app')?.host).toBe('git.example.com:3000')
    })

    it('refuses what is not a repository', () => {
        for (const bad of ['', 'acme', 'acme/api/x', 'codeberg.org/acme', 'codeberg.org/../app', 'https://github.com/acme/api', 'a b/c', 'codeberg.org/acme/a?b'])
            expect(parseRepoKey(bad), bad).toBeNull()
    })

    it('writes the key back, lower case, bare on github.com', () => {
        expect(repoKeyOf({ host: 'github.com', owner: 'Acme', name: 'API' })).toBe('acme/api')
        expect(repoKeyOf({ host: 'Codeberg.org', owner: 'Acme', name: 'App' })).toBe('codeberg.org/acme/app')
        expect(isOffGithub('acme/api')).toBe(false)
        expect(isOffGithub('codeberg.org/acme/app')).toBe(true)
    })

    it('normalises a host', () => {
        expect(normHost('https://Git.Example.com/')).toBe('git.example.com')
        expect(normHost('git.example.com:3000')).toBe('git.example.com:3000')
        expect(normHost('evil.example/path')).toBeNull()
        expect(normHost('user@evil.example')).toBeNull()
    })

    it('knows a host only from the tenant connections, and github.com always', () => {
        expect(forgeKindOf('github.com', [])).toBe('github')
        expect(forgeKindOf('codeberg.org', HOSTS)).toBe('forgejo')
        expect(forgeKindOf('gitea.evil.example', HOSTS)).toBeNull()
    })
})

describe('links', () => {
    const r = (key: string) => parseRepoKey(key)!

    it('spells each forge its own way', () => {
        expect(forgePrUrl('github', r('acme/api'), 12)).toBe('https://github.com/acme/api/pull/12')
        expect(forgePrUrl('ghes', r('ghe.corp/acme/api'), 12)).toBe('https://ghe.corp/acme/api/pull/12')
        expect(forgePrUrl('gitea', r('git.example.com:3000/acme/app'), 3)).toBe('https://git.example.com:3000/acme/app/pulls/3')
        expect(forgePrUrl('forgejo', r('codeberg.org/acme/app'), 3)).toBe('https://codeberg.org/acme/app/pulls/3')
        expect(forgePrUrl('gitlab', r('gitlab.example.com/group/sub/app'), 7)).toBe('https://gitlab.example.com/group/sub/app/-/merge_requests/7')
        expect(forgeIssueUrl('gitlab', r('gitlab.example.com/group/app'), 4)).toBe('https://gitlab.example.com/group/app/-/issues/4')
        expect(forgeIssueUrl('gitea', r('codeberg.org/acme/app'), 4)).toBe('https://codeberg.org/acme/app/issues/4')
        expect(forgeCommitUrl('gitlab', r('gitlab.example.com/group/app'), 'abc')).toBe('https://gitlab.example.com/group/app/-/commit/abc')
        expect(forgeCommitUrl('github', r('acme/api'), 'abc')).toBe('https://github.com/acme/api/commit/abc')
    })

    it('renders only https links to github.com or a connected host, with no credentials', () => {
        expect(safeForgeLink('https://github.com/acme/api/pull/1', [])).toBe('https://github.com/acme/api/pull/1')
        expect(safeForgeLink('https://codeberg.org/acme/app/pulls/1', HOSTS)).toBe('https://codeberg.org/acme/app/pulls/1')
        expect(safeForgeLink('https://git.example.com:3000/acme/app', HOSTS)).toBe('https://git.example.com:3000/acme/app')
        expect(safeForgeLink('https://git.example.com/acme/app', HOSTS)).toBeNull()
        expect(safeForgeLink('https://codeberg.org/acme/app', [])).toBeNull()
        expect(safeForgeLink('http://codeberg.org/acme/app', HOSTS)).toBeNull()
        expect(safeForgeLink('https://u:p@codeberg.org/acme/app', HOSTS)).toBeNull()
        expect(safeForgeLink('javascript:alert(1)', HOSTS)).toBeNull()
        expect(safeForgeLink(null, HOSTS)).toBeNull()
    })

    it('turns a prRef into its link on the forge it names', () => {
        expect(forgePrLink('acme/api#219', [])).toBe('https://github.com/acme/api/pull/219')
        expect(forgePrLink('codeberg.org/acme/app#3', HOSTS)).toBe('https://codeberg.org/acme/app/pulls/3')
        expect(forgePrLink('gitlab.example.com/group/app!7', HOSTS)).toBe('https://gitlab.example.com/group/app/-/merge_requests/7')
        expect(forgePrLink('evil.example/acme/app#3', HOSTS)).toBeNull()
        expect(forgePrLink('acme/api', HOSTS)).toBeNull()
    })
})

describe('names', () => {
    it('names forges and their pull requests', () => {
        expect(forgeLabel('forgejo')).toBe('Forgejo')
        expect(forgeLabel('svn')).toBe('forge')
        expect(prNoun('gitlab')).toBe('merge request')
        expect(prNoun('gitea')).toBe('pull request')
        expect(prLabelFor('gitlab', 'group/app', 4)).toBe('group/app!4')
        expect(prLabelFor('github', 'acme/api', 4)).toBe('acme/api#4')
        expect(forgeIcon('ghes')).toBe('/icons/tools/github.svg')
        expect(forgeIcon('forgejo')).toBe('/icons/tools/forgejo.svg')
    })
})

describe('the capability table', () => {
    it('is the forgecap copy: every kind, every capability rated for each kind', () => {
        expect(FORGE_CAPABILITIES.kinds.map(k => k.id)).toEqual([...FORGE_KINDS])
        expect(CONNECTABLE_FORGE_KINDS.every(k => FORGE_KINDS.includes(k))).toBe(true)
        for (const c of FORGE_CAPABILITIES.capabilities) {
            for (const k of FORGE_KINDS) expect(['native', 'emulated', 'unavailable'], `${c.id} ${k}`).toContain(c.support[k].level)
            expect(c.support.github.level, c.id).toBe('native')
        }
        for (const id of ['checks', 'draft', 'merge_state', 'signed_commits', 'security_alerts', 'merge_queue', 'rate_limit'])
            expect(FORGE_CAPABILITIES.capabilities.some(c => c.id === id), id).toBe(true)
    })

    it('says what a forge lacks and why', () => {
        expect(forgeSupport('security_alerts', 'gitea').level).toBe('unavailable')
        expect(forgeSupport('checks', 'gitea').level).toBe('emulated')
        expect(forgeSupport('nope', 'github').level).toBe('native')
        expect(forgeEventSupport('check_run', 'github').level).toBe('native')
        expect(forgeEventSupport('dependabot_alert', 'gitea').level).toBe('unavailable')
        expect(eventUnavailableReason('pull_request', ['github', 'gitea', 'gitlab'])).toBeNull()
        expect(eventUnavailableReason('dependabot_alert', ['github', 'gitea'])).toMatch(/^Not available on Gitea/)
    })
})
