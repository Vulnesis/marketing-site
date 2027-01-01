// Single source of truth for the public /pricing page.
//
// The page leads with the Vulnesis plan-comparison table, then a persona
// selector that surfaces a tailored recommendation, then à-la-carte data products. Prices
// declared here are launch defaults; when the config API
// (`/api/site/v1/config`) returns live Stripe prices they are overlaid on top
// (see usePricing.ts), so Stripe stays the source of truth for anything wired
// to checkout.
//
// The self-serve SKUs are Vulnesis Pro and Vulnesis Business (base subscriptions that bundle Resolve), the Guardian Intel+,
// Package Firewall, Access Broker and Deeper malware analysis add-ons (bought from Billing, #addons), Keleustes Sandbox,
// Guardian and the one-off Research data dump. Everything else is Free or
// routed to a sales/EOI form.
//
// Mirrors the data-file pattern of `package-firewall-config.ts`.

import { ADDONS, ADDONS_ANCHOR, FIREWALL_FREE_NOTE, addonLabel, addonPriceWords } from './addons'
import { GUARDIAN_COMPARISON, GUARDIAN_FACTS, GUARDIAN_LEAD, GUARDIAN_PACKS, GUARDIAN_SMALLEST_PACK, packLine, packPriceWords } from './guardian-packs'
import { VDB_SOURCES } from './marketing-counts'
import { packageFirewallEcosystems } from './package-firewall-config'
import { DOCS } from './docs-links'

/**
 * An extra API key on Pro, in USD cents a month: the launch default. The config API's
 * `per_key_price_cents` for `pro` (read from Stripe) replaces it on the page, through
 * usePricing. Business includes ten keys and sells none.
 */
export const PRO_EXTRA_KEY_CENTS = 1500

/** "$15". */
export const perKeyPriceWords = (cents: number): string => `$${Math.round(cents / 100).toLocaleString('en-US')}`

/** The line under the Pro price: "1 API key, + $15 / key / month". */
export const proKeysDetail = (cents: number = PRO_EXTRA_KEY_CENTS): string => `1 API key, + ${perKeyPriceWords(cents)} / key / month`

/** The Pro cell of the API keys row: "1 (+$15/key)". */
export const proKeysCell = (cents: number = PRO_EXTRA_KEY_CENTS): string => `1 (+${perKeyPriceWords(cents)}/key)`

/** Registries the Package Firewall proxies besides the pkg.go.dev API, from package-firewall-config.ts. */
const FIREWALL_REGISTRY_COUNT = packageFirewallEcosystems.filter(e => e.id !== 'go-dev').length

/** Where the self-hosted data platform is documented. */
export const SELF_HOSTED_DOCS_URL = DOCS.onprem

/** What Enterprise includes, written the same on the page, in the questions and in the crawler copy. */
export const ENTERPRISE_ADDONS_RULE = 'Enterprise includes Package Firewall, Guardian Intel+, Access Broker and the Self-hosted licence, and Deeper malware analysis when you turn it on; Guardian is an ingest pack on Business or Enterprise, quoted for Enterprise.'

// ── Types ──────────────────────────────────────────────────────────────────

export type ProductGroup =
    | 'console'   // hosted SaaS seat ladder (rendered as a comparison table)
    | 'feed'      // standalone data-feed API subscription (SOC / integrators)
    | 'firewall'  // Package Firewall
    | 'access'    // Access Broker: billed by use, per active identity
    | 'malware'   // Deeper malware analysis: files a customer submits are run
    | 'sandbox'   // Keleustes Sandbox: the machine the Software Factory runs on, per subscription
    | 'siem'      // Guardian: an add-on to the Business plan, sold in daily ingest packs
    | 'research'  // individual research access + one-off dumps
    | 'services'  // support / professional services
    | 'oem'       // B2B / OEM redistribution licensing (unpriced)

// How a card's button behaves.
//   checkout → Stripe checkout via the auth store (needs `plan`)
//   register → free sign-up flow
//   contact  → sales-assisted; opens the lead form with a source tag
//   eoi      → reseller expression-of-interest; opens the lead form
//   link     → a console page that runs its own purchase flow (needs `link`)
export type CtaKind = 'checkout' | 'register' | 'contact' | 'eoi' | 'link'

