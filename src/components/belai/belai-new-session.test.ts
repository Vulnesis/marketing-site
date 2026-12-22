import { describe, expect, it } from 'vitest'
import type { BelaiRcDir } from '@/composables/useBelaiSessions'
import {
    branchError, branchSeeds, branchSlug, defaultBranchFor, defaultHarnessKeys, defaultWorkspace, dirBranch, dirItem, dirTitle, harnessKeyChoices, harnessModelError, harnessModes, harnessStart,
    hostHarnesses, hostTakes, resumeBlock, sessionHarness, startExtras, startPlacement, titleError, workspaceError, workspaceSuggestions,
} from './belai-new-session'
import type { RcHarness } from './belai-new-session'

const dir = (over: Partial<BelaiRcDir> = {}): BelaiRcDir => ({
    path: '/workspace/repos/acme/api', name: 'api', source: 'trusted', remote: 'acme/api', branch: 'main', defaultBranch: 'main', ...over,
})

describe('directory labels', () => {
    it('names a directory by its owner/repo, so same-named clones of two organisations differ', () => {
        expect(dirTitle(dir())).toBe('acme/api')
        expect(dirTitle(dir({ remote: 'globex/api', path: '/workspace/repos/globex/api' }))).toBe('globex/api')
        expect(dirItem(dir())).toEqual({ title: 'acme/api', value: '/workspace/repos/acme/api', subtitle: '/workspace/repos/acme/api' })
    })

    it('falls back to the name, then the path, without a remote', () => {
        expect(dirTitle(dir({ remote: undefined }))).toBe('api')
        expect(dirTitle(dir({ remote: undefined, name: '' }))).toBe('/workspace/repos/acme/api')
        expect(dirTitle(dir({ remote: 'not a remote' }))).toBe('api')
    })

    it('says a --dir directory was passed on the command line', () => {
        expect(dirItem(dir({ source: 'arg' })).subtitle).toBe('/workspace/repos/acme/api · passed with --dir')
    })

    it('reads the branch it is on, else its default branch', () => {
        expect(dirBranch(dir({ branch: 'feat/a' }))).toBe('feat/a')
        expect(dirBranch(dir({ branch: undefined }))).toBe('main')
        expect(dirBranch(dir({ branch: undefined, defaultBranch: undefined }))).toBe('')
        expect(dirBranch(null)).toBe('')
    })
})

describe('host features', () => {
    it('takes a feature only when the host advertises it', () => {
        expect(hostTakes({ rcFeatures: ['worktree'] }, 'worktree')).toBe(true)
        expect(hostTakes({ rcFeatures: ['worktree'] }, 'checkout')).toBe(false)
        expect(hostTakes({}, 'worktree')).toBe(false)
        expect(hostTakes(null, 'checkout')).toBe(false)
    })
})

describe('branch and workspace defaults', () => {
    it('starts on the default branch', () => {
        expect(defaultBranchFor(dir({ branch: 'feat/a', defaultBranch: 'main' }))).toBe('main')
        expect(defaultBranchFor(dir({ defaultBranch: undefined, branch: 'feat/a' }))).toBe('feat/a')
    })

    it('runs in the shared clone on the branch it has checked out', () => {
        expect(defaultWorkspace(dir(), 'main')).toBe('')
        expect(defaultWorkspace(dir(), '')).toBe('')
    })

    it('puts another branch in owner/repo/branch, with / as -', () => {
        expect(branchSlug('feat/login/v2')).toBe('feat-login-v2')
        expect(defaultWorkspace(dir(), 'feat/login')).toBe('acme/api/feat-login')
        expect(defaultWorkspace(dir({ remote: undefined, name: 'my app' }), 'fix')).toBe('my-app/fix')
    })

    it('reuses the worktree a branch already has', () => {
        const d = dir({ worktrees: [{ path: '/workspace/worktrees/x', branch: 'feat/login', workspace: 'acme/api/login' }] })

        expect(defaultWorkspace(d, 'feat/login')).toBe('acme/api/login')
        expect(workspaceSuggestions(d)).toEqual(['acme/api/login'])
    })

    it('seeds the branches it knows without the forge', () => {
        const d = dir({ branch: 'feat/a', worktrees: [{ path: '/w/1', branch: 'feat/b' }, { path: '/w/2', branch: 'main' }, { path: '/w/3' }] })

        expect(branchSeeds(d)).toEqual(['feat/a', 'main', 'feat/b'])
        expect(branchSeeds(null)).toEqual([])
    })
})

