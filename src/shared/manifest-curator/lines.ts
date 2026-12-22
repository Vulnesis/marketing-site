// Line models for the Text and Diff views. The server returns the text of each
// file before and after; this file turns the two into numbered rows, a diff with
// the unchanged runs folded, and change counts. A small LCS diff with the common
// head and tail trimmed first, since no diff library is installed and lockfiles
// can be thousands of lines. No Vue import.

export type LineKind = 'ctx' | 'add' | 'del'

export interface DiffLine {
    kind: LineKind
    text: string
}

export interface TextRow {
    n: number
    text: string

    /** True when the line is new or changed in the final text. */
    changed: boolean
}

export interface DiffRow {
    kind: LineKind | 'fold'
    oldNo?: number
    newNo?: number
    text: string

    /** Set on a fold row: how many unchanged lines it stands for. */
    hidden?: number
}

// Past this many cells the middle is shown as one replaced block instead of an exact diff.
const MAX_CELLS = 4_000_000

export const splitLines = (text: string): string[] => {
    if (text === '') return []
    const lines = text.split('\n')
    if (lines[lines.length - 1] === '') lines.pop()

    return lines
}

const lcsDiff = (a: string[], b: string[]): DiffLine[] => {
    const m = a.length
    const n = b.length
    const width = n + 1
    const table = new Uint32Array((m + 1) * width)
    for (let i = m - 1; i >= 0; i--) {
        for (let j = n - 1; j >= 0; j--) {
            table[i * width + j] = a[i] === b[j]
                ? table[(i + 1) * width + j + 1] + 1
                : Math.max(table[(i + 1) * width + j], table[i * width + j + 1])
        }
    }
    const out: DiffLine[] = []
    let i = 0
    let j = 0
    while (i < m && j < n) {
        if (a[i] === b[j]) {
            out.push({ kind: 'ctx', text: a[i] })
            i++
            j++
        }
        else if (table[(i + 1) * width + j] >= table[i * width + j + 1]) {
            out.push({ kind: 'del', text: a[i] })
            i++
        }
        else {
            out.push({ kind: 'add', text: b[j] })
            j++
        }
    }
    while (i < m) out.push({ kind: 'del', text: a[i++] })
    while (j < n) out.push({ kind: 'add', text: b[j++] })

    return out
}

/** Every line of the final text, with the lines removed from the original placed where they were. */
export const lineDiff = (before: string, after: string): DiffLine[] => {
    const a = splitLines(before)
    const b = splitLines(after)
    let head = 0
    while (head < a.length && head < b.length && a[head] === b[head]) head++
    let tail = 0
    while (tail < a.length - head && tail < b.length - head && a[a.length - 1 - tail] === b[b.length - 1 - tail]) tail++

    const midA = a.slice(head, a.length - tail)
    const midB = b.slice(head, b.length - tail)

    const middle: DiffLine[] = (midA.length + 1) * (midB.length + 1) > MAX_CELLS
        ? [...midA.map(text => ({ kind: 'del' as const, text })), ...midB.map(text => ({ kind: 'add' as const, text }))]
        : lcsDiff(midA, midB)

    return [
        ...a.slice(0, head).map(text => ({ kind: 'ctx' as const, text })),
        ...middle,
        ...a.slice(a.length - tail).map(text => ({ kind: 'ctx' as const, text })),
    ]
}

/** The final text, numbered, with the lines that changed marked. */
export const textRows = (lines: readonly DiffLine[]): TextRow[] => {
    const rows: TextRow[] = []

    lines.forEach(l => {
        if (l.kind === 'del') return
        rows.push({ n: rows.length + 1, text: l.text, changed: l.kind === 'add' })
    })

    return rows
}

/** The diff with old and new line numbers, unchanged runs longer than the context folded away. */
export const diffRows = (lines: readonly DiffLine[], context = 2): DiffRow[] => {
    const numbered: DiffRow[] = []
    let oldNo = 0
    let newNo = 0
    lines.forEach(l => {
        if (l.kind === 'ctx') {
            oldNo++
            newNo++
            numbered.push({ kind: 'ctx', oldNo, newNo, text: l.text })
        }
        else if (l.kind === 'add') {
            newNo++
            numbered.push({ kind: 'add', newNo, text: l.text })
        }
        else {
            oldNo++
            numbered.push({ kind: 'del', oldNo, text: l.text })
        }
    })

    const keep = numbered.map(() => false)

    numbered.forEach((row, idx) => {
        if (row.kind === 'ctx') return
        for (let j = Math.max(0, idx - context); j <= Math.min(numbered.length - 1, idx + context); j++) keep[j] = true
    })

    const out: DiffRow[] = []
    let hidden = 0
    numbered.forEach((row, idx) => {
        if (keep[idx]) {
            if (hidden) {
                out.push({ kind: 'fold', text: `${hidden} unchanged lines`, hidden })
                hidden = 0
            }
            out.push(row)
        }
        else hidden++
    })
    if (hidden) out.push({ kind: 'fold', text: `${hidden} unchanged lines`, hidden })

    return out
}

export const countChanges = (lines: readonly DiffLine[]): { added: number, removed: number } => ({
    added: lines.filter(l => l.kind === 'add').length,
    removed: lines.filter(l => l.kind === 'del').length,
})

export const hasChanges = (lines: readonly DiffLine[]): boolean => lines.some(l => l.kind !== 'ctx')
