/**
 * Resolve Platform navigation, shared by every surface that renders it:
 *
 *   - src/layouts/components/AppSidebar.vue   the desktop rail on /resolve/*
 *   - src/components/NavigationHeader.vue     the account links of the full-screen menu
 *                                             (its products are in mobile-products.ts)
 *   - src/ssr/pages.ts (appSidebarHtml)       the crawler-visible copy
 *
 * It used to live inline in AppSidebar.vue, which meant the mobile menu and the
 * SSR sidebar each carried their own hand-curated subset and silently drifted
 * every time a page was added. Add a page here and all three pick it up.
 */

export interface ConsoleNavItem {
    label: string
    to: string
    icon: string
    live?: boolean

    match?: (path: string) => boolean

    /**
     * A tab of the page, kept in `?tab=`: the entry links to that tab and lights
     * only on it. `defaultTab` marks the tab the page opens without one.
     */
    tab?: string
    defaultTab?: boolean
}

export interface ConsoleNavGroup {
    key: string
    heading: string
    items: ConsoleNavItem[]
    adminOnly?: boolean
}

/** The Delivery pages. They belong to the cockpit's Delivery section, so the Cockpit entry stays lit on them. */
const FACTORY_DELIVERY_PATHS: readonly string[] = [
    '/resolve/factory-delivery-decisions',
    '/resolve/factory-people',
    '/resolve/factory-contributors',
    '/resolve/factory-contributor',
    '/resolve/factory-outcome',
]

