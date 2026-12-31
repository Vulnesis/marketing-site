// Where every page of the old single console lives now.
//
// Until December 2026 every signed-in page was www.vulnes.is/resolve/<page>.
// Each product then got its own host and its own repository. This table is the
// one record of that move: the routers of the product consoles, the sidebar's
// cross-host links, the marketing site's links into the consoles and the
// permanent redirects on www.vulnes.is are all generated from it.
//
// The key is the OLD path (a vue-router pattern, `:name` for a parameter). It is
// also the stable identity of a page: menu entries, plan ladders and docs links
// are keyed by it and never by the new address.

export type HostKey = 'www' | 'resolve' | 'factory' | 'guardian' | 'packageFirewall' | 'aiFirewall' | 'malscan' | 'accessBroker' | 'admin'

export const HOSTS: Record<HostKey, string> = {
    www: 'www.vulnes.is',
    resolve: 'resolve.vulnes.is',
    factory: 'factory.vulnes.is',

    // guardian.vulnes.is is the Guardian API (the siem Worker), so the console is siem.
    guardian: 'siem.vulnes.is',

    // packages.vulnes.is and guardrails.vulnes.is are the firewalls themselves.
    packageFirewall: 'package-firewall.vulnes.is',
    aiFirewall: 'ai-firewall.vulnes.is',
    malscan: 'malscan.vulnes.is',

    // access.vulnes.is is the Access Broker itself.
    accessBroker: 'access-broker.vulnes.is',
    admin: 'admin.vulnes.is',
}

export const HOST_KEYS = Object.keys(HOSTS) as HostKey[]

/** A page that kept its address on www.vulnes.is: account, sign-in and the free Community pages. */
const www = (path: string): [HostKey, string] => ['www', path]