describe('validation', () => {
    it('takes branch names in the alphabet without ..', () => {
        for (const ok of ['', 'main', 'feat/login', 'release-1.2', 'a_b']) expect(branchError(ok), ok).toBe('')
        for (const bad of ['a b', 'a..b', 'x@{1}', '$(id)', 'a'.repeat(201)]) expect(branchError(bad), bad).not.toBe('')
    })

    it('needs a workspace for another branch, and none for the checked out one', () => {
        expect(workspaceError(dir(), 'feat/a', '')).toMatch(/needs its own workspace/)
        expect(workspaceError(dir(), 'main', '')).toBe('')
        expect(workspaceError(dir(), 'main', 'acme/api/main')).toMatch(/shared clone/)
    })

    it('takes one to four safe segments, at most 200 characters', () => {
        for (const ok of ['x', 'acme/api/feat-a', 'a/b/c/d', 'a.b/c_d']) expect(workspaceError(dir(), 'feat/a', ok), ok).toBe('')
        for (const bad of ['/abs', 'a/b/c/d/e', 'a//b', 'a b', 'a/../b', './a', 'a/..', `a/${'b'.repeat(200)}`]) expect(workspaceError(dir(), 'feat/a', bad), bad).not.toBe('')
    })

    it('refuses a worktree on another branch, and a second worktree for one branch', () => {
        const d = dir({ worktrees: [{ path: '/w/1', branch: 'feat/b', workspace: 'acme/api/feat-b' }] })

        expect(workspaceError(d, 'feat/a', 'acme/api/feat-b')).toMatch(/already a worktree on feat\/b/)
        expect(workspaceError(d, 'feat/b', 'acme/api/other')).toMatch(/checked out in acme\/api\/feat-b/)
        expect(workspaceError(d, 'feat/b', 'acme/api/feat-b')).toBe('')
    })
})

describe('what a start request carries', () => {
    it('carries nothing to run in the directory as it is checked out', () => {
        expect(startPlacement(dir(), 'main', '')).toEqual({})
        expect(startPlacement(dir(), '', '')).toEqual({})
    })

    it('carries the branch and workspace for another branch', () => {
        expect(startPlacement(dir(), ' feat/a ', ' acme/api/feat-a ')).toEqual({ branch: 'feat/a', workspace: 'acme/api/feat-a' })
    })
})

describe('title, resume and fork', () => {
    const host = (features: string[], over: Record<string, unknown> = {}) => ({
        rcFeatures: features, rcOnline: true, hostname: 'box', rcDirs: [dir()], ...over,
    }) as Parameters<typeof resumeBlock>[0]

    it('takes the titles the host keeps and says why another will not do', () => {
        expect(titleError('')).toBe('')
        expect(titleError('  Fix: login v2.1  ')).toBe('')
        expect(titleError('x'.repeat(65))).toMatch(/64/)
        expect(titleError('-dash first')).toMatch(/starting with/)
        expect(titleError('two\nlines')).not.toBe('')
        expect(titleError('sparkle ✨')).not.toBe('')
    })

    it('resumes only on an online host that takes it and offers the directory', () => {
        const cwd = dir().path

        expect(resumeBlock(host(['resume']), cwd)).toBe('')
        expect(resumeBlock(null, cwd)).toMatch(/not known/)
        expect(resumeBlock(host(['resume'], { rcOnline: false }), cwd)).toMatch(/not running belai rc/)
        expect(resumeBlock(host([]), cwd)).toMatch(/too old to resume/)
        expect(resumeBlock(host(['resume']), '/workspace/worktrees/acme/api/feat')).toMatch(/does not offer/)
    })

    it('forks only when the host takes both resume and fork', () => {
        const cwd = dir().path

        expect(resumeBlock(host(['resume']), cwd, true)).toMatch(/too old to fork/)
        expect(resumeBlock(host(['fork']), cwd, true)).toMatch(/too old to fork/)
        expect(resumeBlock(host(['resume', 'fork']), cwd, true)).toBe('')
    })

    it('sends only the fields the host takes', () => {
        const pick = { sessionId: 's1', forkEntry: 'e1' }

        expect(startExtras(host([]), 'Name', pick)).toEqual({})
        expect(startExtras(host(['title']), '  Name  ', null)).toEqual({ title: 'Name' })
        expect(startExtras(host(['title']), '   ', null)).toEqual({})
        expect(startExtras(host(['resume']), '', pick)).toEqual({ resumeSession: 's1' })
        expect(startExtras(host(['resume', 'fork', 'title']), 'Name', pick)).toEqual({ title: 'Name', resumeSession: 's1', forkEntry: 'e1' })
        expect(startExtras(host(['fork']), '', pick)).toEqual({})
        expect(startExtras(host(['resume', 'fork']), '', { sessionId: 's1' })).toEqual({ resumeSession: 's1' })
    })
})

