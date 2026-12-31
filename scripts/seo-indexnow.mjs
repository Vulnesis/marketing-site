// IndexNow submission — notifies all participating search engines (Bing, Yandex,
// Seznam, Naver, Mojeek, and DuckDuckGo via Bing) of our indexable URLs in one
// shot. Google does not consume IndexNow; it discovers /sitemap.xml via robots.txt.
//
// Run:  node scripts/seo-indexnow.mjs [--dry-run]
// Runs after every deploy: the indexnow job in .github/workflows/pages.yml.
//
// The IndexNow key is PUBLIC by design — it is hosted at /<KEY>.txt as the ownership
// proof, so there is no secret here. KEY below MUST match public/<KEY>.txt.

import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))

const HOST = 'www.vulnes.is'
const KEY = '2c44dceeb231cf1b41a075ce1b6476a4'
const KEY_LOCATION = `https://${HOST}/${KEY}.txt`
const SITEMAP_URL = `https://${HOST}/sitemap.xml`

// IndexNow endpoints. Submitting to any one participating engine shares the URLs
// with all others; we hit the aggregator plus two engines directly for redundancy.
const ENDPOINTS = [
    'https://api.indexnow.org/indexnow',
    'https://www.bing.com/indexnow',
    'https://yandex.com/indexnow',
]

// Exclude high-volume, data-driven paths that change via the VDB pipeline (not a
// website deploy) and shouldn't be re-submitted on every run: per-CVE pages and the
// dated vendor/patch archive detail pages. Index pages for those sections are kept.
const EXCLUDE = [
    /^\/vdb\//, // per-CVE detail pages (/vdb/CVE-…); keeps /vdb and /vdb-console
    /^\/articles\/[a-z]+-archive\/.+/, // monthly vendor archive detail pages
    /^\/articles\/patch-tuesday\/.+/, // dated patch-tuesday detail pages
]

const MAX_URLS = 9000 // IndexNow caps at 10,000 URLs per request

const DRY_RUN = process.argv.includes('--dry-run')

function fail(msg) {
    console.error(`[indexnow] ERROR: ${msg}`)
    process.exit(1)
}

// Guard against drift between this constant and the hosted key file.
function verifyKeyFile() {
    const keyFile = path.resolve(__dirname, `../public/${KEY}.txt`)
    if (!fs.existsSync(keyFile)) fail(`key file missing: public/${KEY}.txt (must exist and contain "${KEY}")`)
    const contents = fs.readFileSync(keyFile, 'utf8').trim()
    if (contents !== KEY) fail(`key file public/${KEY}.txt contents ("${contents}") do not match KEY ("${KEY}")`)
}

async function fetchXml(url) {
    const res = await fetch(url, { headers: { 'User-Agent': 'vulnesis-indexnow/1.0' } })
    if (!res.ok) fail(`failed to fetch sitemap ${url}: HTTP ${res.status}`)

    return res.text()
}

const locsOf = xml => [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m => m[1].trim())

// The pages a sitemap names. /sitemap.xml is an index of other sitemaps: submitting its own
// entries would send the addresses of two XML files and none of our pages.
export async function pageUrls(url, read = fetchXml) {
    const xml = await read(url)
    if (!/<sitemapindex[\s>]/.test(xml)) return locsOf(xml)
    const parts = await Promise.all(locsOf(xml).map(read))

    return [...new Set(parts.flatMap(locsOf))]
}

async function fetchSitemapUrls() {
    const locs = await pageUrls(SITEMAP_URL)
    if (locs.length === 0) fail('sitemap contained no <loc> entries')

    const kept = []
    let excluded = 0
    for (const loc of locs) {
        let pathname
        try {
            const u = new URL(loc)
            if (u.host !== HOST) { excluded++; continue } // IndexNow requires same-host URLs
            pathname = u.pathname
        } catch {
            excluded++
            continue
        }
        if (EXCLUDE.some(re => re.test(pathname))) { excluded++; continue }
        kept.push(loc)
    }

    return { total: locs.length, kept, excluded }
}

async function submit(urlList) {
    const body = JSON.stringify({ host: HOST, key: KEY, keyLocation: KEY_LOCATION, urlList })
    const results = []
    for (const endpoint of ENDPOINTS) {
        try {
            const res = await fetch(endpoint, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json; charset=utf-8' },
                body,
            })
            // 200 OK and 202 Accepted both mean the submission was received.
            const ok = res.status === 200 || res.status === 202
            results.push({ endpoint, status: res.status, ok })
            console.log(`[indexnow] ${ok ? 'OK ' : 'WARN'} ${res.status} ${endpoint}`)
        } catch (e) {
            results.push({ endpoint, status: 0, ok: false, error: String(e) })
            console.log(`[indexnow] FAIL ${endpoint}: ${e}`)
        }
    }

    return results
}

async function main() {
    verifyKeyFile()

    const { total, kept, excluded } = await fetchSitemapUrls()
    console.log(`[indexnow] sitemap: ${total} URLs, ${excluded} excluded, ${kept.length} to submit`)

    if (kept.length === 0) fail('no URLs left to submit after filtering')

    const urlList = kept.slice(0, MAX_URLS)
    if (kept.length > MAX_URLS) console.warn(`[indexnow] capping at ${MAX_URLS} URLs (had ${kept.length})`)

    if (DRY_RUN) {
        console.log('[indexnow] --dry-run — not submitting. Payload preview:')
        console.log(JSON.stringify({ host: HOST, key: KEY, keyLocation: KEY_LOCATION, urlCount: urlList.length }, null, 2))
        console.log('[indexnow] first 15 URLs:')
        for (const u of urlList.slice(0, 15)) console.log(`  ${u}`)

        return
    }

    const results = await submit(urlList)
    // Succeed if at least one endpoint accepted (they share submissions); fail only
    // if every endpoint errored, so the workflow surfaces a real outage.
    if (!results.some(r => r.ok)) fail('all IndexNow endpoints failed')
    console.log(`[indexnow] done — submitted ${urlList.length} URLs`)
}

if (process.argv[1] === fileURLToPath(import.meta.url)) main().catch(e => fail(e?.stack || String(e)))