export const consoleNavGroups: ConsoleNavGroup[] = [
    {
        key: 'overview',
        heading: 'Overview',
        items: [
            {
                label: 'Dashboard',
                to: '/resolve/dashboard',
                icon: 'mdi-view-dashboard-outline',
                match: p => p.startsWith('/resolve/dashboard'),
            },
            {
                label: 'Tech Stack Graph',
                to: '/resolve/graph',
                icon: 'mdi-graph-outline',
                match: p => p.startsWith('/resolve/graph'),
            },
            {
                label: 'Contributors',
                to: '/resolve/contributors',
                icon: 'mdi-account-multiple-outline',
                match: p => p.startsWith('/resolve/contributor'),
            },
            {
                label: 'Threat Model',
                to: '/resolve/threat-model',
                icon: 'mdi-sitemap-outline',
                match: p => p.startsWith('/resolve/threat-model'),
            },
            {
                label: 'Scanner results',
                to: '/resolve/scanner-results',
                icon: 'mdi-shield-search',
                match: p => p === '/resolve/scanner-results' || p.startsWith('/resolve/scanner-results/'),
            },
            {
                label: 'Lookup',
                to: '/resolve/lookup',
                icon: 'mdi-magnify-scan',
                match: p => p === '/resolve/lookup' || p === '/vdb' || p.startsWith('/vdb/') || p.startsWith('/vuln/'),
            },
            {
                label: 'Exploit Database',
                to: '/resolve/exploit-database',
                icon: 'mdi-database-search-outline',
                match: p => p === '/resolve/exploit-database' || p.startsWith('/resolve/exploit-database/'),
            },
        ],
    },
    {
        key: 'inventory',
        heading: 'Inventory',
        items: [
            {
                label: 'Repositories',
                to: '/resolve/repositories',
                icon: 'mdi-source-repository-multiple',

                // Also highlight on the repository detail page.
                match: p => p === '/resolve/repositories' || p.startsWith('/resolve/repositories/') || p.startsWith('/resolve/repository'),
            },
            {
                label: 'Packages',
                to: '/resolve/packages',
                icon: 'mdi-package-variant-closed',

                // Also highlight on the dependency detail page, it's part of Packages.
                match: p => p === '/resolve/packages' || p.startsWith('/resolve/packages/') || p.startsWith('/resolve/dependency'),
            },
            { label: 'Safe Harbour', to: '/resolve/safe-harbour', icon: 'mdi-anchor', match: p => p.startsWith('/resolve/safe-harbour') },
            {
                label: 'TEA Explorer',
                to: '/resolve/tea',
                icon: 'mdi-swap-horizontal-bold',

                // The explorer recurses through the whole TEA object graph, so
                // every /resolve/tea/* detail page keeps this entry lit.
                match: p => p === '/resolve/tea' || p.startsWith('/resolve/tea/'),
            },
            { label: 'SBOM Monitoring', to: '/resolve/uploads', icon: 'mdi-cloud-upload-outline' },
            { label: 'AI Inventory', to: '/resolve/ai-inventory', icon: 'mdi-robot-outline' },
            { label: 'Crypto Inventory', to: '/resolve/crypto-inventory', icon: 'mdi-shield-key-outline', match: p => p.startsWith('/resolve/crypto-inventory') },
        ],
    },
    {
        key: 'findings',
        heading: 'Findings',
        items: [
            {
                label: 'Awaiting Review',
                to: '/resolve/awaiting-review',
                icon: 'mdi-clipboard-clock-outline',
                match: p => p === '/resolve/awaiting-review' || p.startsWith('/resolve/awaiting-review/'),
            },
            {
                label: 'What to fix first',
                to: '/resolve/findings',
                icon: 'mdi-sort-numeric-ascending',
                match: p => p === '/resolve/findings' || p.startsWith('/resolve/findings/'),
            },
            {
                label: 'Supply chain',
                to: '/resolve/sca',
                icon: 'mdi-transit-connection-variant',
                match: p => p === '/resolve/sca' || p.startsWith('/resolve/sca/'),
            },
            {
                label: 'Static Analysis',
                to: '/resolve/sast',
                icon: 'mdi-code-braces',
                match: p => p === '/resolve/sast' || p.startsWith('/resolve/sast/'),
            },
            {
                label: 'Secrets Scanner',
                to: '/resolve/secrets',
                icon: 'mdi-key-variant',
                match: p => p === '/resolve/secrets' || p.startsWith('/resolve/secrets/'),
            },
            {
                label: 'Containers',
                to: '/resolve/containers',
                icon: 'mdi-cube-outline',
                match: p => p.startsWith('/resolve/containers'),
            },
            {
                label: 'Infrastructure',
                to: '/resolve/iac',
                icon: 'mdi-cloud-cog',
                match: p => p === '/resolve/iac' || p.startsWith('/resolve/iac/'),
            },
            {
                // Deliberately separate from Infrastructure. That page is about
                // the code that declares resources; this one is about resources
                // that exist and are affected by a vulnerability right now.
                label: 'Cloud',
                to: '/resolve/cloud',
                icon: 'mdi-cloud-search-outline',
                match: p => p === '/resolve/cloud' || p.startsWith('/resolve/cloud/'),
            },
            {
                // What cloudscan found running, by the resource family that
                // runs it. The sensor page is Sensors under Threat intel, at
                // /resolve/sensor; this one is a findings page.
                label: 'Runtime',
                to: '/resolve/runtime',
                icon: 'mdi-server-network',
                match: p => p === '/resolve/runtime',
            },
            {
                label: 'Licenses',
                to: '/resolve/licenses',
                icon: 'mdi-license',
                match: p => p === '/resolve/licenses' || p.startsWith('/resolve/licenses/'),
            },
            {
                label: 'Malware',
                to: '/resolve/malware',
                icon: 'mdi-skull-outline',

                // Prefix-matching /resolve/malware would also light this up on
                // /resolve/malware-verdicts, which lives under Configuration.
                match: p => p === '/resolve/malware'
                    || p.startsWith('/resolve/malware-threat')
                    || p.startsWith('/resolve/threat-actor'),
            },
            {
                // Workflow, action and settings misconfigurations the GitHub App reads.
                label: 'GitHub posture',
                to: '/resolve/github-posture',
                icon: 'mdi-github',
            },
            {
                // GitHub App events that may need a person.
                label: 'Risky GitHub events',
                to: '/resolve/github-risk',
                icon: 'mdi-alert-decagram-outline',
            },
        ],
    },
    {
        key: 'reports',
        heading: 'Reports',
        items: [
            {
                label: 'Compliance Targets',
                to: '/resolve/compliance-targets',
                icon: 'mdi-target',
            },
            {
                label: 'EU AI Act',
                to: '/resolve/eu-ai-act',
                icon: 'mdi-gavel',
                match: p => p.startsWith('/resolve/eu-ai-act'),
            },
            {
                label: 'NIST AI RMF',
                to: '/resolve/nist-ai-rmf',
                icon: 'mdi-shield-check-outline',
                match: p => p.startsWith('/resolve/nist-ai-rmf'),
            },
            {
                label: 'ISO 42001',
                to: '/resolve/iso-42001',
                icon: 'mdi-certificate-outline',
                match: p => p.startsWith('/resolve/iso-42001'),
            },
            {
                label: 'OWASP Top 10',
                to: '/resolve/owasp-top-10',
                icon: 'mdi-bug-check-outline',
                match: p => p.startsWith('/resolve/owasp-top-10'),
            },
            {
                label: 'PCI DSS',
                to: '/resolve/pci-dss',
                icon: 'mdi-credit-card-lock-outline',
                match: p => p.startsWith('/resolve/pci-dss'),
            },
            {
                label: 'Scan Coverage',
                to: '/resolve/coverage',
                icon: 'mdi-radar',
                match: p => p.startsWith('/resolve/coverage'),
            },
            {
                label: 'Exposure',
                to: '/resolve/exposure',
                icon: 'mdi-chart-timeline-variant',
                match: p => p.startsWith('/resolve/exposure'),
            },
            {
                label: 'EU CRA',
                to: '/resolve/eu-cra',
                icon: 'mdi-shield-star-outline',
                match: p => p.startsWith('/resolve/eu-cra'),
            },
            {
                label: 'ISO 27001',
                to: '/resolve/iso-27001',
                icon: 'mdi-certificate-outline',
                match: p => p.startsWith('/resolve/iso-27001'),
            },
            {
                label: 'OWASP DSOMM',
                to: '/resolve/owasp-dsomm',
                icon: 'mdi-stairs-up',
                match: p => p.startsWith('/resolve/owasp-dsomm'),
            },
        ],
    },
    {
        key: 'intel',
        heading: 'Threat Intel',
        items: [
            {
                // The catalogue and trends (Community). The organisation's own
                // exposure is KEV Exposure; one page component, split by route
                // (src/shared/intel-pages.ts).
                label: 'KEV Watch',
                to: '/resolve/kev',
                icon: 'mdi-alert-decagram-outline',
                live: true,
                match: p => p === '/resolve/kev' || p.startsWith('/resolve/kev-detail'),
            },
            {
                label: 'KEV Exposure',
                to: '/resolve/kev-exposure',
                icon: 'mdi-alert-decagram',
            },
            {
                label: 'Bug Bounty researchers',
                to: '/resolve/bug-bounty',
                icon: 'mdi-currency-usd',
                live: true,
            },
            { label: 'Bug Bounty platforms', to: '/resolve/bug-bounty-platforms', icon: 'mdi-chart-line' },
            { label: 'Bug Bounty weakness map', to: '/resolve/bug-bounty-weaknesses', icon: 'mdi-grid' },
            { label: 'Bug Bounty correlations', to: '/resolve/bug-bounty-correlations', icon: 'mdi-link-variant' },
            // Guardian's intelligence pages; IoC Catalog and Intel Feeds share their parts with
            // Countermeasures and Virtual Patching (.repo/guardian-intel.md).
            { label: 'IoC Catalog', to: '/resolve/ioc-catalog', icon: 'mdi-shield-search' },
            { label: 'STIX catalogue', to: '/resolve/stix-catalog', icon: 'mdi-file-tree-outline' },
            { label: 'Intel Feeds', to: '/resolve/intel-feeds', icon: 'mdi-rss' },
            {
                label: 'Virtual Patching',
                to: '/resolve/virtual-patching',
                icon: 'mdi-shield-sync-outline',
                match: p => p.startsWith('/resolve/virtual-patching'),
            },
            {
                label: 'Countermeasures',
                to: '/resolve/countermeasures',
                icon: 'mdi-radar',
                match: p => p.startsWith('/resolve/countermeasures'),
            },
            {
                label: 'Guardian',
                to: '/resolve/guardian',
                icon: 'mdi-shield-search',

                // Search, Alert rules, Triggers, Scheduled sends, Workflows and
                // Sources are one product under one entry; the pages move
                // between each other with their own strip.
                match: p => p === '/resolve/guardian' || p.startsWith('/resolve/guardian/'),
            },
            {
                label: 'Sensors',
                to: '/resolve/sensor',
                icon: 'mdi-server-security',
                match: p => p === '/resolve/sensor',
            },
            {
                label: 'EOL Software',
                to: '/resolve/eol-software',

                // Also highlight on the EOL detail page (/resolve/eol).
                match: p => p.startsWith('/resolve/eol'),
                icon: 'mdi-clock-alert-outline',
            },
            {
                label: 'Attack Surface',
                to: '/resolve/attack-surface',
                match: p => p.startsWith('/resolve/attack-surface'),
                icon: 'mdi-spider-web',
            },
            {
                label: 'Campaigns',
                to: '/resolve/campaigns',
                icon: 'mdi-bullseye-arrow',

                // Stays lit on the creator and on every campaign detail page.
                match: p => p === '/resolve/campaigns' || p.startsWith('/resolve/campaigns/'),
            },
        ],
    },
    {
        // The Software Factory: Belai coding-agent sessions synced by the hosts
        // (see vdb-site handler/belai_store.go), the board they file work into
        // and the workflows that drive them, one page per concern. The cockpit
        // is what needs you across every host; the event stream is the live
        // feed every other page links into with its own filter. The retired
        // Belai pages (overview, kanban, agents, crew, sessions, session,
        // project settings) redirect onto these pages (src/shared/factory-links.ts).
        // Hosts and the Library stay under Configuration.
        key: 'factory',
        heading: 'Software Factory',
        items: [
            {
                label: 'Cockpit',
                to: '/resolve/factory',
                icon: 'mdi-view-dashboard-variant-outline',

                // Stays lit on the Delivery pages the cockpit's Delivery section links to.
                match: p => p === '/resolve/factory' || FACTORY_DELIVERY_PATHS.includes(p),
            },
            {
                label: 'Event stream',
                to: '/resolve/factory-events',
                icon: 'mdi-pulse',
                live: true,
            },
            {
                label: 'Board',
                to: '/resolve/factory-board',
                icon: 'mdi-view-column-outline',

                // Stays lit on the conflict editor, which a board card and a pull request open.
                match: p => p === '/resolve/factory-board' || p === '/resolve/factory-conflicts',
            },
            {
                // Everything that waits on a person. The cockpit's Needs you panel is its top.
                label: 'Checkpoints',
                to: '/resolve/factory-checkpoints',
                icon: 'mdi-account-check-outline',
            },
            {
                label: 'Workforce',
                to: '/resolve/factory-workforce',
                icon: 'mdi-account-cog-outline',

                // Stays lit on the agent builder.
                match: p => p === '/resolve/factory-workforce' || p === '/resolve/factory-agent',
            },
            {
                label: 'Workflows',
                to: '/resolve/factory-workflows',
                icon: 'mdi-timeline-text-outline',
            },
            {
                label: 'Templates',
                to: '/resolve/factory-templates',
                icon: 'mdi-file-document-multiple-outline',
            },
            {
                label: 'Runs and sessions',
                to: '/resolve/factory-runs',
                icon: 'mdi-history',

                // Stays lit on a run and on a session detail page.
                match: p => p === '/resolve/factory-runs' || p === '/resolve/factory-run' || p === '/resolve/factory-session',
            },
            {
                label: 'Repositories',
                to: '/resolve/factory-repos',
                icon: 'mdi-source-fork',
            },
            {
                label: 'Budgets and usage',
                to: '/resolve/factory-budgets',
                icon: 'mdi-chart-box-outline',
            },
            {
                label: 'Trust and provenance',
                to: '/resolve/factory-trust',
                icon: 'mdi-fingerprint',
            },
            {
                label: 'Audit ledger',
                to: '/resolve/factory-audit',
                icon: 'mdi-book-lock-outline',
            },
            {
                label: 'Settings',
                to: '/resolve/factory-settings',
                icon: 'mdi-cog-outline',
            },
            {
                label: 'Agent memory',
                to: '/resolve/factory-memory',
                icon: 'mdi-brain',
            },
        ],
    },
    {
        key: 'config',
        heading: 'Configuration',
        items: [
            {
                label: 'Package Firewall',
                to: '/resolve/package-firewall',
                icon: 'mdi-shield-lock-outline',
            },
            {
                label: 'Malware Curation',
                to: '/resolve/malware-verdicts',
                icon: 'mdi-shield-bug-outline',
            },
            {
                label: 'AI Firewall',
                to: '/resolve/ai-firewall',
                icon: 'mdi-robot-outline',
            },
            {
                label: 'Access Broker',
                to: '/resolve/access-broker',
                icon: 'mdi-account-key-outline',
            },
            {
                // Profiles, devices and enroll commands for the runtime
                // sensor; the sensors themselves are Sensors under Threat intel.
                label: 'Sensor Provisioning',
                to: '/resolve/sensor-provisioning',
                icon: 'mdi-card-account-details-outline',
            },
            {
                label: 'API Specs',
                to: '/resolve/api-specs',
                match: p => p.startsWith('/resolve/api-specs'),
                icon: 'mdi-api',
            },
            {
                label: 'Secrets Vault',
                to: '/resolve/vault',
                icon: 'mdi-safe-square-outline',
            },
            {
                label: 'Quality Gate',
                to: '/resolve/quality-gate',
                icon: 'mdi-gate-alert',
            },
            {
                label: 'Release Jails',
                to: '/resolve/jail',
                icon: 'mdi-gate-arrow-right',
            },
            {
                label: 'Integrations',
                to: '/resolve/integrations',
                icon: 'mdi-webhook',
            },
            {
                label: 'Messaging',
                to: '/resolve/messaging',
                icon: 'mdi-message-badge-outline',
                // The route and template editors open from this page.
                match: p => p === '/resolve/messaging' || p === '/resolve/messaging-route' || p === '/resolve/messaging-template',
            },
            {
                label: 'Suppression Policies',
                to: '/resolve/suppression-policies',
                icon: 'mdi-cancel',
            },
            {
                label: 'Risk Prioritization',
                to: '/resolve/risk-strategy',
                icon: 'mdi-sort-numeric-ascending',
            },
            {
                label: 'SSVC Decisions',
                to: '/resolve/ssvc',
                icon: 'mdi-sitemap-outline',
            },
            {
                label: 'Private Registries',
                to: '/resolve/registries',
                icon: 'mdi-package-variant-closed',
            },
            {
                label: 'Remediation Policy',
                to: '/resolve/triage-policy',
                icon: 'mdi-calendar-clock-outline',
            },
            {
                // The Keleustes sandboxes and your other hosts (components/belai/
                // BelaiSandboxes.vue; vdb-site handler/pix_sandbox_prefs.go and
                // the sandbox Worker in website/sandbox-worker), and launch
                // configurations (components/belai/BelaiLaunchConfigs.vue).
                label: 'Keleustes Sandboxes',
                to: '/resolve/belai-hosts',
                icon: 'mdi-cube-outline',
            },
            {
                // The versions every host backs up, by kind, and the changes a
                // host holds that need a decision: skills, prompts, commands,
                // processes, repositories, MCP servers, providers, budgets,
                // rewrites, agents, crews and documents (pages/resolve/
                // belai-library.vue; vdb-site handler/belai_items.go).
                label: 'Library',
                to: '/resolve/belai-library',
                icon: 'mdi-bookshelf',
            },
        ],
    },
    {
        key: 'account',
        heading: 'Account',
        items: [
            { label: 'Profile', to: '/resolve/account', icon: 'mdi-key-variant' },
            { label: 'Members', to: '/resolve/members', icon: 'mdi-account-group' },
            { label: 'Logs', to: '/resolve/logs', icon: 'mdi-format-list-bulleted' },
            { label: 'Billing & quota', to: '/resolve/billing', icon: 'mdi-credit-card-outline' },
        ],
    },
    {
        // Vulnesis staff only. Hiding it is a courtesy, not the control: every
        // route behind it answers 404 to anyone outside the vulnesis-admins
        // Authentik group, checked server-side on each request.
        key: 'admin',
        heading: 'Admin',
        adminOnly: true,
        items: [
            { label: 'Organisations', to: '/resolve/admin-org', icon: 'mdi-domain' },
            { label: 'CRIT Records', to: '/resolve/admin-review-crit', icon: 'mdi-vector-polyline' },
            { label: 'CWE Classifications', to: '/resolve/admin-review-cwe', icon: 'mdi-format-list-checks' },
            { label: 'CVSS Metrics', to: '/resolve/admin-review-cvss', icon: 'mdi-calculator-variant-outline' },
            { label: 'Exploits', to: '/resolve/admin-review-exploits', icon: 'mdi-bug-outline' },
            { label: 'CPE Names', to: '/resolve/admin-review-cpe', icon: 'mdi-tag-multiple-outline' },
            { label: 'Malware IOCs', to: '/resolve/admin-review-malware-iocs', icon: 'mdi-crosshairs-gps' },
            { label: 'Malware Actors', to: '/resolve/admin-review-malware-actors', icon: 'mdi-account-alert-outline' },
            { label: 'Malware Lists', to: '/resolve/admin-review-malware-lists', icon: 'mdi-format-list-bulleted-type' },
            { label: 'IDS/IPS Rules', to: '/resolve/admin-review-detection-rules', icon: 'mdi-shield-bug-outline' },
            { label: 'Unlinked Exploits', to: '/resolve/admin-review-exploit-links', icon: 'mdi-link-variant-off' },
            { label: 'GCVE Publishing', to: '/resolve/admin-review-gcve', icon: 'mdi-publish' },
            { label: 'GCVE Rules', to: '/resolve/admin-gcve-rules', icon: 'mdi-auto-fix' },
            { label: 'AI', to: '/resolve/admin-ai', icon: 'mdi-creation-outline' },
            { label: 'OSM Manager', to: '/resolve/osm-manager', icon: 'mdi-bug-check-outline' },
            { label: 'Guardian', to: '/resolve/admin-guardian', icon: 'mdi-shield-search' },
        ],
    },
]

