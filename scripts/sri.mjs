#!/usr/bin/env node
// sri.mjs: subresource integrity on the built SPA shell (.repo/asset-delivery.md).
//
//   node scripts/sri.mjs --check [dist/client]   verify; exits 1 on any gap or mismatch
//
// sriPlugin() (vite.config.mjs) adds integrity="sha384-..." to every same-origin
// <script src>, <link rel="modulepreload">, <link rel="preload"> and
// <link rel="stylesheet"> in dist/client/index.html, from the bytes written to
// disk, once the client build is on disk. Vite already marks them crossorigin.
//
// Not covered, by design:
// - Lazy route chunks, loaded by import(): an import map with an integrity entry
//   for each of ~2,000 chunks would add ~200 KB to every page.
// - Google Analytics' gtag.js and the Google Charts loader: unversioned URLs
//   whose bytes change without notice.
// - The webfonts: @font-face cannot carry integrity; scripts/check-pinned-cdn.mjs
//   pins them instead.

import { createHash } from 'node:crypto'
import { existsSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'

const ATTR = String.raw`(?:\s+[^\s=>"'/]+(?:\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>"']+))?)*`
// Opening <script> and <link> tags; quoted attribute values are consumed whole.
const TAGS = new RegExp(String.raw`<(script|link)(${ATTR})\s*/?>`, 'gi')
const attr = (attrs, name) => new RegExp(String.raw`\s${name}\s*=\s*"([^"]*)"`, 'i').exec(attrs)?.[1]
const sameOrigin = url => typeof url === 'string' && url.startsWith('/') && !url.startsWith('//')

export const digest = bytes => `sha384-${createHash('sha384').update(bytes).digest('base64')}`

// The tags that load a same-origin file the page needs: what integrity covers.
export const subresources = html => {
    const out = []
    for (const m of html.matchAll(TAGS)) {
        const [tag, name, attrs] = m
        let url
        if (name.toLowerCase() === 'script') url = attr(attrs, 'src')
        else if (['stylesheet', 'modulepreload', 'preload'].includes(attr(attrs, 'rel') ?? '')) url = attr(attrs, 'href')
        if (sameOrigin(url)) out.push({ tag, url, integrity: attr(attrs, 'integrity') })
    }

    return out
}

// hashOf(url) is the file's digest, or null when it is not in the build.
export const addIntegrity = (html, hashOf) => {
    let out = html
    for (const r of subresources(html)) {
        const value = hashOf(r.url)
        if (!value || r.integrity === value) continue
        const bare = r.tag.replace(/\sintegrity="[^"]*"/i, '')
        out = out.replace(r.tag, () => bare.replace(/\s*\/?>$/, end => ` integrity="${value}"${end}`))
    }

    return out
}

export const problems = (html, hashOf) => subresources(html).flatMap(r => {
    const want = hashOf(r.url)
    if (!want) return [`${r.url}: not in the build`]
    if (!r.integrity) return [`${r.url}: no integrity`]

    return r.integrity === want ? [] : [`${r.url}: integrity does not match the file`]
})

export const hasher = dir => {
    const cache = new Map()

    return url => {
        const clean = decodeURIComponent(url.split(/[?#]/)[0])
        if (!cache.has(clean)) {
            const p = join(dir, clean)
            cache.set(clean, existsSync(p) && statSync(p).isFile() ? digest(readFileSync(p)) : null)
        }

        return cache.get(clean)
    }
}

// Vite plugin: rewrite index.html once the client environment's files are on disk.
export const sriPlugin = () => ({
    name: 'vulnetix-sri',
    apply: 'build',
    writeBundle(options) {
        const dir = options.dir
        const index = dir && join(dir, 'index.html')
        if (!index || !existsSync(index)) return
        const html = readFileSync(index, 'utf8')
        const out = addIntegrity(html, hasher(dir))
        if (out !== html) writeFileSync(index, out)
    },
})

const main = () => {
    const dir = process.argv.slice(2).find(a => !a.startsWith('--')) ?? 'dist/client'
    const errs = problems(readFileSync(join(dir, 'index.html'), 'utf8'), hasher(dir))
    for (const e of errs) console.error(`sri: ${e}`)
    if (errs.length) process.exit(1)
    console.log(`sri: ${subresources(readFileSync(join(dir, 'index.html'), 'utf8')).length} subresources in index.html verified`)
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href && process.argv.includes('--check')) main()
