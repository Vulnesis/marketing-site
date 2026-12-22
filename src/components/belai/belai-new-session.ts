// The rules of the New session dialog's directory, branch and workspace fields,
// kept out of the component so they are tested on their own.
//
// A directory is labelled by its forge repository (owner/repo) when the host
// reports one, so two clones named `api` from different organisations can be
// told apart; the path is the subtitle. With a host's `worktree` feature a
// session can start on another branch: in the shared clone when the branch is
// the one it has checked out, otherwise in a linked worktree whose path (under
// the host's worktrees root) is the workspace. The host checks both again; the
// shapes here are the wire contract's.
import type { BelaiHost, BelaiRcDir } from '@/composables/useBelaiSessions'

/** A branch name the host takes: the branch alphabet, at most 200 characters, no `..`. */
export const BRANCH_PATTERN = /^[A-Za-z0-9._/-]{1,200}$/

/** A path under the host's worktrees root: one to four segments of `[A-Za-z0-9._-]`. */
export const WORKSPACE_PATTERN = /^[A-Za-z0-9._-]+(\/[A-Za-z0-9._-]+){0,3}$/

export const WORKSPACE_MAX = 200

/** What a host's rc takes beyond a plain start, as it advertises it. Absent from an older host. */
export type RcFeature = 'worktree' | 'checkout' | 'actions' | 'signal' | 'shell_stop' | 'resume' | 'fork' | 'title' | 'adhoc' | 'attachments' | 'harness' | 'screen' | 'teleport_in'

export const hostTakes = (host: Pick<BelaiHost, 'rcFeatures'> | null | undefined, feature: RcFeature): boolean =>
    (host?.rcFeatures ?? []).includes(feature)

/** owner/repo from a directory's forge remote, or null when it has none. */
export const dirRepo = (d: Pick<BelaiRcDir, 'remote'>): { owner: string; name: string } | null => {
    const m = (d.remote ?? '').trim().match(/^([A-Za-z0-9_.-]+)\/([A-Za-z0-9_.-]+)$/)

    return m ? { owner: m[1]!, name: m[2]! } : null
}

/** The directory's label: owner/repo when the host reports a remote, else its name, else its path. */
export const dirTitle = (d: Pick<BelaiRcDir, 'remote' | 'name' | 'path'>): string => {
    const r = dirRepo(d)

    return r ? `${r.owner}/${r.name}` : d.name || d.path
}

export const dirSubtitle = (d: Pick<BelaiRcDir, 'path' | 'source'>): string =>
    d.source === 'arg' ? `${d.path} · passed with --dir` : d.path

export interface DirItem {
    title: string
    value: string
    subtitle: string
}

export const dirItem = (d: BelaiRcDir): DirItem => ({ title: dirTitle(d), value: d.path, subtitle: dirSubtitle(d) })

/** The branch the directory has checked out, else its default branch; '' when the host reports neither. */
export const dirBranch = (d: Pick<BelaiRcDir, 'branch' | 'defaultBranch'> | null | undefined): string => d?.branch || d?.defaultBranch || ''

/** The branch an advanced start offers first: the repository's default branch (GitHub's), else the one checked out. */
export const defaultBranchFor = (d: Pick<BelaiRcDir, 'branch' | 'defaultBranch'> | null | undefined): string => d?.defaultBranch || d?.branch || ''

/** Branches known without asking the forge: the checked out one, the default and each worktree's. */
export const branchSeeds = (d: BelaiRcDir | null | undefined): string[] => {
    if (!d) return []
    const all = [d.branch, d.defaultBranch, ...(d.worktrees ?? []).map(w => w.branch)].map(b => (b ?? '').trim()).filter(Boolean)

    return [...new Set(all)]
}