/** True when `item` is the entry that owns `path`. */
/**
 * True when `item` owns `path`. Pass `tab` (the page's `?tab=`, or null for
 * none) to tell a tab entry from its siblings on the same page; without it a
 * tab entry owns its page like any other entry.
 */
export function isConsoleNavItemActive(item: ConsoleNavItem, path: string, tab?: string | null): boolean {
    const onPage = item.match ? item.match(path) : path === item.to

    if (!onPage || !item.tab || tab === undefined) return onPage

    return tab ? tab === item.tab : !!item.defaultTab
}

/** Where an entry links: its page, with its tab in the query. */
export const navTo = (item: ConsoleNavItem): string | { path: string; query: { tab: string } } =>
    item.tab ? { path: item.to, query: { tab: item.tab } } : item.to

/** A key unique to an entry, so two tabs of one page are two entries. */
export const navKey = (item: ConsoleNavItem): string => (item.tab ? `${item.to}?tab=${item.tab}` : item.to)

/** True when any entry in `group` owns `path`. */
export function isConsoleNavGroupActive(group: ConsoleNavGroup, path: string): boolean {
    return group.items.some(item => isConsoleNavItemActive(item, path))
}

/** The groups visible to the current viewer; the Admin group is staff-only. */
export function visibleConsoleNavGroups(isAdmin: boolean): ConsoleNavGroup[] {
    return consoleNavGroups.filter(g => !g.adminOnly || isAdmin)
}