describe('third-party agents', () => {
    const codex: RcHarness = { id: 'codex', name: 'Codex', version: '0.99.0', modes: ['default', 'plan', 'full-auto'], resume: true, keys: ['OPENAI_API_KEY'] }
    const cursor: RcHarness = { id: 'cursor', name: 'Cursor', loggedIn: true }

    it('offers agents only from a host with the feature', () => {
        expect(hostHarnesses({ rcFeatures: ['harness'], rcHarnesses: [codex] })).toEqual([codex])
        expect(hostHarnesses({ rcFeatures: [], rcHarnesses: [codex] })).toEqual([])
        expect(hostHarnesses({ rcFeatures: ['harness'] })).toEqual([])
        expect(hostHarnesses(null)).toEqual([])
    })

    it('lists the agent\'s own modes without the default', () => {
        expect(harnessModes(codex)).toEqual(['plan', 'full-auto'])
        expect(harnessModes(cursor)).toEqual([])
    })

    it('offers the host\'s key only to an agent that takes one', () => {
        expect(harnessKeyChoices(codex).map(c => [c.value, c.disabled])).toEqual([['handoff', false], ['own_login', false]])
        expect(harnessKeyChoices(codex)[0]!.subtitle).toContain('OPENAI_API_KEY')
        expect(harnessKeyChoices(cursor).map(c => [c.value, c.disabled])).toEqual([['handoff', true], ['own_login', false]])
        expect(defaultHarnessKeys(codex)).toBe('handoff')
        expect(defaultHarnessKeys({ ...codex, loggedIn: true })).toBe('own_login')
        expect(defaultHarnessKeys(cursor)).toBe('own_login')
    })

    it('refuses a model that could read as a flag', () => {
        expect(harnessModelError('')).toBe('')
        expect(harnessModelError('gpt-5.2-codex')).toBe('')
        expect(harnessModelError('--dangerously-skip')).not.toBe('')
        expect(harnessModelError('a b')).not.toBe('')
    })

    it('builds the fields a start carries', () => {
        expect(harnessStart(null, {})).toEqual({})
        expect(harnessStart(codex, { mode: 'plan', keys: 'handoff', model: ' gpt-5.2-codex ' })).toEqual({ harness: 'codex', harnessMode: 'plan', harnessKeys: 'handoff', model: 'gpt-5.2-codex' })
        // A mode the agent does not have, a key it cannot take and a bad model are left out.
        expect(harnessStart(cursor, { mode: 'plan', keys: 'handoff', model: '--x' })).toEqual({ harness: 'cursor', harnessKeys: 'own_login' })
        expect(harnessStart(codex, { mode: 'default' })).toEqual({ harness: 'codex', harnessKeys: 'own_login' })
    })

    it('names the agent a session runs from its provider', () => {
        expect(sessionHarness({ provider: 'codex' }, { rcHarnesses: [codex, cursor] })).toEqual(codex)
        expect(sessionHarness({ provider: 'openai' }, { rcHarnesses: [codex] })).toBeNull()
        expect(sessionHarness({ provider: '' }, { rcHarnesses: [codex] })).toBeNull()
        expect(sessionHarness({ provider: 'codex' }, null)).toBeNull()
    })
})