export const ROUTES: Record<string, [HostKey, string]> = {
    // ── Account and sign-in: www, unchanged ────────────────────────────────
    '/resolve/register': www('/resolve/register'),
    '/resolve/login': www('/resolve/login'),
    '/resolve/auth-callback': www('/resolve/auth-callback'),
    '/resolve/preferences': www('/resolve/preferences'),
    '/resolve/account': www('/resolve/account'),
    '/resolve/members': www('/resolve/members'),
    '/resolve/access-requested': www('/resolve/access-requested'),
    '/resolve/usage': www('/resolve/usage'),
    '/resolve/logs': www('/resolve/logs'),
    '/resolve/billing': www('/resolve/billing'),
    '/resolve/subscribe-success': www('/resolve/subscribe-success'),
    '/resolve/notify-action': www('/resolve/notify-action'),

    // ── Community: www, unchanged ──────────────────────────────────────────
    '/resolve/lookup': www('/resolve/lookup'),
    '/resolve/exploit-database': www('/resolve/exploit-database'),
    '/resolve/kev': www('/resolve/kev'),
    '/resolve/kev-detail': www('/resolve/kev-detail'),
    '/resolve/bug-bounty': www('/resolve/bug-bounty'),
    '/resolve/bug-bounty-platforms': www('/resolve/bug-bounty-platforms'),
    '/resolve/bug-bounty-weaknesses': www('/resolve/bug-bounty-weaknesses'),
    '/resolve/registry': www('/resolve/registry'),
    '/resolve/tea': www('/resolve/tea'),
    '/resolve/tea/publish': www('/resolve/tea/publish'),
    '/resolve/tea/products': www('/resolve/tea/products'),
    '/resolve/tea/components': www('/resolve/tea/components'),
    '/resolve/tea/product/:uuid': www('/resolve/tea/product/:uuid'),
    '/resolve/tea/product-release/:uuid': www('/resolve/tea/product-release/:uuid'),
    '/resolve/tea/component/:uuid': www('/resolve/tea/component/:uuid'),
    '/resolve/tea/component-release/:uuid': www('/resolve/tea/component-release/:uuid'),
    '/resolve/tea/artifact/:uuid': www('/resolve/tea/artifact/:uuid'),

    // ── Resolve ────────────────────────────────────────────────────────────
    '/resolve/home': ['resolve', '/'],
    '/resolve/settings': ['resolve', '/settings'],
    '/resolve/dashboard': ['resolve', '/dashboard'],
    '/resolve/graph': ['resolve', '/graph'],
    '/resolve/contributors': ['resolve', '/contributors'],
    '/resolve/contributor': ['resolve', '/contributor'],
    '/resolve/threat-model': ['resolve', '/threat-model'],
    '/resolve/uploads': ['resolve', '/uploads'],
    '/resolve/ai-inventory': ['resolve', '/ai-inventory'],
    '/resolve/ai-inventory/:uuid': ['resolve', '/ai-inventory/:uuid'],
    '/resolve/crypto-inventory': ['resolve', '/crypto-inventory'],
    '/resolve/crypto-inventory/:uuid': ['resolve', '/crypto-inventory/:uuid'],
    '/resolve/eu-ai-act': ['resolve', '/reports/eu-ai-act'],
    '/resolve/nist-ai-rmf': ['resolve', '/reports/nist-ai-rmf'],
    '/resolve/iso-42001': ['resolve', '/reports/iso-42001'],
    '/resolve/iso-27001': ['resolve', '/reports/iso-27001'],
    '/resolve/owasp-top-10': ['resolve', '/reports/owasp-top-10'],
    '/resolve/owasp-dsomm': ['resolve', '/reports/owasp-dsomm'],
    '/resolve/pci-dss': ['resolve', '/reports/pci-dss'],
    '/resolve/eu-cra': ['resolve', '/reports/eu-cra'],
    '/resolve/coverage': ['resolve', '/reports/coverage'],
    '/resolve/exposure': ['resolve', '/reports/exposure'],
    '/resolve/compliance-targets': ['resolve', '/reports/compliance-targets'],
    '/resolve/scanner-results': ['resolve', '/scanner-results'],
    '/resolve/scanner-results/finding/:findingUuid': ['resolve', '/scanner-results/finding/:findingUuid'],
    '/resolve/scanner-results/:snapshotUuid': ['resolve', '/scanner-results/:snapshotUuid'],
    '/resolve/awaiting-review': ['resolve', '/awaiting-review'],
    '/resolve/findings': ['resolve', '/findings'],
    '/resolve/sca': ['resolve', '/sca'],
    '/resolve/sca/finding/:findingUuid': ['resolve', '/sca/finding/:findingUuid'],
    '/resolve/sast': ['resolve', '/sast'],
    '/resolve/sast/finding/:findingUuid': ['resolve', '/sast/finding/:findingUuid'],
    '/resolve/secrets': ['resolve', '/secrets'],
    '/resolve/secrets/finding/:findingUuid': ['resolve', '/secrets/finding/:findingUuid'],
    '/resolve/iac': ['resolve', '/iac'],
    '/resolve/iac/finding/:findingUuid': ['resolve', '/iac/finding/:findingUuid'],
    '/resolve/cloud': ['resolve', '/cloud'],
    '/resolve/cloud/finding/:findingUuid': ['resolve', '/cloud/finding/:findingUuid'],
    '/resolve/containers': ['resolve', '/containers'],
    '/resolve/containers/finding/:findingUuid': ['resolve', '/containers/finding/:findingUuid'],
    '/resolve/licenses': ['resolve', '/licenses'],
    '/resolve/licenses/finding/:findingUuid': ['resolve', '/licenses/finding/:findingUuid'],
    '/resolve/runtime': ['resolve', '/runtime'],
    '/resolve/dependency': ['resolve', '/dependency'],
    '/resolve/packages': ['resolve', '/packages'],
    '/resolve/repositories': ['resolve', '/repositories'],
    '/resolve/repository': ['resolve', '/repository'],
    '/resolve/safe-harbour': ['resolve', '/safe-harbour'],
    '/resolve/safe-harbour/image/:uuid': ['resolve', '/safe-harbour/image/:uuid'],
    '/resolve/safe-harbour/image/:uuid/migrate': ['resolve', '/safe-harbour/image/:uuid/migrate'],
    '/resolve/kev-exposure': ['resolve', '/kev-exposure'],
    '/resolve/virtual-patching': ['resolve', '/virtual-patching'],
    '/resolve/countermeasures': ['resolve', '/countermeasures'],
    '/resolve/eol-software': ['resolve', '/eol-software'],
    '/resolve/eol': ['resolve', '/eol'],
    '/resolve/campaigns': ['resolve', '/campaigns'],
    '/resolve/campaigns/new': ['resolve', '/campaigns/new'],
    '/resolve/campaigns/:uuid': ['resolve', '/campaigns/:uuid'],
    '/resolve/github-risk': ['resolve', '/github-risk'],
    '/resolve/github-posture': ['resolve', '/github-posture'],
    '/resolve/integrations': ['resolve', '/settings/integrations'],
    '/resolve/messaging': ['resolve', '/settings/messaging'],
    '/resolve/messaging-route': ['resolve', '/settings/messaging/route'],
    '/resolve/messaging-template': ['resolve', '/settings/messaging/template'],
    '/resolve/registries': ['resolve', '/settings/registries'],
    '/resolve/vault': ['resolve', '/settings/vault'],
    '/resolve/quality-gate': ['resolve', '/settings/quality-gate'],
    '/resolve/jail': ['resolve', '/settings/release-jails'],
    '/resolve/triage-policy': ['resolve', '/settings/remediation-policy'],
    '/resolve/risk-strategy': ['resolve', '/settings/risk-prioritization'],
    '/resolve/ssvc': ['resolve', '/settings/ssvc'],
    '/resolve/suppression-policies': ['resolve', '/settings/suppression-policies'],

    // ── Software Factory ───────────────────────────────────────────────────
    '/resolve/factory-home': ['factory', '/'],
    '/resolve/factory': ['factory', '/cockpit'],
    '/resolve/factory-events': ['factory', '/events'],
    '/resolve/factory-board': ['factory', '/board'],
    '/resolve/factory-checkpoints': ['factory', '/checkpoints'],
    '/resolve/factory-workforce': ['factory', '/workforce'],
    '/resolve/factory-agent': ['factory', '/agent'],
    '/resolve/factory-session': ['factory', '/session'],
    '/resolve/factory-workflows': ['factory', '/workflows'],
    '/resolve/factory-templates': ['factory', '/templates'],
    '/resolve/factory-runs': ['factory', '/runs'],
    '/resolve/factory-run': ['factory', '/run'],
    '/resolve/factory-repos': ['factory', '/repositories'],
    '/resolve/factory-memory': ['factory', '/memory'],
    '/resolve/factory-conflicts': ['factory', '/conflicts'],
    '/resolve/factory-delivery-decisions': ['factory', '/delivery/decisions'],
    '/resolve/factory-people': ['factory', '/delivery/people'],
    '/resolve/factory-contributors': ['factory', '/delivery/contributors'],
    '/resolve/factory-contributor': ['factory', '/delivery/contributor'],
    '/resolve/factory-outcome': ['factory', '/delivery/outcome'],
    '/resolve/factory-settings': ['factory', '/settings'],
    '/resolve/factory-budgets': ['factory', '/settings/budgets'],
    '/resolve/factory-trust': ['factory', '/settings/trust'],
    '/resolve/factory-audit': ['factory', '/settings/audit'],
    '/resolve/belai-hosts': ['factory', '/settings/machines'],
    '/resolve/belai-library': ['factory', '/library'],

    // ── Guardian ───────────────────────────────────────────────────────────
    '/resolve/guardian/home': ['guardian', '/'],
    '/resolve/guardian': ['guardian', '/search'],
    '/resolve/guardian/rules': ['guardian', '/rules'],
    '/resolve/guardian/triggers': ['guardian', '/triggers'],
    '/resolve/guardian/sends': ['guardian', '/sends'],
    '/resolve/guardian/workflows': ['guardian', '/workflows'],
    '/resolve/guardian/sources': ['guardian', '/settings/sources'],
    '/resolve/guardian/settings': ['guardian', '/settings'],
    '/resolve/ioc-catalog': ['guardian', '/ioc-catalog'],
    '/resolve/intel-feeds': ['guardian', '/intel-feeds'],
    '/resolve/bug-bounty-correlations': ['guardian', '/bounty-correlations'],

    // Guardian Intel+ (the soc_intelligence add-on) is part of Guardian: its
    // pages are Guardian pages, unlocked by the add-on.
    '/resolve/sensor': ['guardian', '/sensors'],
    '/resolve/sensor-provisioning': ['guardian', '/settings/sensor-provisioning'],
    '/resolve/attack-surface': ['guardian', '/attack-surface'],
    '/resolve/api-specs': ['guardian', '/settings/api-specs'],

    // ── Package Firewall: one page per job ─────────────────────────────────
    '/resolve/package-firewall': ['packageFirewall', '/'],
    '/resolve/package-firewall-requests': ['packageFirewall', '/requests'],
    '/resolve/package-firewall-review': ['packageFirewall', '/review'],
    '/resolve/package-firewall-review-blocked': ['packageFirewall', '/review/blocked'],
    '/resolve/package-firewall-review-due': ['packageFirewall', '/review/due'],
    '/resolve/package-firewall-review-warned': ['packageFirewall', '/review/warned'],
    '/resolve/package-firewall-review-unused': ['packageFirewall', '/review/unused'],
    '/resolve/package-firewall-rules': ['packageFirewall', '/rules'],
    '/resolve/package-firewall-rules-signals': ['packageFirewall', '/rules/signals'],
    '/resolve/package-firewall-rules-thresholds': ['packageFirewall', '/rules/thresholds'],
    '/resolve/package-firewall-rules-timing': ['packageFirewall', '/rules/timing'],
    '/resolve/package-firewall-lists': ['packageFirewall', '/lists'],
    '/resolve/package-firewall-lists-deny': ['packageFirewall', '/lists/deny'],
    '/resolve/package-firewall-registries': ['packageFirewall', '/registries'],
    '/resolve/package-firewall-setup': ['packageFirewall', '/setup'],

    // ── AI Firewall: one page per job ──────────────────────────────────────
    '/resolve/ai-firewall': ['aiFirewall', '/'],
    '/resolve/ai-firewall-connect': ['aiFirewall', '/connect'],
    '/resolve/ai-firewall-models': ['aiFirewall', '/models'],
    '/resolve/ai-firewall-content-rules': ['aiFirewall', '/content-rules'],
    '/resolve/ai-firewall-agents': ['aiFirewall', '/agents'],
    '/resolve/ai-firewall-agent-rules': ['aiFirewall', '/agent-rules'],
    '/resolve/ai-firewall-agent-rules-mcp': ['aiFirewall', '/agent-rules/mcp-servers'],
    '/resolve/ai-firewall-agent-rules-tools': ['aiFirewall', '/agent-rules/tools'],
    '/resolve/ai-firewall-agent-rules-skills': ['aiFirewall', '/agent-rules/skills'],
    '/resolve/ai-firewall-agent-rules-clients': ['aiFirewall', '/agent-rules/clients'],
    '/resolve/ai-firewall-agents-mcp': ['aiFirewall', '/agents/mcp-servers'],
    '/resolve/ai-firewall-agents-tools': ['aiFirewall', '/agents/tools'],
    '/resolve/ai-firewall-agents-skills': ['aiFirewall', '/agents/skills'],
    '/resolve/ai-firewall-agents-clients': ['aiFirewall', '/agents/clients'],
    '/resolve/ai-firewall-approvals': ['aiFirewall', '/approvals'],
    '/resolve/ai-firewall-approvals-history': ['aiFirewall', '/approvals/history'],
    '/resolve/ai-firewall-requests': ['aiFirewall', '/requests'],

    // ── Malscan: one page per job ──────────────────────────────────────────
    '/resolve/malscan': ['malscan', '/'],
    '/resolve/malscan-scans': ['malscan', '/scans'],

    // One result: a scan named by `?id=`, or a threat named by `?cveId=` (the
    // case page that was on Resolve). They share the address (QUERY_PAGES).
    '/resolve/malscan-case': ['malscan', '/case'],
    '/resolve/malware-threat': ['malscan', '/case'],
    '/resolve/malscan-analysis-model': ['malscan', '/analysis-model'],
    '/resolve/malscan-deeper-analysis': ['malscan', '/deeper-analysis'],
    '/resolve/malscan-setup': ['malscan', '/setup'],
    '/resolve/malscan-files': ['malscan', '/files'],
    '/resolve/malscan-hunt': ['malscan', '/hunt'],
    '/resolve/malscan-actors': ['malscan', '/actors'],
    '/resolve/malscan-attacks': ['malscan', '/attacks'],
    '/resolve/malscan-rules': ['malscan', '/rules'],
    '/resolve/malscan-blocks': ['malscan', '/blocks'],
    '/resolve/malscan-exposed': ['malscan', '/exposed'],
    '/resolve/malscan-removals': ['malscan', '/removals'],

    // Pages that moved here from Resolve, Guardian and the Package Firewall.
    '/resolve/malware': ['malscan', '/detections'],
    '/resolve/threat-actor': ['malscan', '/actor'],
    '/resolve/malware-verdicts': ['malscan', '/verdicts'],
    '/resolve/malware-verdicts-indicators': ['malscan', '/indicators'],
    '/resolve/malware-verdicts-activity': ['malscan', '/activity'],
    '/resolve/stix-catalog': ['malscan', '/published-indicators'],

    // ── Access Broker ──────────────────────────────────────────────────────
    '/resolve/access-broker': ['accessBroker', '/'],
    '/resolve/access-broker-my-apps': ['accessBroker', '/my-apps'],
    '/resolve/access-broker-requests': ['accessBroker', '/requests'],
    '/resolve/access-broker-identities': ['accessBroker', '/identities'],
    '/resolve/access-broker-rules': ['accessBroker', '/rules'],
    '/resolve/access-broker-apps': ['accessBroker', '/apps'],
    '/resolve/access-broker-logs': ['accessBroker', '/logs'],
    '/resolve/access-broker-providers': ['accessBroker', '/providers'],
    '/resolve/access-broker-methods': ['accessBroker', '/methods'],
    '/resolve/access-broker-allow-lists': ['accessBroker', '/allow-lists'],
    '/resolve/access-broker-deny-lists': ['accessBroker', '/deny-lists'],

    // One list of the organisation: `?name=` to change it, `?use=` for a new one.
    '/resolve/access-broker-list': ['accessBroker', '/list'],
    '/resolve/access-broker-settings': ['accessBroker', '/settings'],
    '/resolve/access-broker-platform-iac': ['accessBroker', '/platform-iac'],
    '/resolve/access-broker-platform-drift': ['accessBroker', '/platform-drift'],

    // ── Admin (Vulnesis staff) ─────────────────────────────────────────────
    '/resolve/admin': ['admin', '/'],
    '/resolve/admin-org': ['admin', '/organisations'],
    '/resolve/admin-org/:tenant': ['admin', '/organisations/:tenant'],
    '/resolve/admin-ai': ['admin', '/ai'],
    '/resolve/admin-guardian': ['admin', '/guardian'],
    '/resolve/osm-manager': ['admin', '/osm'],
    '/resolve/admin-gcve-rules': ['admin', '/gcve-rules'],
    '/resolve/admin-review-crit': ['admin', '/review/crit'],
    '/resolve/admin-review-cwe': ['admin', '/review/cwe'],
    '/resolve/admin-review-cvss': ['admin', '/review/cvss'],
    '/resolve/admin-review-exploits': ['admin', '/review/exploits'],
    '/resolve/admin-review-cpe': ['admin', '/review/cpe'],
    '/resolve/admin-review-malware-iocs': ['admin', '/review/malware-iocs'],
    '/resolve/admin-review-malware-actors': ['admin', '/review/malware-actors'],
    '/resolve/admin-review-malware-lists': ['admin', '/review/malware-lists'],
    '/resolve/admin-malware-disputes': ['admin', '/review/malware-disputes'],
    '/resolve/admin-malware-held': ['admin', '/review/held-malware'],
    '/resolve/admin-malscan': ['admin', '/malware-sandboxes'],
    '/resolve/admin-review-detection-rules': ['admin', '/review/detection-rules'],
    '/resolve/admin-review-exploit-links': ['admin', '/review/exploit-links'],
    '/resolve/admin-review-gcve': ['admin', '/review/gcve'],
    '/resolve/admin-review-batch/:uuid': ['admin', '/review/batch/:uuid'],
}

