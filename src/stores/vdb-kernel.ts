import { defineStore } from 'pinia'
import { computed, ref, shallowRef } from 'vue'
import { createStorage } from '@/lib/kv-storage'
import type { KvStorage, KernelMeta } from '@/lib/kv-storage'
import { DOCS } from '@/shared/docs-links'
import { VDB_COMMANDS } from './vdb-console'

// ── Types ──────────────────────────────────────────────────────────────────────

export interface KernelStageResult {
    stdout: string
    stderr?: string

    /** Special signal: clear the terminal display */
    clear?: boolean
}

/** A line in the kernel's own output buffer, kept separate from the
 * shared vdb-console terminalLogs so kernel chatter never pollutes the
 * API request/response history or the JSON tab. */
export interface KernelLog {
    id: number
    kind: 'output' | 'warn' | 'error' | 'prompt' | 'system'
    text: string
}

/** What the host reports for one line run in the sandbox tier. */
export interface KernelRemoteResult {
    stdout: string
    stderr?: string
    exitCode: number
    durationMs: number

    /** The directory after the line ran; a `cd` moves it. */
    cwd: string

    /** The classifier's label when the output was not called safe. */
    verdict?: string

    /**
     * The output already reached the buffer as it was produced (syncRemoteRuns),
     * so stdout and the closing facts line are not printed again.
     */
    streamed?: boolean
}

/**
 * One shell line as the session page reads it from the transcript: the kernel
 * prints it into the buffer as it arrives, whoever sent it (the composer's
 * `!cmd` or a line typed in the drawer).
 */
export interface KernelRunView {
    id: string
    command: string
    state: 'connecting' | 'running' | 'done'

    /** Everything printed so far; the host's whole result once done. */
    output: string
    failed: boolean
    exitCode: number
    durationMs: number
    verdict: string

    /** composer: goes to the model; console: never; tui: not run from the web. */
    source: 'composer' | 'console' | 'tui'
    startedAt: number
}

/** The run the drawer is following now, for its bar. */
export interface KernelLiveRun {
    id: string
    command: string
    startedAt: number
}

/**
 * The sandbox tier: the kernel's commands go to a `belai rc` on the session's
 * host instead of the browser. The prompt shows its hostname and cwd, every
 * line is dispatched through `exec`, and nothing is read from or written to
 * OPFS. The session page attaches one while it is open on a Keleustes sandbox.
 */
export interface KernelRemote {
    hostname: string
    cwd: string
    sessionId: string

    /** Runs one line on the host in `cwd`; rejects with a reason when it cannot. */
    exec: (line: string, cwd: string) => Promise<KernelRemoteResult>
}

type KernelCommandHandler = (
    args: string[],
    stdin: string,
) => KernelStageResult | Promise<KernelStageResult>

// ── Tiny JSONPath resolver ─────────────────────────────────────────────────────

type JsonPathToken =
    | { type: 'dot'; key: string }
    | { type: 'recursive'; key: string }
    | { type: 'index'; idx: number }
    | { type: 'wildcard' }
    | { type: 'slice'; start: number; end?: number }

function jsonPath(obj: unknown, expr: string): unknown {
    // Strip leading '$' if present
    let path = expr.trim()
    if (path.startsWith('$')) path = path.slice(1)
    if (path === '') return obj

    // Parse tokens: .key, ..key, [0], [*], ['key'], ["key"], [start:end]
    const tokens: JsonPathToken[] = []

    let i = 0
    while (i < path.length) {
        if (path[i] === '.') {
            i++
            if (path[i] === '.') {
                // recursive descent: ..
                i++

                // Read key after ..
                if (i >= path.length) break
                if (path[i] === '[') {
                    const close = path.indexOf(']', i)
                    if (close === -1) break
                    const inner = path.slice(i + 1, close)
                    const stripped = stripQuotes(inner)

                    tokens.push({ type: 'recursive', key: stripped })
                    i = close + 1
                }
                else {
                    let key = ''
                    while (i < path.length && path[i] !== '.' && path[i] !== '[') {
                        key += path[i]
                        i++
                    }
                    tokens.push({ type: 'recursive', key })
                }
            }
            else if (path[i] === '[') {
                // `.[`, the dot is just a separator (jq `.[]`, `.key[]`); let the
                // bracket handler process it on the next iteration.
                continue
            }
            else {
                // plain dot: .key or .*
                if (path[i] === '*') {
                    tokens.push({ type: 'wildcard' })
                    i++
                }
                else {
                    let key = ''
                    while (i < path.length && path[i] !== '.' && path[i] !== '[') {
                        key += path[i]
                        i++
                    }
                    tokens.push({ type: 'dot', key })
                }
            }
        }
        else if (path[i] === '[') {
            const close = path.indexOf(']', i)
            if (close === -1) break
            const inner = path.slice(i + 1, close)

            i = close + 1

            if (inner === '*' || inner === '') {
                // `[*]` and jq's `[]` both mean "iterate".
                tokens.push({ type: 'wildcard' })
            }
            else if (inner.includes(':')) {
                const [startStr, endStr] = inner.split(':')
                const start = startStr ? parseInt(startStr, 10) : 0
                const end = endStr ? parseInt(endStr, 10) : undefined

                tokens.push({ type: 'slice', start, end })
            }
            else {
                const stripped = stripQuotes(inner)
                const idx = parseInt(stripped, 10)
                if (!isNaN(idx)) {
                    tokens.push({ type: 'index', idx })
                }
                else {
                    tokens.push({ type: 'dot', key: stripped })
                }
            }
        }
        else {
            break
        }
    }

    return walk(obj, tokens)
}

function stripQuotes(s: string): string {
    if ((s.startsWith("'") && s.endsWith("'")) || (s.startsWith('"') && s.endsWith('"'))) {
        return s.slice(1, -1)
    }
    
    return s
}

function walk(obj: unknown, tokens: JsonPathToken[]): unknown {
    if (tokens.length === 0) return obj

    const [token, ...rest] = tokens

    if (token.type === 'dot') {
        if (obj == null || typeof obj !== 'object') return undefined
        
        return walk((obj as Record<string, unknown>)[token.key], rest)
    }

    if (token.type === 'recursive') {
        const key = token.key
        const results: unknown[] = []

        const collect = (node: unknown): void => {
            if (node == null || typeof node !== 'object') return
            if (Array.isArray(node)) {
                for (const item of node) {
                    if (item != null && typeof item === 'object' && key in (item as Record<string, unknown>)) {
                        results.push((item as Record<string, unknown>)[key])
                    }
                    collect(item)
                }
            }
            else {
                if (key in (node as Record<string, unknown>)) {
                    results.push((node as Record<string, unknown>)[key])
                }
                for (const v of Object.values(node as Record<string, unknown>)) {
                    collect(v)
                }
            }
        }

        collect(obj)

        // If rest is empty return collected values; otherwise walk each
        if (rest.length === 0) return results
        
        return results.map(r => walk(r, rest)).flat()
    }

    if (token.type === 'wildcard') {
        if (obj == null || typeof obj !== 'object') return undefined
        if (Array.isArray(obj)) {
            if (rest.length === 0) return obj
            
            return obj.map(item => walk(item, rest)).flat()
        }
        else {
            const vals = Object.values(obj as Record<string, unknown>)
            if (rest.length === 0) return vals
            
            return vals.map(v => walk(v, rest)).flat()
        }
    }

    if (token.type === 'index') {
        if (!Array.isArray(obj)) return undefined
        
        return walk(obj[token.idx], rest)
    }

    if (token.type === 'slice') {
        if (!Array.isArray(obj)) return undefined
        const { start, end } = token
        const sliced = obj.slice(start, end)
        if (rest.length === 0) return sliced
        
        return sliced.map(item => walk(item, rest)).flat()
    }

    return undefined
}

