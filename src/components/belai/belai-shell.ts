// A shell line's life on a Belai session, read from what the host wrote and
// from the request the page sent (belai/docs/remote-control.md, "Shell lines
// from the web").
//
// The host writes three kinds of entry per web line, all keyed by shell_id:
//   - shell_run: the process started (command, source, cwd, attach);
//   - shell_out: a slice of the output while it runs, in order;
//   - shell: the finished line (output, exit_code, status, duration_ms ...).
// A line from the TUI has only the last. Until the host answers at all the page
// has only the request, which is the "connecting" state.
//
// One pass over the entries gives every line's view, so the thread, the
// console drawer and the header read the same facts.
import type { BelaiEntry } from '@/composables/useBelaiSessions'

export type BelaiShellState = 'connecting' | 'running' | 'done'

/** Whether the model has read a failed composer line yet. 'none' for every other line. */
export type BelaiShellAnalysis = 'none' | 'queued' | 'working' | 'done'

export interface BelaiShellView {
    /** The request id (shell_id); the entry key for a TUI line. */
    id: string
    command: string

    /** composer: sent to the model; console: never; tui: a line typed in the TUI. */
    source: 'composer' | 'console' | 'tui'
    state: BelaiShellState

    /** What the line printed: the streamed slices while it runs, the host's whole result when it is done. */
    output: string
    lines: number
    failed: boolean
    exitCode: number
    durationMs: number
    startedAt: number

    /** The host attached the output to the model's next turn. */
    attached: boolean
    verdict: string
    status: string
    analysis: BelaiShellAnalysis
}

export interface BelaiShellEntry {
    view: BelaiShellView

    /** The entry the row sits at: the run's start, or the finished line when it has none. */
    entry: BelaiEntry
}

/** The part of a pending request the view needs. */
export interface BelaiShellRequest {
    id: string
    shell?: string
    attach?: boolean
    createdAt: number
}

const str = (e: BelaiEntry, k: string): string => {
    const v = e.meta?.[k]

    return typeof v === 'string' ? v : ''
}

const num = (e: BelaiEntry, k: string): number => {
    const v = e.meta?.[k]

    return typeof v === 'number' ? v : 0
}

const countLines = (text: string): number => (text ? text.replace(/\n$/, '').split('\n').length : 0)

const sourceOf = (e: BelaiEntry): BelaiShellView['source'] => {
    const s = str(e, 'source')

    return s === 'composer' || s === 'console' ? s : 'tui'
}

/** A line the page sent that no host entry answers yet. */
export const connectingShell = (r: BelaiShellRequest): BelaiShellView => ({
    id: r.id,
    command: r.shell ?? '',
    source: r.attach ? 'composer' : 'console',
    state: 'connecting',
    output: '',
    lines: 0,
    failed: false,
    exitCode: 0,
    durationMs: 0,
    startedAt: r.createdAt,
    attached: false,
    verdict: '',
    status: '',
    analysis: 'none',
})

/**
 * Every shell line in the transcript, in order of first appearance. A line
 * that has a shell_run is one row at that point; the later shell_out slices and
 * the finished shell entry only update it.
 */
export const collectShellViews = (entries: BelaiEntry[]): BelaiShellEntry[] => {
    const byId = new Map<string, BelaiShellEntry>()
    const order: BelaiShellEntry[] = []
    const queued: BelaiShellView[] = []
    let working: BelaiShellView | null = null

    const open = (id: string, entry: BelaiEntry): BelaiShellEntry => {
        let found = byId.get(id)

        if (!found) {
            found = {
                entry,
                view: {
                    id, command: '', source: 'tui', state: 'running', output: '', lines: 0, failed: false, exitCode: 0,
                    durationMs: 0, startedAt: entry.timestamp, attached: false, verdict: '', status: '', analysis: 'none',
                },
            }
            byId.set(id, found)
            order.push(found)
        }

        return found
    }

    for (const e of entries) {
        if (e.type === 'shell_run') {
            const id = str(e, 'shell_id')
            if (!id) continue
            const { view } = open(id, e)

            view.command = str(e, 'command')
            view.source = sourceOf(e)
            view.startedAt = e.timestamp
        } else if (e.type === 'shell_out') {
            const id = str(e, 'shell_id')
            if (!id) continue
            const { view } = open(id, e)

            view.output += e.content ?? ''
            view.lines = countLines(view.output)
        } else if (e.type === 'shell') {
            const id = str(e, 'shell_id') || `e${e.seq}`
            const { view } = open(id, e)
            const status = str(e, 'status')
            const exitCode = num(e, 'exit_code')

            view.state = 'done'
            view.command = str(e, 'command') || view.command
            view.source = sourceOf(e)
            view.output = e.content ?? ''
            view.lines = countLines(view.output)
            view.exitCode = exitCode
            view.status = status
            view.failed = exitCode !== 0 || status === '✗'
            view.durationMs = num(e, 'duration_ms')
            view.attached = e.meta?.attached === true
            view.verdict = str(e, 'verdict')
            if (e.meta?.analysing === true) {
                view.analysis = 'queued'
                queued.push(view)
            }
        } else if (e.type === 'user' && str(e, 'source') === 'shell') {
            // The turn the host raised for the failed line that has waited longest.
            working = queued.shift() ?? null
            if (working) working.analysis = 'working'
        } else if (e.type === 'turn_state' && working) {
            const st = str(e, 'state')

            if (st === 'ended' || st === 'error' || st === 'interrupted') {
                working.analysis = 'done'
                working = null
            }
        }
    }

    return order
}

/** The last `n` lines of a line's output, and how many were left out before them. */
export const shellTail = (output: string, n: number): { text: string; hidden: number } => {
    const lines = output.replace(/\n$/, '').split('\n')

    if (lines.length <= n) return { text: lines.join('\n'), hidden: 0 }

    return { text: lines.slice(-n).join('\n'), hidden: lines.length - n }
}

/** mm:ss for a running line, or 0.4s / 12s / 3m 04s for a finished one. */
export const shellClock = (ms: number): string => {
    const s = Math.max(0, Math.floor(ms / 1000))
    const mm = String(Math.floor(s / 60)).padStart(2, '0')
    const ss = String(s % 60).padStart(2, '0')

    return `${mm}:${ss}`
}

export const shellDuration = (ms: number): string => {
    if (ms < 1000) return `${ms}ms`
    if (ms < 10_000) return `${(ms / 1000).toFixed(1)}s`
    if (ms < 60_000) return `${Math.round(ms / 1000)}s`

    return `${Math.floor(ms / 60_000)}m ${String(Math.round((ms % 60_000) / 1000)).padStart(2, '0')}s`
}