export type CardStyle = 'community' | 'pro' | 'teams' | 'enterprise' | 'feed'

export interface PricingProduct {
    slug: string
    group: ProductGroup
    name: string

    /** A short line above the price, e.g. "Starting at" for a product sold in sizes. */
    pricePrefix?: string

    /** Display price, e.g. "$99", "Free", "Custom". Overridden by live Stripe price when available. */
    price: string

    /** Period label shown next to the price, e.g. "USD / month". */
    period: string

    /** Small line under the price, e.g. "1 API key", "billed monthly". */
    priceDetail: string
    desc: string
    features: string[]

    /** Small print under the features, such as a price comparison and its source. */
    note?: string
    cta: string
    ctaKind: CtaKind

    /** Stripe plan/product slug - required for `checkout`; used to merge live prices. */
    plan: string | null

    /** Optional source tag passed to the lead form for `contact`/`eoi` CTAs. */
    contactSource?: string

    /** The console page a `link` CTA opens. */
    link?: string

    /** A ribbon across the card for the one thing to notice, e.g. "System One included, free". */
    highlight?: string

    /** A feature page with the full story, drawn as a details link under the CTA. */
    learnMore?: string

    /** The text of the `learnMore` link, when the default wording does not fit. */
    learnMoreLabel?: string
    badge: string | null
    style: CardStyle
}

export interface Persona {
    id: string
    label: string
    icon: string
    blurb: string

    /** Product slugs to surface (in order) in the recommendation when selected. */
    recommendedProducts: string[]
}

// ── Personas ─────────────────────────────────────────────────────────────────

export const personas: Persona[] = [
    {
        id: 'all',
        label: 'All products',
        icon: 'mdi-view-grid-outline',
        blurb: 'Every Vulnesis product, priced individually. Compare the Vulnesis plans above, then add the data products you need.',
        recommendedProducts: [],
    },
    {
        id: 'soc',
        label: 'SOC / Detection',
        icon: 'mdi-shield-search',
        blurb: 'Detection rule feeds, sensor provisioning and attack surface in the Guardian Intel+ add-on, or scale operators with a Business plan and search your own AWS and Cloudflare logs with Guardian.',
        recommendedProducts: ['soc-intelligence', 'console-teams', 'guardian', 'malware-analysis'],
    },
    {
        id: 'developer',
        label: 'Developer',
        icon: 'mdi-code-tags',
        blurb: 'Free cross-platform CLI and AI-agent tooling, plus the Package Firewall add-on for your pipelines and a Keleustes Sandbox with System One decisions included. Upgrade to Pro for the full enrichment layer.',
        recommendedProducts: ['pix-sandbox', 'console-pro', 'firewall'],
    },
    {
        id: 'integrator',
        label: 'B2B / OEM',
        icon: 'mdi-source-branch',
        blurb: `Embed Vulnesis data in your product: ${VDB_SOURCES} source vulnerability database, threat intelligence, and first-of-its-kind cloud+SaaS matched vulnerability data (IETF CRIT spec).`,
        recommendedProducts: ['oem-data', 'oem-cspm'],
    },
    {
        id: 'researcher',
        label: 'Researcher',
        icon: 'mdi-flask-outline',
        blurb: 'Higher query limits than community and one-off bulk data dumps for independent and academic research.',
        recommendedProducts: ['research'],
    },
    {
        id: 'team',
        label: 'Small team',
        icon: 'mdi-account-group-outline',
        blurb: 'Business gives a team ten API keys, team management and enforced SSO. Start free on Community, and add support and onboarding if you want a human in the loop.',
        recommendedProducts: ['console-teams', 'console-community', 'access-broker', 'support-services'],
    },
    {
        id: 'reseller',
        label: 'Reseller',
        icon: 'mdi-handshake-outline',
        blurb: 'Resell Vulnesis products to your customers with partner margins. Register your interest and our partnerships team will be in touch.',
        recommendedProducts: ['reseller-eoi'],
    },
]

// ── Products ─────────────────────────────────────────────────────────────────

