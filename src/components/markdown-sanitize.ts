// Markdown to HTML for MarkdownRenderer, with the sanitising it needs before the
// result reaches v-html. Markdown can carry raw HTML (`<script>`, `<img onerror>`,
// `[x](javascript:...)`), and the content comes from model output, transcripts
// and API fields, so the HTML `marked` produces is never trusted: it is parsed
// by a dedicated DOMPurify instance with an explicit allow-list of tags,
// attributes and URL schemes, and only that result is returned.
//
// The instance is private to this module. The default DOMPurify singleton is
// shared by every caller, and hooks registered on it (the inline-code
// highlighter below) would otherwise run on unrelated sanitise calls.
import DOMPurify from 'dompurify'
import hljs from '@/lib/hljs'
import { Marked } from 'marked'

// Everything the renderer, the code-block template and GFM can legitimately
// produce. Anything else (script, style, iframe, object, embed, form, svg,
// math, base, meta, link, ...) is dropped; its text content is kept.
export const ALLOWED_TAGS = [
    'a',
    'b',
    'blockquote',
    'br',
    'code',
    'del',
    'details',
    'div',
    'em',
    'h1',
    'h2',
    'h3',
    'h4',
    'h5',
    'h6',
    'hr',
    'i',
    'img',
    'input',
    'kbd',
    'li',
    'ol',
    'p',
    'pre',
    's',
    'span',
    'strong',
    'sub',
    'summary',
    'sup',
    'table',
    'tbody',
    'td',
    'tfoot',
    'th',
    'thead',
    'tr',
    'ul',
]

// No style (CSS can restyle the page or exfiltrate through url()), no id/name
// (DOM clobbering), no event handlers (none are listed), and no data-* beyond
// the code-block line marker.
export const ALLOWED_ATTR = [
    'align',
    'alt',
    'checked',
    'class',
    'colspan',
    'data-line',
    'disabled',
    'height',
    'href',
    'open',
    'rel',
    'rowspan',
    'src',
    'target',
    'title',
    'type',
    'width',
]

// http(s), mailto, tel, in-page anchors and relative paths. javascript:, vbscript:
// and data: (outside an <img> src, which DOMPurify handles itself) do not match.
export const ALLOWED_URI_REGEXP = /^(?:(?:https?|mailto|tel):|[^a-z]|[a-z+.-]+(?:[^a-z+.\-:]|$))/i

const IMG_DATA_URI = /^data:image\/(?:png|gif|jpe?g|webp|avif);base64,[a-z0-9+/=]*$/i

const escapeHtml =(s: string): string => s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')

const marked = new Marked({ breaks: true, gfm: true })

marked.use({
    renderer: {
        code({ text, lang }: { text: string; lang?: string }): string {
            // The info string is user text: take its first word, and escape it
            // wherever it is printed.
            const word = (lang ?? '').match(/^\S*/)?.[0] ?? ''
            const validLanguage = word && hljs.getLanguage(word) ? word : 'plaintext'

            // Drop trailing blank line(s) so a single-line snippet doesn't
            // render an extra empty numbered line.
            const highlighted = hljs.highlight(text.replace(/\n+$/, ''), { language: validLanguage }).value

            const numberedLines = highlighted.split('\n').map((line, index) =>
                `<span class="line-number" data-line="${index + 1}"></span><span class="line-content">${line}</span>`).join('\n')

            return `<div class="code-block-wrapper">
        <div class="code-block-header">
            <span class="code-language">${escapeHtml(word || 'text')}</span>
        </div>
        <div class="code-block-content">
            <pre><code class="hljs language-${validLanguage}">${numberedLines}</code></pre>
        </div>
    </div>`
        },
    },
})

type Purifier = ReturnType<typeof DOMPurify>

let purifier: Purifier | null = null

const getPurifier = (): Purifier => {
    if (purifier) return purifier
    const p = DOMPurify(globalThis.window)

    // Highlight inline code that holds plain text. Skip a node that already has
    // child elements: its content is inline HTML (already highlighted upstream)
    // and highlighting it again produces nested tag soup. hljs escapes its
    // output, and the nodes it adds are visited (and sanitised) next.
    p.addHook('afterSanitizeElements', node => {
        const el = node as Element

        if (el.nodeName === 'CODE'
            && !el.parentElement?.classList?.contains('code-block-content')
            && !el.classList?.contains('hljs')
            && el.children?.length === 0
            && el.textContent) {
            el.innerHTML = hljs.highlightAuto(el.textContent).value
        }
    })

    p.addHook('afterSanitizeAttributes', node => {
        const el = node as Element

        // A link that opens a new browsing context must not hand it window.opener.
        if (el.nodeName === 'A' && el.hasAttribute('href')) {
            el.setAttribute('rel', 'noopener noreferrer')
            if (el.getAttribute('target') && el.getAttribute('target') !== '_blank') el.removeAttribute('target')
        }

        // DOMPurify lets an <img> carry any data: URI. Only raster image data
        // URIs are kept (no data:text/html, no data:image/svg+xml).
        if (el.nodeName === 'IMG') {
            const src = el.getAttribute('src') ?? ''

            if (/^data:/i.test(src.trim()) && !IMG_DATA_URI.test(src.trim())) el.removeAttribute('src')
        }

        // The only input GFM emits is a task-list checkbox; it is display only.
        if (el.nodeName === 'INPUT') {
            if (el.getAttribute('type') !== 'checkbox') {
                el.remove()

                return
            }
            el.setAttribute('disabled', '')
        }
    })
    purifier = p

    return p
}

// Sanitise an HTML string with the allow-list above.
export const sanitizeHtml = (dirty: string): string => {
    const p = getPurifier()

    // Without a DOM (no window) DOMPurify cannot parse, and would hand the input
    // back unchanged. Escape it instead.
    if (!p.isSupported) return escapeHtml(dirty)

    return p.sanitize(dirty, {
        ALLOWED_TAGS,
        ALLOWED_ATTR,
        ALLOWED_URI_REGEXP,
        ALLOW_DATA_ATTR: false,
        ALLOW_ARIA_ATTR: false,
        FORBID_ATTR: ['style'],
        FORBID_TAGS: ['style', 'script'],
        RETURN_TRUSTED_TYPE: false,
    }) as string
}

// Markdown to sanitised HTML, safe to bind with v-html.
export const renderSanitizedMarkdown = (content: string): string => {
    if (!content) return ''

    return sanitizeHtml(marked.parse(content, { async: false }))
}

// The limited profile: the same allow-list, but marked's stock renderer, so a
// fenced block is a plain `<pre><code>` with no header or line numbers. For
// prose that sits inside another component's card (CWE guidance, notes), where
// MarkdownRenderer's code-block chrome has no styling to land on.
const basicMarked = new Marked({ gfm: true })

export const renderSanitizedMarkdownBasic = (content: string): string => {
    if (!content) return ''

    return sanitizeHtml(basicMarked.parse(content, { async: false }))
}

// Text to HTML text: every markup character is encoded, so the result shows the
// same characters and can never open a tag or an attribute.
export const escapeText = escapeHtml
