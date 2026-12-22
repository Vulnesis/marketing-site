// The trailer block every Vulnesis [bot] and vulnesis[bot] action on GitHub carries (.repo/bot-attribution.md). A commit
// message gets every line; a pull request body, an issue, a comment or a review gets the links only (Session, Finding,
// Vulnerability, Advisory), because Co-authored-by and Signed-off-by mean something to git and nothing in Markdown.
// Code appends the block after the model has written the text, so a model never has to reproduce an email address or
// a link.
//
// Pure and import-light on purpose: sandbox-worker imports this file by relative path, and `@/` aliases do not
// resolve there. The cases in attribution-cases.json are replayed by the Go builders in vdb-site, belai and
// vdb-manager; change a rule and its case together, in all four.
import { isVulnId } from './vuln-id'

export type AttributionBot = `pix` | `vulnetix`

export interface AttributionHuman {
    name: string
    email: string
}

export interface AttributionContext {
    bot: AttributionBot

    /** Who started the work. Left out for a cron, a webhook or a batch job. */
    human?: AttributionHuman | null

    /**
     * The person whose GitHub user makes and signs the commit with their own signing key. They sign off and `bot`
     * becomes the co-author, so the commit is signed by a person and still names the bot that did the work. It
     * replaces `human`; an unusable value is ignored and the bot signs off as usual.
     */
    commitAs?: AttributionHuman | null
    sessionId?: string
    findingUuid?: string
    vulnIds?: readonly string[]

    /** The record's path inside Vulnesis/advisory-database, when the GCVE record is published. */
    advisoryPath?: string
    origin?: string
}

export interface AppendOptions {

    /**
     * A comment or body: the block holds the links only (`buildLinks`), goes before a trailing hidden marker
     * (`<!-- ... -->`) and always after a blank line.
     */
    markdown?: boolean
}

export const ATTRIBUTION_ORIGIN = `https://www.vulnes.is`
export const ADVISORY_REPO_URL = `https://github.com/Vulnesis/advisory-database`
export const MAX_VULN_LINKS = 10

/** The identities that sign off. Both are the GitHub App's bot and its noreply address, so GitHub credits the commits to vulnesis[bot]. */
export const ATTRIBUTION_BOTS: Record<AttributionBot, AttributionHuman> = {
    pix: { name: `vulnesis[bot]`, email: `176591487+vulnesis[bot]@users.noreply.github.com` },
    vulnetix: { name: `vulnesis[bot]`, email: `176591487+vulnesis[bot]@users.noreply.github.com` },
}

const SESSION_ID = /^[A-Za-z0-9._:-]{1,128}$/
const FINDING_UUID = /^[0-9a-f-]{8,64}$/i
const GCVE_ID = /^GCVE-\d{1,6}-[A-Za-z0-9-]{1,64}$/
const ADVISORY_PATH = /^[A-Za-z0-9._/-]{1,300}$/
const EMAIL = /^[^\s<>@]+@[^\s<>@]+$/
const TRAILER_LINE = /^[A-Za-z][A-Za-z-]*: \S/
const MARKER_LINE = /^<!--.*-->$/

/** The session page. A test pins this to `factoryUrl(factorySession({ id }))`. */
const sessionPath = (id: string): string => `/resolve/factory-session?id=${encodeURIComponent(id)}`

const cleanHuman = (h: AttributionHuman | null | undefined): AttributionHuman | null => {
    if (!h) return null
    const name = h.name.replace(/[<>\r\n]/g, ` `).replace(/\s+/g, ` `).trim()
    const email = h.email.trim()

    return name && EMAIL.test(email) ? { name, email } : null
}

const person = (p: AttributionHuman): string => `${p.name} <${p.email}>`

/** The advisory-database link for a published GCVE record, or the repository when its path is not known. */
export const advisoryUrl = (path?: string): string => {
    const p = (path ?? ``).replace(/^\/+/, ``)

    return p && ADVISORY_PATH.test(p) && !p.split(`/`).includes(`..`) ? `${ADVISORY_REPO_URL}/blob/main/${p}` : ADVISORY_REPO_URL
}

/** The trailer lines, in order. With no usable human the other bot is the co-author, so the line is always there. */
export const buildTrailers = (ctx: AttributionContext): string[] => {
    const origin = (ctx.origin || ATTRIBUTION_ORIGIN).replace(/\/+$/, ``)
    const other = ATTRIBUTION_BOTS[ctx.bot === `pix` ? `vulnetix` : `pix`]

    const signer = cleanHuman(ctx.commitAs)

    const lines = signer
        ? [`Co-authored-by: ${person(ATTRIBUTION_BOTS[ctx.bot])}`, `Signed-off-by: ${person(signer)}`]
        : [`Co-authored-by: ${person(cleanHuman(ctx.human) ?? other)}`, `Signed-off-by: ${person(ATTRIBUTION_BOTS[ctx.bot])}`]

    if (ctx.sessionId && SESSION_ID.test(ctx.sessionId)) lines.push(`Session: ${origin}${sessionPath(ctx.sessionId)}`)
    if (ctx.findingUuid && FINDING_UUID.test(ctx.findingUuid)) lines.push(`Finding: ${origin}/resolve/scanner-results/finding/${ctx.findingUuid}`)

    const ids = [...new Set(ctx.vulnIds ?? [])].filter(id => isVulnId(id) || GCVE_ID.test(id)).slice(0, MAX_VULN_LINKS)

    for (const id of ids) lines.push(`Vulnerability: ${origin}/vdb/${encodeURIComponent(id)}`)
    if (ids.some(id => GCVE_ID.test(id))) lines.push(`Advisory: ${advisoryUrl(ctx.advisoryPath)}`)

    return lines
}

/** `buildTrailers` without Co-authored-by and Signed-off-by: what a pull request body, an issue, a comment or a review carries. */
export const buildLinks = (ctx: AttributionContext): string[] =>
    buildTrailers(ctx).filter(l => !l.startsWith(`Co-authored-by: `) && !l.startsWith(`Signed-off-by: `))

/**
 * Add the block to the end of a message. Safe to run twice: a line already present is not added again. In a commit
 * message the lines join the last paragraph when that is already all trailers (`Refs: #12`), so git reads one block.
 */
export const appendTrailers = (text: string, ctx: AttributionContext, opts: AppendOptions = {}): string => {
    const all = text.split(`\n`)
    let end = all.length

    // Hidden markers that a later pass looks for stay last.
    if (opts.markdown) {
        while (end > 0 && (all[end - 1]!.trim() === `` || MARKER_LINE.test(all[end - 1]!.trim()))) end--
    }
    const body = all.slice(0, end).join(`\n`).replace(/\s+$/, ``)
    const tail = opts.markdown ? all.slice(end).join(`\n`).replace(/^\s+/, ``) : ``
    const present = new Set(body.split(`\n`).map(l => l.trim()))
    const missing = (opts.markdown ? buildLinks(ctx) : buildTrailers(ctx)).filter(l => !present.has(l))

    if (!missing.length) return text
    const paragraphs = body.split(/\n\s*\n/)
    const last = paragraphs[paragraphs.length - 1] ?? ``
    const joins = !opts.markdown && paragraphs.length > 1 && last.split(`\n`).every(l => TRAILER_LINE.test(l))
    const out = `${body}${body ? (joins ? `\n` : `\n\n`) : ``}${missing.join(`\n`)}`

    if (tail) return `${out}\n\n${tail}`

    return text.endsWith(`\n`) ? `${out}\n` : out
}