// Vulnesis plan ladder (each bundles Resolve) - rendered as the comparison table.
export const consoleTiers: PricingProduct[] = [
    {
        slug: 'console-community',
        group: 'console',
        name: 'Community',
        price: 'Free',
        period: '',
        priceDetail: 'CLI, API & AI coding agents',
        desc: 'For individuals evaluating Vulnesis or building open source.',
        features: [],
        cta: 'Get free API key →',
        ctaKind: 'register',
        plan: null,
        learnMore: '/features/community',
        learnMoreLabel: 'What\'s free on Community',
        badge: null,
        style: 'community',
    },
    {
        slug: 'console-pro',
        group: 'console',
        name: 'Pro',
        price: '$20',
        period: 'USD / month',
        priceDetail: proKeysDetail(),
        desc: 'For individuals who need the full enrichment layer.',
        features: [],
        cta: 'Start Pro →',
        ctaKind: 'checkout',
        plan: 'pro',
        badge: 'All enrichment',
        style: 'pro',
    },
    {
        slug: 'console-teams',
        group: 'console',
        name: 'Business',
        price: '$450',
        period: 'USD / month',
        priceDetail: '10 API keys included',
        desc: 'Volume and multiple keys. Built for a SOC or MSSP.',
        features: [],
        cta: 'Start Business →',
        ctaKind: 'checkout',
        plan: 'teams',
        badge: 'Best value',
        style: 'teams',
    },
    {
        slug: 'console-enterprise',
        group: 'console',
        name: 'Enterprise',
        price: 'Custom',
        period: '',
        priceDetail: 'On-prem & air-gapped',
        desc: 'Custom SLAs and dedicated infrastructure.',
        features: [],
        cta: 'Contact sales →',
        ctaKind: 'contact',
        plan: null,
        contactSource: 'pricing-enterprise',
        badge: null,
        style: 'enterprise',
    },
]

