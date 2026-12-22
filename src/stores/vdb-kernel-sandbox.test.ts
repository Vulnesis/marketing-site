import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'

// The sandbox tier must never reach storage: createStorage is the only way the
// kernel opens OPFS, IndexedDB or localStorage.
const h = vi.hoisted(() => {
    const createStorage = vi.fn()

    const storage = {
        storageTier: 'localstorage' as const,
        state: null as unknown,
        async readState() { return this.state },
        async writeState(s: unknown) { this.state = s },
        async readFile() { return null },
        async writeFile() { return { ok: true } },
        async deleteFile() {},
        async deleteAll() {},
        async listFiles() { return [] as string[] },
    }

    return { createStorage, storage }
})

vi.mock('@/lib/kv-storage', () => ({ createStorage: h.createStorage }))
vi.mock('@/composables/useVdbApi', () => ({ useVdbApi: () => ({ executeBackgroundCommand: vi.fn() }) }))
vi.mock('@/router', () => ({ default: { currentRoute: { value: { path: '/', query: {} } }, push: vi.fn(), replace: vi.fn() } }))
vi.mock('@/composables/useVdbCommand', () => ({ parseRawCommand: () => null }))

import { useVdbKernelStore } from './vdb-kernel'
import type { KernelRemote, KernelRemoteResult, KernelRunView } from './vdb-kernel'

type Kernel = ReturnType<typeof useVdbKernelStore>

const result = (over: Partial<KernelRemoteResult> = {}): KernelRemoteResult => ({
    stdout: '',
    exitCode: 0,
    durationMs: 12,
    cwd: '/workspace/repos/Vulnesis/vdb-cyclonedx',
    ...over,
})

const binding = (exec: KernelRemote['exec']): KernelRemote => ({
    hostname: 'cloudchamber',
    cwd: '/workspace/repos/Vulnesis/vdb-cyclonedx',
    sessionId: 's1',
    exec,
})

const texts = (k: Kernel): string[] => k.kernelLogs.map(l => l.text)

beforeEach(() => {
    setActivePinia(createPinia())
    h.createStorage.mockReset()
    h.createStorage.mockResolvedValue(h.storage)
    h.storage.state = null
})

describe('kernel sandbox tier', () => {
    it('prompts with the session hostname and cwd and says which tier it is', () => {
        const k = useVdbKernelStore()

        k.attachRemote(binding(async () => result()))

        expect(k.prompt).toBe('$ cloudchamber:/workspace/repos/Vulnesis/vdb-cyclonedx › ')
        expect(k.promptCwd).toBe('cloudchamber:/workspace/repos/Vulnesis/vdb-cyclonedx')
        expect(texts(k).join('\n')).toContain('tier = sandbox')
        expect(texts(k).join('\n')).toContain('never sent to the model')
    })

    it('dispatches every line to the host, whole, in the current cwd', async () => {
        const exec = vi.fn(async () => result({ stdout: ' M go.mod\n' }))
        const k = useVdbKernelStore()

        k.attachRemote(binding(exec))
        await k.execute('git status --short | head -n 1')

        // No pipe splitting, no built-ins: the host's shell runs the line.
        expect(exec).toHaveBeenCalledWith('git status --short | head -n 1', '/workspace/repos/Vulnesis/vdb-cyclonedx')
        expect(texts(k)).toContain(' M go.mod')
        expect(texts(k).some(t => t.startsWith('exit 0 · 12ms · recorded in the session thread'))).toBe(true)
    })

    it('never opens storage, including for a gui-run command and a reset', async () => {
        const k = useVdbKernelStore()

        k.attachRemote(binding(async () => result()))
        await k.init()
        await k.execute('ls')
        await k.recordExecution({ command: 'vuln', raw: 'vuln CVE-2024-1' }, { data: {}, meta: { status: 200 } })
        await k.reset()

        expect(h.createStorage).not.toHaveBeenCalled()
    })

    it('treats runtime-like names as commands for the host, not the table-flip gag', async () => {
        const exec = vi.fn(async () => result({ stdout: 'hi' }))
        const k = useVdbKernelStore()

        k.attachRemote(binding(exec))
        await k.execute('bash -c "echo hi"')

        expect(exec).toHaveBeenCalledWith('bash -c "echo hi"', expect.any(String))
        expect(k.animationActive).toBe(false)
    })

    it('follows the cwd the host reports, so a cd carries to the next line', async () => {
        const exec = vi.fn()
            .mockResolvedValueOnce(result({ cwd: '/workspace/repos/Vulnetix' }))
            .mockResolvedValueOnce(result())

        const k = useVdbKernelStore()

        k.attachRemote(binding(exec))
        await k.execute('cd ..')
        expect(k.prompt).toContain('cloudchamber:/workspace/repos/Vulnetix ›')

        await k.execute('pwd')
        expect(exec).toHaveBeenLastCalledWith('pwd', '/workspace/repos/Vulnetix')
    })

    it('shows a refusal or a timeout as an error and keeps the prompt usable', async () => {
        const exec = vi.fn().mockRejectedValue(new Error('not allowed in plan mode'))
        const k = useVdbKernelStore()

        k.attachRemote(binding(exec))
        await k.execute('rm x')

        expect(k.kernelLogs.at(-1)).toMatchObject({ kind: 'error', text: 'not allowed in plan mode' })
        expect(k.isExecuting).toBe(false)
    })

    it('shows stderr and the classifier verdict', async () => {
        const k = useVdbKernelStore()

        k.attachRemote(binding(async () => result({ stdout: 'x', stderr: 'oops', exitCode: 2, verdict: 'prompt injection' })))
        await k.execute('cat notes.txt')

        expect(k.kernelLogs.some(l => l.kind === 'error' && l.text === 'oops')).toBe(true)
        expect(texts(k).at(-1)).toContain('exit 2')
        expect(texts(k).at(-1)).toContain('classifier: prompt injection')
    })

    it('clear empties only the sandbox buffer, and exit hands the console back', async () => {
        const k = useVdbKernelStore()

        await k.init()

        const localBefore = texts(k)

        k.attachRemote(binding(async () => result()))
        await k.execute('ls')
        await k.execute('clear')
        expect(k.kernelLogs).toHaveLength(0)

        await k.execute('exit')
        expect(k.remote).toBeNull()
        expect(k.prompt).toContain('~/projects/my-app')
        expect(texts(k).slice(0, localBefore.length)).toEqual(localBefore)
    })

    it('puts the local console back on detach, history included', async () => {
        const k = useVdbKernelStore()

        await k.init()
        await k.execute('pwd')

        const history = [...k.commandHistory]
        const logs = texts(k)

        k.attachRemote(binding(async () => result()))
        await k.execute('ls')
        expect(k.commandHistory).toEqual(['ls'])

        k.detachRemote()
        expect(k.commandHistory).toEqual(history)
        expect(texts(k)).toEqual(logs)
    })

    it('starts the local kernel on detach when it never started', async () => {
        const k = useVdbKernelStore()

        k.attachRemote(binding(async () => result()))
        await k.init()
        expect(k.initialized).toBe(false)

        k.detachRemote()
        await vi.waitFor(() => expect(k.initialized).toBe(true))
        expect(h.createStorage).toHaveBeenCalledTimes(1)
    })

    it('ignores a result that lands after the remote was detached', async () => {
        let release: (r: KernelRemoteResult) => void = () => {}
        const slow = new Promise<KernelRemoteResult>(resolve => { release = resolve })
        const k = useVdbKernelStore()

        await k.init()

        k.attachRemote(binding(() => slow))

        const running = k.execute('sleep 5')

        k.detachRemote()
        release(result({ stdout: 'late' }))
        await running

        expect(texts(k)).not.toContain('late')
    })
})

