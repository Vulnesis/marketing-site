// Links between a firewall review ticket and the page that decides it
// (vdb-site docs/factory.md 14.6). vdb-site factory_links.go builds the same
// links for GitHub comments and emails; both read
// __fixtures__/firewall-links.golden.json, so a link is the same wherever it
// was built. A link only opens a page with the row and its values filled in:
// the inline confirm on that page writes the rule, and the rule closes the
// ticket. `from` names the card or run to come back to.

/** Go's url.QueryEscape: unreserved characters stay, a space is `+`, everything else is %XX. */
const goEscape = (s: string): string =>
    Array.from(new TextEncoder().encode(s)).map(b => {
        const c = String.fromCharCode(b)

        if (/[A-Za-z0-9\-_.~]/.test(c)) return c
        if (c === ` `) return `+`

        return `%${b.toString(16).toUpperCase().padStart(2, `0`)}`
    }).join(``)

/** The set keys in a fixed order, so a link is stable. */
const query = (pairs: [string, string | undefined][]): string => {
    const set = pairs.filter((p): p is [string, string] => !!p[1]).map(([k, v]) => `${goEscape(k)}=${goEscape(v)}`)

    return set.length ? `?${set.join(`&`)}` : ``
}

export type FirewallDecision = `allow` | `deny`

/** A card on the board. */
export const boardLink = (p: { card: string }): string => `/resolve/factory-board${query([[`card`, p.card]])}`

/** The Package Firewall's allow and deny lists at a package; `add` opens the inline confirm for an allow or deny entry. */
export const packageFirewallLink = (p: { ecosystem: string; name: string; version?: string; add?: FirewallDecision; from?: string }): string =>
    `/resolve/package-firewall-lists${query([[`pkg`, `${p.ecosystem}:${p.name}`], [`version`, p.version], [`add`, p.add], [`from`, p.from]])}`

/**
 * The `kind` value the AI Firewall's Agents and Approvals pages filter by, for
 * a capability kind: mcp, tools, clients or skills. Empty for a kind those
 * pages do not list, and the link then carries no `kind`.
 */
export const aiFirewallKind = (kind: string): string =>
    ({ mcp_server: `mcp`, tool: `tools`, skill: `skills`, client: `clients` } as Record<string, string>)[kind] ?? ``

/**
 * The capability's row. With a decision it is the held request on the
 * Approvals page: `review=approve` records the approval on the hold, never as
 * an allow rule (which would turn the family into an allowlist), and
 * `review=deny` writes a deny rule. Without one it is the row on the Agents page.
 */
export const aiFirewallLink = (p: { kind: string; identity: string; client?: string; decision?: FirewallDecision; from?: string }): string => {
    const review = p.decision === `allow` ? `approve` : p.decision === `deny` ? `deny` : undefined

    return `/resolve/ai-firewall-${review ? `approvals` : `agents`}${query([[`kind`, aiFirewallKind(p.kind)], [`identity`, p.identity], [`client`, p.client], [`review`, review], [`from`, p.from]])}`
}

/** A sandbox's Egress tab at a host; `decision` opens the confirm. */
export const sandboxEgressLink = (p: { sandbox: string; host: string; decision?: FirewallDecision; from?: string }): string =>
    `/resolve/belai-hosts${query([[`tab`, `sandboxes`], [`sandbox`, p.sandbox], [`view`, `egress`], [`host`, p.host], [`decision`, p.decision], [`from`, p.from]])}`

/** What a card's decision block holds: facts only, never a URL (factory.decision). */
export interface SightingFacts {
    source: string
    facts: Record<string, string>
}

export interface SightingLinks {
    allow: string
    deny: string
    manage: string
}

/** A sighting's Allow, Deny and Manage links, or null when the facts do not name the row. `card` is the review card to come back to. */
export const sightingLinks = (s: SightingFacts, card = ``): SightingLinks | null => {
    const from = card ? boardLink({ card }) : undefined
    const f = s.facts

    switch (s.source) {
    case `pkg`:
    case `package-firewall`: {
        if (!f.ecosystem || !f.name) return null
        const at = { ecosystem: f.ecosystem, name: f.name, version: f.version, from }

        return { allow: packageFirewallLink({ ...at, add: `allow` }), deny: packageFirewallLink({ ...at, add: `deny` }), manage: packageFirewallLink(at) }
    }
    case `ai`:
    case `ai-firewall`: {
        if (!f.kind || !f.identity) return null
        const at = { kind: f.kind, identity: f.identity, client: f.client, from }

        return { allow: aiFirewallLink({ ...at, decision: `allow` }), deny: aiFirewallLink({ ...at, decision: `deny` }), manage: aiFirewallLink(at) }
    }
    case `egress`: {
        if (!f.sandbox || !f.host) return null
        const at = { sandbox: f.sandbox, host: f.host, from }

        return { allow: sandboxEgressLink({ ...at, decision: `allow` }), deny: sandboxEgressLink({ ...at, decision: `deny` }), manage: sandboxEgressLink(at) }
    }
    }

    return null
}

/**
 * A `from` value a firewall page may offer as "Back to the review ticket":
 * a same-origin Software Factory path only. Anything else is dropped, so a
 * crafted link cannot send the reader off the site.
 */
export const safeFactoryFrom = (from: unknown): string => {
    if (typeof from !== `string`) return ``
    if (!/^\/resolve\/factory-[a-z-]+(\?[^#\s\\]*)?$/.test(from)) return ``

    return from
}

/** The words of the back link for a `from` path. */
export const fromLabel = (from: string): string => (from.startsWith(`/resolve/factory-runs`) || from.startsWith(`/resolve/factory-run`) ? `Back to the run` : `Back to the review ticket`)

/** A decision value read from the address bar, or null. */
export const decisionParam = (v: unknown): FirewallDecision | null => (v === `allow` || v === `deny` ? v : null)

/** The AI firewall's `review` value read from the address bar, as a decision. */
export const reviewParam = (v: unknown): FirewallDecision | null => (v === `approve` ? `allow` : v === `deny` ? `deny` : null)

/**
 * A checkpoint's `ai-firewall` target (`<kind>:<identity>`) as a route: the
 * capability's row on the Agents page, without a decision, so the review strip
 * asks before anything is written. Null when the id does not name a capability.
 */
export const aiFirewallTarget = (id: string): { path: string; query: Record<string, string> } | null => {
    const i = id.indexOf(`:`)
    if (i < 1 || i === id.length - 1) return null

    const kind = aiFirewallKind(id.slice(0, i))

    return { path: `/resolve/ai-firewall-agents`, query: { ...(kind ? { kind } : {}), identity: id.slice(i + 1) } }
}