/**
 * The group that owns `path`, or undefined. The phone page strip lists this
 * group's entries so its sibling pages are one tap apart without the drawer.
 * No admin check: reaching an admin page already proves the viewer is staff.
 */
export function activeConsoleNavGroup(path: string): ConsoleNavGroup | undefined {
    return consoleNavGroups.find(g => isConsoleNavGroupActive(g, path))
}

// ── Per-product menus (.repo/product-navigation.md) ─────────────────────
//
// The sidebar shows one product's menu at a time, chosen with the product
// switcher. `consoleNavGroups` above stays the catalogue of every Resolve
// Platform page (the crawler sidebar and the route tests read it); the menus
// below are built from the same entries, so a page keeps one label, icon and
// match rule wherever it is linked. console-nav.test.ts fails when a catalogue
// page has no place in a product menu, a product's settings or the account menu.

export type ProductKey = 'community' | 'resolve' | 'factory' | 'guardian' | 'admin'

/** The products the switcher lists, in its order. Admin is opened from the account menu instead. */
export const SWITCHER_PRODUCTS: readonly ProductKey[] = ['community', 'resolve', 'factory', 'guardian']

export interface ProductNavGroup {
    key: string

    /** Omitted for a flat group, whose entries sit directly under Home. */
    heading?: string
    icon?: string
    items: ConsoleNavItem[]
}

