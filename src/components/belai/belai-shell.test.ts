import { describe, expect, it } from 'vitest'
import type { BelaiEntry } from '@/composables/useBelaiSessions'
import { collectShellViews, connectingShell, shellClock, shellDuration, shellTail } from './belai-shell'
import { buildRows } from './belai-view'

let seq = 0
const entry = (type: string, meta: Record<string, unknown> = {}, over: Partial<BelaiEntry> = {}): BelaiEntry => ({
    seq: seq++, id: `e${seq}`, type, timestamp: 1_000 + seq, meta, ...over,
})

const run = (id: string, command: string, source = 'composer'): BelaiEntry => entry('shell_run', { shell_id: id, command, source, cwd: '/w', attach: source === 'composer' })
const out = (id: string, content: string): BelaiEntry => entry('shell_out', { shell_id: id }, { content })
const done = (id: string, command: string, content: string, meta: Record<string, unknown> = {}): BelaiEntry =>
    entry('shell', { shell_id: id, command, status: '✓', exit_code: 0, duration_ms: 1200, source: 'composer', attached: true, ...meta }, { content })

describe('collectShellViews', () => {
    it('shows a started line as running with what it has printed so far', () => {
        const [v] = collectShellViews([run('c1', 'gh auth login'), out('c1', 'one\ntwo\n'), out('c1', 'three\n')])

        expect(v.view).toMatchObject({ id: 'c1', command: 'gh auth login', state: 'running', source: 'composer', lines: 3, analysis: 'none' })
        expect(v.view.output).toBe('one\ntwo\nthree\n')
    })

    it('replaces the streamed text with the host result when the line ends', () => {
        const [v] = collectShellViews([run('c1', 'ls'), out('c1', 'a\n'), done('c1', 'ls', 'a\nb\n')])

        expect(v.view).toMatchObject({ state: 'done', failed: false, output: 'a\nb\n', durationMs: 1200, attached: true })
    })

    it('reads a failure from the exit code, or the TUI status when there is none', () => {
        const [web, tui] = collectShellViews([
            done('c1', 'false', 'exit status 1', { exit_code: 1, status: '✗' }),
            entry('shell', { command: 'ls /nope', status: '✗' }, { content: 'no such file' }),
        ])

        expect(web.view.failed).toBe(true)
        expect(web.view.exitCode).toBe(1)
        expect(tui.view).toMatchObject({ source: 'tui', failed: true, state: 'done' })
    })

    it('keeps a console line separate from a composer line', () => {
        const views = collectShellViews([run('c1', 'ls', 'console'), done('c1', 'ls', 'a', { source: 'console', attached: false })])

        expect(views[0].view.source).toBe('console')
        expect(views[0].view.attached).toBe(false)
    })

    it('follows a failed composer line from queued, to the model reading it, to analysed', () => {
        const failed = done('c1', 'gh auth status', 'not logged in', { exit_code: 1, status: '✗', analysing: true })
        const view = (es: BelaiEntry[]) => collectShellViews(es)[0].view.analysis

        expect(view([run('c1', 'gh auth status'), failed])).toBe('queued')
        const asked = entry('user', { source: 'shell' }, { content: 'The shell line failed' })

        expect(view([run('c1', 'gh auth status'), failed, asked])).toBe('working')
        expect(view([run('c1', 'gh auth status'), failed, asked, entry('turn_state', { state: 'ended' })])).toBe('done')
    })

    it('hands each raised turn to the line that waited longest', () => {
        const a = done('a', 'x', 'e', { exit_code: 1, analysing: true })
        const b = done('b', 'y', 'e', { exit_code: 1, analysing: true })
        const views = collectShellViews([run('a', 'x'), a, run('b', 'y'), b, entry('user', { source: 'shell' }), entry('turn_state', { state: 'ended' }), entry('user', { source: 'shell' })])

        expect(views.map(v => v.view.analysis)).toEqual(['done', 'working'])
    })
})

describe('buildRows with shell lines', () => {
    it('makes one row per line, at its start, however many entries it took', () => {
        const rows = buildRows([entry('user', {}, { content: 'hi' }), run('c1', 'ls'), out('c1', 'a\n'), done('c1', 'ls', 'a\n'), entry('assistant', {}, { content: 'done' })], false)

        expect(rows.map(r => r.kind)).toEqual(['user', 'shell', 'model'])
        const row = rows[1]

        expect(row.kind === 'shell' && row.shell.state).toBe('done')
    })

    it('draws a still-running line from its start entry alone', () => {
        const rows = buildRows([run('c1', 'make')], false)

        expect(rows).toHaveLength(1)
        expect(rows[0].kind === 'shell' && rows[0].shell.state).toBe('running')
    })

    it('draws a TUI or older line from its single entry', () => {
        const rows = buildRows([entry('shell', { command: 'ls', status: '✓' }, { content: 'a' })], false)

        expect(rows[0].kind === 'shell' && rows[0].shell.source).toBe('tui')
    })

    it('does not show the turn the host raised for a failed line as something you said', () => {
        const rows = buildRows([run('c1', 'x'), done('c1', 'x', 'e', { exit_code: 1, analysing: true }), entry('user', { source: 'shell' }, { content: 'The shell line failed' })], false)

        expect(rows.map(r => r.kind)).toEqual(['shell'])
    })
})

describe('shell helpers', () => {
    it('shows a request the host has not answered as connecting', () => {
        expect(connectingShell({ id: 'c1', shell: 'ls', attach: true, createdAt: 5 })).toMatchObject({ state: 'connecting', source: 'composer', command: 'ls', output: '' })
        expect(connectingShell({ id: 'c2', shell: 'ls', createdAt: 5 }).source).toBe('console')
    })

    it('tails the last lines and counts what was left out', () => {
        expect(shellTail('a\nb\nc\nd\n', 2)).toEqual({ text: 'c\nd', hidden: 2 })
        expect(shellTail('a\nb', 5)).toEqual({ text: 'a\nb', hidden: 0 })
    })

    it('formats a running clock and a finished duration', () => {
        expect(shellClock(42_000)).toBe('00:42')
        expect(shellClock(125_000)).toBe('02:05')
        expect(shellDuration(86)).toBe('86ms')
        expect(shellDuration(30_400)).toBe('30s')
        expect(shellDuration(184_000)).toBe('3m 04s')
    })
})
