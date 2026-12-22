// icon-usage.mjs: the Iconify icons the source uses (.repo/asset-delivery.md).
//
// src/@iconify/build-icons.cjs bundles exactly these, and the app never asks
// the Iconify API for an icon at runtime, so an icon has to be findable here:
// written in full as `prefix:name` or `prefix-name` somewhere under src/, not
// assembled from pieces at runtime. A candidate counts only when its prefix is
// an installed Iconify set and the set has that name, which drops look-alikes
// such as `node:fs` or `line-height`.

import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'

const NAME = String.raw`[a-z0-9]+(?:-[a-z0-9]+)*`
const COLON = new RegExp(String.raw`(?<![\w.:/@-])(${NAME}):(${NAME})(?![\w-])`, 'g')
const DASH = new RegExp(String.raw`(?<![\w.:/@-])([a-z0-9]+)-(${NAME})(?![\w-])`, 'g')

// Every (prefix, name) pair a text could mean. A dashed prefix (simple-icons)
// is only unambiguous with a colon; the dash form splits at the first dash, as
// Iconify itself does.
export const candidates = text => {
    const out = []
    for (const m of text.matchAll(COLON)) out.push([m[1], m[2]])
    for (const m of text.matchAll(DASH)) out.push([m[1], m[2]])

    return out
}

// `hasIcon(prefix, name)` answers from the installed sets.
export const usedIcons = (texts, hasIcon) => {
    const used = new Map()
    for (const text of texts) {
        for (const [prefix, name] of candidates(text)) {
            if (!hasIcon(prefix, name)) continue
            if (!used.has(prefix)) used.set(prefix, new Set())
            used.get(prefix).add(name)
        }
    }

    return new Map([...used].sort(([a], [b]) => a.localeCompare(b)).map(([p, names]) => [p, [...names].sort()]))
}

// The files that can name an icon: components, pages, scripts and data under
// src/, not tests (an icon only a test mentions is not drawn) and not the
// generated bundle itself.
export const sourceFiles = (dir, out = []) => {
    for (const e of readdirSync(dir)) {
        const p = join(dir, e)
        if (statSync(p).isDirectory()) {
            if (e !== '@iconify' && e !== 'test' && e !== '__snapshots__') sourceFiles(p, out)
        }
        else if (/\.(vue|ts|js|mjs|json|md)$/.test(e) && !/\.(test|spec)\.[a-z]+$/.test(e) && !e.endsWith('.d.ts')) {
            out.push(p)
        }
    }

    return out
}

// An installed-set lookup over node_modules/@iconify/json, loading a set the
// first time its prefix appears.
export const iconifyJsonLookup = jsonDir => {
    const collections = JSON.parse(readFileSync(join(jsonDir, 'collections.json'), 'utf8'))
    const sets = new Map()
    const load = prefix => {
        if (!sets.has(prefix)) sets.set(prefix, JSON.parse(readFileSync(join(jsonDir, 'json', `${prefix}.json`), 'utf8')))

        return sets.get(prefix)
    }
    const hasIcon = (prefix, name) => {
        if (!(prefix in collections)) return false
        const set = load(prefix)

        return Boolean(set.icons?.[name] || set.aliases?.[name])
    }

    return { hasIcon, load }
}

export const findUsedIcons = (srcDir, jsonDir) => {
    const { hasIcon, load } = iconifyJsonLookup(jsonDir)
    const texts = sourceFiles(srcDir).map(f => readFileSync(f, 'utf8'))

    return { used: usedIcons(texts, hasIcon), load }
}
