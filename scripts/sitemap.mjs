// Writes the sitemaps into the built site.
//   node scripts/sitemap.mjs dist
// sitemap-pages.xml lists every page this site prerenders that a crawler may
// index. sitemap.xml is the index robots.txt names: it lists that file and
// /sitemap-data.xml, which the Worker on www.vulnes.is writes from live data
// (registry items, dated archive pages). /sitemap-gcve.xml, the Worker's index of our vulnerability
// records, is named in robots.txt: an index may not name another one.
import { readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { join, relative } from 'node:path'

const SITE = 'https://www.vulnes.is'
const dist = process.argv[2] ?? 'dist'
const lastmod = JSON.parse(readFileSync(new URL('../site/data/lastmod.json', import.meta.url), 'utf8'))
const walk = d => readdirSync(d, { withFileTypes: true }).flatMap(e => e.name.startsWith('.') || e.name.startsWith('_') ? [] : e.isDirectory() ? walk(join(d, e.name)) : e.name.endsWith('.html') ? [join(d, e.name)] : [])
const today = new Date().toISOString().slice(0, 10)
const urls = []

for (const file of walk(dist)) {
    const html = readFileSync(file, 'utf8')

    // A redirect stub, the 404 shell and any page marked noindex are not listed.
    if (/<meta http-equiv="refresh"/i.test(html) || /<meta name="robots" content="[^"]*noindex/i.test(html)) continue

    const path = `/${relative(dist, file).replace(/\.html$/, '').replace(/(^|\/)index$/, '')}`.replace(/\/$/, '') || '/'

    urls.push({ loc: `${SITE}${path === '/' ? '' : path}`, lastmod: lastmod[path] ?? today, priority: path === '/' ? '1.0' : path.split('/').length > 2 ? '0.6' : '0.8' })
}
// How to cite our advisory database: a file, not a page, that search engines should know too.
urls.push({ loc: `${SITE}/CITATION.cff`, lastmod: lastmod['/CITATION.cff'] ?? today, priority: '0.6' })
urls.sort((a, b) => a.loc.localeCompare(b.loc))

writeFileSync(join(dist, 'sitemap-pages.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map(u => `  <url><loc>${u.loc}</loc><lastmod>${u.lastmod}</lastmod><priority>${u.priority}</priority></url>`).join('\n')}\n</urlset>\n`)
writeFileSync(join(dist, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n  <sitemap><loc>${SITE}/sitemap-pages.xml</loc><lastmod>${today}</lastmod></sitemap>\n  <sitemap><loc>${SITE}/sitemap-data.xml</loc></sitemap>\n</sitemapindex>\n`)
console.log(`sitemap: ${urls.length} pages`)
