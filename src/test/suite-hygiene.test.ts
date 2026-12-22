// Guards a property of the test suite itself rather than of the product.
//
// Two page tests once failed together on a full run and passed on the re-run.
// Both mounted a page after `void router.push(url)` — a navigation whose result
// nobody waits for and nobody reads. When it lands late or returns a
// NavigationFailure, the page mounts on `/` with none of the URL's query, every
// loader is called with the wrong arguments (or not at all), and the only
// symptom is an assertion about request counts that does not match. The test
// reads as flaky, so the next reader re-runs it instead of looking — which is
// how a real regression gets waved through.
//
// Awaiting the push makes the failure deterministic and named. This test exists
// so the fire-and-forget form cannot come back quietly.
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

// Vitest serves this module over a dev-server URL, so `import.meta.url` is not
// a file: URL and cannot be resolved with fileURLToPath. The project root is
// the working directory of the run.
const srcDir = join(process.cwd(), 'src')

function testFiles(dir: string, found: string[] = []): string[] {
    for (const entry of readdirSync(dir)) {
        const full = join(dir, entry)
        if (statSync(full).isDirectory()) {
            if (entry === 'node_modules') continue
            testFiles(full, found)
            continue
        }
        if (/\.(test|spec)\.[cm]?[jt]sx?$/.test(entry)) found.push(full)
    }

    return found
}

describe('test-suite hygiene', () => {
    it('never fires a router navigation without awaiting it', () => {
        const offenders = testFiles(srcDir)
            // This file quotes the pattern in its own preamble, so it matches
            // itself. Skipping it by name is narrower than weakening the regex.
            .filter(file => !file.endsWith('suite-hygiene.test.ts'))
            .filter(file => /\bvoid\s+\w*[Rr]outer\.(push|replace)\s*\(/.test(readFileSync(file, 'utf8')))
            .map(file => file.slice(srcDir.length))

        expect(offenders).toEqual([])
    })
})