// ── Constants ──────────────────────────────────────────────────────────────────

const DEFAULT_HOME = '~/projects/my-app'
const RUNTIME_LIKE = new Set(['sh', 'bash', 'python', 'curl', 'node', 'ruby', 'perl', 'php'])

// "No no no" gag for runtime-like commands: a little guy who gets progressively
// more annoyed and finishes by flipping the table. Frames are played in order
// (see execute()), each one ~240ms, holding the last frame a touch longer.
const RUNTIME_DENIAL_FRAMES: string[] = [
    `
          no.
        ( •_•)
`,
    `
        no no.
        ( •_•)⊃
`,
    `
      no no no no
         (>_<)
`,
    `
    N O   N O   N O
        (╯°□°)╯
`,
    `
         N O P E
      (╯°□°)╯︵ ┻━┻
`,
]

// Full local-usage docs for the vulnesis CLI (mirrors the "CLI docs" link in
// the footer, src/shared/site-links.ts).
const VULNETIX_DOCS_URL = DOCS.cliInstall

// Manual entries for the kernel's built-in commands. Drives both `help`
// (summary list) and `man <command>` (full page). Order here is the order shown
// by `help`.
interface ManEntry { usage: string; summary: string; description: string }

const MANUAL: Record<string, ManEntry> = {
    help: { usage: 'help', summary: 'List all available commands', description: 'Print every built-in command with a one-line summary.' },
    man: { usage: 'man <command>', summary: 'Show the manual page for a command', description: 'Print the NAME, SYNOPSIS and DESCRIPTION for a command. `man vulnesis` describes the VDB subcommands available in this terminal.' },
    ls: { usage: 'ls [path]', summary: 'List files in a directory', description: 'List the files in the given directory, or the current directory when no path is given.' },
    cd: { usage: 'cd <path>', summary: 'Change the current directory', description: 'Change the working directory. Supports relative paths, "..", and "~" for home.' },
    pwd: { usage: 'pwd', summary: 'Print the working directory', description: 'Print the absolute path of the current working directory.' },
    cat: { usage: 'cat <file>', summary: 'Print a file to stdout', description: 'Read a file and write its contents to stdout (pipe into jq, wc, head, …).' },
    open: { usage: 'open <file>', summary: 'Open a JSON file in the GUI editor', description: 'Detect the file content type and open JSON files as tabs in the Lookup JSON viewer.' },
    head: { usage: 'head [-n N] <file>', summary: 'First N lines of a file', description: 'Print the first N lines of a file (default 10). Use -n to change the count.' },
    tail: { usage: 'tail [-n N] <file>', summary: 'Last N lines of a file', description: 'Print the last N lines of a file (default 10). Use -n to change the count.' },
    wc: { usage: 'wc [file]', summary: 'Count lines, words and characters', description: 'Count lines, words and characters of a file, or of piped stdin.' },
    file: { usage: 'file <file>', summary: 'Show a file\'s type, size and date', description: 'Report a file\'s detected type (JSON vs text), byte size, and creation date.' },
    echo: { usage: 'echo [text…]', summary: 'Print text to stdout', description: 'Write the given arguments, space-joined, to stdout.' },
    mkdir: { usage: 'mkdir <name>', summary: 'Create a directory', description: 'Create a directory in the current directory. Directories are implicit and hold files.' },
    mv: { usage: 'mv <src> <dst>', summary: 'Move or rename a file', description: 'Move or rename a file from <src> to <dst>.' },
    cp: { usage: 'cp <src> <dst>', summary: 'Copy a file', description: 'Copy a file from <src> to <dst>. The copy counts toward the file limit.' },
    rm: { usage: 'rm <path>', summary: 'Remove a file or directory', description: 'Remove a file, or a directory and everything under it.' },
    clear: { usage: 'clear', summary: 'Clear the terminal output', description: 'Clear the kernel output. Files and directories are left intact (Ctrl+L also works).' },
    jq: { usage: 'jq <path> [file]', summary: 'Extract JSON paths from stdin or a file', description: 'Apply a jq-style path (.key, .[], [n], *, .. , [a:b]) to JSON piped on stdin or read from a file. Arrays print one match per line.' },
    grep: { usage: 'grep [-ivnc] <pattern> [file]', summary: 'Filter lines matching a regex', description: 'Print lines matching a (JS) regular expression from stdin or a file. Flags: -i ignore case, -v invert, -n line numbers, -c count.' },
    vulnesis: { usage: 'vulnesis vdb <command> [args…]', summary: 'Query the Vulnesis VDB', description: 'Run a Vulnesis CLI `vdb` subcommand and write the JSON response to <command>.json in the current directory. See `man vulnesis`.' },
}

// ── Store ──────────────────────────────────────────────────────────────────────

