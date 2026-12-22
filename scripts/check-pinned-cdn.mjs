#!/usr/bin/env node
// check-pinned-cdn.mjs: every jsDelivr file the built site loads is pinned and
// unchanged (.repo/asset-delivery.md).
//
//   node scripts/check-pinned-cdn.mjs [dist/client]
//
// The webfonts are the only files the site takes from jsDelivr, and
// @font-face cannot carry integrity. So this fails when index.html or a built
// stylesheet references a jsDelivr URL that is not in WEBFONTS
// (src/shared/webfonts.ts), and fetches each pinned file to compare its bytes
// with the recorded sha384. Runs in CI after the build.

import { createHash } from 'node:crypto'
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { WEBFONTS } from '../src/shared/webfonts.ts'

export const PINNED = Object.fromEntries(WEBFONTS.map(f => [f.url, f.sha384]))

export const digest = bytes => `sha384-${createHash('sha384').update(bytes).digest('base64')}`

// jsDelivr file URLs in markup or CSS. The bare origin (a preconnect) is not a file.
export const cdnRefs = text => [...new Set([...text.matchAll(/https:\/\/cdn\.jsdelivr\.net\/[^"')\s]+/g)].map(m => m[0]))]

export const pinnedProblems = async (urls, fetchBytes, pinned = PINNED) => {
    const errs = []
    for (const url of urls) {
        if (!pinned[url]) {
            errs.push(`${url}: not pinned in src/shared/webfonts.ts`)
            continue
        }
        let bytes
        try {
            bytes = await fetchBytes(url)
        }
        catch (e) {
            errs.push(`${url}: could not fetch (${e?.message ?? e})`)
            continue
        }
        if (digest(bytes) !== pinned[url]) errs.push(`${url}: does not match its pinned digest`)
    }

    return errs
}

// A dropped connection to the CDN is not a changed file: try again before
// reporting it, so one network blip does not turn the build red.
export const withRetries = (fn, delaysMs = [1000, 3000], sleep = ms => new Promise(r => setTimeout(r, ms))) => async (...args) => {
    for (let attempt = 0; ; attempt++) {
        try {
            return await fn(...args)
        }
        catch (e) {
            if (attempt >= delaysMs.length) throw e
            await sleep(delaysMs[attempt])
        }
    }
}

const fetchBytes = withRetries(async url => {
    const r = await fetch(url)
    if (!r.ok) throw new Error(`HTTP ${r.status}`)

    return Buffer.from(await r.arrayBuffer())
})

const main = async () => {
    const dist = process.argv[2] ?? 'dist/client'
    const html = join(dist, 'index.html')
    if (!existsSync(html)) {
        console.error(`check-pinned-cdn: ${html} not found; run the build first`)
        process.exit(1)
    }
    const texts = [readFileSync(html, 'utf8')]
    const assets = join(dist, 'assets')
    if (existsSync(assets)) for (const f of readdirSync(assets).filter(f => f.endsWith('.css'))) texts.push(readFileSync(join(assets, f), 'utf8'))
    const urls = [...new Set(texts.flatMap(cdnRefs))]
    // Every pinned file is still referenced: a pin nothing loads is a leftover.
    const unused = Object.keys(PINNED).filter(u => !urls.includes(u))
    const errs = [...await pinnedProblems(urls, fetchBytes), ...unused.map(u => `${u}: pinned but not referenced by the build`)]
    for (const e of errs) console.error(`check-pinned-cdn: ${e}`)
    if (errs.length) process.exit(1)
    console.log(`check-pinned-cdn: ${urls.length} jsDelivr file(s) pinned and verified`)
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) await main()
