/**
 * Site-wide footer and static-sitemap link data.
 *
 * One source of truth for three renderers that used to drift apart:
 *   - components/SiteFooter.vue  (the SPA footer humans see)
 *   - ssr/pages.ts renderFooter() (the footer crawlers see)
 *   - worker.ts renderSitemap()   (the static half of /sitemap.xml)
 *
 * A footer link with a `sitemap` block is emitted as a static sitemap entry.
 * Links without one are either external, or a path some manifest already emits
 * (articles come from shared/articles; tools, CI platforms, STIX targets, GCVE
 * records and Patch Tuesday rollups are generated in renderSitemap).
 *
 * Pages that are deliberately sitemapped but NOT footer-linked live in
 * `unlinkedSitemapEntries` below, so the crawl surface stays reviewable in one
 * place rather than being implied by what nobody linked.
 */

import { DOCS_BASE } from './docs-links'

export interface SitemapMeta {
    changefreq: 'daily' | 'weekly' | 'monthly' | 'yearly'
    priority: string
}

export interface SitemapEntry extends SitemapMeta {
    loc: string
    lastmod?: string
}

export interface SiteLink {
    text: string

    /** Internal route, rendered as a RouterLink in the SPA. */
    to?: string

    /** Absolute URL, mailto:, or static asset path. */
    href?: string

    /** Off-site: opens in a new tab and gets the external-link affordance. */
    external?: boolean

    /** Present = this route is a static sitemap entry. */
    sitemap?: SitemapMeta
}

export interface FooterGroup {
    title: string
    links: SiteLink[]
}

/** A column: its main group, plus an optional second group stacked under it. */
export interface FooterColumn extends FooterGroup {
    more?: FooterGroup
}

export const FOOTER_TAGLINE =
    'AppSec at scale. One platform that unifies your tools and clears the manual work.'

export const FOOTER_TAGLINE_SUB =
    'Tools, priority and automation for your security and development teams.'

/**
 * The one docs site, given its own place in the footer's top band. The
 * product docs used to be six column links; they are all segments of
 * docs.vulnes.is now. `?search` opens the docs search dialog on arrival.
 */
export const footerDocsLink: SiteLink = {
    text: 'Search the docs',
    href: `${DOCS_BASE}/?search`,
    external: true,
}

