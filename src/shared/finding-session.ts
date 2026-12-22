// "Triage in a session" on a finding page (.repo/finding-session.md): where a Belai session on this finding's repository
// can run, and what to offer when it cannot.
//
// A finding that names a repository gets a tab. What the tab says depends on the hosts the account has:
//
//   ready            a live host holds the repository: start a session there, prompt already written
//   no-live-hosts    nothing is live: how to run `belai rc`, and a Keleustes Sandbox to buy so Strix agents can take the task
//   repo-missing     hosts are live but none holds the repository: add it to a Keleustes Sandbox (a link that fills it in),
//                    or clone it on a self-managed host and trust the directory
//
// These are the rules and the words. The reads are `useFindingSession`'s; nothing here talks to the network.
import type { BelaiDispatchMode } from '@/composables/useBelaiSessions'

/** A repository as owner and name, with the forms the offers need. */
export interface RepoRef {
    owner: string
    name: string

    /** Lowercase `owner/name`: what two spellings of one repository have in common. */
    key: string
    cloneUrl: string

    /** The folder a clone is made in, `~/src/<name>`. */
    dir: string
}

/**
 * A repository from the way a scan or a host names it: `owner/name`, `github.com/owner/name`, an https or ssh URL, with or
 * without `.git`. null when there are fewer than two path segments, so a bare name offers nothing.
 */
