// The files an agent carries (belai docs/knowledge.md "A profile's own files").
//
// A profile lists files in knowledge.paths (documents the agent may search) and
// workspace.sync (files a crew shares), but only paths: the files themselves used
// to stay on one host. They now travel with the profile in the library. This
// module is the page's half of that: reading a file a person attaches, checking
// it against the same limits the library and the host enforce, and keeping the
// list of files and the profile's two path lists in step.
//
// What is checked here is the same floor as the host's, so a file that would be
// refused later is refused as it is attached: text only (UTF-8, no NUL byte), at
// most 256 KiB a file, 32 files and 2 MiB in all, a path that cannot climb out of
// where it is kept, and nothing that holds a private key or a known token. The
// library and the host check again.
import type { AgentDraftProfile, AgentFileDraft, BuilderCheck, WorkspaceSyncEntry } from './useBelaiAgentBuilder'

export const FILE_MAX_BYTES = 256 << 10
export const FILES_MAX = 32
export const FILES_TOTAL_MAX = 2 << 20
export const FILE_PATH_MAX = 1024
export const KNOWLEDGE_PATHS_MAX = 32
export const SYNC_MAX = 8

// The shapes of a credential that has no business in a document an agent
// searches or in a library copy; the host leaves such a file out of a backup too.
const SECRET_PATTERNS: RegExp[] = [
    /-----BEGIN [A-Z0-9 ]*PRIVATE KEY( BLOCK)?-----/,
    /\bAKIA[0-9A-Z]{16}\b/,
    /\bASIA[0-9A-Z]{16}\b/,
    /\bgh[pousr]_[A-Za-z0-9]{36,}\b/,
    /\bgithub_pat_[A-Za-z0-9_]{50,}\b/,
    /\bxox[abprs]-[A-Za-z0-9-]{10,}\b/,
    /\bsk-[A-Za-z0-9]{32,}\b/,
    /\bglpat-[A-Za-z0-9_-]{20,}\b/,
]

/** Whether text holds a private key block or a known token. */
export const holdsSecret = (text: string): boolean => SECRET_PATTERNS.some(re => re.test(text))

/** The number of bytes text takes as UTF-8. */
export const byteLength = (text: string): number => new TextEncoder().encode(text).length

/** The hex SHA-256 of text, as the library names a file. */
export const sha256Hex = async (text: string): Promise<string> => {
    const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text))

    return [...new Uint8Array(digest)].map(b => b.toString(16).padStart(2, '0')).join('')
}

const CONTROL = /[\p{Cc}\p{Cf}]/u

/**
 * Whether a path is one a profile may list for a file: one line of printable text,
 * no `..` segment, naming a file or a directory rather than a root, at most 1024 bytes.
 */