export const footerColumns: FooterColumn[] = [
    {
        title: 'Product',
        links: [
            { text: 'Platform', to: '/platform', sitemap: { changefreq: 'monthly', priority: '0.9' } },
            { text: 'Software Factory', to: '/features/software-factory', sitemap: { changefreq: 'monthly', priority: '0.8' } },
            { text: 'Package Firewall', to: '/features/package-firewall', sitemap: { changefreq: 'monthly', priority: '0.8' } },
            { text: 'Safe Harbour', to: '/features/safe-patching', sitemap: { changefreq: 'monthly', priority: '0.8' } },
            { text: 'Virtual Patching', to: '/features/virtual-patching', sitemap: { changefreq: 'monthly', priority: '0.8' } },
            { text: 'Countermeasures', to: '/features/countermeasures', sitemap: { changefreq: 'monthly', priority: '0.8' } },
            { text: 'AI Firewall', to: '/features/ai-firewall', sitemap: { changefreq: 'monthly', priority: '0.8' } },
            { text: 'Access Broker', to: '/features/access-broker', sitemap: { changefreq: 'monthly', priority: '0.8' } },
            { text: 'Compliance Reporting', to: '/features/reports', sitemap: { changefreq: 'monthly', priority: '0.8' } },
            { text: 'Risk Prioritization', to: '/features/risk-prioritization', sitemap: { changefreq: 'monthly', priority: '0.8' } },
            { text: 'Campaigns', to: '/features/campaigns', sitemap: { changefreq: 'monthly', priority: '0.8' } },
            { text: 'Quality Gate Policies', to: '/features/quality-gate', sitemap: { changefreq: 'monthly', priority: '0.8' } },
            { text: 'Release Jails', to: '/features/jails', sitemap: { changefreq: 'monthly', priority: '0.8' } },
        ],
    },
    {
        title: 'Free',
        links: [
            { text: 'Browser Plugin', to: '/features/browser-plugin', sitemap: { changefreq: 'monthly', priority: '0.8' } },
            { text: 'VS Code Plugin', to: '/features/vscode-plugin', sitemap: { changefreq: 'monthly', priority: '0.8' } },
            { text: 'Vulnerability Database', to: '/vdb', sitemap: { changefreq: 'weekly', priority: '0.9' } },
            { text: 'Vendor Patch Archive', to: '/articles/vendor-patching-archives', sitemap: { changefreq: 'monthly', priority: '0.6' } },
            { text: 'Malware STIX feeds', to: '/integrations/stix', sitemap: { changefreq: 'monthly', priority: '0.7' } },
            { text: 'Malware scanning', to: '/features/malscan', sitemap: { changefreq: 'monthly', priority: '0.7' } },
            { text: 'Secrets Scanning', to: '/features/secrets-scanning', sitemap: { changefreq: 'monthly', priority: '0.7' } },
            { text: 'Container Scanning', to: '/features/container-scanning', sitemap: { changefreq: 'monthly', priority: '0.8' } },
            { text: 'Code Scanner', to: '/features/code-scanner', sitemap: { changefreq: 'monthly', priority: '0.8' } },
            { text: 'Crypto Inventory (CBOM)', to: '/articles/announcing-cbom', sitemap: { changefreq: 'monthly', priority: '0.6' } },
            { text: 'AI Inventory (AI-BOM)', to: '/articles/announcing-ai-bom', sitemap: { changefreq: 'monthly', priority: '0.6' } },
            { text: 'Agentic Security', to: '/features/keleustes', sitemap: { changefreq: 'monthly', priority: '0.8' } },
        ],
    },
    {
        title: 'Developers',
        links: [
            { text: 'Safer LLM Harness', href: 'https://belai.vulnes.is/', external: true },
            { text: 'API Reference', href: 'https://api-vdb.vulnes.is/v2/spec/ui', external: true },
            { text: 'MCP Server', to: '/features/mcp-server', sitemap: { changefreq: 'monthly', priority: '0.8' } },
            { text: 'LLM Registry', to: '/registry', sitemap: { changefreq: 'daily', priority: '0.7' } },
            { text: 'Threat Model & Tech Stack Graph', to: '/features/threat-model', sitemap: { changefreq: 'monthly', priority: '0.8' } },
            { text: 'Tool Integrations', to: '/integrations', sitemap: { changefreq: 'monthly', priority: '0.8' } },
            { text: 'GitHub Scanning', to: '/features/github-scanning', sitemap: { changefreq: 'monthly', priority: '0.8' } },
            { text: 'Keleustes Sandbox', to: '/features/keleustes-sandbox', sitemap: { changefreq: 'monthly', priority: '0.8' } },
        ],
        more: {
            title: 'Get help',
            links: [
                { text: 'Support Email', href: `mailto:support@vulnes.is?subject=${encodeURIComponent('Vulnesis support enquiry')}`, external: true },
                { text: 'Community Discord', href: 'https://discord.gg/AjRacqqNWX', external: true },
            ],
        },
    },
    {
        title: 'Resources',
        links: [
            { text: 'Our Mission', to: '/mission', sitemap: { changefreq: 'monthly', priority: '0.7' } },
            { text: 'Research Lab', to: '/articles', sitemap: { changefreq: 'weekly', priority: '0.8' } },
            { text: 'Blog Archive', to: '/articles/archive', sitemap: { changefreq: 'weekly', priority: '0.6' } },
            { text: 'Vulnesis KEV', to: '/articles/vulnesis-kev', sitemap: { changefreq: 'weekly', priority: '0.7' } },
            { text: 'Malware Intel', to: '/articles/malware-intelligence', sitemap: { changefreq: 'weekly', priority: '0.7' } },
            { text: 'Exploit Intel', to: '/articles/exploit-intelligence-signals', sitemap: { changefreq: 'weekly', priority: '0.7' } },
            { text: 'What is GCVE?', to: '/resources/gcve', sitemap: { changefreq: 'monthly', priority: '0.7' } },
            { text: 'CRIT Validator', href: 'https://crit.vulnes.is/validator/', external: true },
            { text: 'Developers\' Triage Guide', href: 'https://0x73746f66.github.io/vuln-coordinator/', external: true },
            { text: 'Pricing', to: '/pricing', sitemap: { changefreq: 'monthly', priority: '0.8' } },
        ],
    },
    {
        title: 'Open Source',
        links: [
            { text: 'All open source projects', to: '/open-source', sitemap: { changefreq: 'monthly', priority: '0.8' } },
            { text: 'Transparency Exchange API', to: '/features/transparency-exchange', sitemap: { changefreq: 'monthly', priority: '0.8' } },
            { text: 'Code Scanner CLI', href: 'https://github.com/Vulnesis/cli', external: true },
            { text: 'Belai', href: 'https://github.com/Vulnesis/belai', external: true },
            { text: 'AI Coding Skills', href: 'https://github.com/Vulnesis/strix-ai-coding-assistant', external: true },
            { text: 'Breach Notes', href: 'https://github.com/Vulnesis/breach-notes', external: true },
            { text: 'IETF CRIT Spec', href: 'https://github.com/Vulnesis/ietf-crit-spec', external: true },
            { text: 'Python SDK SSVC', href: 'https://github.com/Vulnesis/python-ssvc', external: true },
            { text: 'TypeScript SDK SSVC', href: 'https://github.com/Vulnesis/typescript-ssvc', external: true },
            { text: 'Advisory Database', href: 'https://github.com/Vulnesis/advisory-database', external: true },
            { text: 'Keleustes', href: 'https://github.com/Vulnesis/keleustes', external: true },
        ],
    },
]