/**
 * Pages that share their host and path with another page, and the query
 * parameter that names them. The address with that parameter is this page;
 * without it, or with an `id`, it is the other one.
 */
export const QUERY_PAGES: Record<string, string> = {
    '/resolve/malware-threat': 'cveId',
}

/**
 * Addresses a product console served and another console serves now, by the
 * console that served them: old path there, then the page's key. That console's
 * Worker answers each with a permanent redirect, the query kept
 * (worker/moved-pages.ts). The www redirects need nothing here: ROUTES gives them.
 */
export const MOVED: Partial<Record<HostKey, Record<string, string>>> = {
    resolve: {
        '/malware': '/resolve/malware',
        '/malware-threat': '/resolve/malware-threat',
        '/threat-actor': '/resolve/threat-actor',
    },
    guardian: {
        '/stix-catalog': '/resolve/stix-catalog',
    },
    packageFirewall: {
        '/malware-verdicts': '/resolve/malware-verdicts',
        '/malware-verdicts/indicators': '/resolve/malware-verdicts-indicators',
        '/malware-verdicts/activity': '/resolve/malware-verdicts-activity',
    },
}

/**
 * Pages whose tabs lived in the URL hash and are now pages of their own:
 * old path, then hash name to the tab's path on the product host.
 *
 * A server never sees a hash, so the www redirect sends such a link to the
 * product's root with the hash kept, and that console's router finishes the
 * move (`hashRedirect`).
 *
 * No page uses this today. The two firewalls did until each of their jobs
 * became a page with a key of its own in ROUTES; their tab hashes and the
 * older aliases were removed then, with no redirect.
 */