// À-la-carte data products shown beneath the table.
export const addonProducts: PricingProduct[] = [
    {
        // Add-ons to a Vulnesis plan, bought from Billing (#addons): the Stripe
        // checkout runs on the billing page, so the card links there.
        slug: 'soc-intelligence',
        group: 'feed',
        name: 'Guardian Intel+',
        price: addonPriceWords('soc_intelligence'),
        period: 'USD / month',
        priceDetail: 'Add-on that works on any Vulnesis plan, Community included, bought in Billing',
        desc: 'The Guardian add-on for detection: the feeds, sensors and attack surface Guardian acts on, switched on for your organisation whatever its plan.',
        features: [
            'Detection rule feeds in Countermeasures and Virtual Patching, published to the tools that fetch them',
            'Sensor provisioning: profiles, enrolled devices, MDM enrollment and org feeds',
            'Attack surface: which routes, hosts and cloud resources are reachable from outside',
            'Included with Enterprise',
        ],
        cta: 'Add in Billing →',
        ctaKind: 'link',
        plan: null,
        link: ADDONS_ANCHOR,
        badge: 'Add-on',
        style: 'feed',
    },
    {
        slug: 'firewall',
        group: 'firewall',
        name: 'Package Firewall',
        price: addonPriceWords('package_firewall'),
        period: 'USD / month',
        priceDetail: `Add-on to your Vulnesis plan. ${FIREWALL_FREE_NOTE}`,
        desc: `One proxy for ${FIREWALL_REGISTRY_COUNT} registries and the pkg.go.dev API, from npm and PyPI to Docker and Debian, with malware, KEV, EPSS and EOL policy for your pipelines and AI agents.`,
        features: [
            'Every registry beyond pkg.go.dev API and AUR, which stay free on every plan',
            '25 policy controls · malware / KEV / EOL blocking',
            'Policies, curation and mirrors per ecosystem',
            'Included with Enterprise',
        ],
        cta: 'Add in Billing →',
        ctaKind: 'link',
        plan: null,
        link: ADDONS_ANCHOR,
        badge: 'Add-on',
        style: 'pro',
    },
    {
        // Billed by use: the price is for one active identity, and the invoice
        // counts them after the month. Sold on Pro and Business only.
        slug: 'access-broker',
        group: 'access',
        name: addonLabel('access_broker'),
        price: addonPriceWords('access_broker'),
        period: `USD / month for each ${ADDONS.access_broker.per}`,
        priceDetail: 'Add-on to Pro and Business, billed after use, tax added on top',
        desc: 'Checks who is calling your apps and APIs and what they may do, then attaches the secret the app needs. The caller never holds it.',
        features: [
            'An active identity is a person or machine that signed in and had a request allowed in the calendar month (UTC)',
            'An agent for a person counts as that person, and refused requests do not count',
            'Sign in with Vulnesis, OpenID Connect, SAML, Tailscale, SSH keys and more',
            'Included with Enterprise and the Self-hosted licence',
        ],
        cta: 'Add in Billing →',
        ctaKind: 'link',
        plan: null,
        link: ADDONS_ANCHOR,
        learnMore: '/features/access-broker',
        badge: 'Add-on',
        style: 'pro',
    },
    {
        slug: 'malware-analysis',
        group: 'malware',
        name: addonLabel('malscan_detonation'),
        price: addonPriceWords('malscan_detonation'),
        period: 'USD / month',
        priceDetail: 'Add-on that works on any Vulnesis plan, Community included, bought in Billing',
        desc: 'Send Malscan a file and we run it, away from your systems, to see what it does. It can find malware that hides from a read of the file.',
        features: [
            '500 files a month; the same file sent twice counts once',
            'Only files you submit are run, and we delete them afterwards',
            'Every file is still scanned by our rules, with or without the add-on',
            'Included with Enterprise, off until an owner or admin turns it on',
        ],
        cta: 'Add in Billing →',
        ctaKind: 'link',
        plan: null,
        link: ADDONS_ANCHOR,
        badge: 'Add-on',
        style: 'pro',
    },
    {
        // One Keleustes Sandbox per subscription (the machine the Software Factory runs
        // on), in three sizes, each its own Stripe product (sandbox-worker
        // pricing.ts SANDBOX_SIZES). The card shows "Starting at" the Small
        // price; the console buy dialog lists all three. Bought from the console
        // because the purchase needs a name and the Worker, not the plain checkout.
        slug: 'pix-sandbox',
        group: 'sandbox',
        name: 'Keleustes Sandbox',
        pricePrefix: 'Starting at',
        price: '$85',
        period: 'USD / month',
        priceDetail: 'Per sandbox, System One decisions included at no charge',
        desc: 'The cloud machine the Software Factory runs on, run for you around the clock: your repositories, an image you can verify, egress you can see.',
        features: [
            'System One decisions on every call, free, with the key kept out of the machine',
            'Small: 1 vCPU, 4 GiB, 1 web session and up to 7 agents, $85',
            'Medium: 2 vCPU, 6 GiB, 2 web sessions and up to 14 agents, $180',
            'Large: 4 vCPU, 12 GiB, 4 web sessions and up to 28 agents, $350',
            'Belai on a Cloudflare container with a 20 GB disk, always on, resized from billing',
            'Reproducible Nix image with checksums and a published SBOM',
            'Egress filtered per host, with an optional deny-all default',
            'Vulnesis AI Firewall configured on launch, and the Package Firewall with the add-on',
            'Public repositories and private ones through the Vulnesis GitHub App',
            'Runs the Software Factory: agents, crews, workflows and board cards',
        ],
        // The pricing page opens the size picker (PixSandboxBuyDialog), which
        // goes on to Stripe Checkout; `link` is the fallback for other pages.
        cta: 'Choose a size and buy →',
        ctaKind: 'link',
        plan: 'pix_sandbox',
        link: '/resolve/belai-hosts?tab=sandboxes&checkout=small',
        highlight: 'System One included, free',
        learnMore: '/features/keleustes-sandbox',
        badge: 'New',
        style: 'teams',
    },
    {
        // Guardian, the Vulnesis SIEM, bought on top of Business or Enterprise
        // in flat daily ingest packs (guardian-packs.ts, siem docs/billing.md).
        // The Guardian Worker runs its own checkout, so the card links to the
        // pack picker on the integrations page rather than the plain checkout.
        slug: 'guardian',
        group: 'siem',
        name: 'Guardian',
        pricePrefix: 'Starting at',
        price: packPriceWords(GUARDIAN_SMALLEST_PACK.priceCents),
        period: 'USD / month',
        priceDetail: `Add-on to the Business plan, ${GUARDIAN_SMALLEST_PACK.ingestGbPerDay} GB of logs a day`,
        desc: `${GUARDIAN_LEAD} Send it your AWS and Cloudflare logs, alert on them and start an investigation from a match.`,
        features: [
            ...GUARDIAN_FACTS,
            ...GUARDIAN_PACKS.map(packLine),
            'Enterprise: an ingest pack on a quote',
        ],
        note: GUARDIAN_COMPARISON,
        cta: 'Choose a pack →',
        ctaKind: 'link',
        plan: null,
        link: '/resolve/integrations?category=logs&buy=guardian',
        badge: 'Add-on',
        style: 'teams',
    },
    {
        slug: 'research',
        group: 'research',
        name: 'Research access',
        price: '$99',
        period: 'per data dump',
        priceDetail: 'Monthly research plans on request',
        desc: 'For independent and academic research.',
        features: [
            'One-off bulk data dumps (KEV, IOCs, advisories)',
            'CSV / JSON, citation-friendly',
            'Higher query limits than community (monthly plan)',
            'Non-commercial licence',
        ],
        cta: 'Request access →',
        ctaKind: 'contact',
        plan: 'data-dump',
        contactSource: 'pricing-research',
        badge: null,
        style: 'feed',
    },
    {
        slug: 'support-services',
        group: 'services',
        name: 'Support & Services',
        price: 'Custom',
        period: '',
        priceDetail: 'For free-tool users & teams',
        desc: 'A human in the loop for teams running our free tools.',
        features: [
            'Email & chat support + onboarding',
            'Policy review & tuning',
            'Pipeline & SIEM integration',
            'Team training',
        ],
        cta: 'Get support →',
        ctaKind: 'contact',
        plan: null,
        contactSource: 'pricing-support-services',
        badge: null,
        style: 'enterprise',
    },
    {
        slug: 'oem-data',
        group: 'oem',
        name: 'OEM / data licensing',
        price: 'Custom',
        period: '',
        priceDetail: 'Redistribution licence',
        desc: 'Embed our vulnerability database and threat intelligence in your product.',
        features: [
            `${VDB_SOURCES} re-served vulnerability sources`,
            'Version-range matching (CPE / PURL / CRIT)',
            'Exploit maturity, malware IOCs & detection rules',
            'For security-tool & threat-intel vendors',
        ],
        cta: 'Talk to sales →',
        ctaKind: 'contact',
        plan: null,
        contactSource: 'pricing-oem-data',
        badge: null,
        style: 'enterprise',
    },
    {
        slug: 'oem-cspm',
        group: 'oem',
        name: 'CSPM cloud+SaaS data',
        price: 'Custom',
        period: '',
        priceDetail: 'Enterprise only',
        desc: 'First-of-its-kind cloud + SaaS matched vulnerability data, per the IETF CRIT specification.',
        features: [
            'Cloud + SaaS matched vulnerabilities',
            'CRIT records (AWS / Azure / GCP / Cloudflare)',
            'IETF CRIT remediation templates',
            'For CSPM & posture-management vendors',
        ],
        cta: 'Talk to sales →',
        ctaKind: 'contact',
        plan: null,
        contactSource: 'pricing-oem-cspm',
        badge: 'IETF CRIT spec',
        style: 'enterprise',
    },
    {
        slug: 'self-hosted',
        group: 'oem',
        name: 'Self-hosted data platform',
        price: 'Quote',
        period: '',
        priceDetail: 'Negotiated, or included in Enterprise',
        desc: 'Run the vulnerability database on your own Kubernetes: its storage, the VDB API, and the data processors you choose.',
        features: [
            'Your own cluster, domain and API keys',
            'Images only, from packages.vulnes.is',
            'Any selection of the data processors',
            'Bring your own AI, or none',
            'No call to Vulnesis at runtime',
        ],
        cta: 'Get a quote →',
        ctaKind: 'contact',
        plan: null,
        contactSource: 'pricing-self-hosted',
        learnMore: SELF_HOSTED_DOCS_URL,
        learnMoreLabel: 'Read the self-hosted docs',
        badge: 'Self-hosted',
        style: 'enterprise',
    },
    {
        slug: 'reseller-eoi',
        group: 'oem',
        name: 'Become a reseller',
        price: 'EOI',
        period: '',
        priceDetail: 'Expression of interest',
        desc: 'Resell Vulnesis products with partner margins.',
        features: [
            'Partner margins & deal registration',
            'Co-marketing support',
            'Dedicated partner channel',
            'Bundle any Vulnesis product',
        ],
        cta: 'Register interest →',
        ctaKind: 'eoi',
        plan: null,
        contactSource: 'reseller-eoi',
        badge: 'Partners',
        style: 'teams',
    },
]