export const footerBottomLinks: SiteLink[] = [
    { text: 'Data Sources', href: 'https://docs.vulnes.is/vdb-api/sources/overview/', external: true },
    { text: 'Terms of Service', to: '/terms', sitemap: { changefreq: 'yearly', priority: '0.5' } },
    { text: 'Security', to: '/security', sitemap: { changefreq: 'yearly', priority: '0.5' } },
    { text: 'VDP', to: '/vdp', sitemap: { changefreq: 'yearly', priority: '0.5' } },
    { text: 'Privacy Policy', to: '/privacy', sitemap: { changefreq: 'yearly', priority: '0.5' } },
    { text: 'Status', href: 'https://status.vulnes.is/', external: true },
    { text: 'Media & Branding', to: '/branding', sitemap: { changefreq: 'yearly', priority: '0.4' } },
    { text: 'security.txt', href: '/.well-known/security.txt', sitemap: { changefreq: 'yearly', priority: '0.4' } },
    { text: 'llms.txt', href: '/llms.txt', sitemap: { changefreq: 'yearly', priority: '0.4' } },
]

/**
 * Sitemapped pages that are deliberately not footer links.
 *
 * Home and the demo form are reachable from the footer logo and CTA button;
 * the console pages live behind the app nav; the package-firewall comparison
 * cluster hangs off /features/package-firewall; /compare/sbom-cbom-aibom is a
 * search-entry page with no on-site link at all, by design; /compare/sca hangs
 * off /features/sca.
 */