/** A branch as one path segment: `feat/login` → `feat-login`. */
export const branchSlug = (branch: string): string => branch.trim().replace(/\//g, '-')

/** A name as a workspace segment: anything outside the segment alphabet becomes `-`. */
const segment = (s: string): string => s.replace(/[^A-Za-z0-9._-]+/g, '-').replace(/^-+|-+$/g, '') || 'repo'

/**
 * The workspace a start on `branch` defaults to: blank when the branch is the
 * one the shared clone has checked out (the session runs there), otherwise
 * `<owner>/<repo>/<branch>` with `/` in the branch as `-`, or `<name>/<branch>`
 * for a directory with no remote. An existing worktree on that branch is reused.
 */
export const defaultWorkspace = (d: BelaiRcDir | null | undefined, branch: string): string => {
    const b = branch.trim()
    if (!d || !b || b === (d.branch ?? '')) return ''
    const existing = (d.worktrees ?? []).find(w => w.branch === b && w.workspace)
    if (existing?.workspace) return existing.workspace
    const r = dirRepo(d)
    const base = r ? `${segment(r.owner)}/${segment(r.name)}` : segment(d.name || d.path.split('/').filter(Boolean).pop() || '')

    return `${base}/${branchSlug(b)}`
}

/** The existing worktrees' workspaces, offered as suggestions. */
export const workspaceSuggestions = (d: BelaiRcDir | null | undefined): string[] =>
    [...new Set((d?.worktrees ?? []).map(w => (w.workspace ?? '').trim()).filter(Boolean))]

/** Why a branch name will not do, or '' when it will. Blank is allowed: the session runs on what is checked out. */
export const branchError = (branch: string): string => {
    const b = branch.trim()
    if (!b) return ''
    if (!BRANCH_PATTERN.test(b)) return 'Letters, digits, ".", "_", "-" and "/" only, at most 200 characters'
    if (b.includes('..')) return 'A branch name cannot contain ".."'

    return ''
}

/** Why a workspace path will not do for that branch, or '' when it will. */
export const workspaceError = (d: BelaiRcDir | null | undefined, branch: string, workspace: string): string => {
    const b = branch.trim()
    const w = workspace.trim()
    const shared = !b || b === (d?.branch ?? '')
    if (!w) return shared ? '' : 'Another branch needs its own workspace path'
    if (shared) return `${b || 'This branch'} is checked out in the shared clone. Leave the workspace blank to run there.`
    if (w.length > WORKSPACE_MAX) return `At most ${WORKSPACE_MAX} characters`
    if (!WORKSPACE_PATTERN.test(w)) return 'One to four parts like owner/repo/branch, each of letters, digits, ".", "_" and "-"'
    if (w.split('/').some(s => s === '.' || s === '..')) return 'No "." or ".." parts'
    const trees = d?.worktrees ?? []
    const taken = trees.find(t => t.workspace === w && t.branch && t.branch !== b)
    if (taken) return `${w} is already a worktree on ${taken.branch}`
    const elsewhere = trees.find(t => t.branch === b && t.workspace && t.workspace !== w)
    if (elsewhere) return `${b} is checked out in ${elsewhere.workspace}. Use that workspace.`

    return ''
}

/**
 * The branch and workspace a start request carries: nothing when it would run
 * in the directory as it is checked out, so an older host never sees them.
 */
export const startPlacement = (d: BelaiRcDir | null | undefined, branch: string, workspace: string): { branch?: string; workspace?: string } => {
    const b = branch.trim()
    const w = workspace.trim()
    if (!b || (b === (d?.branch ?? '') && !w)) return {}

    return { branch: b, ...(w ? { workspace: w } : {}) }
}

// ── Title, resume and fork ───────────────────────────────────────────────
// A host that lists `title` names the session it starts; one that lists
// `resume` continues a session it holds for the same directory, and with
// `fork` continues it from one entry and leaves the original as it was.

/** A session title the host keeps (Belai harness.ThreadNameShape): any other is refused, not trimmed. */
export const TITLE_PATTERN = /^[A-Za-z0-9][A-Za-z0-9 ._:-]{0,63}$/

/** Why a title will not do, or '' when it will. Blank is allowed: the host names the session. */
export const titleError = (title: string): string => {
    const t = title.trim()
    if (!t || TITLE_PATTERN.test(t)) return ''
    if (t.length > 64) return 'At most 64 characters'

    return 'Letters, digits, spaces and ". _ : -" only, starting with a letter or digit'
}

/** The session a start continues, and the entry it forks from when it forks. */
export interface StartResume {
    sessionId: string
    forkEntry?: string
}

/**
 * Why this host cannot continue a session that ran in `cwd`, or '' when it can.
 * The host resumes only in a directory it offers, so a session that ran in a
 * worktree or a directory no longer offered is continued on the host itself.
 */
export const resumeBlock = (host: Pick<BelaiHost, 'rcFeatures' | 'rcOnline' | 'rcDirs' | 'hostname'> | null | undefined, cwd: string, fork = false): string => {
    if (!host) return 'The host of this session is not known.'
    if (!host.rcOnline) return `${host.hostname} is not running belai rc.`
    if (!hostTakes(host, 'resume') || (fork && !hostTakes(host, 'fork'))) return `Belai on ${host.hostname} is too old to ${fork ? 'fork' : 'resume'} a session from here.`
    if (!(host.rcDirs ?? []).some(d => d.path === cwd)) return `${host.hostname} does not offer ${cwd}, so this session can only be continued on the host.`

    return ''
}

/** The title, resume and fork fields a start request carries; a field the host does not take is left out. */
export const startExtras = (host: Pick<BelaiHost, 'rcFeatures'> | null | undefined, title: string, resume?: StartResume | null): { title?: string; resumeSession?: string; forkEntry?: string } => ({
    ...(title.trim() && hostTakes(host, 'title') ? { title: title.trim() } : {}),
    ...(resume?.sessionId && hostTakes(host, 'resume') ? { resumeSession: resume.sessionId } : {}),
    ...(resume?.sessionId && resume.forkEntry && hostTakes(host, 'resume') && hostTakes(host, 'fork') ? { forkEntry: resume.forkEntry } : {}),
})

// ── Third-party agents ───────────────────────────────────────────────────
// A host that lists `harness` advertises the other agents it can start
// (Claude Code, Codex, ...). A start that names one runs that agent's own
// terminal program in place of a Belai session: it takes the agent's own
// mode and a model id, and none of Belai's mode, profile, provider, effort,
// branch, extra directories or attachments. No key travels from here: the
// agent uses its own login on the host, or the host hands it the provider
// key it already holds.

/** One agent a host offers, as it advertises it. */
export interface RcHarness {
    id: string
    name: string
    version?: string

    /** How sure Belai's launch profile is: H, M or L. */
    conf?: string
    modes?: string[]
    resume?: boolean
    loggedIn?: boolean

    /** Names of the environment variables a key may be handed over in. */
    keys?: string[]

    /** The key names the session takes as commands (enter, esc, up, ...). */
    allowKeys?: string[]
    transcript?: string
}

export type HarnessKeys = 'own_login' | 'handoff'

/** The agents a start on this host may name: none from a host without the feature. */
export const hostHarnesses = (host: Pick<BelaiHost, 'rcFeatures' | 'rcHarnesses'> | null | undefined): RcHarness[] =>
    (hostTakes(host, 'harness') ? host?.rcHarnesses ?? [] : [])

/** A model id an agent takes (Belai harness.ModelShape), so it can never read as a flag. */
export const HARNESS_MODEL_PATTERN = /^[A-Za-z0-9][A-Za-z0-9._:/@-]{0,127}$/

/** Why a model id will not do for an agent, or '' when it will. Blank leaves the model to the agent. */
export const harnessModelError = (model: string): string => {
    const m = model.trim()

    return !m || HARNESS_MODEL_PATTERN.test(m) ? '' : 'A model id: letters, digits and ". _ : / @ -", starting with a letter or digit'
}

/** The agent's own modes, without the default one (offered as "Default"). */
export const harnessModes = (h: Pick<RcHarness, 'modes'> | null | undefined): string[] =>
    (h?.modes ?? []).filter(m => m && m !== 'default')

export interface HarnessKeyChoice {
    value: HarnessKeys
    title: string
    subtitle: string
    disabled: boolean
}

/** How the agent gets a key: its own login on the host, or the host's key for its provider. */
export const harnessKeyChoices = (h: Pick<RcHarness, 'keys' | 'loggedIn' | 'name'> | null | undefined): HarnessKeyChoice[] => {
    const envs = h?.keys ?? []

    return [
        {
            value: 'handoff',
            title: 'The host\'s key',
            subtitle: envs.length ? `Handed to this session only, as ${envs.join(' or ')}` : `${h?.name ?? 'This agent'} takes no key from the host`,
            disabled: !envs.length,
        },
        {
            value: 'own_login',
            title: 'Its own login',
            subtitle: h?.loggedIn ? 'Signed in on the host' : 'No login was found on the host',
            disabled: false,
        },
    ]
}

/** The key mode a start offers first: the agent's own login when it has one, else the host's key when it takes one. */
export const defaultHarnessKeys = (h: Pick<RcHarness, 'keys' | 'loggedIn'> | null | undefined): HarnessKeys =>
    (!h?.loggedIn && (h?.keys ?? []).length ? 'handoff' : 'own_login')

/** The agent fields a start request carries; nothing when no agent is chosen. */
export const harnessStart = (
    h: Pick<RcHarness, 'id' | 'modes' | 'keys'> | null | undefined,
    pick: { mode?: string; keys?: HarnessKeys; model?: string },
): { harness?: string; harnessMode?: string; harnessKeys?: HarnessKeys; model?: string } => {
    if (!h) return {}
    const mode = (pick.mode ?? '').trim()
    const model = (pick.model ?? '').trim()
    const keys = pick.keys === 'handoff' && (h.keys ?? []).length ? 'handoff' : 'own_login'

    return {
        harness: h.id,
        ...(mode && harnessModes(h).includes(mode) ? { harnessMode: mode } : {}),
        harnessKeys: keys,
        ...(model && !harnessModelError(model) ? { model } : {}),
    }
}

/**
 * The agent a session runs, from what its host advertises: a harness session
 * reports the agent's id as its provider. Null for a Belai session and for a
 * host that no longer offers that agent.
 */
export const sessionHarness = (session: { provider?: string } | null | undefined, host: Pick<BelaiHost, 'rcHarnesses'> | null | undefined): RcHarness | null =>
    (session?.provider ? (host?.rcHarnesses ?? []).find(h => h.id === session.provider) ?? null : null)
