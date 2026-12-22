// One-off import from the old single-page app: writes site/app/routes.ts (each
// marketing path and the page that draws it) and site/data/head.json (title,
// description, canonical and JSON-LD the old site sent to crawlers).
//   node scripts/gen-routes.mjs <routes.json> <head.json>
// After the import both files are edited by hand like any other source.
import { readFileSync, writeFileSync } from 'node:fs'

const [routesFile, headFile] = process.argv.slice(2)
const routes = JSON.parse(readFileSync(routesFile, 'utf8'))
const head = JSON.parse(readFileSync(headFile, 'utf8'))
const lines = routes.map(([path, file]) => `    ${JSON.stringify(path.replace(/\\\\/g, '\\'))}: () => import('@/${file.replace(/^src\//, '')}'),`)

writeFileSync('site/app/routes.ts', `// Every page of the site: its path and the component that draws it. A path with
// a \`:name\` segment is drawn in the browser from live data (site/pages/404.astro
// holds its shell); every other path is prerendered by site/pages/[...path].astro.
import type { Component } from 'vue'

export type PageLoader = () => Promise<{ default: Component }>

export const pages: Record<string, PageLoader> = {
${lines.join('\n')}
}
`)

const keep = new Set(routes.map(r => r[0]))
const out = {}
for (const [path, h] of Object.entries(head)) {
    if (!keep.has(path)) continue
    out[path] = {
        title: h.title,
        description: h.meta.description,
        ...(h.meta.keywords ? { keywords: h.meta.keywords } : {}),
        ...(h.meta.robots ? { robots: h.meta.robots } : {}),
        ...(h.meta['og:type'] ? { ogType: h.meta['og:type'] } : {}),
        ...(h.meta['og:image'] ? { ogImage: h.meta['og:image'] } : {}),
        ...(h.meta['twitter:image'] ? { twitterImage: h.meta['twitter:image'] } : {}),
        ...(h.meta['og:title'] && h.meta['og:title'] !== h.title ? { ogTitle: h.meta['og:title'] } : {}),
        ...(h.meta['og:description'] && h.meta['og:description'] !== h.meta.description ? { ogDescription: h.meta['og:description'] } : {}),
        jsonLd: [...h.jsonLd, ...h.bodyJsonLd].map(s => JSON.parse(s)),
    }
}
writeFileSync('site/data/head.json', JSON.stringify(out, null, 1) + '\n')
console.log(`${routes.length} routes, ${Object.keys(out).length} heads`)
