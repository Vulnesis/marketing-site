import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import retired from './retired-shots.json'

// Screenshots that were replaced or removed. The bucket never deletes, so a page naming one would
// still load, and show an old product. When a capture is replaced, add its old stem to the list.
const stems = retired.join(`|`)
const FILE = new RegExp(`/(${stems})(-(light|dark))?\\.(webp|png)`)
const NAMED = new RegExp(`\\b(name|stem|shot)(: *|=)[\`'"](${stems})[\`'"]`)
const names = (text: string): string[] => text.split(`\n`).filter(l => FILE.test(l) || NAMED.test(l)).map(l => l.trim())

const sources = (dir: string): string[] => readdirSync(dir, { withFileTypes: true }).flatMap(e => {
    const path = join(dir, e.name)
    if (e.isDirectory()) return sources(path)

    return /\.(vue|ts|astro|md|mdx|json|s?css)$/.test(e.name) && !/\.test\.ts$|^retired-shots/.test(e.name) ? [path] : []
})

describe('retired screenshots', () => {
    it('are recognised by file, component name and catalogue stem', () => {
        for (const line of [`https://vulnes.is/marketing/images/graph-light.webp`, `<MarketingShot name="secrets-spot" />`, `{ stem: 'sf-templates', width: 1 }`]) expect(names(line), line).toHaveLength(1)
        for (const line of [`/marketing/images/graph-v2-light.webp`, `{ stem: 'sf-templates-v2' }`, `source: 'ai-firewall'`]) expect(names(line), line).toEqual([])
    })

    it('are on no page', () => {
        const found = sources(`src`).flatMap(f => names(readFileSync(f, `utf8`)).map(l => `${f}: ${l}`))
        expect(found).toEqual([])
    })
})