const catalogueItems: ConsoleNavItem[] = consoleNavGroups.flatMap(g => g.items)

/** The catalogue entry for `to`. Throws at load, so a renamed page fails every test that imports the nav. */
const page = (to: string): ConsoleNavItem => {
    const item = catalogueItems.find(i => i.to === to)

    if (!item) throw new Error(`console-nav: no catalogue entry for ${to}`)

    return item
}

const pages = (...paths: string[]): ConsoleNavItem[] => paths.map(page)

/** The Guardian views (src/shared/guardian.ts GUARDIAN_VIEWS). Sources is a Guardian setting. */
const GUARDIAN_MENU: ConsoleNavItem[] = [
    { label: 'Search', to: '/resolve/guardian', icon: 'mdi-magnify', match: p => p === '/resolve/guardian' },
    { label: 'Alert rules', to: '/resolve/guardian/rules', icon: 'mdi-bell-ring-outline' },
    { label: 'Triggers', to: '/resolve/guardian/triggers', icon: 'mdi-lightning-bolt-outline' },
    { label: 'Scheduled sends', to: '/resolve/guardian/sends', icon: 'mdi-email-fast-outline' },
    { label: 'Workflows', to: '/resolve/guardian/workflows', icon: 'mdi-robot-outline' },
]

export const productNav: Record<ProductKey, ProductNavGroup[]> = {
    community: [
        {
            key: 'free',
            items: pages('/resolve/lookup', '/resolve/exploit-database', '/resolve/kev'),
        },
        {
            // The group heading carries "Bug Bounty", so the entries are named for what each page holds.
            key: 'bounty',
            heading: 'Bug Bounty',
            icon: 'mdi-currency-usd',
            items: [
                // No LIVE pip in the menu: with it the full name does not fit. The page keeps it.
                { ...page('/resolve/bug-bounty'), label: 'Researchers and teams', live: false },
                { ...page('/resolve/bug-bounty-platforms'), label: 'Platforms and trends' },
                { ...page('/resolve/bug-bounty-weaknesses'), label: 'Weakness map' },
            ],
        },
        {
            key: 'catalogues',
            heading: 'Catalogues',
            icon: 'mdi-bookshelf',
            items: [
                page('/resolve/tea'),
                // The registry inside the product; /registry stays the public page for visitors and crawlers.
                { label: 'AI Registry', to: '/resolve/registry', icon: 'mdi-storefront-outline', match: p => p === '/resolve/registry' || p === '/registry' || p.startsWith('/registry/') },
            ],
        },
    ],
    resolve: [
        {
            key: 'findings',
            heading: 'Findings',
            icon: 'mdi-bug-outline',
            items: pages(
                '/resolve/findings', '/resolve/awaiting-review', '/resolve/sca', '/resolve/sast', '/resolve/secrets',
                '/resolve/containers', '/resolve/iac', '/resolve/cloud', '/resolve/runtime', '/resolve/licenses',
                '/resolve/malware', '/resolve/github-posture', '/resolve/github-risk', '/resolve/scanner-results',
            ),
        },
        {
            key: 'inventory',
            heading: 'Inventory',
            icon: 'mdi-package-variant-closed',
            items: pages(
                '/resolve/repositories', '/resolve/packages', '/resolve/safe-harbour', '/resolve/uploads',
                '/resolve/ai-inventory', '/resolve/crypto-inventory', '/resolve/graph', '/resolve/contributors',
            ),
        },
        {
            key: 'intel',
            heading: 'Threat Intel',
            icon: 'mdi-radar',
            items: pages(
                '/resolve/kev-exposure', '/resolve/virtual-patching', '/resolve/countermeasures', '/resolve/sensor',
                '/resolve/eol-software', '/resolve/attack-surface', '/resolve/campaigns', '/resolve/threat-model',
                '/resolve/lookup', '/resolve/exploit-database',
            ),
        },
        {
            key: 'reports',
            heading: 'Reports',
            icon: 'mdi-chart-box-outline',
            items: pages(
                '/resolve/dashboard', '/resolve/compliance-targets', '/resolve/coverage', '/resolve/exposure',
                '/resolve/eu-ai-act', '/resolve/nist-ai-rmf', '/resolve/iso-42001', '/resolve/iso-27001',
                '/resolve/owasp-top-10', '/resolve/owasp-dsomm', '/resolve/pci-dss', '/resolve/eu-cra',
            ),
        },
    ],
    factory: [
        {
            key: 'run',
            items: [
                // The catalogue's Cockpit also lights on the Delivery pages; here they have their own group.
                { ...page('/resolve/factory'), match: p => p === '/resolve/factory' },
                page('/resolve/factory-checkpoints'),
                page('/resolve/factory-board'),
                page('/resolve/factory-events'),
            ],
        },
        {
            key: 'work',
            heading: 'Work',
            icon: 'mdi-play-circle-outline',
            items: pages('/resolve/factory-workflows', '/resolve/factory-templates', '/resolve/factory-runs', '/resolve/factory-repos', '/resolve/factory-workforce'),
        },
        {
            key: 'knowledge',
            heading: 'Knowledge',
            icon: 'mdi-bookshelf',
            items: pages('/resolve/belai-library', '/resolve/factory-memory'),
        },
        {
            key: 'delivery',
            heading: 'Delivery',
            icon: 'mdi-chart-timeline-variant',
            items: [
                { label: 'Decisions', to: '/resolve/factory-delivery-decisions', icon: 'mdi-scale-balance' },
                { label: 'People', to: '/resolve/factory-people', icon: 'mdi-account-multiple-outline' },
                {
                    label: 'Contributors',
                    to: '/resolve/factory-contributors',
                    icon: 'mdi-account-group-outline',
                    match: p => p === '/resolve/factory-contributors' || p === '/resolve/factory-contributor',
                },
                { label: 'Outcome', to: '/resolve/factory-outcome', icon: 'mdi-flag-checkered' },
            ],
        },
    ],
    guardian: [
        { key: 'guardian', items: GUARDIAN_MENU },
        {
            // The intelligence Guardian's rules and searches act on. Shared pages:
            // the same page is linked from Resolve where it belongs there too.
            key: 'guardian-intel',
            heading: 'Threat Intel',
            icon: 'mdi-radar',
            items: [
                ...pages('/resolve/ioc-catalog', '/resolve/stix-catalog', '/resolve/intel-feeds', '/resolve/exploit-database'),
                { ...page('/resolve/bug-bounty-correlations'), label: 'Bounty correlations' },
                page('/resolve/github-risk'),
            ],
        },
        {
            key: 'guardian-surface',
            heading: 'Attack surface',
            icon: 'mdi-spider-web',
            items: pages('/resolve/api-specs', '/resolve/attack-surface', '/resolve/github-posture'),
        },
    ],
    admin: [
        {
            key: 'platform',
            heading: 'Platform',
            icon: 'mdi-key-outline',
            items: pages(
                '/resolve/admin-org', '/resolve/admin-ai', '/resolve/admin-guardian', '/resolve/osm-manager',
            ),
        },
        {
            key: 'review',
            heading: 'Data review',
            icon: 'mdi-format-list-checks',
            items: pages(
                '/resolve/admin-review-crit', '/resolve/admin-review-cwe', '/resolve/admin-review-cvss', '/resolve/admin-review-exploits',
                '/resolve/admin-review-cpe', '/resolve/admin-review-malware-iocs', '/resolve/admin-review-malware-actors',
                '/resolve/admin-review-malware-lists', '/resolve/admin-review-detection-rules', '/resolve/admin-review-exploit-links',
                '/resolve/admin-review-gcve', '/resolve/admin-gcve-rules',
            ),
        },
    ],
}

