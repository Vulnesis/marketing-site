// "Triage in a session": how a repository is named, which hosts can take a session on it, what to offer when none can,
// the links that fill the repository in, the commands, and the prompt a session opens with.
import { describe, expect, it } from 'vitest'
import {
    buildOffer, buySandboxLink, cloneSteps, PROMPT_MODE, rcSteps, repoRefOf, sandboxRepoLink, triagePrompt,
    type OfferHostInput, type OfferSandboxInput,
} from './finding-session'

const host = (id: string, over: Partial<OfferHostInput> = {}): OfferHostInput => ({ id, hostname: `host-${id}`, rcOnline: true, rcDirs: [], ...over })

const sandbox = (id: string, over: Partial<OfferSandboxInput> = {}): OfferSandboxInput => ({ id, name: `sandbox-${id}`, status: 'active', hostOnline: true, repos: [], ...over })

const dir = (path: string, remote?: string) => ({ path, name: path.split('/').pop() ?? path, remote })

describe('repoRefOf', () => {
    it('reads every way a repository is named', () => {
        for (const raw of ['Vulnesis/cli', 'github.com/Vulnesis/cli', 'https://github.com/Vulnesis/cli.git', 'git@github.com:Vulnesis/cli.git', 'ssh://git@github.com/Vulnesis/cli', ' Vulnesis/cli/ ', 'https://github.com/Vulnesis/cli?tab=readme#top']) {
            expect(repoRefOf(raw)?.key, raw).toBe('vulnesis/cli')
        }
    })

    it('gives the clone url, the folder and the owner and name as written', () => {
        expect(repoRefOf('Vulnesis/cli')).toEqual({ owner: 'Vulnesis', name: 'cli', key: 'vulnesis/cli', cloneUrl: 'https://github.com/Vulnesis/cli.git', dir: '~/src/cli' })
        expect(repoRefOf('gitlab.example.com/team/sub/app')).toMatchObject({ owner: 'team/sub', name: 'app', cloneUrl: 'https://gitlab.example.com/team/sub/app.git' })
    })

    it('offers nothing for a bare name or an empty value', () => {
        expect(repoRefOf('cli')).toBeNull()
        expect(repoRefOf('')).toBeNull()
        expect(repoRefOf(undefined)).toBeNull()
        expect(repoRefOf('   ')).toBeNull()
    })
})

describe('buildOffer', () => {
    const REPO = 'Vulnesis/cli'

    it('offers nothing without a repository', () => {
        expect(buildOffer({ repoName: undefined, hosts: [host('a')], sandboxes: [] }).state).toBe('none')
        expect(buildOffer({ repoName: 'cli', hosts: [host('a')], sandboxes: [] }).state).toBe('none')
    })

    it('is ready when a live self-managed host offers a checkout of the repository, in whatever spelling', () => {
        const offer = buildOffer({ repoName: REPO, hosts: [host('a', { rcDirs: [dir('/home/me/cli', 'vulnesis/CLI')] })], sandboxes: [] })

        expect(offer.state).toBe('ready')
        expect(offer.targets).toEqual([{ hostId: 'a', label: 'host-a', kind: 'self-managed', dir: '/home/me/cli' }])
    })

    it('is ready on a sandbox that has the repository attached and offered, and lists sandboxes first', () => {
        const offer = buildOffer({
            repoName: REPO,
            hosts: [host('own', { rcDirs: [dir('/home/me/cli', 'Vulnesis/cli')] }), host('sbx', { hostname: 'cloudchamber', rcDirs: [dir('/work/cli', 'Vulnesis/cli')] })],
            sandboxes: [sandbox('sbx', { repos: [{ owner: 'Vulnesis', name: 'cli', state: 'ready' }] })],
        })

        expect(offer.state).toBe('ready')
        expect(offer.targets.map(t => [t.hostId, t.kind, t.label, t.dir])).toEqual([['sbx', 'sandbox', 'sandbox-sbx', '/work/cli'], ['own', 'self-managed', 'host-own', '/home/me/cli']])
    })

    it('is no-live-hosts when nothing is live: an offline host, a stopped sandbox and a past due one do not count', () => {
        const offer = buildOffer({
            repoName: REPO,
            hosts: [host('a', { rcOnline: false, rcDirs: [dir('/home/me/cli', 'Vulnesis/cli')] })],
            sandboxes: [sandbox('s1', { hostOnline: false }), sandbox('s2', { status: 'past_due' })],
        })

        expect(offer.state).toBe('no-live-hosts')
        expect(offer.targets).toEqual([])
        expect(offer.hasSandbox).toBe(true)
        expect(buildOffer({ repoName: REPO, hosts: [], sandboxes: [] })).toMatchObject({ state: 'no-live-hosts', hasSandbox: false })
    })

    it('is repo-missing when hosts are live and none offers the repository, naming each kind', () => {
        const offer = buildOffer({
            repoName: REPO,
            hosts: [host('own', { rcDirs: [dir('/home/me/other', 'me/other')] }), host('sbx')],
            sandboxes: [sandbox('sbx', { repos: [{ owner: 'me', name: 'other', state: 'ready' }] })],
        })

        expect(offer.state).toBe('repo-missing')
        expect(offer.sandboxesMissing).toEqual([{ id: 'sbx', name: 'sandbox-sbx' }])
        expect(offer.selfManagedMissing).toEqual([{ id: 'own', label: 'host-own' }])
    })

    it('does not list a sandbox\'s own host as a self-managed one', () => {
        const offer = buildOffer({ repoName: REPO, hosts: [host('sbx', { hostname: 'cloudchamber' })], sandboxes: [sandbox('sbx')] })

        expect(offer.selfManagedMissing).toEqual([])
        expect(offer.sandboxesMissing).toHaveLength(1)
    })

    it('says why a sandbox that has the repository cannot start a session yet', () => {
        const waiting = (state: string, rcOnline = true) => buildOffer({
            repoName: REPO,
            hosts: [host('sbx', { rcOnline })],
            sandboxes: [sandbox('sbx', { repos: [{ owner: 'vulnesis', name: 'CLI', state }] })],
        })

        expect(waiting('cloning').waiting).toEqual([{ id: 'sbx', name: 'sandbox-sbx', note: 'The repository is being cloned.' }])
        expect(waiting('pending').waiting[0].note).toContain('next launch')
        expect(waiting('failed').waiting[0].note).toContain('clone failed')
        expect(waiting('ready', false).waiting[0].note).toBe('Belai is not reporting on this sandbox yet.')
        expect(waiting('cloning').state).toBe('repo-missing')
        // A repository being removed is not one the sandbox has.
        expect(waiting('removing').waiting).toEqual([])
        expect(waiting('removing').sandboxesMissing).toHaveLength(1)
    })

    it('keeps a ready host ahead of a missing one', () => {
        const offer = buildOffer({ repoName: REPO, hosts: [host('a', { rcDirs: [dir('/x/cli', REPO)] }), host('b')], sandboxes: [] })

        expect(offer.state).toBe('ready')
        expect(offer.selfManagedMissing).toEqual([{ id: 'b', label: 'host-b' }])
    })
})

