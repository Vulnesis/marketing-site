// The lockfile panel's rules (.repo/safe-harbour.md, "Lockfiles"). One row per
// manifest a lock runner can lock, shaped by what the source has:
//
//   regenerate  a repository manifest whose lockfile is in the repository: it is
//               regenerated with the picks, and can be left out of the pull request
//               when its job fails
//   uploaded    an uploaded manifest whose lockfile was uploaded too: that file is
//               kept read only, and the regenerated one sits beside it
//   choose      no lockfile yet: pick the package manager and ask for one
//   fixed       no lockfile yet, and only one tool can write it (go.sum, Cargo.lock)
//
// A repository with no lockfile never shows a regenerate row, so there is never a
// lockfile option that cannot be used. Lockfiles are written by the server and
// shown read only; nothing here edits one. Pure, no Vue import.
import type { JobResult, LockInference, ResolvedFile } from './port'

export interface LockManager {
    id: string
    label: string

    /** The file it writes, beside the manifest. */
    lockfile: string
}

export const LOCK_MANAGERS: Readonly<Record<string, LockManager>> = {
    'npm': { id: 'npm', label: 'npm', lockfile: 'package-lock.json' },
    'pnpm': { id: 'pnpm', label: 'pnpm', lockfile: 'pnpm-lock.yaml' },
    'yarn': { id: 'yarn', label: 'Yarn', lockfile: 'yarn.lock' },
    'bun': { id: 'bun', label: 'Bun', lockfile: 'bun.lock' },
    'uv': { id: 'uv', label: 'uv', lockfile: 'uv.lock' },
    'poetry': { id: 'poetry', label: 'Poetry', lockfile: 'poetry.lock' },
    'pip-tools': { id: 'pip-tools', label: 'pip-tools', lockfile: 'requirements.txt' },
    'go': { id: 'go', label: 'Go', lockfile: 'go.sum' },
    'cargo': { id: 'cargo', label: 'Cargo', lockfile: 'Cargo.lock' },
    'composer': { id: 'composer', label: 'Composer', lockfile: 'composer.lock' },
    'bundler': { id: 'bundler', label: 'Bundler', lockfile: 'Gemfile.lock' },
}

export const managerLabel = (id: string): string => LOCK_MANAGERS[id]?.label ?? id

const dirOf = (p: string): string => (p.includes('/') ? p.slice(0, p.lastIndexOf('/')) : '')
const join = (dir: string, name: string): string => (dir ? `${dir}/${name}` : name)
const base = (p: string): string => p.slice(p.lastIndexOf('/') + 1)

/** The lockfile a manager writes for a manifest. pip-tools writes the .txt of its .in. */
export const lockPathFor = (manifest: string, manager: string): string => {
    const b = base(manifest)
    if (manager === 'pip-tools' && b.toLowerCase().endsWith('.in')) return join(dirOf(manifest), `${b.slice(0, -3)}.txt`)

    return join(dirOf(manifest), LOCK_MANAGERS[manager]?.lockfile ?? 'lockfile')
}

/** Why a manager was suggested, in words. */
export const inferenceReason = (li: LockInference): string => {
    const name = base(li.manifest)

    switch (li.from) {
    case 'packageManager':
        return `From "packageManager" in ${name}.`
    case 'tool-table':
        return `From the [tool.${li.manager}] table in ${name}.`
    case 'lockfile':
        return 'From the lockfile beside it.'
    default:
        return li.options.length > 1 ? `Nothing in ${name} names one, so ${managerLabel(li.manager)} is the default.` : ''
    }
}

export interface LockChoice {
    manager?: string
    generate?: boolean
}

export type LockRowKind = 'regenerate' | 'uploaded' | 'choose' | 'fixed'
export type LockRowStatus = 'idle' | 'generating' | 'ready' | 'unchanged' | 'failed'

export interface LockRow {
    manifest: string
    kind: LockRowKind
    manager: string
    options: { value: string, label: string }[]
    reason: string

    /** The lockfiles the row is about: the ones the source has, or the one that would be written. */
    paths: string[]
    generate: boolean
    status: LockRowStatus

    /** Every message of a failed job, untrusted text that keeps its line breaks. */
    errors: string[]

    /** Goes into the pull request: generated, and not left out. */
    included: boolean
}

export interface LockPanelInput {
    mode: 'repo' | 'upload'
    files: readonly ResolvedFile[]
    inference: readonly LockInference[]
    choices: Readonly<Record<string, LockChoice>>
    excluded: Readonly<Record<string, boolean>>
    job: JobResult | null
    generating: boolean
}

export const lockRows = (input: LockPanelInput): LockRow[] => input.inference.filter(li => li.options.length > 0).map(li => {
    const dir = dirOf(li.manifest)
    const choice = input.choices[li.manifest] ?? {}
    const manager = choice.manager && li.options.includes(choice.manager) ? choice.manager : li.manager
    const existing = input.files.filter(f => f.kind === 'lock' && dirOf(f.path) === dir).map(f => f.path)

    const kind: LockRowKind = li.hasLock
        ? (input.mode === 'upload' ? 'uploaded' : 'regenerate')
        : (li.options.length > 1 ? 'choose' : 'fixed')

    const generate = li.hasLock || !!choice.generate
    const paths = li.hasLock && existing.length ? existing : [lockPathFor(li.manifest, manager)]
    const written = new Set((input.job?.files ?? []).map(f => f.path))

    let status: LockRowStatus = 'idle'
    let errors: string[] = []

    if (generate) {
        if (input.generating) status = 'generating'
        else if (input.job?.status === 'failed') {
            status = 'failed'
            errors = input.job.errors.map(e => e.message).filter(m => m.trim() !== '')
            if (!errors.length) errors = ['The lockfile could not be generated.']
        }
        else if (paths.some(p => written.has(p))) status = 'ready'
        else if (input.job?.status === 'ready') status = 'unchanged'
    }

    return {
        manifest: li.manifest,
        kind,
        manager,
        options: li.options.map(o => ({ value: o, label: managerLabel(o) })),
        reason: inferenceReason(li),
        paths,
        generate,
        status,
        errors,
        included: status === 'ready' && !paths.every(p => input.excluded[p]),
    }
})

/** The plan request's lockfile choices: a manager and a lockfile asked for where the source has none. */
export const lockfilesRequest = (rows: readonly LockRow[]): { manifest: string, manager: string, generate: boolean }[] =>
    rows.filter(r => (r.kind === 'choose' || r.kind === 'fixed') && r.generate).map(r => ({ manifest: r.manifest, manager: r.manager, generate: true }))

/** Generated lockfiles the person left out of the pull request. */
export const withoutLocks = (rows: readonly LockRow[], excluded: Readonly<Record<string, boolean>>): string[] =>
    rows.flatMap(r => r.paths.filter(p => excluded[p]))

/** True when the rows ask the server for work even with no version change. */
export const wantsLockfiles = (rows: readonly LockRow[]): boolean => lockfilesRequest(rows).length > 0