describe('kernel sandbox tier, shell lines as they stream', () => {
    const view = (over: Partial<KernelRunView> = {}): KernelRunView => ({
        id: 'c1', command: 'gh auth login', state: 'running', output: '', failed: false, exitCode: 0, durationMs: 0,
        verdict: '', source: 'composer', startedAt: Date.now(), ...over,
    })

    const attach = (): Kernel => {
        const k = useVdbKernelStore()

        k.attachRemote(binding(async () => result()))

        return k
    }

    it('prints a composer line when it is sent, then only what is new', () => {
        const k = attach()

        k.syncRemoteRuns([view({ state: 'connecting' })])
        k.syncRemoteRuns([view({ output: 'one\n' })])
        k.syncRemoteRuns([view({ output: 'one\ntwo\n' })])
        k.syncRemoteRuns([view({ output: 'one\ntwo\n' })])

        expect(texts(k).slice(-4)).toEqual([
            '$ cloudchamber:/workspace/repos/Vulnesis/vdb-cyclonedx › gh auth login',
            'connecting to cloudchamber...',
            'one',
            'two',
        ])
        expect(k.remoteLive).toMatchObject({ id: 'c1', command: 'gh auth login' })
    })

    it('closes the line with its facts once, and stops being live', () => {
        const k = attach()

        k.syncRemoteRuns([view({ output: 'a\n' })])
        const done = view({ state: 'done', output: 'a\nexit status 1\n', failed: true, exitCode: 1, durationMs: 86, verdict: 'prompt injection' })

        k.syncRemoteRuns([done])
        k.syncRemoteRuns([done])

        expect(texts(k).slice(-2)).toEqual(['exit status 1', 'exit 1 · 86ms · output goes to belai · classifier: prompt injection'])
        expect(k.kernelLogs[k.kernelLogs.length - 1].kind).toBe('error')
        expect(k.remoteLive).toBeNull()
    })

    it('does not replay a line that had finished before the drawer bound', () => {
        const k = useVdbKernelStore()
        const old = view({ state: 'done', output: 'old\n', startedAt: Date.now() - 60_000 })

        k.attachRemote(binding(async () => result()))
        k.syncRemoteRuns([old])

        expect(texts(k).some(t => t.includes('old'))).toBe(false)
    })

    it('leaves a line typed in the drawer to its own prompt, and prints the rest as it streams', async () => {
        const k = useVdbKernelStore()
        let release: () => void = () => {}
        const held = new Promise<void>(resolve => { release = resolve })

        k.attachRemote(binding(async () => {
            k.markRemoteIssued('c9')
            await held

            return result({ stdout: 'hi\n', streamed: true })
        }))
        const pending = k.execute('echo hi')

        await Promise.resolve()
        k.syncRemoteRuns([view({ id: 'c9', command: 'echo hi', source: 'console', output: 'hi\n' })])
        release()
        await pending
        k.syncRemoteRuns([view({ id: 'c9', command: 'echo hi', source: 'console', state: 'done', output: 'hi\n', durationMs: 4 })])

        const lines = texts(k)

        expect(lines.filter(t => t.endsWith('echo hi'))).toHaveLength(1)
        expect(lines.filter(t => t === 'hi')).toHaveLength(1)
        expect(lines.filter(t => t.startsWith('exit 0'))).toEqual(['exit 0 · 4ms · never sent to the model'])
    })

    it('asks the drawer to open', () => {
        const k = attach()
        const before = k.consoleOpenRequest

        k.requestConsoleOpen()

        expect(k.consoleOpenRequest).toBe(before + 1)
    })
})
