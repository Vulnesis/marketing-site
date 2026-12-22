import { beforeEach, afterEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'

// ── Controllable in-memory storage injected via createStorage() ──────────────
const h = vi.hoisted(() => {
    class InMemoryStorage {
        storageTier = 'localstorage' as const
        state: unknown = null
        files = new Map<string, string>()
        failWrites = false

        async readState() { return this.state ? JSON.parse(JSON.stringify(this.state)) : null }
        async writeState(s: unknown) { this.state = JSON.parse(JSON.stringify(s)) }
        async readFile(p: string) { return this.files.has(p) ? this.files.get(p)! : null }
        async writeFile(p: string, c: string) {
            if (this.failWrites) return { ok: false, error: 'QuotaExceededError' }
            this.files.set(p, c)
            
            return { ok: true }
        }

        async deleteFile(p: string) { this.files.delete(p) }
        async deleteAll() { this.state = null; this.files.clear() }
        async listFiles() { return [...this.files.keys()] }
    }
    const instance = new InMemoryStorage()
    const execBg = vi.fn()
    const routerPush = vi.fn()
    const routerReplace = vi.fn()
    const currentRoute = { value: { path: '/other', query: {} as Record<string, string> } }
    
    return { instance, execBg, routerPush, routerReplace, currentRoute }
})

vi.mock('@/lib/kv-storage', () => ({ createStorage: async () => h.instance }))
vi.mock('@/composables/useVdbApi', () => ({ useVdbApi: () => ({ executeBackgroundCommand: h.execBg }) }))
vi.mock('@/router', () => ({
    default: {
        currentRoute: h.currentRoute,
        push: h.routerPush,
        replace: h.routerReplace,
    },
}))
vi.mock('@/composables/useVdbCommand', () => ({
    parseRawCommand: (raw: string) => {
        const parts = raw.split(/\s+/).filter(Boolean)
        
        return { command: parts[0], args: parts.slice(1), flags: {}, raw }
    },
}))

import { useVdbKernelStore } from './vdb-kernel'
import { useVdbConsoleStore } from './vdb-console'

type Kernel = ReturnType<typeof useVdbKernelStore>

function lastOutput(k: Kernel): string | undefined {
    return [...k.kernelLogs].reverse().find(l => l.kind === 'output')?.text
}
function texts(k: Kernel): string[] {
    return k.kernelLogs.map(l => l.text)
}

let now = 1_000
beforeEach(async () => {
    setActivePinia(createPinia())
    h.instance.state = null
    h.instance.files.clear()
    h.instance.failWrites = false
    h.execBg.mockReset()
    h.routerPush.mockReset()
    h.routerReplace.mockReset()
    h.currentRoute.value = { path: '/other', query: {} }

    // Deterministic, monotonically increasing clock for LRU ordering.
    now = 1_000
    vi.spyOn(Date, 'now').mockImplementation(() => (now += 1000))
})

afterEach(() => {
    vi.restoreAllMocks()
})

async function freshKernel(): Promise<Kernel> {
    const k = useVdbKernelStore()

    await k.init()
    
    return k
}

describe('vdb-kernel store', () => {
    it('initializes on the injected tier and logs it', async () => {
        const k = await freshKernel()

        expect(k.initialized).toBe(true)
        expect(k.MAX_FILES).toBe(10) // localstorage tier
        expect(texts(k).some(t => t.includes('storage tier = localStorage'))).toBe(true)
    })

    it('echo joins args; pwd prints cwd', async () => {
        const k = await freshKernel()

        await k.execute('echo hello world')
        expect(lastOutput(k)).toBe('hello world')
        await k.execute('pwd')
        expect(lastOutput(k)).toBe('~/projects/my-app')
    })

    it('echoes the prompt line and records command history (newest first)', async () => {
        const k = await freshKernel()

        await k.execute('echo a')
        await k.execute('echo b')
        expect(k.commandHistory).toEqual(['echo b', 'echo a'])
        expect(k.kernelLogs.some(l => l.kind === 'prompt' && l.text.includes('echo a'))).toBe(true)
    })

    it('reports unknown commands', async () => {
        const k = await freshKernel()

        await k.execute('frobnicate x')
        expect(texts(k).some(t => t === 'command not found: frobnicate')).toBe(true)
    })

    it('ls reflects writes; cd into a file fails; cd .. walks up', async () => {
        const k = await freshKernel()

        expect(await k.lsFiles()).toEqual([])
        await k.writeFsFile('a.json', '1')
        await k.writeFsFile('b.json', '2')

        const names = (await k.lsFiles()).map(p => p.split('/').pop())

        expect(names.sort()).toEqual(['a.json', 'b.json'])

        const into = await k.cdPath('a.json')

        expect(into.ok).toBe(false)

        await k.mkdirDir('sub')
        await k.cdPath('sub')
        expect(k.cwd).toBe('~/projects/my-app/sub')
        await k.cdPath('..')
        expect(k.cwd).toBe('~/projects/my-app')
    })

    it('cat reads files and errors on missing', async () => {
        const k = await freshKernel()

        await k.writeFsFile('x.json', 'content')

        const ok = await k.catFs('x.json')

        expect(ok).toEqual({ ok: true, content: 'content' })

        const miss = await k.catFs('nope.json')

        expect(miss.ok).toBe(false)
    })

    it('pipes cat into jq to resolve a path', async () => {
        const k = await freshKernel()

        await k.writeFsFile('vuln.json', JSON.stringify({ cveId: 'CVE-2024-3094', cvss: { score: 10 }, refs: ['a', 'b'] }))
        await k.execute('cat vuln.json | jq $.cveId')
        expect(lastOutput(k)).toBe('CVE-2024-3094')
        await k.execute('cat vuln.json | jq $.cvss.score')
        expect(lastOutput(k)).toBe('10')
        await k.execute('cat vuln.json | jq $.refs[1]')
        expect(lastOutput(k)).toBe('b')
        await k.execute('cat vuln.json | jq $.missing')
        expect(lastOutput(k)).toBe('null')
    })

    it('wc counts stdin from a pipe', async () => {
        const k = await freshKernel()

        await k.execute('echo one two three | wc')

        // 1 line, 3 words, 13 chars ("one two three")
        expect(lastOutput(k)).toBe('1 3 13')
    })

    it('clear empties the kernel buffer only', async () => {
        const k = await freshKernel()

        await k.execute('echo hi')
        expect(k.kernelLogs.length).toBeGreaterThan(0)
        await k.execute('clear')
        expect(k.kernelLogs.length).toBe(0)
    })

    it('file reports a created date sourced from createdAt, not access time', async () => {
        const k = await freshKernel()

        await k.writeFsFile('d.json', '{}')
        await k.catFs('d.json') // bump lastAccessed
        await k.execute('file d.json')

        const out = lastOutput(k) ?? ''

        expect(out).toContain('application/json')
        expect(out).toMatch(/created \d{4}-/)
    })

    it('open publishes a JSON file as a GUI JSON tab and navigates to it', async () => {
        const k = await freshKernel()
        const store = useVdbConsoleStore()

        await k.writeFsFile('doc.json', JSON.stringify({ ok: true }, null, 2))
        await k.execute('open doc.json')

        const tabId = 'file:~/projects/my-app/doc.json'

        expect(store.openedJsonFiles[tabId]).toMatchObject({
            id: tabId,
            path: '~/projects/my-app/doc.json',
            name: 'doc.json',
            content: '{\n  "ok": true\n}',
        })
        expect(store.activeJsonSubTab).toBe(tabId)
        expect(lastOutput(k)).toBe('opened doc.json in JSON tab')
        expect(h.routerPush).toHaveBeenCalledWith({ path: '/resolve/lookup', query: { tab: 'json' } })
    })

    it('writeFsPath saves edited GUI file content back for terminal commands', async () => {
        const k = await freshKernel()

        await k.writeFsFile('doc.json', JSON.stringify({ ok: true }, null, 2))
        await k.writeFsPath('~/projects/my-app/doc.json', JSON.stringify({ ok: false, saved: true }, null, 2))

        expect(await k.catFs('doc.json')).toMatchObject({
            ok: true,
            content: '{\n  "ok": false,\n  "saved": true\n}',
        })

        await k.execute('jq $.saved doc.json')
        expect(lastOutput(k)).toBe('true')
    })

    it('open rejects non-JSON files without creating a GUI tab', async () => {
        const k = await freshKernel()
        const store = useVdbConsoleStore()

        await k.writeFsFile('notes.txt', 'plain text')
        await k.execute('open notes.txt')

        expect(Object.keys(store.openedJsonFiles)).toHaveLength(0)
        expect(texts(k).some(t => t === 'open: notes.txt: unsupported content type text/plain')).toBe(true)
        expect(h.routerPush).not.toHaveBeenCalled()
    })

    it('evicts the LRU file and logs it when MAX_FILES is exceeded', async () => {
        const k = await freshKernel()
        for (let i = 0; i < 10; i++) {
            await k.writeFsFile(`f${i}.json`, String(i))
        }
        expect(k.fileCount).toBe(10)

        // 11th write triggers eviction of the oldest (f0.json)
        await k.writeFsFile('f10.json', '10')
        expect(k.fileCount).toBe(10)
        expect(texts(k).some(t => t.startsWith('lru: ejected') && t.includes('f0.json'))).toBe(true)
        expect(await k.catFs('f0.json')).toMatchObject({ ok: false })
    })

    it('vulnesis vdb writes <command>.json on success', async () => {
        h.execBg.mockResolvedValue({
            response: { data: { cveId: 'CVE-2024-3094' }, meta: { status: 200 } },
            logs: [],
        })

        const k = await freshKernel()

        await k.execute('vulnesis vdb vuln CVE-2024-3094')
        expect(h.execBg).toHaveBeenCalledOnce()
        expect(lastOutput(k)).toContain('wrote vuln.json')
        expect(await k.catFs('vuln.json')).toMatchObject({ ok: true })
    })

    it('vulnesis vdb keeps the file session-only and warns when persistence fails', async () => {
        h.execBg.mockResolvedValue({
            response: { data: { cveId: 'CVE-1' }, meta: { status: 200 } },
            logs: [],
        })
        h.instance.failWrites = true

        const k = await freshKernel()

        await k.execute('vulnesis vdb vuln CVE-1')

        expect(lastOutput(k)).toContain('session only')

        // The too-large warning is emitted as a separate kernel warn line.
        expect(texts(k).some(t => t.includes('too large') && t.includes('view in the JSON tab'))).toBe(true)

        // Still catable for the session despite not persisting.
        expect(await k.catFs('vuln.json')).toMatchObject({ ok: true, content: expect.stringContaining('CVE-1') })
    })

    it('reset wipes files, history and cwd', async () => {
        const k = await freshKernel()

        await k.writeFsFile('keep.json', '1')
        await k.execute('echo hi')
        await k.mkdirDir('sub')
        await k.cdPath('sub')
        await k.reset()
        expect(k.fileCount).toBe(0)
        expect(k.commandHistory).toEqual([])
        expect(k.cwd).toBe('~/projects/my-app')
        expect(await k.lsFiles()).toEqual([])
        expect(h.instance.files.size).toBe(0)
    })

    // Regression: `execute('ls')` (not lsFiles() directly) used to double-normalize
    // the path and show nothing once a file existed, at home and in subdirs.
    it('execute("ls") lists files at home and from a sub-directory', async () => {
        const k = await freshKernel()

        await k.writeFsFile('home.json', '1')
        await k.execute('ls')
        expect(lastOutput(k)).toBe('home.json')

        await k.mkdirDir('sub')
        await k.cdPath('sub')
        expect(k.cwd).toBe('~/projects/my-app/sub')
        await k.writeFsFile('nested.json', '2')
        await k.execute('ls')
        expect(lastOutput(k)).toBe('nested.json')
    })

    it('help lists every command and the man hint', async () => {
        const k = await freshKernel()

        await k.execute('help')

        const out = lastOutput(k) ?? ''
        for (const cmd of ['help', 'man', 'ls', 'cd', 'cat', 'jq', 'vulnesis']) {
            expect(out).toContain(cmd)
        }
        expect(out).toContain("man <command>")
    })

    it('man <command> prints a manual page', async () => {
        const k = await freshKernel()

        await k.execute('man cat')

        const out = lastOutput(k) ?? ''

        expect(out).toContain('NAME')
        expect(out).toContain('SYNOPSIS')
        expect(out).toContain('DESCRIPTION')
        expect(out).toContain('cat <file>')
    })

    it('man vulnesis lists visible vdb subcommands + docs URL, hides hidden ones', async () => {
        const k = await freshKernel()

        await k.execute('man vulnesis')

        const out = lastOutput(k) ?? ''


        // Visible commands appear as 6-space-indented headers.
        expect(out).toMatch(/\n {6}vuln /)
        expect(out).toMatch(/\n {6}search /)
        expect(out).toContain('https://docs.vulnes.is/cli/get-started/install/')

        // `exploits` is hidden: its header and subcommands must not appear.
        expect(out).not.toMatch(/\n {6}exploits /)
        expect(out).not.toContain('exploits sources')
    })

    it('man with no topic and unknown topic report errors', async () => {
        const k = await freshKernel()

        await k.execute('man')
        expect(texts(k).some(t => t.includes('what manual page do you want'))).toBe(true)

        await k.execute('man bogus')
        expect(texts(k).some(t => t === 'No manual entry for bogus')).toBe(true)
    })

    // ── Directory model (session-only real dirs) ──────────────────────────────

    it('mkdir creates a directory that shows in ls and is cd-able', async () => {
        const k = await freshKernel()

        await k.execute('mkdir d')
        await k.execute('ls')
        expect(lastOutput(k)).toBe('d/')

        await k.execute('cd d')
        expect(k.cwd).toBe('~/projects/my-app/d')
        await k.execute('pwd')
        expect(lastOutput(k)).toBe('~/projects/my-app/d')
    })

    it('cd into a non-existent directory errors', async () => {
        const k = await freshKernel()

        await k.execute('cd nope')
        expect(texts(k).some(t => t.includes('cd: no such file or directory: nope'))).toBe(true)
        expect(k.cwd).toBe('~/projects/my-app')
    })

    it('cd .. is clamped at home', async () => {
        const k = await freshKernel()

        await k.execute('cd ../../../..')
        expect(k.cwd).toBe('~/projects/my-app')
    })

    it('ls lists directories (with /) before files, each sorted', async () => {
        const k = await freshKernel()

        await k.mkdirDir('zeta')
        await k.mkdirDir('alpha')
        await k.writeFsFile('z.json', '1')
        await k.writeFsFile('a.json', '2')
        await k.execute('ls')
        expect(lastOutput(k)).toBe(['alpha/', 'zeta/', 'a.json', 'z.json'].join('\n'))
    })

    it('rm removes a directory and the files under it', async () => {
        const k = await freshKernel()

        await k.mkdirDir('d')
        await k.cdPath('d')
        await k.writeFsFile('inside.json', '1')
        await k.cdPath('..')

        await k.execute('rm d')
        await k.execute('ls')
        expect(lastOutput(k) ?? '').not.toContain('d/')

        // The file under d is gone too.
        expect(await k.catFs('d/inside.json')).toMatchObject({ ok: false })
    })

    it('init sanitizes an escaped cwd back to home', async () => {
        h.instance.state = {
            cwd: '~/projects', // above home, an old escaped state
            home: '~/projects/my-app',
            fileCount: 0,
            MAX_FILES: 10,
            lastAccessed: {},
            createdAt: {},
        }

        const k = await freshKernel()

        expect(k.cwd).toBe('~/projects/my-app')
    })

    it('re-derives directories holding a persisted file on init', async () => {
        // Simulate a persisted file living under a sub-directory.
        h.instance.files.set('~/projects/my-app/sub/keep.json', '1')

        const k = await freshKernel()

        await k.execute('ls')
        expect(lastOutput(k)).toBe('sub/')


        // …and the re-derived dir is cd-able.
        const into = await k.cdPath('sub')

        expect(into.ok).toBe(true)
    })

    // ── recordExecution: search/deep-link/rerun populate kernel files+history ──

    it('recordExecution writes <command>.json and records re-runnable history', async () => {
        const k = await freshKernel()

        await k.recordExecution(
            { command: 'vuln', raw: 'vuln CVE-1' },
            { data: { cveId: 'CVE-1' }, meta: { status: 200 } },
        )

        expect(k.commandHistory[0]).toBe('vulnesis vdb vuln CVE-1')
        expect(await k.catFs('vuln.json')).toMatchObject({ ok: true, content: expect.stringContaining('CVE-1') })
        await k.execute('ls')
        expect(lastOutput(k)).toBe('vuln.json')
    })

    it('recordExecution records history but writes no file on a failed response', async () => {
        const k = await freshKernel()

        await k.recordExecution(
            { command: 'vuln', raw: 'vuln CVE-X' },
            { data: { error: 'not found' }, meta: { status: 404 } },
        )

        expect(k.commandHistory[0]).toBe('vulnesis vdb vuln CVE-X')
        expect(await k.catFs('vuln.json')).toMatchObject({ ok: false })
    })

    it('recordExecution does not duplicate consecutive identical history entries', async () => {
        const k = await freshKernel()

        const cmd = { command: 'vuln', raw: 'vuln CVE-1' }
        const resp = { data: { cveId: 'CVE-1' }, meta: { status: 200 } }

        await k.recordExecution(cmd, resp)
        await k.recordExecution(cmd, resp)

        expect(k.commandHistory.filter(h => h === 'vulnesis vdb vuln CVE-1')).toHaveLength(1)
    })

    // ── Pipes / stdin-aware tools ─────────────────────────────────────────────

    it('head and tail read stdin when no file operand is given', async () => {
        const k = await freshKernel()

        await k.writeFsFile('multi.txt', 'l1\nl2\nl3')
        await k.execute('cat multi.txt | head -n2')
        expect(lastOutput(k)).toBe('l1\nl2')
        await k.execute('cat multi.txt | tail -n1')
        expect(lastOutput(k)).toBe('l3')
        await k.execute('echo hello | head')
        expect(lastOutput(k)).toBe('hello')
    })

    it('cat passes through stdin', async () => {
        const k = await freshKernel()

        await k.execute('echo piped | cat')
        expect(lastOutput(k)).toBe('piped')
    })

    // ── jq: file input, jq-style iteration, array output ──────────────────────

    it('jq reads a file argument directly', async () => {
        const k = await freshKernel()

        await k.writeFsFile('v.json', JSON.stringify({ cveId: 'CVE-9' }))
        await k.execute('jq .cveId v.json')
        expect(lastOutput(k)).toBe('CVE-9')
    })

    it('jq supports jq-style [] iteration and prints arrays one-per-line', async () => {
        const k = await freshKernel()

        await k.writeFsFile('d.json', JSON.stringify({
            items: [{ name: 'a' }, { name: 'b' }],
            refs: ['x', 'y'],
            adp: [{ b: { c: 'X' } }, { b: { c: 'Y' } }],
        }))

        await k.execute('cat d.json | jq .items[].name')
        expect(lastOutput(k)).toBe('a\nb')

        await k.execute('cat d.json | jq .refs')
        expect(lastOutput(k)).toBe('x\ny')

        await k.execute('cat d.json | jq .adp[].b.c')
        expect(lastOutput(k)).toBe('X\nY')
    })

    // ── vulnesis streams its JSON down the pipe ────────────────────────────────

    it('vulnesis pipes its JSON to the next tool and logs a status', async () => {
        h.execBg.mockResolvedValue({
            response: { data: { cveId: 'CVE-1', nested: { a: 1 } }, meta: { status: 200 } },
            logs: [],
        })

        const k = await freshKernel()

        await k.execute('vulnesis vdb vuln CVE-1 | head -n1')

        // First line of the pretty-printed JSON flows through head.
        expect(lastOutput(k)).toBe('{')

        // …and the write status is still surfaced.
        expect(texts(k).some(t => t.startsWith('wrote vuln.json'))).toBe(true)
    })

    it('vulnesis run alone shows status only (no JSON dump)', async () => {
        h.execBg.mockResolvedValue({
            response: { data: { cveId: 'CVE-1' }, meta: { status: 200 } },
            logs: [],
        })

        const k = await freshKernel()

        await k.execute('vulnesis vdb vuln CVE-1')
        expect(lastOutput(k)).toContain('wrote vuln.json')

        // The response JSON must not be dumped to the terminal.
        expect(texts(k).some(t => t.includes('cveId'))).toBe(false)
    })

    it('vulnesis piped into wc counts the JSON', async () => {
        h.execBg.mockResolvedValue({
            response: { data: { cveId: 'CVE-1' }, meta: { status: 200 } },
            logs: [],
        })

        const k = await freshKernel()

        await k.execute('vulnesis vdb vuln CVE-1 | wc')

        // wc output: "<lines> <words> <chars>"
        expect(lastOutput(k)).toMatch(/^\d+ \d+ \d+$/)
    })

    // ── grep ──────────────────────────────────────────────────────────────────

    it('grep filters matching lines from stdin', async () => {
        const k = await freshKernel()

        await k.writeFsFile('log.txt', 'alpha\nBeta\ngamma\nbeta-2')
        await k.execute('cat log.txt | grep beta')
        expect(lastOutput(k)).toBe('beta-2')
    })

    it('grep -i ignores case, -v inverts, -n numbers, -c counts', async () => {
        const k = await freshKernel()

        await k.writeFsFile('log.txt', 'apple\nBANANA\ncherry')

        await k.execute('cat log.txt | grep -i banana')
        expect(lastOutput(k)).toBe('BANANA')

        // -v keeps lines NOT matching: only BANANA lacks an 'e'.
        await k.execute('cat log.txt | grep -v e')
        expect(lastOutput(k)).toBe('BANANA')

        await k.execute('cat log.txt | grep -n cherry')
        expect(lastOutput(k)).toBe('3:cherry')

        // -ic counts (case-insensitive): apple + BANANA contain 'a'.
        await k.execute('cat log.txt | grep -ic a')
        expect(lastOutput(k)).toBe('2')
    })

    it('grep reads a file argument and errors on a bad pattern / no input', async () => {
        const k = await freshKernel()

        await k.writeFsFile('log.txt', 'one\ntwo')

        await k.execute('grep two log.txt')
        expect(lastOutput(k)).toBe('two')

        await k.execute('grep "(" log.txt')
        expect(texts(k).some(t => t.startsWith('grep: invalid pattern'))).toBe(true)

        await k.execute('grep foo')
        expect(texts(k).some(t => t.includes('grep: no input'))).toBe(true)
    })

    it('exposes commandNames (incl. grep + vulnesis) and lists grep in help', async () => {
        const k = await freshKernel()

        expect(k.commandNames).toContain('grep')
        expect(k.commandNames).toContain('vulnesis')

        await k.execute('help')
        expect(lastOutput(k)).toContain('grep')
    })

    it('listEntries returns cwd basenames, directories (name/) before files', async () => {
        const k = await freshKernel()

        await k.mkdirDir('sub')
        await k.writeFsFile('z.json', '1')
        await k.writeFsFile('a.json', '2')

        expect(await k.listEntries()).toEqual(['sub/', 'a.json', 'z.json'])
    })
})
