import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join, relative } from 'node:path'
import { describe, expect, it } from 'vitest'
import { platforms } from '../components/ci-cd-tutorials/platforms'
import { CICD_LINKS } from './integrations-page'
import {
    BROWSER_ID_SCHEME_COUNT,
    CICD_PLATFORM_COUNT,
    INTEGRATION_TOOL_COUNT,
    VDB_SOURCE_COUNT,
    VDB_SOURCES,
} from './marketing-counts'
import { TOOL_CATEGORIES } from './tool-categories'

const ROOT = join(__dirname, '..', '..')

// Files allowed to carry the numbers: this module, tests, and generated
// third-party tool profiles (gitleaks ships "160+ built-in regex rules").
const SKIP = [
    /\.test\.ts$/,
    /\.generated\.ts$/,
    /^src\/shared\/marketing-counts\.ts$/,
]

const walk = (dir: string): string[] => readdirSync(dir).flatMap(name => {
    const path = join(dir, name)

    if (statSync(path).isDirectory()) return walk(path)

    return /\.(vue|ts)$/.test(name) ? [path] : []
})

const SOURCE_WORDS = `(?:other|named|re-served|reconciled|upstream|vulnerability|data|primary|intelligence|intel|threat|authoritative|aggregated|exploit|advisory|public|and)`

/**
 * A typed VDB source count: "160 sources", "150+ upstream sources", "All 160+
 * Sources", a bare "160+" stat. Smaller counts ("20 exploit sources") are
 * subsets with their own meaning and are left alone.
 */
const SOURCE_COUNT_LITERALS: RegExp[] = [
    new RegExp(String.raw`\b1\d{2}\+?(?:\s|&nbsp;)+(?:${SOURCE_WORDS}\s+){0,4}(?:sources|authorities|databases|feeds)\b`, `i`),
    /\b1[56]0\+(?!\s+integrations)/,
    /\b(?:n|count|figure|value): ['"`]1[56]0\+?['"`]/,
    />1[56]0\+?</,
]

/** Other counts with a constant here or beside it. */
const OTHER_COUNT_LITERALS: RegExp[] = [
    /\b\d+\s+CI\/CD platforms/i,
    /\b(?:\d+|fourteen)\s+(?:identifier\s+)?schemes\b/i,
]

const offenders = (patterns: RegExp[]): string[] => {
    const files = walk(join(ROOT, `src`))
        .map(f => relative(ROOT, f))
        .filter(f => !SKIP.some(re => re.test(f)))
    const hits: string[] = []

    for (const file of files) {
        const lines = readFileSync(join(ROOT, file), `utf8`).split(`\n`)

        lines.forEach((line, i) => {
            if (patterns.some(re => re.test(line))) hits.push(`${file}:${i + 1}`)
        })
    }

    return hits
}

describe(`marketing counts`, () => {
    it(`shows the VDB source count rounded down to a multiple of 50`, () => {
        expect(VDB_SOURCES).toBe(`150+`)
        expect(Number.parseInt(VDB_SOURCES, 10)).toBeLessThanOrEqual(VDB_SOURCE_COUNT)
    })

    it(`counts every CI/CD tutorial platform`, () => {
        expect(CICD_PLATFORM_COUNT).toBe(platforms.length)
        expect(CICD_PLATFORM_COUNT).toBe(CICD_LINKS.length)
    })

    it(`counts every distinct tool in the integrations catalogue`, () => {
        const names = new Set(TOOL_CATEGORIES.flatMap(c => c.tools.map(t => t.name)))

        expect(INTEGRATION_TOOL_COUNT).toBe(names.size)
    })

    it(`pins the browser extension scheme count`, () => {
        expect(BROWSER_ID_SCHEME_COUNT).toBe(31)
    })

    it(`has no VDB source count typed outside marketing-counts.ts`, () => {
        expect(offenders(SOURCE_COUNT_LITERALS)).toEqual([])
    })

    it(`has no CI/CD platform or identifier scheme count typed outside a constant`, () => {
        expect(offenders(OTHER_COUNT_LITERALS)).toEqual([])
    })

    it(`states the shown source count in llms.txt`, () => {
        const text = readFileSync(join(ROOT, `public`, `llms.txt`), `utf8`)
        const counts = [...text.matchAll(/\b(1\d{2}\+?)\s+(?:\w+\s+){0,3}(?:sources|feeds)\b/gi)].map(m => m[1])

        expect(counts.length).toBeGreaterThan(0)
        for (const n of counts) expect(n).toBe(VDB_SOURCES)
    })
})
