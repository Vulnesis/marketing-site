#!/usr/bin/env node
// Snapshot of every page path on docs.vulnes.is, read from the platform-docs
// content tree. src/shared/docs-links.test.ts checks every docs link the site
// writes against this list, so a link to a page that does not exist fails CI.
//
// Usage: node scripts/docs-slugs.mjs [path/to/platform-docs]
// Default source: ../platform-docs (sibling checkout).
// Output: src/shared/docs-slugs.json (sorted URL paths, each ending in "/").

import { readdirSync, readFileSync, statSync, writeFileSync, existsSync } from 'node:fs'
import { dirname, join, relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = dirname(fileURLToPath(import.meta.url))
const root = resolve(__dirname, '..')
const docsRoot = resolve(process.argv[2] ?? join(root, '..', 'platform-docs'))
const src = join(docsRoot, 'src', 'content', 'docs')
const out = join(root, 'src', 'shared', 'docs-slugs.json')

if (!existsSync(src)) {
    console.error(`platform-docs content not found at ${src}`)
    process.exit(1)
}

function* walk(dir) {
    for (const name of readdirSync(dir)) {
        const p = join(dir, name)
        if (statSync(p).isDirectory()) yield* walk(p)
        else if (/\.mdx?$/.test(name)) yield p
    }
}

// A segment's home page is served at /<segment>/ and not at its own path
// (platform-docs src/lib/nav.ts hrefFor). Homes come from src/segments/*.json
// plus the Software Factory segment, which nav.ts defines inline.
const homes = new Map()
const segDir = join(docsRoot, 'src', 'segments')
for (const name of existsSync(segDir) ? readdirSync(segDir) : []) {
    if (!name.endsWith('.json')) continue
    const seg = JSON.parse(readFileSync(join(segDir, name), 'utf8'))
    homes.set(seg.home, seg.id)
}
const navPath = join(docsRoot, 'src', 'lib', 'nav.ts')
if (existsSync(navPath)) {
    const nav = readFileSync(navPath, 'utf8')
    for (const m of nav.matchAll(/id: '([a-z0-9-]+)',[\s\S]*?home: '([^']+)'/g)) homes.set(m[2], m[1])
}

// The docs home page is an Astro page, not a content file.
const paths = new Set(['/'])
for (const file of walk(src)) {
    const id = relative(src, file).replace(/\\/g, '/').replace(/\.mdx?$/, '').replace(/(^|\/)index$/, '')
    const seg = homes.get(id)
    paths.add(seg ? `/${seg}/` : `/${id}/`)
}

const sorted = [...paths].sort()
writeFileSync(out, JSON.stringify(sorted, null, 1) + '\n')
console.log(`Wrote ${sorted.length} docs paths to ${relative(root, out)}`)