export const unlinkedSitemapEntries: SitemapEntry[] = [
    { loc: '/', changefreq: 'weekly', priority: '1.0' },
    { loc: '/request-a-demo', changefreq: 'monthly', priority: '0.9' },
    { loc: '/features/community', changefreq: 'monthly', priority: '0.8' },
    { loc: '/resolve/lookup', changefreq: 'weekly', priority: '0.8' },
    { loc: '/about', changefreq: 'monthly', priority: '0.5' },
    { loc: '/rules-registry', changefreq: 'weekly', priority: '0.8' },
    { loc: '/vulnerability-history', changefreq: 'weekly', priority: '0.7' },
    { loc: '/resolve/register', changefreq: 'monthly', priority: '0.8' },
    { loc: '/resolve/integrations', changefreq: 'monthly', priority: '0.7' },
    { loc: '/resolve/package-firewall', changefreq: 'monthly', priority: '0.7' },
    { loc: '/resolve/ai-firewall', changefreq: 'monthly', priority: '0.7' },
    { loc: '/resolve/access-broker', changefreq: 'monthly', priority: '0.7' },
    { loc: '/features/sast', changefreq: 'monthly', priority: '0.8' },
    { loc: '/features/sca', changefreq: 'monthly', priority: '0.8' },
    { loc: '/features/manifest-curator', changefreq: 'monthly', priority: '0.8' },
    { loc: '/features/ai', changefreq: 'monthly', priority: '0.8' },
    { loc: '/features/guardian', changefreq: 'monthly', priority: '0.8' },
    { loc: '/features/license-compliance', changefreq: 'monthly', priority: '0.8' },
    { loc: '/features/iac-scanning', changefreq: 'monthly', priority: '0.8' },
    { loc: '/features/ai-bom', changefreq: 'monthly', priority: '0.8' },
    { loc: '/features/cbom', changefreq: 'monthly', priority: '0.8' },
    { loc: '/features/assets', changefreq: 'monthly', priority: '0.6' },
    { loc: '/features/attack-surface', changefreq: 'monthly', priority: '0.7' },
    { loc: '/features/policies', changefreq: 'monthly', priority: '0.6' },
    { loc: '/compare/package-firewall-alternatives', changefreq: 'monthly', priority: '0.7' },
    { loc: '/compare/package-firewall-vs-aikido-safechain', changefreq: 'monthly', priority: '0.7' },
    { loc: '/compare/package-firewall-vs-socket', changefreq: 'monthly', priority: '0.7' },
    { loc: '/compare/package-firewall-vs-jfrog', changefreq: 'monthly', priority: '0.7' },
    { loc: '/compare/package-firewall-vs-devguard', changefreq: 'monthly', priority: '0.7' },
    { loc: '/compare/sca', changefreq: 'monthly', priority: '0.8' },
    { loc: '/compare/sbom-cbom-aibom', changefreq: 'monthly', priority: '0.7' },
]

/** Every link in the footer columns, second groups included, in reading order. */
export function footerColumnLinks(): SiteLink[] {
    return footerColumns.flatMap(c => [...c.links, ...(c.more?.links ?? [])])
}

/** Every link the footer renders: the docs entry, the columns and the bottom bar. */
export function allFooterLinks(): SiteLink[] {
    return [footerDocsLink, ...footerColumnLinks(), ...footerBottomLinks]
}

/** Every footer link that points at an internal route. */
export function footerRoutes(): string[] {
    const routes: string[] = []
    for (const link of allFooterLinks()) {
        if (link.to) routes.push(link.to)
    }

    return routes
}

/**
 * The static half of /sitemap.xml: footer-linked routes that carry sitemap
 * metadata, plus the deliberately unlinked pages. Deduplicated by path, first
 * entry wins.
 */
export function staticSitemapEntries(): SitemapEntry[] {
    const seen = new Set<string>()
    const entries: SitemapEntry[] = []

    for (const link of allFooterLinks()) {
        if (!link.to || !link.sitemap || seen.has(link.to)) continue
        seen.add(link.to)
        entries.push({ loc: link.to, ...link.sitemap })
    }

    for (const entry of unlinkedSitemapEntries) {
        if (seen.has(entry.loc)) continue
        seen.add(entry.loc)
        entries.push(entry)
    }

    return entries
}
