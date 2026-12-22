import { describe, expect, it } from 'vitest'
import { countChanges, diffRows, hasChanges, lineDiff, splitLines, textRows } from '@/shared/manifest-curator/lines'

const before = ['{', '  "a": "1",', '  "b": "2",', '  "c": "3"', '}', ''].join('\n')
const after = ['{', '  "a": "1",', '  "b": "9",', '  "c": "3"', '}', ''].join('\n')

describe('splitLines', () => {
    it('drops the trailing newline and keeps blank lines', () => {
        expect(splitLines('a\n\nb\n')).toEqual(['a', '', 'b'])
        expect(splitLines('')).toEqual([])
    })
})

describe('lineDiff', () => {
    it('marks a changed line as a removal followed by an addition', () => {
        const lines = lineDiff(before, after)

        expect(lines.filter(l => l.kind === 'del').map(l => l.text)).toEqual(['  "b": "2",'])
        expect(lines.filter(l => l.kind === 'add').map(l => l.text)).toEqual(['  "b": "9",'])
        expect(lines.filter(l => l.kind === 'ctx')).toHaveLength(4)
    })

    it('reports no changes for identical text', () => {
        expect(hasChanges(lineDiff(before, before))).toBe(false)
    })

    it('adds a new section at the end', () => {
        const next = `${before}overrides\n`

        expect(countChanges(lineDiff(before, next))).toEqual({ added: 1, removed: 0 })
    })

    it('handles an empty original as all additions', () => {
        expect(countChanges(lineDiff('', 'x\ny\n'))).toEqual({ added: 2, removed: 0 })
    })

    it('falls back to a replaced block when the middle is too large to diff exactly', () => {
        const a = Array.from({ length: 2500 }, (_, i) => `a${i}`).join('\n')
        const b = Array.from({ length: 2500 }, (_, i) => `b${i}`).join('\n')

        expect(countChanges(lineDiff(a, b))).toEqual({ added: 2500, removed: 2500 })
    })

    it('keeps a shared head before the changed middle', () => {
        const a = 'a\nb\n'
        const b = 'a\nc\n'

        expect(lineDiff(a, b).map(l => ({ kind: l.kind, text: l.text }))).toEqual([
            { kind: 'ctx', text: 'a' },
            { kind: 'del', text: 'b' },
            { kind: 'add', text: 'c' },
        ])
    })

    it('keeps a shared tail after the changed middle', () => {
        const a = 'b\nc\n'
        const b = 'a\nc\n'

        expect(lineDiff(a, b).map(l => ({ kind: l.kind, text: l.text }))).toEqual([
            { kind: 'del', text: 'b' },
            { kind: 'add', text: 'a' },
            { kind: 'ctx', text: 'c' },
        ])
    })

    it('handles a trailing newline difference as no change', () => {
        expect(lineDiff('a\nb', 'a\nb\n').map(l => l.kind)).toEqual(['ctx', 'ctx'])
    })

    // 2001 x 2001 lines is just past the 4M-cell budget. Every odd line is
    // shared, so an exact diff would keep ~1000 of them as context; over the
    // budget the whole middle is one replaced block with no context at all.
    it('treats the middle as all dels followed by all adds when over the cell limit', () => {
        const aLines = Array.from({ length: 2001 }, (_, i) => `a${i}`)
        const bLines = aLines.map((line, i) => (i % 2 ? line : `b${i}`))
        const lines = lineDiff(aLines.join('\n'), bLines.join('\n'))
        const firstAdd = lines.findIndex(l => l.kind === 'add')

        expect(lines.some(l => l.kind === 'ctx')).toBe(false)
        expect(lines.slice(0, firstAdd).every(l => l.kind === 'del')).toBe(true)
        expect(lines.slice(firstAdd).every(l => l.kind === 'add')).toBe(true)
        expect(countChanges(lines)).toEqual({ added: 2001, removed: 2001 })
    })

    it('keeps the shared lines as context when the middle is under the cell limit', () => {
        const aLines = Array.from({ length: 21 }, (_, i) => `a${i}`)
        const bLines = aLines.map((line, i) => (i % 2 ? line : `b${i}`))
        const lines = lineDiff(aLines.join('\n'), bLines.join('\n'))

        expect(lines.filter(l => l.kind === 'ctx')).toHaveLength(10)
        expect(countChanges(lines)).toEqual({ added: 11, removed: 11 })
    })
})

describe('textRows', () => {
    it('numbers the final text and marks added lines', () => {
        const rows = textRows(lineDiff(before, after))

        expect(rows.map(r => r.n)).toEqual([1, 2, 3, 4, 5])
        expect(rows.filter(r => r.changed).map(r => r.text)).toEqual(['  "b": "9",'])
    })

    it('skips removed lines when numbering the final output', () => {
        const rows = textRows(lineDiff('a\nb\n', 'a\n'))

        expect(rows.map(r => ({ n: r.n, text: r.text, changed: r.changed }))).toEqual([
            { n: 1, text: 'a', changed: false },
        ])
    })

    it('marks every line of an all-new file as changed', () => {
        const rows = textRows(lineDiff('', 'first\nsecond\n'))

        expect(rows.map(r => r.changed)).toEqual([true, true])
    })
})

describe('diffRows', () => {
    it('numbers old and new lines and folds long unchanged runs', () => {
        const body = Array.from({ length: 20 }, (_, i) => `line ${i}`)
        const a = [...body, 'old', ...body].join('\n')
        const b = [...body, 'new', ...body].join('\n')
        const rows = diffRows(lineDiff(a, b), 2)
        const folds = rows.filter(r => r.kind === 'fold')

        expect(folds).toHaveLength(2)
        expect(folds[0].hidden).toBe(18)
        expect(rows.find(r => r.kind === 'del')).toMatchObject({ oldNo: 21, text: 'old' })
        expect(rows.find(r => r.kind === 'add')).toMatchObject({ newNo: 21, text: 'new' })
    })

    it('keeps short files whole', () => {
        const rows = diffRows(lineDiff(before, after))

        expect(rows.some(r => r.kind === 'fold')).toBe(false)
        expect(rows).toHaveLength(6)
    })

    it('folds a trailing unchanged run', () => {
        const a = ['start', ...Array.from({ length: 10 }, (_, i) => `line ${i}`), 'end'].join('\n')
        const b = ['changed', ...Array.from({ length: 10 }, (_, i) => `line ${i}`), 'end'].join('\n')
        const rows = diffRows(lineDiff(a, b), 1)

        expect(rows[rows.length - 1].kind).toBe('fold')
        expect(rows[rows.length - 1].hidden).toBe(10)
    })
})

describe('countChanges and hasChanges', () => {
    it('counts only real changes, not context lines', () => {
        expect(countChanges(lineDiff(before, after))).toEqual({ added: 1, removed: 1 })
    })

    it('detects deletion-only changes', () => {
        const lines = lineDiff('a\nb\n', 'a\n')

        expect(hasChanges(lines)).toBe(true)
        expect(countChanges(lines)).toEqual({ added: 0, removed: 1 })
    })
})