export const repoRefOf = (raw: string | undefined | null): RepoRef | null => {
    let value = (raw ?? '').trim()

    if (!value) return null

    value = value
        .replace(/^[a-z+]+:\/\//i, '')
        .replace(/^[^@/]+@/, '')
        .replace(/^([^/:]+):(?!\/)/, '$1/')
        .replace(/[?#].*$/, '')
        .replace(/\/+$/, '')
        .replace(/\.git$/i, '')

    const parts = value.split('/').filter(Boolean)

    // A leading host (github.com, gitlab.example.com) is not part of the name, but it is where the clone comes from.
    const host = parts.length > 2 && parts[0].includes('.') ? (parts.shift() as string) : 'github.com'

    if (parts.length < 2) return null

    const name = parts[parts.length - 1]
    const owner = parts.slice(0, -1).join('/')

    return {
        owner,
        name,
        key: `${owner}/${name}`.toLowerCase(),
        cloneUrl: `https://${host}/${owner}/${name}.git`,
        dir: `~/src/${name}`,
    }
}

// ─── The offer ───────────────────────────────────────────────────────────────

/** The parts of a `belai rc` host the offer reads. */
export interface OfferHostInput {
    id: string
    hostname: string
    rcOnline: boolean
    rcDirs: { path: string; name: string; remote?: string }[]
}

/** The parts of a Keleustes Sandbox the offer reads. A sandbox's host id is the sandbox's own id. */
export interface OfferSandboxInput {
    id: string
    name: string
    status: string
    hostOnline: boolean
    repos: { owner: string; name: string; state: string }[]
}

export interface OfferTarget {
    hostId: string
    label: string
    kind: 'sandbox' | 'self-managed'

    /** The directory on the host the session starts in. */
    dir: string
}

export interface OfferSandbox {
    id: string
    name: string
}

/** A sandbox that has the repository attached but is not offering it yet: why. */
export interface OfferWaiting extends OfferSandbox {
    note: string
}

export type OfferState = 'none' | 'ready' | 'no-live-hosts' | 'repo-missing'

export interface SessionOffer {
    state: OfferState
    repo: RepoRef | null

    /** Live hosts that offer the repository, sandboxes first. */
    targets: OfferTarget[]

    /** Live sandboxes that do not have the repository attached. */
    sandboxesMissing: OfferSandbox[]

    /** Live sandboxes that have it attached but do not offer it yet. */
    waiting: OfferWaiting[]

    /** Live self-managed hosts that do not offer it. */
    selfManagedMissing: { id: string; label: string }[]

    /** The account has a Keleustes Sandbox at all, live or not. */
    hasSandbox: boolean
}

const REPO_WAIT_NOTE: Record<string, string> = {
    pending: 'The repository is attached and waits for the next launch.',
    cloning: 'The repository is being cloned.',
    failed: 'The clone failed. Open the sandbox to see why.',
    removing: 'The repository is being removed.',
}

const sandboxLive = (s: OfferSandboxInput): boolean => s.status === 'active' && s.hostOnline

/**
 * What to offer for one finding's repository, from the hosts and sandboxes the account has. A sandbox is live when it is
 * paid up and its host beats; a self-managed host is live when `belai rc` takes requests there. A host holds the repository
 * when one of the directories it offers is a checkout of it (the directory's `remote`), which is also how a sandbox's
 * clone is found: the sandbox's own list says the repository is attached, the directory says it can take a session.
 */
export const buildOffer = (input: { repoName: string | undefined; hosts: readonly OfferHostInput[]; sandboxes: readonly OfferSandboxInput[] }): SessionOffer => {
    const repo = repoRefOf(input.repoName)
    const empty: SessionOffer = { state: 'none', repo, targets: [], sandboxesMissing: [], waiting: [], selfManagedMissing: [], hasSandbox: input.sandboxes.length > 0 }

    if (!repo) return empty

    const dirFor = (host: OfferHostInput | undefined): string => host?.rcDirs.find(d => repoRefOf(d.remote)?.key === repo.key)?.path ?? ''
    const sandboxIds = new Set(input.sandboxes.map(s => s.id))
    const out: SessionOffer = { ...empty }

    for (const sandbox of input.sandboxes) {
        if (!sandboxLive(sandbox)) continue

        const host = input.hosts.find(h => h.id === sandbox.id)
        const attached = sandbox.repos.find(r => `${r.owner}/${r.name}`.toLowerCase() === repo.key && r.state !== 'removing')
        const dir = host?.rcOnline ? dirFor(host) : ''

        if (dir) out.targets.push({ hostId: sandbox.id, label: sandbox.name, kind: 'sandbox', dir })
        else if (attached) out.waiting.push({ id: sandbox.id, name: sandbox.name, note: host?.rcOnline ? (REPO_WAIT_NOTE[attached.state] ?? 'The repository is not offered yet.') : 'Belai is not reporting on this sandbox yet.' })
        else out.sandboxesMissing.push({ id: sandbox.id, name: sandbox.name })
    }

    for (const host of input.hosts) {
        if (sandboxIds.has(host.id) || !host.rcOnline) continue

        const dir = dirFor(host)

        if (dir) out.targets.push({ hostId: host.id, label: host.hostname, kind: 'self-managed', dir })
        else out.selfManagedMissing.push({ id: host.id, label: host.hostname })
    }

    const live = out.targets.length + out.sandboxesMissing.length + out.waiting.length + out.selfManagedMissing.length

    out.state = out.targets.length ? 'ready' : live ? 'repo-missing' : 'no-live-hosts'

    return out
}

// ─── Links ───────────────────────────────────────────────────────────────────

export interface OfferLink {
    path: string
    query: Record<string, string>
}

/** The sandbox's Repositories tab with the repository filled in and checked; Add is still the reader's press. */
export const sandboxRepoLink = (sandboxId: string, repo: RepoRef): OfferLink => ({
    path: '/resolve/belai-hosts',
    query: { tab: 'sandboxes', sandbox: sandboxId, view: 'repos', addRepo: `${repo.owner}/${repo.name}` },
})

/** The New sandbox panel. The repository is attached on the new sandbox's Repositories tab once it has launched. */
export const buySandboxLink = (): OfferLink => ({ path: '/resolve/belai-hosts', query: { tab: 'sandboxes', buy: '1' } })

// ─── Instructions ────────────────────────────────────────────────────────────

/** Run these in a terminal on the machine, in order, to take a session request from the website. */
export const rcSteps = (repo: RepoRef | null): { title: string; command: string }[] => [
    { title: 'Log in to Vulnesis in a browser', command: 'vulnesis auth login' },
    { title: 'Start remote control, offering the repository', command: `belai rc --detach${repo ? ` --dir ${repo.dir}` : ''}` },
]

/** Clone the repository and trust its directory on a self-managed host. `rc --dir` also trusts it, so one of the two is enough. */
export const cloneSteps = (repo: RepoRef): { title: string; command: string }[] => [
    { title: 'Clone the repository', command: `git clone ${repo.cloneUrl} ${repo.dir}` },
    { title: 'Trust the directory', command: `belai -trust-dir ${repo.dir}` },
    { title: 'Restart remote control so it offers the directory', command: `belai rc --stop && belai rc --detach --dir ${repo.dir}` },
]

// ─── The prompt ──────────────────────────────────────────────────────────────

/** What a prompt says about the finding. */
export interface PromptFinding {
    uuid: string
    findingId: string
    title: string
    category: string
    repoName: string
    branchName?: string
    packageName?: string
    packageVersion?: string
    packageEcosystem?: string
    fixVersion?: string
}

/** Triage reads and proposes; it changes nothing until asked. A session starts in Plan mode, which cannot write. */
export const PROMPT_MODE: BelaiDispatchMode = 'plan'

/**
 * The request a triage session opens with. It names the finding, where it came from and the link back to it, and asks for
 * a decision and a proposal, never a change: the reader can switch the mode and send something else before starting.
 */
export const triagePrompt = (f: PromptFinding, origin: string): string => {
    const lines = [`Triage the finding ${f.findingId || f.uuid} in ${f.repoName}${f.branchName ? ` (branch ${f.branchName})` : ''}.`]

    if (f.title) lines.push(`Title: ${f.title}`)
    lines.push(`Kind: ${f.category || 'unknown'}`)

    if (f.packageName) {
        lines.push(`Package: ${f.packageName}${f.packageVersion ? `@${f.packageVersion}` : ''}${f.packageEcosystem ? ` (${f.packageEcosystem})` : ''}`)
    }
    if (f.fixVersion) lines.push(`Fixed in: ${f.fixVersion}`)

    lines.push(`Finding: ${origin}/resolve/scanner-results/finding/${f.uuid}`)
    lines.push('')
    lines.push('Find where this code is used in the repository and say whether the vulnerable path is reachable.')
    lines.push('Then recommend a VEX status with its justification, and the smallest change that fixes it.')
    lines.push('Make no changes until I agree.')

    return lines.join('\n')
}