export const useVdbKernelStore = defineStore('vdb-kernel', () => {
    const cwd = ref(DEFAULT_HOME)
    const home = ref(DEFAULT_HOME)
    const fileCount = ref(0)
    const MAX_FILES = ref(100)
    const initialized = ref(false)
    const commandHistory = ref<string[]>([])
    const storage = shallowRef<KvStorage | null>(null)

    // In-memory file cache for the current CWD: name → content (only for session-only files, the storage is the source of truth)
    const sessionFiles = ref<Record<string, string>>({})

    // Last-accessed timestamps for LRU (mirrors what's in storage)
    const lastAccessed = ref<Record<string, number>>({})

    // Created-at timestamps (for `file` reporting). Kept in state.json too.
    const createdAt = ref<Record<string, number>>({})

    // Directories that exist this session. Absolute paths under home; home
    // itself always exists and is not stored here. Session-only, NOT persisted;
    // dirs that contain a persisted file are re-derived from file paths on init.
    const dirs = ref<Set<string>>(new Set())

    // Dedicated kernel output buffer (separate from vdb-console terminalLogs)
    const kernelLogs = ref<KernelLog[]>([])
    let logIdCounter = 0

    // True while a command is running: disables the prompt input
    const isExecuting = ref(false)

    // ASCII animation control (runtime-like commands). animationFrame holds the
    // currently-displayed frame of the "no no no" gag.
    const animationActive = ref(false)
    const animationFrame = ref('')

    // ── Sandbox tier ────────────────────────────────────────────────────────────
    // While a remote is attached the kernel is a terminal onto its host: its own
    // buffer and history, a prompt of hostname:cwd, and no OPFS. The local
    // buffer and history are put back on detach.

    const remote = shallowRef<KernelRemote | null>(null)
    const remoteCwd = ref('')

    /** Whether the host answers; the session page keeps it current. Offline, the sandbox tier refuses lines. */
    const remoteStatus = ref<'connected' | 'offline'>('connected')
    let localLogs: KernelLog[] = []
    let localHistory: string[] = []

    // What of each run is in the buffer already, so a run is printed once and a
    // long one only ever appends.
    interface RunPrinted { printed: string; headed: boolean; ended: boolean }
    const runPrinted = new Map<string, RunPrinted>()

    // Runs this drawer sent itself: it echoed their prompt line already.
    const issuedHere = new Set<string>()

    // When the drawer bound to the session: a run that had already finished is
    // history, which the thread has, so it is not replayed into the buffer.
    let attachedAt = 0

    /** The newest run still connecting or running, for the drawer's bar. */
    const remoteLive = ref<KernelLiveRun | null>(null)

    /** A counter the session thread bumps to ask the drawer to open. */
    const consoleOpenRequest = ref(0)

    /** What the prompt line shows between the dollar and the arrow. */
    const promptCwd = computed(() => remote.value ? `${remote.value.hostname}:${remoteCwd.value}` : cwd.value)

    const prompt = computed(() => remote.value
        ? `$ ${remote.value.hostname}:${remoteCwd.value} › `
        : `$ ${cwd.value} > `)

    // ── Kernel output buffer ────────────────────────────────────────────────────

    function addKernelLog(kind: KernelLog['kind'], text: string): void {
        kernelLogs.value.push({ id: ++logIdCounter, kind, text })
    }

    function clearKernel(): void {
        kernelLogs.value = []
    }

    // ── Internal helpers ───────────────────────────────────────────────────────

    function normalizePath(input: string): string {
        // Already an absolute home-rooted path: return as-is so normalizePath is
        // idempotent. This MUST come before the '~/' check: home.value itself
        // starts with '~/', so re-expanding an already-resolved path would
        // double it (e.g. ~/projects/my-app/files → ~/projects/my-app/projects/my-app/files).
        if (input === home.value || input.startsWith(home.value + '/')) {
            return input
        }
        if (input === '~') {
            return home.value
        }
        if (input.startsWith('~/')) {
            // Expand the leading '~' exactly once (avoid String.replace's
            // first-occurrence footgun).
            return home.value + input.slice(1)
        }

        // Relative path. Home is the sandbox root: clamp `..` so it can never
        // walk above the home prefix.
        const base = cwd.value
        const parts = input.split('/').filter(Boolean)
        const baseParts = base === '/' ? [] : base.split('/').filter(Boolean)
        const homeDepth = home.value.split('/').filter(Boolean).length

        for (const part of parts) {
            if (part === '..') {
                if (baseParts.length > homeDepth) baseParts.pop()
            }
            else if (part !== '.') {
                baseParts.push(part)
            }
        }

        if (baseParts.length === 0) return home.value

        return baseParts.join('/')
    }

    function dirname(p: string): string {
        const parts = p.split('/')

        parts.pop()
        
        return parts.join('/') || home.value
    }

    function basename(p: string): string {
        const parts = p.split('/')

        return parts[parts.length - 1] || ''
    }

    function dirExists(path: string): boolean {
        return path === home.value || dirs.value.has(path)
    }

    // Register every ancestor directory between home and a file path, so a
    // persisted `…/sub/vuln.json` makes `…/sub` show up in ls / be cd-able.
    function registerAncestors(filePath: string): void {
        let d = dirname(filePath)
        while (d !== home.value && d.startsWith(home.value + '/')) {
            dirs.value.add(d)
            d = dirname(d)
        }
    }

    async function nodeExists(path: string): Promise<boolean> {
        if (!storage.value) return false
        const fileContent = await storage.value.readFile(path)
        
        return fileContent !== null
    }

    async function isFile(path: string): Promise<boolean> {
        if (!storage.value) return false
        const fileContent = await storage.value.readFile(path)
        if (fileContent !== null) return true

        // Otherwise it's a file only if it's a session-only (non-persisted) one.
        return path in sessionFiles.value
    }

    async function persistState(): Promise<void> {
        if (!storage.value) return
        const state = await storage.value.readState()
        if (!state) return
        state.cwd = cwd.value
        state.home = home.value
        state.fileCount = fileCount.value
        state.lastAccessed = { ...lastAccessed.value }
        state.createdAt = { ...createdAt.value }
        await storage.value.writeState(state)
    }

    async function evictLRU(): Promise<string | undefined> {
        if (!storage.value) return undefined
        const files = await storage.value.listFiles()
        if (files.length === 0) return undefined

        // Find oldest
        let oldestPath = files[0]
        let oldestTime = lastAccessed.value[oldestPath] ?? 0

        for (const f of files) {
            const t = lastAccessed.value[f] ?? 0
            if (t < oldestTime) {
                oldestTime = t
                oldestPath = f
            }
        }

        await storage.value.deleteFile(oldestPath)
        delete lastAccessed.value[oldestPath]
        delete createdAt.value[oldestPath]
        delete sessionFiles.value[oldestPath]
        fileCount.value = Math.max(0, fileCount.value - 1)
        
        return oldestPath
    }

    // ── Public fs mutators ──────────────────────────────────────────────────────

    async function lsFiles(dir?: string): Promise<string[]> {
        if (!storage.value) return []
        const allFiles = await storage.value.listFiles()
        const targetDir = dir ? normalizePath(dir) : cwd.value

        return allFiles.filter(f => {
            const d = dirname(f)

            return d === targetDir || (targetDir === home.value && d === home.value)
        })
    }

    // Display entries (basenames) of a directory: child dirs first as "name/",
    // then files, each sorted. Used by `ls` and by the prompt's file completion.
    async function listEntries(dir?: string): Promise<string[]> {
        const targetDir = dir ? normalizePath(dir) : cwd.value

        const childDirs = [...dirs.value]
            .filter(d => dirname(d) === targetDir)
            .map(d => `${basename(d)}/`)
            .sort()

        const files = (await lsFiles(targetDir)).map(f => basename(f)).sort()

        return [...childDirs, ...files]
    }

    async function cdPath(target: string): Promise<{ ok: boolean; error?: string }> {
        const resolved = normalizePath(target)

        if (await isFile(resolved)) {
            return { ok: false, error: `cd: not a directory: ${target}` }
        }
        if (!dirExists(resolved)) {
            return { ok: false, error: `cd: no such file or directory: ${target}` }
        }
        cwd.value = resolved
        await persistState()

        return { ok: true }
    }

    async function mkdirDir(name: string): Promise<{ ok: boolean; error?: string }> {
        if (!name) return { ok: false, error: 'mkdir: missing operand' }

        const fullPath = normalizePath(name)
        if (await isFile(fullPath)) {
            return { ok: false, error: `mkdir: cannot create directory '${name}': File exists` }
        }
        if (dirExists(fullPath)) {
            return { ok: false, error: `mkdir: cannot create directory '${name}': File exists` }
        }

        // Session-only directory: tracked in memory, not persisted.
        dirs.value.add(fullPath)

        return { ok: true }
    }

    async function writeFsFile(name: string, content: string): Promise<{ ok: boolean; error?: string }> {
        if (!name) return { ok: false, error: 'write: missing filename' }
        if (!storage.value) return { ok: false, error: 'write: storage unavailable' }

        const fullPath = `${cwd.value}/${name}`

        // Check LRU before writing
        const alreadyExists = await storage.value.readFile(fullPath) !== null
        if (!alreadyExists && fileCount.value >= MAX_FILES.value) {
            const evicted = await evictLRU()
            if (evicted) {
                addKernelLog('system', `lru: ejected ${evicted}`)
            }
        }

        const now = Date.now()
        const result = await storage.value.writeFile(fullPath, content)
        if (result.ok) {
            lastAccessed.value[fullPath] = now
            if (!alreadyExists) {
                fileCount.value++
                createdAt.value[fullPath] = now
            }
            await persistState()

            // Keep in session too
            sessionFiles.value[fullPath] = content
        }
        
        return result
    }

    async function writeFsPath(path: string, content: string): Promise<{ ok: boolean; error?: string; persisted: boolean }> {
        if (!path) return { ok: false, error: 'write: missing filename', persisted: false }
        if (!storage.value) return { ok: false, error: 'write: storage unavailable', persisted: false }

        const fullPath = normalizePath(path)
        const alreadyExists = await storage.value.readFile(fullPath) !== null || fullPath in sessionFiles.value
        if (!alreadyExists && fileCount.value >= MAX_FILES.value) {
            const evicted = await evictLRU()
            if (evicted) {
                addKernelLog('system', `lru: ejected ${evicted}`)
            }
        }

        const now = Date.now()
        const result = await storage.value.writeFile(fullPath, content)

        lastAccessed.value[fullPath] = now
        if (!alreadyExists) {
            fileCount.value++
            createdAt.value[fullPath] = now
            registerAncestors(fullPath)
        }
        sessionFiles.value[fullPath] = content

        if (result.ok) {
            await persistState()

            return { ok: true, persisted: true }
        }

        addKernelLog('warn', `⚠ ${basename(fullPath)} saved for this session only: ${result.error ?? 'persistent storage unavailable'}`)

        return { ok: true, persisted: false, error: result.error }
    }

    async function catFs(name: string): Promise<{ ok: boolean; content?: string; error?: string }> {
        if (!storage.value) return { ok: false, error: 'cat: storage unavailable' }
        const fullPath = `${cwd.value}/${name}`

        // Try session-only first
        if (fullPath in sessionFiles.value) {
            lastAccessed.value[fullPath] = Date.now()
            
            return { ok: true, content: sessionFiles.value[fullPath] }
        }

        const content = await storage.value.readFile(fullPath)
        if (content === null) {
            return { ok: false, error: `cat: ${name}: No such file` }
        }
        lastAccessed.value[fullPath] = Date.now()
        
        return { ok: true, content }
    }

    async function readFsPath(
        name: string,
        commandName: string,
    ): Promise<{ ok: boolean; content?: string; fullPath?: string; error?: string }> {
        if (!storage.value) return { ok: false, error: `${commandName}: storage unavailable` }
        if (!name) return { ok: false, error: `${commandName}: missing file operand` }

        const fullPath = normalizePath(name)
        if (fullPath in sessionFiles.value) {
            lastAccessed.value[fullPath] = Date.now()

            return { ok: true, content: sessionFiles.value[fullPath], fullPath }
        }

        const content = await storage.value.readFile(fullPath)
        if (content === null) {
            return { ok: false, error: `${commandName}: ${name}: No such file` }
        }

        lastAccessed.value[fullPath] = Date.now()

        return { ok: true, content, fullPath }
    }

    function detectContentType(content: string): 'application/json' | 'text/plain' {
        try {
            JSON.parse(content)

            return 'application/json'
        }
        catch {
            return 'text/plain'
        }
    }

    async function rmNode(target: string): Promise<{ ok: boolean; error?: string }> {
        if (!target) return { ok: false, error: 'rm: missing operand' }
        if (!storage.value) return { ok: false, error: 'rm: storage unavailable' }

        const resolved = normalizePath(target)
        const wasFile = await storage.value.readFile(resolved) !== null || resolved in sessionFiles.value
        if (wasFile) {
            await storage.value.deleteFile(resolved)
            delete lastAccessed.value[resolved]
            delete createdAt.value[resolved]
            delete sessionFiles.value[resolved]
            fileCount.value = Math.max(0, fileCount.value - 1)
        }
        else if (dirExists(resolved)) {
            // Directory: remove every descendant file and directory.
            const prefix = resolved + '/'
            const childFiles = (await storage.value.listFiles()).filter(f => f.startsWith(prefix))
            for (const child of childFiles) {
                await storage.value.deleteFile(child)
                delete lastAccessed.value[child]
                delete createdAt.value[child]
                delete sessionFiles.value[child]
            }
            fileCount.value = Math.max(0, fileCount.value - childFiles.length)

            for (const d of [...dirs.value]) {
                if (d === resolved || d.startsWith(prefix)) dirs.value.delete(d)
            }

            // If cwd was inside the removed tree, retreat to its parent.
            if (cwd.value === resolved || cwd.value.startsWith(prefix)) {
                cwd.value = dirname(resolved)
            }
        }

        // else: no such file or directory (silently succeed like rm -f)

        await persistState()

        return { ok: true }
    }

    async function mvNode(src: string, dst: string): Promise<{ ok: boolean; error?: string }> {
        if (!src || !dst) return { ok: false, error: 'mv: missing operand' }
        if (!storage.value) return { ok: false, error: 'mv: storage unavailable' }

        const srcPath = normalizePath(src)
        const dstPath = normalizePath(dst)
        const content = await storage.value.readFile(srcPath)
        if (content === null) {
            // Check session
            if (srcPath in sessionFiles.value) {
                const sContent = sessionFiles.value[srcPath]

                delete sessionFiles.value[srcPath]
                sessionFiles.value[dstPath] = sContent
                
                return { ok: true }
            }
            
            return { ok: false, error: `mv: ${src}: No such file` }
        }

        // Write to dst
        const writeResult = await storage.value.writeFile(dstPath, content)
        if (!writeResult.ok) return writeResult

        // Delete src: mv preserves the original createdAt
        const now = Date.now()

        await storage.value.deleteFile(srcPath)
        createdAt.value[dstPath] = createdAt.value[srcPath] ?? now
        delete lastAccessed.value[srcPath]
        delete createdAt.value[srcPath]
        delete sessionFiles.value[srcPath]
        lastAccessed.value[dstPath] = now
        sessionFiles.value[dstPath] = content

        await persistState()
        
        return { ok: true }
    }

    async function cpNode(src: string, dst: string): Promise<{ ok: boolean; error?: string }> {
        if (!src || !dst) return { ok: false, error: 'cp: missing operand' }
        if (!storage.value) return { ok: false, error: 'cp: storage unavailable' }

        const srcPath = normalizePath(src)
        const dstPath = normalizePath(dst)

        // Read the source first so an LRU eviction can never evict it out from under us.
        const content = await storage.value.readFile(srcPath)
        if (content === null) {
            if (srcPath in sessionFiles.value) {
                const sContent = sessionFiles.value[srcPath]

                sessionFiles.value[dstPath] = sContent
                
                return { ok: true }
            }
            
            return { ok: false, error: `cp: ${src}: No such file` }
        }

        // Only count toward MAX_FILES / evict when the destination is a new file.
        const dstExists = await storage.value.readFile(dstPath) !== null
        if (!dstExists && fileCount.value >= MAX_FILES.value) {
            const evicted = await evictLRU()
            if (evicted) addKernelLog('system', `lru: ejected ${evicted}`)
        }

        const now = Date.now()
        const result = await storage.value.writeFile(dstPath, content)
        if (result.ok) {
            lastAccessed.value[dstPath] = now
            if (!dstExists) {
                fileCount.value++
                createdAt.value[dstPath] = now
            }
            sessionFiles.value[dstPath] = content
            await persistState()
        }
        
        return result
    }

    // ── Commands ────────────────────────────────────────────────────────────────

    const commands = new Map<string, KernelCommandHandler>()

    commands.set('echo', (args: string[]): KernelStageResult => {
        return { stdout: args.join(' ') }
    })

    commands.set('pwd', (): KernelStageResult => {
        return { stdout: cwd.value }
    })

    commands.set('ls', async (args: string[]): Promise<KernelStageResult> => {
        const targetDir = args[0] ? normalizePath(args[0]) : cwd.value

        if (await isFile(targetDir)) {
            return { stdout: '', stderr: `ls: not a directory: ${args[0]}` }
        }
        if (!dirExists(targetDir)) {
            return { stdout: '', stderr: `ls: cannot access '${args[0]}': No such file or directory` }
        }

        return { stdout: (await listEntries(targetDir)).join('\n') }
    })

    commands.set('cd', async (args: string[]): Promise<KernelStageResult> => {
        const target = args[0] || home.value
        const result = await cdPath(target)
        if (!result.ok) {
            return { stdout: '', stderr: result.error }
        }
        
        return { stdout: '' }
    })

    commands.set('mkdir', async (args: string[]): Promise<KernelStageResult> => {
        const name = args[0]
        const result = await mkdirDir(name)
        if (!result.ok) {
            return { stdout: '', stderr: result.error }
        }
        
        return { stdout: '' }
    })

    commands.set('cat', async (args: string[], stdin: string): Promise<KernelStageResult> => {
        const name = args[0]
        if (!name) {
            // No file operand: pass through stdin so `… | cat` works.
            if (stdin) return { stdout: stdin }

            return { stdout: '', stderr: 'cat: missing file operand' }
        }
        const result = await catFs(name)
        if (!result.ok) {
            return { stdout: '', stderr: result.error }
        }

        return { stdout: result.content ?? '' }
    })

    // Resolve the input text for head/tail: a file operand if given, else stdin.
    async function headTailInput(name: string | undefined, stdin: string): Promise<{ text?: string; error?: string }> {
        if (name) {
            const result = await catFs(name)
            if (!result.ok) return { error: result.error }

            return { text: result.content ?? '' }
        }
        if (stdin) return { text: stdin }

        return { error: 'missing file operand' }
    }

    function parseLineCountFlag(args: string[]): { n: number; fileIdx: number } {
        if (args[0] === '-n') return { n: parseInt(args[1], 10) || 10, fileIdx: 2 }
        if (args[0]?.startsWith('-n')) return { n: parseInt(args[0].slice(2), 10) || 10, fileIdx: 1 }

        return { n: 10, fileIdx: 0 }
    }

    commands.set('head', async (args: string[], stdin: string): Promise<KernelStageResult> => {
        const { n, fileIdx } = parseLineCountFlag(args)
        const input = await headTailInput(args[fileIdx], stdin)
        if (input.error) return { stdout: '', stderr: `head: ${input.error}` }

        return { stdout: (input.text ?? '').split('\n').slice(0, n).join('\n') }
    })

    commands.set('tail', async (args: string[], stdin: string): Promise<KernelStageResult> => {
        const { n, fileIdx } = parseLineCountFlag(args)
        const input = await headTailInput(args[fileIdx], stdin)
        if (input.error) return { stdout: '', stderr: `tail: ${input.error}` }

        return { stdout: (input.text ?? '').split('\n').slice(-n).join('\n') }
    })

    commands.set('wc', async (args: string[], stdin: string): Promise<KernelStageResult> => {
        let text: string
        const name = args[0]

        if (name) {
            const result = await catFs(name)
            if (!result.ok) return { stdout: '', stderr: result.error }
            text = result.content ?? ''
        }
        else if (stdin) {
            text = stdin
        }
        else {
            return { stdout: '', stderr: 'wc: missing input' }
        }

        const lines = text.split('\n').length - (text.endsWith('\n') ? 1 : 0)
        const words = text.trim() ? text.trim().split(/\s+/).length : 0
        const chars = text.length

        return { stdout: `${lines} ${words} ${chars}${name ? ` ${name}` : ''}` }
    })

    commands.set('file', async (args: string[]): Promise<KernelStageResult> => {
        const name = args[0]
        if (!name) return { stdout: '', stderr: 'file: missing operand' }
        const result = await catFs(name)
        if (!result.ok) return { stdout: '', stderr: result.error }

        const content = result.content ?? ''
        const size = content.length
        const created = createdAt.value[`${cwd.value}/${name}`]
        const createdStr = created ? new Date(created).toISOString() : 'unknown'

        const type = detectContentType(content)

        return { stdout: `${name}: ${type}, ${size} bytes, created ${createdStr}` }
    })

    commands.set('open', async (args: string[]): Promise<KernelStageResult> => {
        const name = args[0] ?? ''
        const result = await readFsPath(name, 'open')
        if (!result.ok) return { stdout: '', stderr: result.error }

        const content = result.content ?? ''
        const contentType = detectContentType(content)
        if (contentType !== 'application/json') {
            return { stdout: '', stderr: `open: ${name}: unsupported content type ${contentType}` }
        }

        const fullPath = result.fullPath ?? normalizePath(name)
        const { useVdbConsoleStore } = await import('./vdb-console')
        const store = useVdbConsoleStore()

        store.openJsonFileTab({
            path: fullPath,
            name: basename(fullPath),
            content,
        })

        const router = (await import('@/router')).default
        const query = { ...router.currentRoute.value.query, tab: 'json' }
        if (router.currentRoute.value.path === '/resolve/lookup') {
            await router.replace({ path: '/resolve/lookup', query })
        }
        else {
            await router.push({ path: '/resolve/lookup', query: { tab: 'json' } })
        }

        return { stdout: `opened ${basename(fullPath)} in JSON tab` }
    })

    commands.set('mv', async (args: string[]): Promise<KernelStageResult> => {
        const result = await mvNode(args[0], args[1])
        if (!result.ok) return { stdout: '', stderr: result.error }
        
        return { stdout: '' }
    })

    commands.set('cp', async (args: string[]): Promise<KernelStageResult> => {
        const result = await cpNode(args[0], args[1])
        if (!result.ok) return { stdout: '', stderr: result.error }
        
        return { stdout: '' }
    })

    commands.set('rm', async (args: string[]): Promise<KernelStageResult> => {
        const result = await rmNode(args[0])
        if (!result.ok) return { stdout: '', stderr: result.error }
        
        return { stdout: '' }
    })

    commands.set('clear', (): KernelStageResult => {
        return { stdout: '', clear: true }
    })

    function jqFormat(value: unknown): string {
        if (value === undefined) return 'null'
        if (typeof value === 'string') return value
        if (typeof value === 'number' || typeof value === 'boolean') return String(value)

        // Arrays stream one result per line (jq-like): raw for strings, JSON otherwise.
        if (Array.isArray(value)) {
            return value.map(v => (typeof v === 'string' ? v : JSON.stringify(v))).join('\n')
        }

        return JSON.stringify(value, null, 2)
    }

    commands.set('jq', async (args: string[], stdin: string): Promise<KernelStageResult> => {
        const expr = args[0]
        if (!expr) return { stdout: '', stderr: 'jq: missing expression' }

        // Input: a file operand if given (jq <expr> <file>), else stdin.
        let input = stdin
        if (args[1]) {
            const result = await catFs(args[1])
            if (!result.ok) return { stdout: '', stderr: `jq: ${result.error}` }
            input = result.content ?? ''
        }
        if (!input) return { stdout: '', stderr: 'jq: no input (pipe data in or pass a file)' }

        try {
            const parsed = JSON.parse(input)

            return { stdout: jqFormat(jsonPath(parsed, expr)) }
        }
        catch (e) {
            return { stdout: '', stderr: `jq: parse error: ${(e as Error).message}` }
        }
    })

    commands.set('grep', async (args: string[], stdin: string): Promise<KernelStageResult> => {
        // Parse combinable short flags (-i -v -n -c, e.g. -in).
        const flags = { i: false, v: false, n: false, c: false }
        let idx = 0
        while (args[idx] && args[idx].startsWith('-') && args[idx] !== '-') {
            for (const ch of args[idx].slice(1)) {
                if (ch === 'i') flags.i = true
                else if (ch === 'v') flags.v = true
                else if (ch === 'n') flags.n = true
                else if (ch === 'c') flags.c = true
                else return { stdout: '', stderr: `grep: invalid option -- '${ch}'` }
            }
            idx++
        }

        const pattern = args[idx]
        if (pattern === undefined) return { stdout: '', stderr: 'usage: grep [-ivnc] <pattern> [file]' }

        // Input: a file operand if given, else stdin.
        let input = stdin
        const fileName = args[idx + 1]
        if (fileName) {
            const result = await catFs(fileName)
            if (!result.ok) return { stdout: '', stderr: `grep: ${result.error}` }
            input = result.content ?? ''
        }
        if (!input) return { stdout: '', stderr: 'grep: no input (pipe data in or pass a file)' }

        let re: RegExp
        try {
            re = new RegExp(pattern, flags.i ? 'i' : '')
        }
        catch (e) {
            return { stdout: '', stderr: `grep: invalid pattern: ${(e as Error).message}` }
        }

        const matched: string[] = []

        input.split('\n').forEach((line, i) => {
            // XOR with -v (invert): keep lines that match, or that don't when inverting.
            if (re.test(line) !== flags.v) {
                matched.push(flags.n ? `${i + 1}:${line}` : line)
            }
        })

        if (flags.c) return { stdout: String(matched.length) }

        return { stdout: matched.join('\n') }
    })

    commands.set('help', (): KernelStageResult => {
        const names = Object.keys(MANUAL)
        const width = Math.max(...names.map(n => n.length))
        const lines = names.map(n => `  ${n.padEnd(width)}  ${MANUAL[n].summary}`)

        return {
            stdout: [
                'Available commands:',
                '',
                ...lines,
                '',
                "Type 'man <command>' for details (e.g. man vulnesis).",
            ].join('\n'),
        }
    })

    commands.set('man', (args: string[]): KernelStageResult => {
        const topic = args[0]
        if (!topic) {
            return { stdout: '', stderr: 'what manual page do you want? (try: man help)' }
        }

        if (topic === 'vulnesis') {
            return { stdout: manVulnetix() }
        }

        const entry = MANUAL[topic]
        if (!entry) {
            return { stdout: '', stderr: `No manual entry for ${topic}` }
        }

        return {
            stdout: [
                'NAME',
                `    ${topic}: ${entry.summary}`,
                '',
                'SYNOPSIS',
                `    ${entry.usage}`,
                '',
                'DESCRIPTION',
                `    ${entry.description}`,
            ].join('\n'),
        }
    })

    function manVulnetix(): string {
        const out: string[] = [
            'NAME',
            '    vulnesis: query the Vulnesis VDB from this terminal',
            '',
            'SYNOPSIS',
            '    vulnesis vdb <command> [args…]',
            '',
            'DESCRIPTION',
            '    Runs the subset of Vulnesis CLI `vdb` subcommands provided by this',
            '    terminal emulator and writes the JSON response to <command>.json in',
            '    the current directory (cat / jq it, or open the JSON tab).',
            '',
            '    Available vdb subcommands:',
        ]

        for (const [name, def] of Object.entries(VDB_COMMANDS)) {
            if (def.hidden) continue
            const argStr = def.args.length ? ` ${def.args.join(' ')}` : ''

            out.push(`      ${name}${argStr}`)
            out.push(`          ${def.description}`)
            for (const [sub, subDef] of Object.entries(def.subcommands)) {
                const subArgs = subDef.args.length ? ` ${subDef.args.join(' ')}` : ''

                out.push(`        ${name} ${sub}${subArgs}: ${subDef.description}`)
            }
        }

        out.push('')
        out.push(`    Full local usage: ${VULNETIX_DOCS_URL}`)

        return out.join('\n')
    }

    // vulnesis is handled specially in execute()

    // ── VDB result persistence (shared by the terminal `vulnesis vdb` command
    //    and search-bar executions via recordExecution) ──────────────────────────

    interface VdbResultMinimal { data: Record<string, unknown>; meta: { status: number } }

    // Serialize a successful VDB response to <command>.json in the CWD. On a
    // persistence failure (e.g. localStorage quota) the file is kept session-only
    // so cat/jq still work, and a warning is emitted to the kernel buffer.
    async function writeVdbResultFile(
        command: { command: string },
        response: VdbResultMinimal,
    ): Promise<{ ok: boolean; fileName: string; bytes: number; persisted: boolean; content: string }> {
        const content = JSON.stringify(response.data, null, 2)
        const fileName = `${command.command}.json`
        const writeResult = await writeFsFile(fileName, content)
        if (writeResult.ok) {
            return { ok: true, fileName, bytes: content.length, persisted: true, content }
        }

        sessionFiles.value[`${cwd.value}/${fileName}`] = content
        addKernelLog('warn', `⚠ ${fileName} too large for persistent storage; view in the JSON tab`)

        return { ok: true, fileName, bytes: content.length, persisted: false, content }
    }

    function isSuccess(response: VdbResultMinimal): boolean {
        return response.meta.status >= 200 && response.meta.status < 400
    }

    // Public hook for the main execution path (search bar / deep link / history
    // rerun via useVdbApi.executeCommand). Records the command in the terminal's
    // history (in re-runnable `vulnesis vdb …` form) and writes its result file,
    // so the kernel owns files + history regardless of where a command was run.
    async function recordExecution(
        command: { command: string; raw: string },
        response: VdbResultMinimal,
    ): Promise<void> {
        // A result file is OPFS; the sandbox tier writes none.
        if (remote.value) return

        if (!initialized.value) await init()

        const histEntry = `vulnesis vdb ${command.raw}`
        if (commandHistory.value[0] !== histEntry) {
            commandHistory.value.unshift(histEntry)
        }

        if (isSuccess(response)) {
            await writeVdbResultFile(command, response)
        }
    }

    // ── Execute pipeline ────────────────────────────────────────────────────────

    async function internalDispatchVdb(args: string[]): Promise<KernelStageResult> {
        // args[0] should be 'vdb', rest is the vdb command + its args
        if (args[0] !== 'vdb' || args.length < 2) {
            return { stdout: '', stderr: 'usage: vulnesis vdb <command> [args...]' }
        }

        const vdbCmdName = args[1].toLowerCase()
        if (!(vdbCmdName in VDB_COMMANDS)) {
            return { stdout: '', stderr: `vulnesis vdb: unknown command: ${vdbCmdName}` }
        }

        // Parse "vuln CVE-…" (subcommand + args) into a VdbCommand using the
        // shared parser, then run it through the exported background executor,
        // which appends API logs to the vdb-console terminal + JSON tab + history
        // without clearing the main console. Dynamic imports avoid circular deps.
        const { parseRawCommand } = await import('@/composables/useVdbCommand')
        const vdbCommand = parseRawCommand(args.slice(1).join(' '))
        if (!vdbCommand) {
            return { stdout: '', stderr: `vulnesis vdb: could not parse: ${args.slice(1).join(' ')}` }
        }

        const { useVdbApi } = await import('@/composables/useVdbApi')
        const result = await useVdbApi().executeBackgroundCommand(vdbCommand)

        if (isSuccess(result.response)) {
            const written = await writeVdbResultFile(vdbCommand, result.response)


            // Emit the status line ourselves so the JSON can flow down the pipe
            // (returned as stdout) without being auto-dumped when run alone.
            addKernelLog('output', written.persisted
                ? `wrote ${written.fileName} (${written.bytes} bytes)`
                : `wrote ${written.fileName} (session only)`)

            return { stdout: written.content }
        }

        const errMsg = typeof result.response.data.error === 'string'
            ? result.response.data.error
            : `status ${result.response.meta.status}`

        return { stdout: '', stderr: `vulnesis vdb: ${errMsg}` }
    }

    async function playDenialAnimation(): Promise<void> {
        const sleep = (ms: number): Promise<void> => new Promise(resolve => setTimeout(resolve, ms))

        animationActive.value = true
        for (let i = 0; i < RUNTIME_DENIAL_FRAMES.length; i++) {
            animationFrame.value = RUNTIME_DENIAL_FRAMES[i]

            // Hold the final table-flip frame a beat longer for comedic effect.
            await sleep(i === RUNTIME_DENIAL_FRAMES.length - 1 ? 750 : 240)
        }
        animationActive.value = false
        animationFrame.value = ''
    }

    // ── Sandbox tier: attach, detach and run ────────────────────────────────────

    // A line the local kernel would log goes to the saved local buffer while a
    // remote is attached, so the sandbox terminal never shows it.
    function logLocal(kind: KernelLog['kind'], text: string): void {
        if (!remote.value) {
            addKernelLog(kind, text)

            return
        }
        localLogs.push({ id: ++logIdCounter, kind, text })
    }

    function attachRemote(binding: KernelRemote): void {
        if (remote.value) detachRemote()
        localLogs = kernelLogs.value
        localHistory = commandHistory.value
        kernelLogs.value = []
        commandHistory.value = []
        remote.value = binding
        remoteCwd.value = binding.cwd
        runPrinted.clear()
        issuedHere.clear()
        remoteLive.value = null
        attachedAt = Date.now()
        addKernelLog('system', `kernel: tier = sandbox, commands dispatch to belai rc on ${binding.hostname}`)
        addKernelLog('system', `kernel: host ${binding.hostname} · cwd ${binding.cwd} · bubblewrap as in the TUI`)
        addKernelLog('system', 'kernel: output is recorded in the session thread and never sent to the model')
    }

    function detachRemote(): void {
        if (!remote.value) return
        remote.value = null
        remoteCwd.value = ''
        remoteStatus.value = 'connected'
        runPrinted.clear()
        issuedHere.clear()
        remoteLive.value = null
        kernelLogs.value = localLogs
        commandHistory.value = localHistory
        localLogs = []
        localHistory = []

        // The local kernel waited: bring its storage up now.
        if (!initialized.value) void init()
    }

    /** The drawer sent this run itself, so its prompt line is already in the buffer. */
    function markRemoteIssued(id: string): void {
        issuedHere.add(id)
    }

    /** Ask the drawer to open (the session thread's "Open console" link). */
    function requestConsoleOpen(): void {
        consoleOpenRequest.value++
    }

    /**
     * Print the session's shell lines into the sandbox buffer as the host
     * writes them: the prompt line and a "connecting" note for a line sent from
     * the composer, the output as it arrives (only what is new), and the closing
     * facts once it ends. Idempotent: the page passes every line each time and
     * the buffer only gains what it has not shown.
     */
    function syncRemoteRuns(runs: KernelRunView[]): void {
        const target = remote.value
        if (!target) return
        let live: KernelLiveRun | null = null

        for (const run of runs) {
            // A line typed in the TUI is not the drawer's; one the drawer sent is, whatever the host called it.
            if (run.source === 'tui' && !issuedHere.has(run.id)) continue
            let st = runPrinted.get(run.id)

            if (!st) {
                const history = run.state === 'done' && run.startedAt < attachedAt - 2000
                st = { printed: history ? run.output : '', headed: history, ended: history }
                runPrinted.set(run.id, st)
            }
            if (!st.headed) {
                st.headed = true
                if (!issuedHere.has(run.id)) {
                    addKernelLog('prompt', `${prompt.value}${run.command}`)
                    if (run.state === 'connecting') addKernelLog('system', `connecting to ${target.hostname}...`)
                }
            }

            // Only ever append. The host's final text starts with what streamed;
            // when it does not (a capped stream) the buffer keeps what it has.
            if (run.output.length > st.printed.length && run.output.startsWith(st.printed)) {
                addKernelLog('output', run.output.slice(st.printed.length).replace(/\n$/, ''))
                st.printed = run.output
            }

            if (run.state === 'done' && !st.ended) {
                st.ended = true
                const facts = [`exit ${run.exitCode}`]
                if (run.durationMs) facts.push(`${run.durationMs}ms`)
                facts.push(run.source === 'composer' ? 'output goes to belai' : 'never sent to the model')
                if (run.verdict) facts.push(`classifier: ${run.verdict}`)
                addKernelLog(run.failed ? 'error' : 'system', facts.join(' · '))
            }
            else if (run.state !== 'done') {
                live = { id: run.id, command: run.command, startedAt: run.startedAt }
            }
        }
        const same = remoteLive.value?.id === live?.id
        if (!same) remoteLive.value = live
    }

    async function executeRemote(raw: string): Promise<void> {
        const target = remote.value
        const line = raw.trim()
        if (!target || !line) return

        commandHistory.value.unshift(raw)
        addKernelLog('prompt', `${prompt.value}${raw}`)

        if (line === 'clear') {
            clearKernel()

            return
        }
        if (line === 'exit') {
            detachRemote()
            addKernelLog('system', 'kernel: sandbox shell closed, back to the local console')

            return
        }

        if (remoteStatus.value === 'offline') {
            addKernelLog('error', `kernel: belai rc on ${target.hostname} is not answering, nothing was run`)

            return
        }

        // Acknowledged at once: the host may take a while to pick the line up.
        addKernelLog('system', `connecting to ${target.hostname}...`)
        isExecuting.value = true
        try {
            const res = await target.exec(line, remoteCwd.value)

            // Detached or re-attached while the host was running the line.
            if (remote.value !== target) return

            // A streamed line's output and closing facts are printed by
            // syncRemoteRuns as they arrive.
            if (res.stdout && !res.streamed) addKernelLog('output', res.stdout.replace(/\n$/, ''))
            if (res.stderr) addKernelLog('error', res.stderr)
            if (res.cwd) remoteCwd.value = res.cwd

            if (!res.streamed) {
                const facts = [`exit ${res.exitCode}`, `${res.durationMs}ms`, 'recorded in the session thread']
                if (res.verdict) facts.push(`classifier: ${res.verdict}`)
                addKernelLog('system', facts.join(' · '))
            }
        }
        catch (err) {
            if (remote.value === target) {
                addKernelLog('error', err instanceof Error ? err.message : 'the host did not answer')
            }
        }
        finally {
            isExecuting.value = false
        }
    }

    async function execute(raw: string): Promise<void> {
        if (!raw.trim()) return

        if (remote.value) {
            await executeRemote(raw)

            return
        }

        // Push to session-only history (newest first) and echo the prompt line.
        commandHistory.value.unshift(raw)
        addKernelLog('prompt', `${prompt.value}${raw}`)

        isExecuting.value = true
        try {
            // Split on pipe, parse each stage (quote-aware)
            const parsed = raw.split('|').map(s => s.trim()).filter(Boolean).map(parseStage)

            let stdin = ''

            for (let i = 0; i < parsed.length; i++) {
                const { cmd, args } = parsed[i]

                // Runtime-like names get the "no no no" table-flip gag and stop
                // the pipeline (this is a file browser, not a shell).
                if (RUNTIME_LIKE.has(cmd)) {
                    await playDenialAnimation()

                    return
                }

                let result: KernelStageResult

                // vulnesis prints its own status line and returns the response
                // JSON as stdout so it can be piped (| head, | jq, | wc). Don't
                // auto-print its stdout when it's the last stage: that would dump
                // the whole multi-MB JSON.
                let autoPrint = true

                if (cmd === 'vulnesis') {
                    result = await internalDispatchVdb(args)
                    autoPrint = false
                }
                else {
                    const handler = commands.get(cmd)
                    if (!handler) {
                        addKernelLog('error', `command not found: ${cmd}`)

                        return
                    }
                    result = await handler(args, stdin)
                }

                if (result.clear) {
                    clearKernel()

                    return
                }

                if (result.stderr) addKernelLog('error', result.stderr)

                stdin = result.stdout

                // Only the last stage's stdout is printed; intermediate stages
                // feed the next command via stdin.
                if (i === parsed.length - 1 && autoPrint && result.stdout) {
                    addKernelLog('output', result.stdout)
                }
            }
        }
        finally {
            isExecuting.value = false
        }
    }

    function parseStage(stage: string): { cmd: string; args: string[] } {
        const tokens: string[] = []
        let current = ''
        let inSingle = false
        let inDouble = false

        for (const ch of stage) {
            if (ch === "'" && !inDouble) {
                inSingle = !inSingle
            }
            else if (ch === '"' && !inSingle) {
                inDouble = !inDouble
            }
            else if (ch === ' ' && !inSingle && !inDouble) {
                if (current) {
                    tokens.push(current)
                    current = ''
                }
            }
            else {
                current += ch
            }
        }
        if (current) tokens.push(current)

        if (tokens.length === 0) return { cmd: '', args: [] }
        
        return { cmd: tokens[0], args: tokens.slice(1) }
    }

    // ── Init / Reset ────────────────────────────────────────────────────────────

    function freshState(tier: KvStorage['storageTier']): KernelMeta {
        return {
            cwd: DEFAULT_HOME,
            home: DEFAULT_HOME,
            fileCount: 0,
            MAX_FILES: tier === 'localstorage' ? 10 : 100,
            lastAccessed: {},
            createdAt: {},
        }
    }

    async function init(): Promise<void> {
        if (initialized.value) return

        // The sandbox tier never opens OPFS. The local kernel starts when it
        // detaches.
        if (remote.value) return

        storage.value = await createStorage()

        let state = await storage.value.readState()
        if (!state) {
            state = freshState(storage.value.storageTier)
            await storage.value.writeState(state)
        }

        cwd.value = state.cwd
        home.value = state.home
        fileCount.value = state.fileCount
        MAX_FILES.value = state.MAX_FILES
        lastAccessed.value = { ...state.lastAccessed }
        createdAt.value = { ...(state.createdAt ?? {}) }

        // Re-derive directories that hold persisted files (empty dirs are
        // session-only and don't survive reload).
        dirs.value = new Set()
        for (const f of await storage.value.listFiles()) {
            registerAncestors(f)
        }

        // Sanitize a stale/escaped cwd (e.g. an old build that walked above home,
        // or a session-only dir that no longer exists) back to home.
        if (cwd.value !== home.value && !dirExists(cwd.value)) {
            cwd.value = home.value
            await persistState()
        }

        initialized.value = true

        const tierLabel = storage.value.storageTier === 'opfs'
            ? 'OPFS (Origin Private File System)'
            : storage.value.storageTier === 'indexeddb'
                ? 'IndexedDB'
                : 'localStorage'

        logLocal('system', `kernel: storage tier = ${tierLabel}`)
        if (storage.value.storageTier === 'localstorage') {
            logLocal('system', 'kernel: limited to 10 files (localStorage mode)')
        }
    }

    async function resetKernel(): Promise<void> {
        // The sandbox terminal has no files or state of its own to reset.
        if (remote.value) {
            clearKernel()
            commandHistory.value = []

            return
        }

        if (storage.value) {
            await storage.value.deleteAll()
            await storage.value.writeState(freshState(storage.value.storageTier))
        }

        sessionFiles.value = {}
        lastAccessed.value = {}
        createdAt.value = {}
        dirs.value = new Set()
        fileCount.value = 0
        commandHistory.value = []
        cwd.value = DEFAULT_HOME
        home.value = DEFAULT_HOME

        clearKernel()

        // The Reset dialog promises to clear *all* terminal output, so also wipe
        // the shared vdb-console API logs even though the kernel no longer writes
        // to them.
        const { useVdbConsoleStore } = await import('./vdb-console')

        useVdbConsoleStore().clearLogs()

        addKernelLog('system', 'kernel: state reset')
    }

    // Names offered by command completion. `vulnesis` is handled specially in
    // execute() so it isn't in the commands Map.
    const commandNames = [...commands.keys(), 'vulnesis'].sort()

    return {
        // State
        cwd,
        home,
        fileCount,
        MAX_FILES,
        initialized,
        commandHistory,
        commandNames,
        prompt,
        promptCwd,
        remote,
        remoteCwd,
        remoteStatus,
        remoteLive,
        consoleOpenRequest,
        kernelLogs,
        isExecuting,
        animationActive,
        animationFrame,

        // Actions
        init,
        execute,
        attachRemote,
        detachRemote,
        markRemoteIssued,
        requestConsoleOpen,
        syncRemoteRuns,
        recordExecution,
        reset: resetKernel,
        addKernelLog,
        clearKernel,

        // FS (exposed for testing + prompt file completion)
        lsFiles,
        listEntries,
        cdPath,
        mkdirDir,
        writeFsFile,
        writeFsPath,
        catFs,
        rmNode,
        mvNode,
        cpNode,
    }
})