describe('links and commands', () => {
    const repo = repoRefOf('Vulnesis/cli')!

    it('links a sandbox\'s Repositories tab with the repository to fill in, and the New sandbox panel', () => {
        expect(sandboxRepoLink('sbx-1', repo)).toEqual({ path: '/resolve/belai-hosts', query: { tab: 'sandboxes', sandbox: 'sbx-1', view: 'repos', addRepo: 'Vulnesis/cli' } })
        expect(buySandboxLink()).toEqual({ path: '/resolve/belai-hosts', query: { tab: 'sandboxes', buy: '1' } })
    })

    it('gives the remote control commands, offering the repository when there is one', () => {
        expect(rcSteps(repo).map(s => s.command)).toEqual(['vulnesis auth login', 'belai rc --detach --dir ~/src/cli'])
        expect(rcSteps(null).map(s => s.command)).toEqual(['vulnesis auth login', 'belai rc --detach'])
    })

    it('gives the clone, trust and restart commands for a self-managed host', () => {
        expect(cloneSteps(repo).map(s => s.command)).toEqual([
            'git clone https://github.com/Vulnesis/cli.git ~/src/cli',
            'belai -trust-dir ~/src/cli',
            'belai rc --stop && belai rc --detach --dir ~/src/cli',
        ])
    })
})

describe('triagePrompt', () => {
    const finding = { uuid: 'f-1', findingId: 'CVE-2024-0001', title: 'Prototype pollution', category: 'SCA', repoName: 'Vulnesis/cli', branchName: 'main', packageName: 'lodash', packageVersion: '4.17.20', packageEcosystem: 'npm', fixVersion: '4.17.21' }

    it('names the finding, where it is and the link back, and asks for a decision and a proposal, never a change', () => {
        const text = triagePrompt(finding, 'https://www.vulnes.is')

        expect(text).toContain('Triage the finding CVE-2024-0001 in Vulnesis/cli (branch main).')
        expect(text).toContain('Package: lodash@4.17.20 (npm)')
        expect(text).toContain('Fixed in: 4.17.21')
        expect(text).toContain('Finding: https://www.vulnes.is/resolve/scanner-results/finding/f-1')
        expect(text).toContain('Make no changes until I agree.')
        expect(text).not.toContain('—')
    })

    it('leaves out what the finding does not have', () => {
        const text = triagePrompt({ uuid: 'f-2', findingId: '', title: '', category: '', repoName: 'a/b' }, 'https://x')

        expect(text).toContain('Triage the finding f-2 in a/b.')
        expect(text).toContain('Kind: unknown')
        expect(text).not.toContain('Package:')
        expect(text).not.toContain('Title:')
        expect(text).not.toContain('Fixed in:')
    })

    it('starts in Plan mode, which cannot write', () => {
        expect(PROMPT_MODE).toBe('plan')
    })
})