export const HASH_TABS: Record<string, Record<string, string>> = {}

/**
 * Retired paths that an older redirect already covers. The product console
 * that owns the target keeps that redirect at the OLD path, so the www rule is
 * a plain host swap and the translation (query rewrites, tab names) stays in
 * one place. A trailing `*` matches the path and everything under it.
 */
export const LEGACY: Record<string, HostKey> = {
    // Belai pages the Software Factory replaced (factory-links.ts).
    '/resolve/belai-overview': 'factory',
    '/resolve/belai-kanban*': 'factory',
    '/resolve/belai-agents': 'factory',
    '/resolve/belai-agent-creator': 'factory',
    '/resolve/belai-crew': 'factory',
    '/resolve/belai-sessions': 'factory',
    '/resolve/belai-session': 'factory',
    '/resolve/belai-project-settings': 'factory',
    '/resolve/belai-history': 'factory',
    '/resolve/belai-skills': 'factory',
    '/resolve/belai-prompts': 'factory',
    '/resolve/belai-processes': 'factory',
    '/resolve/belai-repos': 'factory',
    '/resolve/belai-providers': 'factory',
    '/resolve/belai-budgets': 'factory',
    '/resolve/belai-sandboxes': 'factory',

    // The dependency curator and container curation, now Safe Harbour (safe-harbour-links.ts).
    '/resolve/curator': 'resolve',
    '/resolve/container-curation*': 'resolve',

    // Runtime findings were /resolve/compute (runtime-links.ts).
    '/resolve/compute': 'resolve',

    // Admin pages folded into the AI page and the organisation workspace
    // (admin-ai-links.ts, admin-org.ts, strix-links.ts).
    '/resolve/admin-*': 'admin',
}