export const products: PricingProduct[] = [...consoleTiers, ...addonProducts]

// ── Vulnesis plan comparison table ────────────────────────────────────────────────────
// Values keyed by the short tier id (console slug minus the "console-" prefix).
// A boolean renders as a check / dash; a string renders verbatim.

export type TierKey = 'community' | 'pro' | 'teams' | 'enterprise'

export interface ComparisonRow {
    label: string

    /** Small print under the label, e.g. what stays free in a row that is an add-on. */
    note?: string
    values: Record<TierKey, string | boolean>
}

const API_KEYS_ROW = 'API keys'

export const comparisonRows: ComparisonRow[] = [
    {
        label: 'Queries per day',
        values: { community: '50', pro: '2,000', teams: '100,000 / key', enterprise: 'Custom' },
    },
    {
        label: API_KEYS_ROW,
        values: { community: '1', pro: proKeysCell(), teams: '10 included', enterprise: 'Custom' },
    },

    // The reasons to upgrade, near the top. Tiers are vdb-site FeatureMinTier
    // (plan-feature-tiers.json): software-factory, safe-harbour,
    // compliance-reports, cloud-integrations and exploit-poc are Pro, guardian
    // is Business. Community runs the Software Factory on one self-hosted Belai
    // host or on a Keleustes Sandbox.
    {
        label: 'Software Factory: agents, crews and workflows on Belai, the open source coding harness',
        values: { community: 'One self-hosted host, or a Keleustes Sandbox', pro: 'Unlimited self-hosted hosts', teams: 'Unlimited self-hosted hosts', enterprise: 'Unlimited self-hosted hosts' },
    },
    {
        label: 'Safe Harbour: the version of each package with no known vulnerability, exploit or malware report',
        values: { community: false, pro: true, teams: true, enterprise: true },
    },
    {
        label: 'Verified exploit proof-of-concept for your vulnerable version',
        values: { community: false, pro: true, teams: true, enterprise: true },
    },
    {
        label: 'Compliance reports: period-scoped evidence you can export',
        values: { community: false, pro: true, teams: true, enterprise: true },
    },
    {
        label: 'Cloud posture: findings from the cloud accounts you connect',
        values: { community: false, pro: true, teams: true, enterprise: true },
    },
    {
        label: 'Guardian SIEM for your AWS and Cloudflare logs',
        values: { community: false, pro: false, teams: `Add-on, from ${packPriceWords(GUARDIAN_SMALLEST_PACK.priceCents)}`, enterprise: 'Add-on, quoted' },
    },
    {
        label: `${VDB_SOURCES} re-served vulnerability sources`,
        values: { community: true, pro: true, teams: true, enterprise: true },
    },
    {
        label: 'Fix advisories & patch links',
        values: { community: true, pro: true, teams: true, enterprise: true },
    },
    {
        label: 'Full enrichment (exploit maturity, malware, EOL)',
        values: { community: false, pro: true, teams: true, enterprise: true },
    },
    {
        label: 'CLI code scanner: SCA, SAST, secrets, IaC, containers, licenses',
        values: { community: true, pro: true, teams: true, enterprise: true },
    },
    {
        label: 'Local malware scan (malscan) & AI-BOM',
        values: { community: true, pro: true, teams: true, enterprise: true },
    },
    // Container curation is built on Safe Harbour picks and the registry
    // intelligence, both Pro, so it is Pro too (vdb-site container-curation).
    {
        label: 'Container curation: equivalent base images across registries, with migration guides',
        values: { community: false, pro: true, teams: true, enterprise: true },
    },

    // The MCP server is reachable on every plan, but it never supplies a
    // credential of its own. You connect it with your own API key, and the
    // same per-plan quota and field gating apply as anywhere else.
    {
        label: 'MCP server: 31 tools + 18 workflow prompts for any AI coding agent',
        values: { community: true, pro: true, teams: true, enterprise: true },
    },
    {
        label: 'MCP AI analysis (triage rationale, upgrade plans, secure-coding examples, detection advice)',
        values: { community: false, pro: true, teams: true, enterprise: true },
    },
    // The Self-hosted licence has no list price: negotiated per deployment, or
    // part of Enterprise. Granted by staff, never sold through checkout.
    {
        label: 'Self-hosted data platform: the VDB API and processors on your own Kubernetes',
        values: { community: 'Quote', pro: 'Quote', teams: 'Quote', enterprise: 'Included' },
    },
    // An add-on on every tier; Enterprise includes it. pkg.go.dev API and AUR
    // are free everywhere (addons.ts FREE_FIREWALL_ECOSYSTEM_IDS).
    {
        label: 'Repository monitor: repositories scanned on a schedule, counted over a rolling 28 days',
        values: { community: 'Uploads only', pro: '5', teams: '30', enterprise: '100' },
    },
    {
        label: 'Package Firewall',
        note: 'pkg.go.dev API and AUR free',
        values: { community: 'Add-on', pro: 'Add-on', teams: 'Add-on', enterprise: 'Included' },
    },
    // Billed by use, and sold on Pro and Business only.
    {
        label: 'Access Broker: a sign-in, a check and a log in front of your apps and APIs',
        note: `${addonPriceWords('access_broker')} a month for each ${ADDONS.access_broker.per}`,
        values: { community: false, pro: 'Add-on', teams: 'Add-on', enterprise: 'Included' },
    },
    // An add-on that works on any plan and opens its three features there.
    {
        label: 'Guardian Intel+: detection rule feeds, sensor provisioning, attack surface',
        note: 'Works on any plan',
        values: { community: 'Add-on', pro: 'Add-on', teams: 'Add-on', enterprise: 'Included' },
    },
    // On with the purchase; an Enterprise owner or admin turns it on.
    {
        label: 'Deeper malware analysis: we run the files you submit to see what they do',
        note: 'Works on any plan',
        values: { community: 'Add-on', pro: 'Add-on', teams: 'Add-on', enterprise: 'Included, opt-in' },
    },

    // Virtual patches and countermeasures: the defences derived from the
    // exploits we ingest.
    //
    // The COUNT of what exists for a vulnerability is community, deliberately,
    // and so is not a row here. Telling somebody a deployable defence exists
    // for something they are running is a safety message, not a paid feature.
    // These rows are the rule text, which is the product.
    {
        label: 'Virtual patch rules: Snort, Suricata, ModSecurity, nginx, AWS WAF, Cloudflare',
        values: { community: false, pro: true, teams: true, enterprise: true },
    },
    {
        label: 'Countermeasure rules: Sigma, YARA, STIX 2.1, OpenIOC',
        values: { community: false, pro: true, teams: true, enterprise: true },
    },

    // Counted per feed type, not in total. A feed publishes one output format,
    // because the tool that subscribes to it reads one format, so a customer
    // running both a sensor and a SIEM needs two feeds to get what a
    // single-tool customer gets with one. A single total cap would price the
    // second tool rather than the volume.
    {
        label: 'Defence feeds, per format (with Guardian Intel+)',
        values: { community: '1', pro: '1', teams: '50', enterprise: 'Unlimited' },
    },

    // AI Firewall. The gateway itself is community and always will be: a
    // firewall you cannot route through is not a product, and BYOK is what
    // makes routing through it safe. What a paid plan buys is POLICY, saying
    // which providers and models are permitted (Pro), and screening what
    // crosses the perimeter (Business). The gateway enforces the same split at
    // request time, so these rows are the contract rather than a description.
    {
        label: 'AI Firewall gateway: 13 LLM providers, 4 request surfaces',
        values: { community: true, pro: true, teams: true, enterprise: true },
    },
    {
        label: 'AI Firewall BYOK: provider keys held KMS-encrypted, never in your code',
        values: { community: true, pro: true, teams: true, enterprise: true },
    },
    {
        label: 'AI inventory: tools, MCP servers, skills & clients your agents actually use',
        values: { community: true, pro: true, teams: true, enterprise: true },
    },
    {
        label: 'AI Firewall provider & model allow/deny lists',
        values: { community: false, pro: true, teams: true, enterprise: true },
    },
    {
        label: 'AI Firewall inference logging (metadata only, never prompts)',
        values: { community: false, pro: true, teams: true, enterprise: true },
    },
    {
        label: 'AI Firewall content guardrails: block secrets, redact PII, cap conversations',
        values: { community: false, pro: false, teams: true, enterprise: true },
    },
    {
        label: 'AI Firewall agent governance: tool, MCP server, skill & client policy',
        values: { community: false, pro: false, teams: true, enterprise: true },
    },
    {
        label: 'Threat modelling (trust zones, STRIDE / DREAD / LINDDUN, OSCAL + evidence pack)',
        values: { community: false, pro: true, teams: true, enterprise: true },
    },

    // Reading a public TEA catalogue is not a plan feature and is deliberately
    // shown as available to everyone. It needs no account at all, because ours
    // answers unauthenticated as every conformant server must, so gating it on the
    // table would be claiming a restriction the protocol does not have.
    {
        label: 'Transparency Exchange: read any publisher’s public catalogue (no account needed)',
        values: { community: true, pro: true, teams: true, enterprise: true },
    },
    {
        label: 'TEA Explorer: Insights over the transparency log',
        values: { community: true, pro: true, teams: true, enterprise: true },
    },
    {
        label: 'TEA Explorer: first-party catalogue & registering other providers',
        values: { community: false, pro: true, teams: true, enterprise: true },
    },
    {
        label: 'TEA publishing: your own products, releases, artifacts & download links',
        values: { community: false, pro: true, teams: true, enterprise: true },
    },
    {
        label: 'TEA sharing: your organisation, named organisations, any signed-in user, or public',
        values: { community: false, pro: true, teams: true, enterprise: true },
    },
    {
        label: 'Bulk data file sync',
        values: { community: false, pro: false, teams: true, enterprise: true },
    },
    {
        label: 'Team management & usage analytics',
        values: { community: false, pro: false, teams: true, enterprise: true },
    },
    {
        label: 'SSO & passkey sign-in (Okta, Google, GitHub)',
        values: { community: true, pro: true, teams: true, enterprise: true },
    },
    {
        label: 'Enforce SSO & company-domain provisioning',
        values: { community: false, pro: false, teams: true, enterprise: true },
    },
    {
        label: 'Support',
        values: { community: 'Community', pro: 'Live support', teams: 'Dedicated channel', enterprise: 'Custom SLA' },
    },
    {
        label: 'Deployment',
        values: { community: 'SaaS', pro: 'SaaS', teams: 'SaaS', enterprise: 'On-prem / air-gapped' },
    },
]

// ── Helpers ──────────────────────────────────────────────────────────────────

/** The table with the Pro key price the config API reports (usePricing `perKeyCents`). */
export const comparisonRowsFor = (perKeyCents: number): ComparisonRow[] =>
    comparisonRows.map(r => (r.label === API_KEYS_ROW ? { ...r, values: { ...r.values, pro: proKeysCell(perKeyCents) } } : r))

export const tierKeyOf = (consoleSlug: string): TierKey =>
    consoleSlug.replace('console-', '') as TierKey

export const productBySlug = (slug: string): PricingProduct | undefined =>
    products.find(p => p.slug === slug)

export const personaById = (id: string): Persona | undefined =>
    personas.find(p => p.id === id)
