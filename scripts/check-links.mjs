// Checks the built site: every page has its own content, and every link either
// stays on this site (and its page exists) or names another host in full.
//   node scripts/check-links.mjs dist
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { join, relative } from 'node:path'

const dist = process.argv[2] ?? 'dist'
const walk = d => readdirSync(d, { withFileTypes: true }).flatMap(e => e.name.startsWith('.') ? [] : e.isDirectory() ? walk(join(d, e.name)) : e.name.endsWith('.html') ? [join(d, e.name)] : [])
// Paths the Worker on www.vulnes.is answers, not this site.
const WORKER = /^\/(?:api|tea|insights|share|keys|vdb|vuln|registry|rules-registry|call|cli-login-code|belai-builtins|\.well-known|sitemap-data\.xml|agents\/call-agent)(?:\/|$|\?|#)/
// Dated archive pages are drawn in the browser from the 404 shell.
const DATED = /^\/articles\/(?:patch-tuesday\/\d{4}-\d{2}-\d{2}|[a-z]+-archive\/\d{4}-\d{2})$/
const exists = path => {
    const p = decodeURIComponent(path.split(/[?#]/)[0]).replace(/\/+$/, '') || '/'

    return p === '/' || DATED.test(p) || existsSync(join(dist, `${p}.html`)) || existsSync(join(dist, p)) || existsSync(join(dist, p, 'index.html'))
}

const problems = []
let pages = 0, links = 0

for (const file of walk(dist)) {
    const html = readFileSync(file, 'utf8')
    const name = relative(dist, file)
    const body = html.slice(html.indexOf('<body'))

    // A moved page is only a pointer to its new address.
    if (/<meta http-equiv="refresh"/i.test(html)) continue

    pages++
    if (name !== '404.html') {
        const text = body.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>|<[^>]+>/g, ' ').replace(/\s+/g, ' ')

        if (text.length < 600) problems.push(`${name}: the page has no content of its own (${text.length} characters)`)
        if (!/<h1[\s>]/.test(body)) problems.push(`${name}: no <h1>`)
    }
    for (const m of body.matchAll(/<a\s[^>]*?href="([^"]*)"/g)) {
        const href = m[1].replace(/&amp;/g, '&')

        links++
        if (/^(?:https?:|mailto:|tel:|#|data:|javascript:void)/.test(href) || href === '') continue
        if (!href.startsWith('/')) { problems.push(`${name}: relative link ${href}`); continue }
        if (/^\/(?:resolve|vdb-console)(?:\/|$|\?|#)/.test(href)) { problems.push(`${name}: ${href} is on another host and must be written in full`); continue }
        if (WORKER.test(href)) continue
        if (!exists(href)) problems.push(`${name}: ${href} has no page`)
    }
}

console.log(`${pages} pages, ${links} links, ${problems.length} problems`)
if (problems.length) {
    const kinds = {}
    for (const p of problems) { const k = p.replace(/^[^:]+: /, ''); kinds[k] = (kinds[k] ?? 0) + 1 }
    for (const [k, n] of Object.entries(kinds).sort((a, b) => b[1] - a[1]).slice(0, 60)) console.log(`${String(n).padStart(5)}  ${k}`)
    if (process.argv.includes('--list')) console.log(problems.join('\n'))
    process.exit(1)
}
