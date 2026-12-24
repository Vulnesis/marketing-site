// The <head> of a page: the site's standard head (shell.html, as the single-page
// app shipped it) with this page's title, description, canonical address, share
// card and structured data written in.
import template from './shell.html?raw'
import heads from '../data/head.json'
import { articles } from '@/shared/articles'

export const SITE = 'https://www.vulnes.is'

export interface PageHead {
    title: string
    description: string
    keywords?: string
    robots?: string
    ogType?: string
    ogImage?: string
    twitterImage?: string
    ogTitle?: string
    ogDescription?: string
    jsonLd?: unknown[]
}

const esc = (s: string): string => s.replace(/&(?!(?:amp|lt|gt|quot|#\d+|#x[\da-f]+);)/gi, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;')
const STANDARD = /<head>([\s\S]*?)<\/head>/.exec(template)![1]!

const setMeta = (html: string, attr: 'name' | 'property', key: string, value: string | undefined): string =>
    value === undefined ? html : html.replace(new RegExp(`(<meta ${attr}="${key}" content=")[^"]*(")`), (_, a, b) => `${a}${esc(value)}${b}`)

/** JSON for a <script> block: a closing tag or comment opener inside a string cannot end the block. */
const jsonForScript = (value: unknown): string => JSON.stringify(value).replace(/</g, '\\u003c')

/**
 * An article with no entry in head.json (the live-data pieces, whose crawler
 * page the Worker used to write) takes its head from the article list.
 */
const articleHead = (path: string): PageHead | undefined => {
    const a = articles.find(x => x.path === path)

    return a && { title: `${a.title} | Vulnesis`, description: a.description, keywords: a.keywords, ogType: 'article' }
}

export const headFor = (path: string, opts: { noindex?: boolean } = {}): string => {
    const page = (heads as Record<string, PageHead>)[path] ?? articleHead(path)
    const canonical = `${SITE}${path === '/' ? '' : path}`
    let html = STANDARD.replace(/<!--[\s\S]*?-->\s*/g, '')

    html = html.replace(/(<link rel="canonical" href=")[^"]*(")/, `$1${canonical}$2`)
    html = setMeta(html, 'property', 'og:url', canonical)
    if (opts.noindex) {
        html = setMeta(html, 'name', 'robots', 'noindex')
        html = setMeta(html, 'name', 'googlebot', 'noindex')
        html = html.replace(/\s*<link rel="canonical"[^>]*>/, '')
    }
    if (!page) return html

    html = html.replace(/<title>[\s\S]*?<\/title>/, `<title>${esc(page.title)}</title>`)
    html = setMeta(html, 'name', 'title', page.title)
    html = setMeta(html, 'name', 'description', page.description)
    html = setMeta(html, 'name', 'keywords', page.keywords)
    if (!opts.noindex) html = setMeta(html, 'name', 'robots', page.robots)
    html = setMeta(html, 'property', 'og:type', page.ogType)
    html = setMeta(html, 'property', 'og:title', page.ogTitle ?? page.title)
    html = setMeta(html, 'property', 'og:description', page.ogDescription ?? page.description)
    html = setMeta(html, 'name', 'twitter:title', page.ogTitle ?? page.title)
    html = setMeta(html, 'name', 'twitter:description', page.ogDescription ?? page.description)
    if (page.ogImage) {
        html = setMeta(html, 'property', 'og:image', page.ogImage)
        html = setMeta(html, 'property', 'og:image:secure_url', page.ogImage)
        html = html.replace(/(<link rel="image_src" href=")[^"]*(")/, `$1${page.ogImage}$2`)
    }
    html = setMeta(html, 'name', 'twitter:image', page.twitterImage ?? page.ogImage)
    if (page.jsonLd?.length) {
        const blocks = page.jsonLd.map(j => `<script type="application/ld+json">${jsonForScript(j)}</script>`).join('\n')

        html = html.replace(/<script type="application\/ld\+json">[\s\S]*?<\/script>/, () => blocks)
    }

    return html
}

/** The analytics tag and the no-script notice that close every page, as shell.html has them. */
export const bodyTail = (): string => {
    const body = /<body[^>]*>([\s\S]*?)<\/body>/.exec(template)![1]!
    // The inline script under this heading, not the app's own entry before it.
    const heading = body.indexOf('ANALYTICS (Google Analytics 4)')
    const from = body.indexOf('<script>', heading)

    if (heading < 0 || from < 0) throw new Error('shell.html: the analytics script is not where bodyTail looks for it')

    return body.slice(from).replace(/<!--[\s\S]*?-->\s*/g, '')
}
