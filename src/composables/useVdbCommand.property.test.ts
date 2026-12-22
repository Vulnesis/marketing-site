// Property tests for parseRawCommand and isVdbIdentifier: generated command
// lines built from the tokens the console actually sees (command names in any
// case, subcommands, identifiers, flags, Unicode dashes, runs of whitespace),
// checked against invariants rather than hand-picked examples. The examples
// live in useVdbCommand.test.ts.
import { describe, expect, it } from 'vitest'
import { isVdbIdentifier, parseRawCommand } from './useVdbCommand'
import { VDB_COMMANDS } from '@/stores/vdb-console'
import type { VdbCommand } from '@/stores/vdb-console'

// Hand-rolled 31-bit LCG, the same shape as the repo's other property tests,
// so the corpus is deterministic without fast-check. Reads the high bits.
let seed = 4099

const rnd = (n: number): number => {
    seed = (seed * 1103515245 + 12345) & 0x7fffffff

    return Math.floor((seed / 0x80000000) * n)
}

const pick = <T>(xs: readonly T[]): T => xs[rnd(xs.length)] as T

const COMMANDS = Object.keys(VDB_COMMANDS)
const SUBCOMMANDS = ['search', 'sources', 'types', 'distributions', 'issuances']
const IDS = ['CVE-2024-3094', '2024-3094', '2021-44228', 'GHSA-jfhm-5ghh-2f97', 'pysec-2021-1', 'GO-2026-4918', 'RUSTSEC-2020-1', 'cve/2024/1']
const WORDS = ['lodash', 'openssl', 'log4j', 'express/express', 'x', 'true', '-', '--', '—', 'é', 'pkg:npm/a@1', '?', '"q"']
const FLAGS = ['--limit', '--ecosystem', '--include', '--vendor', '--', '--true']
const DASHES = ['‐', '‑', '–', '—', '―', '－']
const SPACE = [' ', '  ', '\t', ' \t ']

const token = (): string => {
    const r = rnd(10)
    if (r < 2) {
        const c = pick(COMMANDS)

        return rnd(3) === 0 ? c.toUpperCase() : c
    }
    if (r === 2) return pick(SUBCOMMANDS)
    if (r < 5) return pick(IDS).replace('-', rnd(4) === 0 ? pick(DASHES) : '-')
    if (r < 7) return pick(FLAGS)

    return pick(WORDS)
}

const line = (): string => {
    const parts = Array.from({ length: rnd(6) }, token)

    // A quarter of the lines name a command that has subcommands, then one.
    if (rnd(4) === 0) parts.unshift(pick([`exploits`, `fixes`, `packages`, `scorecard`]), pick(SUBCOMMANDS))
    const lead = rnd(3) === 0 ? pick(SPACE) : ''
    const tail = rnd(3) === 0 ? pick(SPACE) : ''

    return lead + parts.map((p, i) => (i === 0 ? p : pick(SPACE) + p)).join('') + tail
}

const CORPUS = Array.from({ length: 3000 }, line)

const normalised = (raw: string): string => raw.replace(/[‐‑‒–—―﹘﹣－]/g, '-').trim()

describe('parseRawCommand properties', () => {
    it('returns null exactly when the line is blank after dash normalisation', () => {
        for (const raw of CORPUS) {
            expect(parseRawCommand(raw) === null, JSON.stringify(raw)).toBe(normalised(raw) === '')
        }
    })

    it('only ever produces a registered command and one of its subcommands', () => {
        for (const raw of CORPUS) {
            const cmd = parseRawCommand(raw)
            if (!cmd) continue

            const def = VDB_COMMANDS[cmd.command]

            expect(def, JSON.stringify(raw)).toBeDefined()
            if (cmd.subcommand !== undefined) expect(Object.keys(def.subcommands), JSON.stringify(raw)).toContain(cmd.subcommand)
        }
    })

    it('keeps the command when its own raw form is parsed again', () => {
        for (const raw of CORPUS) {
            const first = parseRawCommand(raw)
            if (!first) continue

            const again = parseRawCommand(first.raw)

            expect(again?.command, JSON.stringify(raw)).toBe(first.command)
            expect(again?.subcommand, JSON.stringify(raw)).toBe(first.subcommand)
        }
    })

    it('reaches a fixed point after one round trip through raw', () => {
        for (const raw of CORPUS) {
            const first = parseRawCommand(raw)
            if (!first) continue

            const second = parseRawCommand(first.raw) as VdbCommand

            expect(parseRawCommand(second.raw), JSON.stringify(raw)).toEqual(second)
        }
    })

    it('reads a line whose first word is not a command as search text or a bare identifier', () => {
        for (const raw of CORPUS) {
            const cmd = parseRawCommand(raw)
            const clean = normalised(raw)
            if (!cmd || clean.split(/\s+/)[0]!.toLowerCase() in VDB_COMMANDS) continue

            if (isVdbIdentifier(clean)) {
                expect(cmd.command, JSON.stringify(raw)).toBe('vuln')
                expect(cmd.args, JSON.stringify(raw)).toEqual([/^\d{4}-\d{4,}$/.test(clean) ? `CVE-${clean}` : clean])
            }
            else {
                expect(cmd, JSON.stringify(raw)).toEqual({ command: 'search', args: [clean], flags: {}, raw: `search ${clean}` })
            }
        }
    })

    it('never yields an empty or whitespace argument', () => {
        for (const raw of CORPUS) {
            const cmd = parseRawCommand(raw)
            for (const arg of cmd?.args ?? []) expect(arg.trim(), JSON.stringify(raw)).not.toBe('')
        }
    })
})

describe('isVdbIdentifier properties', () => {
    it('agrees with the bare-identifier branch of parseRawCommand', () => {
        for (const raw of CORPUS) {
            const clean = normalised(raw)
            if (!clean || clean.split(/\s+/)[0]!.toLowerCase() in VDB_COMMANDS) continue

            expect(parseRawCommand(raw)?.command === 'vuln', JSON.stringify(raw)).toBe(isVdbIdentifier(raw))
        }
    })

    it('is unchanged by swapping ASCII hyphens for Unicode dashes', () => {
        for (const id of IDS) {
            for (const dash of DASHES) expect(isVdbIdentifier(id.replaceAll('-', dash)), `${id} ${dash}`).toBe(isVdbIdentifier(id))
        }
    })
})

describe('the generated corpus', () => {
    it('reaches every parser branch, so the properties above are not vacuous', () => {
        const parsed = CORPUS.map(raw => ({ raw, cmd: parseRawCommand(raw) }))
        const explicit = parsed.filter(({ raw }) => normalised(raw).split(/\s+/)[0]!.toLowerCase() in VDB_COMMANDS)

        expect(parsed.filter(p => p.cmd === null).length).toBeGreaterThan(0)
        expect(parsed.filter(p => p.cmd?.raw.startsWith('search ') && !explicit.includes(p)).length).toBeGreaterThan(100)
        expect(parsed.filter(p => p.cmd?.command === 'vuln' && !explicit.includes(p)).length).toBeGreaterThan(100)
        expect(explicit.filter(p => p.cmd?.subcommand).length).toBeGreaterThan(20)
        expect(explicit.filter(p => Object.keys(p.cmd?.flags ?? {}).length > 0).length).toBeGreaterThan(100)
    })
})