export const validListedPath = (p: string): boolean => {
    if (!p || p !== p.trim() || new TextEncoder().encode(p).length > FILE_PATH_MAX || CONTROL.test(p)) return false
    if (p.split('/').includes('..')) return false

    const rest = p.startsWith('~/') ? p.slice(2) : p.replace(/^\/+/, '')

    return rest.replace(/\/+$/, '').replace(/\/\.\//g, '/') !== '' && rest !== '.'
}

/** A path as the library compares it: duplicate slashes and `./` folded, no trailing slash. */
export const cleanListedPath = (p: string): string => {
    const lead = p.startsWith('~/') ? '~/' : p.startsWith('/') ? '/' : ''
    const rest = (lead === '~/' ? p.slice(2) : p).split('/').filter(s => s !== '' && s !== '.').join('/')

    return lead + rest
}

/** The sync paths a worker may not be given (belai agentprofile.ProtectedRead): Git's files and Belai's own state. */
const syncProtected = (p: string): boolean => {
    const c = p.replace(/\/+$/, '')

    return c === '.git' || c.startsWith('.git/') || c === '.vulnetix/belai' || c.startsWith('.vulnetix/belai/') ||
        c === '.vulnetix/settings.json' || c === '.vulnetix/credentials.json'
}

/** A workspace.sync path: repository-relative, letters, digits and `. _ - /` only. */
export const validSyncPath = (p: string): boolean =>
    /^[A-Za-z0-9._\-/]{1,256}$/.test(p) && !p.startsWith('/') && !p.split('/').includes('..') && !syncProtected(p)

/** The total size of the files that hold content or were uploaded. */
export const filesTotal = (files: AgentFileDraft[]): number => files.reduce((n, f) => n + f.sizeBytes, 0)

/** What a version lists for these files, in path order: the manifest the library saves. */
export const fileManifest = (files: AgentFileDraft[]): { path: string; sha256: string }[] =>
    [...files].sort((a, b) => (a.path < b.path ? -1 : a.path > b.path ? 1 : 0)).map(f => ({ path: f.path, sha256: f.sha256 }))

/** Whether `path` is the listed path or lies under it (a listed directory). */
export const underListed = (path: string, listed: string): boolean => {
    const l = cleanListedPath(listed)
    const p = cleanListedPath(path)

    return p === l || p.startsWith(`${l}/`)
}

/** Whether any listed path of the profile covers the file. */
export const isListed = (p: AgentDraftProfile, path: string): boolean =>
    p.knowledge_paths.some(l => underListed(path, l)) || p.workspace.sync.some(s => underListed(path, s.path))

/** The checks on a profile's files and the two path lists they hang off. */
export const attachmentChecks = (p: AgentDraftProfile): BuilderCheck[] => {
    const out: BuilderCheck[] = []
    const err = (text: string): void => { out.push({ ok: false, level: 'error', section: 'attachments', text }) }
    const warn = (text: string): void => { out.push({ ok: false, level: 'warn', section: 'attachments', text }) }

    if (p.knowledge_paths.length > KNOWLEDGE_PATHS_MAX) err(`An agent lists at most ${KNOWLEDGE_PATHS_MAX} searchable paths`)

    const seenK = new Set<string>()

    for (const k of p.knowledge_paths) {
        if (!validListedPath(k)) err(`"${k}" is not a path an agent can list (one line, no ".." segment, at most ${FILE_PATH_MAX} bytes)`)
        else if (seenK.has(cleanListedPath(k))) err(`"${k}" is listed twice`)
        seenK.add(cleanListedPath(k))
    }
    if (p.workspace.sync.length > SYNC_MAX) err(`A worker shares at most ${SYNC_MAX} paths with its crew`)
    if (p.workspace.sync.length && p.workspace.isolation !== 'worktree') err('Sharing files with the crew needs worktree isolation, in the Workspace section')
    for (const s of p.workspace.sync) {
        if (!validSyncPath(s.path)) err(`"${s.path}" cannot be shared: repository-relative, letters, digits and . _ - / only, and never Git's files or Belai's state`)
    }

    if (p.files.length > FILES_MAX) err(`An agent carries at most ${FILES_MAX} files`)
    if (filesTotal(p.files) > FILES_TOTAL_MAX) err(`An agent's files total at most ${FILES_TOTAL_MAX >> 20} MiB`)

    const seen = new Set<string>()

    for (const f of p.files) {
        const key = cleanListedPath(f.path)

        if (!validListedPath(f.path)) err(`"${f.path}" is not a path a file can be kept under`)
        else if (seen.has(key)) err(`Two files are kept under ${f.path}`)
        seen.add(key)
        if (f.sizeBytes > FILE_MAX_BYTES) err(`${f.path} is larger than ${FILE_MAX_BYTES >> 10} KiB`)
        if (!f.uploaded && f.content === undefined) err(`${f.path} has no content to upload`)
        if (f.content !== undefined && holdsSecret(f.content)) err(`${f.path} holds a private key or a token, so it is not kept`)
        if (!isListed(p, f.path)) warn(`${f.path} is not listed as searchable or shared, so the agent never finds it`)
    }

    return out
}

/** The outcome of reading a file a person attached. */
export type AttachResult = { ok: true; file: AgentFileDraft } | { ok: false; error: string }

/**
 * Reads a file as text and checks it. `path` is where the profile will list it;
 * left empty it is the file's own name.
 */
export const readAttachment = async (file: File, path = ''): Promise<AttachResult> => {
    const listed = (path || file.name).trim()

    if (!validListedPath(listed)) return { ok: false, error: `"${listed}" is not a path a file can be kept under.` }
    if (file.size === 0) return { ok: false, error: `${file.name} is empty.` }
    if (file.size > FILE_MAX_BYTES) return { ok: false, error: `${file.name} is larger than ${FILE_MAX_BYTES >> 10} KiB.` }

    let text: string

    try {
        text = new TextDecoder('utf-8', { fatal: true }).decode(await file.arrayBuffer())
    }
    catch {
        return { ok: false, error: `${file.name} is not UTF-8 text.` }
    }
    if (text.includes('\u0000')) return { ok: false, error: `${file.name} is not text (it holds a NUL byte).` }
    if (holdsSecret(text)) return { ok: false, error: `${file.name} holds a private key or a token, so it is not attached.` }

    return { ok: true, file: { path: listed, sha256: await sha256Hex(text), sizeBytes: byteLength(text), uploaded: false, content: text } }
}

/**
 * Attaches a file to the profile, replacing a file kept under the same path, and
 * lists the path so the agent finds it: as searchable by default, and shared with
 * the crew when asked.
 */
export const attachFile = (p: AgentDraftProfile, file: AgentFileDraft, opts: { searchable?: boolean; share?: 'read' | 'write' | '' } = {}): void => {
    const key = cleanListedPath(file.path)

    p.files = [...p.files.filter(f => cleanListedPath(f.path) !== key), file]
    if ((opts.searchable ?? true) && !p.knowledge_paths.some(k => cleanListedPath(k) === key)) p.knowledge_paths = [...p.knowledge_paths, file.path]
    if (opts.share) setShared(p, file.path, opts.share)
}

/** Detaches a file and stops listing its path where nothing else under it remains. */
export const detachFile = (p: AgentDraftProfile, path: string): void => {
    const key = cleanListedPath(path)

    p.files = p.files.filter(f => cleanListedPath(f.path) !== key)
    p.knowledge_paths = p.knowledge_paths.filter(k => cleanListedPath(k) !== key || p.files.some(f => underListed(f.path, k)))
    p.workspace.sync = p.workspace.sync.filter(s => cleanListedPath(s.path) !== key || p.files.some(f => underListed(f.path, s.path)))
}

/** Lists or unlists a path as searchable (knowledge.paths). */
export const setSearchable = (p: AgentDraftProfile, path: string, on: boolean): void => {
    const key = cleanListedPath(path)
    const has = p.knowledge_paths.some(k => cleanListedPath(k) === key)

    if (on && !has) p.knowledge_paths = [...p.knowledge_paths, path]
    if (!on && has) p.knowledge_paths = p.knowledge_paths.filter(k => cleanListedPath(k) !== key)
}

/** Shares a path with the crew (workspace.sync) with read or write access, or stops sharing it. */
export const setShared = (p: AgentDraftProfile, path: string, access: 'read' | 'write' | ''): void => {
    const key = cleanListedPath(path)
    const rest: WorkspaceSyncEntry[] = p.workspace.sync.filter(s => cleanListedPath(s.path) !== key)

    p.workspace.sync = access ? [...rest, { path, access }] : rest
}

/** How a path is shared with the crew, or ''. */
export const sharedAccess = (p: AgentDraftProfile, path: string): 'read' | 'write' | '' =>
    p.workspace.sync.find(s => cleanListedPath(s.path) === cleanListedPath(path))?.access ?? ''

/** Listed paths no file covers: they name files on a host, which a backup request brings in. */
export const unbackedPaths = (p: AgentDraftProfile): string[] => {
    const listed = [...p.knowledge_paths, ...p.workspace.sync.map(s => s.path)]

    return [...new Set(listed)].filter(l => !p.files.some(f => underListed(f.path, l)))
}

/**
 * The profile and its files as one comparable string, so an auto-save fires for a
 * change to a file as well as for one to the markdown.
 */
export const snapshotOf = (markdown: string, files: AgentFileDraft[]): string =>
    `${markdown}\n--files--\n${JSON.stringify(fileManifest(files))}`

/** A draft as it is kept in the browser: bytes the library already holds are left out. */
export const storableFiles = (files: AgentFileDraft[]): AgentFileDraft[] =>
    files.map(f => (f.uploaded ? { path: f.path, sha256: f.sha256, sizeBytes: f.sizeBytes, uploaded: true } : { ...f }))