export type SettingsProduct = 'resolve' | 'factory' | 'guardian'

/** The pages behind each product's Settings link: its configuration, listed on its settings page. Community and Admin have none. */
export const productSettings: Record<SettingsProduct, ConsoleNavItem[]> = {
    resolve: pages(
        '/resolve/quality-gate', '/resolve/triage-policy', '/resolve/risk-strategy', '/resolve/ssvc', '/resolve/suppression-policies',
        '/resolve/jail', '/resolve/package-firewall', '/resolve/malware-verdicts', '/resolve/ai-firewall', '/resolve/sensor-provisioning',
        '/resolve/api-specs', '/resolve/integrations', '/resolve/messaging', '/resolve/registries', '/resolve/vault',
        '/resolve/github-posture', '/resolve/github-risk',
    ),
    factory: [
        { ...page('/resolve/factory-settings'), label: 'Factory settings' },
        // One page, three entries: each opens its own tab (belai-hosts.vue TAB_KEYS).
        { ...page('/resolve/belai-hosts'), tab: 'sandboxes', defaultTab: true },
        { label: 'Machines', to: '/resolve/belai-hosts', icon: 'mdi-desktop-classic', tab: 'hosts' },
        { label: 'Launch configs', to: '/resolve/belai-hosts', icon: 'mdi-rocket-launch-outline', tab: 'launch' },
        ...pages('/resolve/factory-budgets', '/resolve/factory-trust', '/resolve/factory-audit', '/resolve/vault'),
    ],
    guardian: [
        { label: 'Guardian settings', to: '/resolve/guardian/settings', icon: 'mdi-cog-outline' },
        { label: 'Sources', to: '/resolve/guardian/sources', icon: 'mdi-database-import-outline' },
        page('/resolve/malware-verdicts'),
        page('/resolve/sensor-provisioning'),
    ],
}

