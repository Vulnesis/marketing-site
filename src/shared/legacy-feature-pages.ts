// Head metadata, hero copy, section headings and FAQ for the older feature pages
// that predate the shared *-marketing.ts modules: /features/assets,
// /features/attack-surface, /features/policies and /features/transparency-exchange.
//
// The Vue pages read their title, description, keywords and FAQ from here, and
// src/ssr/pages.ts renders the crawler page from the same entries, so the two
// cannot drift. legacy-feature-pages.test.ts pins each h1, lede and h2 to the
// Vue template.

export interface LegacyFaq {
    q: string
    a: string
}

export interface LegacyFeaturePage {
    path: string
    /** The page title; the layout appends " | Vulnesis". */
    title: string
    description: string
    keywords: string
    eyebrow: string
    /** The hero h1 as plain text. */
    h1: string
    lede: string
    /** The band headings, in page order. */
    h2s: string[]
    faq: LegacyFaq[]
    /** The product name for the SoftwareApplication JSON-LD. */
    productName: string
    /** Where the signed-in feature lives, for the SSR call to action. */
    consolePath?: string
    /** Cross links the page makes, rendered as one line in the crawler copy. */
    related?: { label: string, to: string, text: string }[]
}

export const ASSETS_PAGE: LegacyFeaturePage = {
    path: '/features/assets',
    title: 'Asset inventory for repositories, services, containers and infrastructure',
    description: 'Asset discovery and management for repositories, services, containers and infrastructure.',
    keywords: 'asset inventory, security assets, repository tracking, container security, infrastructure monitoring, asset discovery',
    eyebrow: 'Asset intelligence',
    h1: 'Asset-centric security intelligence platform',
    lede: 'Discover, track, and secure every asset in your digital infrastructure. From repositories to containers, services to packages, maintain complete visibility with automated discovery and intelligent risk assessment.',
    h2s: [
        'Comprehensive asset coverage',
        'Intelligent asset discovery',
        'Asset security intelligence',
        'Complete asset lifecycle management',
    ],
    faq: [
        {
            q: 'How does asset discovery work?',
            a: 'Our platform uses multiple discovery methods including automated network scanning, cloud API integration, and CI/CD webhooks to continuously identify and track assets across your infrastructure.',
        },
        {
            q: 'Can I track custom or legacy assets?',
            a: 'Yes. You can manually register any asset type using our REST API, bulk import via CSV, or through our web interface with custom metadata and tagging.',
        },
        {
            q: 'How are asset relationships mapped?',
            a: 'We analyze code dependencies, network connections, service mesh configurations, and deployment manifests to automatically map relationships between assets.',
        },
        {
            q: 'What happens when assets are deprecated?',
            a: 'Assets can be marked as deprecated with lifecycle management features including sunset timelines, migration tracking, and automated cleanup policies.',
        },
    ],
    productName: 'Vulnesis asset inventory',
    consolePath: '/resolve/repositories',
}

export const ATTACK_SURFACE_PAGE: LegacyFeaturePage = {
    path: '/features/attack-surface',
    title: 'Attack surface',
    description: 'Know which of your routes, APIs, hosts and cloud resources are reachable from outside, correlated with your findings, and why.',
    keywords: 'attack surface, EASM, external attack surface management, API inventory, OpenAPI, Swagger, shadow API, exposed routes, internet-facing, cloud exposure, reachability, Vulnesis',
    eyebrow: 'Attack surface',
    h1: 'Know what of yours is reachable from outside',
    lede: 'Vulnesis already maps your code, your infrastructure and your findings. Attack surface joins them into one answer: which routes, APIs, hosts and cloud resources are reachable from outside, and whether any of it is exploitable.',
    h2s: [
        'From the internet to the vulnerable line',
        'Inventory, correlation, exposure',
        'Built from what you already have',
    ],
    faq: [
        {
            q: 'Where does the surface come from?',
            a: 'From data you already produce: the tech-stack graph from vulnesis analyze, the OpenAPI and Swagger files in your repositories, your cloud sweep, and your findings. Nothing new to deploy for the inventory.',
        },
        {
            q: 'Does Vulnesis scan or attack my hosts?',
            a: 'No. The surface is built from configuration and code you already give us. The one active check is liveness, which sends only a GET, HEAD or OPTIONS, with no credentials, to hosts you own or have authorized. It never sends attack traffic.',
        },
        {
            q: 'What makes a route "public, no auth"?',
            a: 'Only a security scheme declared as none, or a live response with no authentication challenge. A route whose authentication cannot be confirmed is shown as unknown, never as unauthenticated.',
        },
        {
            q: 'How do you reach an API spec behind a host?',
            a: 'You prove you own the host with a DNS record or a file, or authorize the check explicitly. Only then does Vulnesis look for the well-known spec paths, and every fetch is guarded against reaching internal addresses.',
        },
    ],
    productName: 'Vulnesis Attack Surface',
    consolePath: '/resolve/attack-surface',
}