/**
 * Products whose settings are a group in the sidebar, not one link at its foot.
 * Resolve keeps one link to its settings page so its menu stays short.
 */
export const SETTINGS_IN_SIDEBAR: readonly SettingsProduct[] = ['factory', 'guardian']

/** The groups the sidebar draws for `product`: its menu, then a Settings group where the product keeps one. */
export const sidebarGroups = (product: ProductKey): ProductNavGroup[] => {
    const menu = productNav[product]

    if (!isSettingsProduct(product) || !SETTINGS_IN_SIDEBAR.includes(product)) return menu

    return [...menu, { key: `${product}-settings`, heading: 'Settings', icon: 'mdi-cog-outline', items: productSettings[product] }]
}

/** The organisation pages in the header's account menu. Preferences, Admin and Sign out sit beside them. */
export const accountMenu: ConsoleNavItem[] = pages('/resolve/account', '/resolve/members', '/resolve/billing', '/resolve/logs')

const isSettingsProduct = (p: ProductKey): p is SettingsProduct => p === 'resolve' || p === 'factory' || p === 'guardian'

/** Every entry in a product's menu, then its settings. */
export const productItems = (product: ProductKey): ConsoleNavItem[] => [
    ...productNav[product].flatMap(g => g.items),
    ...(isSettingsProduct(product) ? productSettings[product] : []),
]

/** The group in `product`'s menu that owns `path`, or undefined. */
export const activeProductNavGroup = (product: ProductKey, path: string): ProductNavGroup | undefined =>
    productNav[product].find(g => g.items.some(i => isConsoleNavItemActive(i, path)))