export const POLICIES_PAGE: LegacyFeaturePage = {
    path: '/features/policies',
    title: 'Contextual prioritisation',
    description: 'Apply your business context and GRC frameworks to every vulnerability. Customisable policies that work during daily operations, not after.',
    keywords: 'security policy engine, SSVC, EPSS, contextual prioritisation, vulnerability triage, NIST SP 800-40, FedRAMP, Essential 8, GRC',
    eyebrow: 'Contextual prioritisation',
    h1: 'Apply your business context and GRC frameworks',
    lede: 'Configure policies that match your unique environment, compliance requirements, and business priorities. Turn firefighting into flow with decisions that happen during daily work, not after.',
    h2s: [
        'Comprehensive policy coverage',
        'Advanced decision engine',
        'Decision models and presets',
    ],
    faq: [
        {
            q: 'How does this reduce noise and backlog?',
            a: 'Policies group duplicates, suppress non-actionable items and push only material risk into the queue. Most findings are resolved automatically or documented with clear rationale.',
        },
        {
            q: 'Can policies adapt to different portfolios?',
            a: 'Yes. Policies can run globally or be tailored per business unit, repository or service. The same playbook delivers consistent outcomes while respecting local context.',
        },
        {
            q: 'What makes the decisions trustworthy?',
            a: 'Every outcome is explainable and backed by evidence from the mapping studio and risk signals. Auditable trails show what changed, when, and why.',
        },
        {
            q: 'Does it fit existing workflows?',
            a: 'Yes. Work items are routed to existing backlogs and communications, with clear ownership and due dates: no new ticketing discipline required.',
        },
    ],
    productName: 'Vulnesis policies',
    consolePath: '/resolve/triage-policy',
}

export const TRANSPARENCY_EXCHANGE_PAGE: LegacyFeaturePage = {
    path: '/features/transparency-exchange',
    title: 'Transparency Exchange API',
    description: 'A conformant OWASP Transparency Exchange API server and client. Publish SBOMs, CBOMs, AI-BOMs, VEX, SARIF, OpenSSF Scorecard results and SLSA provenance against a standard object graph any consumer can resolve from a single identifier, and browse your suppliers\' TEA endpoints from the same TEA Explorer. 23/23 operations, 160/160 conformance cases, measured against the deployment and published.',
    keywords: 'Transparency Exchange API, TEA, OWASP TEA, CycloneDX, SBOM distribution, SBOM exchange, software transparency, TEI, transparency exchange identifier, CBOM, AI-BOM, VEX, SARIF, OpenSSF Scorecard, SLSA provenance, Common Lifecycle Enumeration, CLE, end of life, EU Cyber Resilience Act, CRA, SSDF, Executive Order 14028, supply chain transparency, SBOM sharing, artifact attestation, ECMA-428, Vulnesis',
    eyebrow: 'Transparency Exchange API',
    h1: 'Publishing an SBOM is not the same as being transparent.',
    lede: 'An SBOM emailed to a customer answers one question, once, for one person. The OWASP Transparency Exchange API makes it an endpoint instead: a consumer starts from a single identifier, resolves it through DNS, and walks a standard object graph to the exact artifact they need, without asking you for anything. Vulnesis analyses millions of open-source packages across dozens of ecosystems, and serves TEA 1.0.0, and 0.4.0 for clients that pin it, over your own software and over the open-source projects it depends on, through the same API. It also ships a client, so you can browse your suppliers\' endpoints the same way they browse yours.',
    h2s: [
        'There is no third party.',
        'Five object types, and a path between any two',
        'Every format your scans already produce',
        'Conformance we measured, not conformance we claim',
        'Ask a question, get a CycloneDX document',
        '"Should I still be running this?"',
        'Two answers, and the graph builds itself',
        'A client as well as a server',
        'The obligation is arriving whether the tooling is ready or not',
        'Consume our server the way we consume yours',
    ],
    faq: [],
    productName: 'Vulnesis Transparency Exchange API',
    consolePath: '/resolve/tea',
    related: [{ label: 'GitHub scanning', to: '/features/github-scanning#provenance', text: 'A release workflow that writes a GitHub attestation and a TEA release from the same bytes is on' }],
}

export const LEGACY_FEATURE_PAGES: LegacyFeaturePage[] = [
    ASSETS_PAGE,
    ATTACK_SURFACE_PAGE,
    POLICIES_PAGE,
    TRANSPARENCY_EXCHANGE_PAGE,
]
