import { PACKAGE_FIREWALL_REGISTRY_COUNT } from './marketing-counts'
// Single source of truth for the "how the Vulnesis Package Firewall compares"
// content. Imported by BOTH the SSR worker (src/ssr/pages.ts, served to crawlers)
// and the human-facing Vue pages (src/components/firewall/FirewallCompareSection.vue),
// so the comparison shown to bots and to people stays identical - anything served
// only to crawlers would count as cloaking.
//
// Every row is deliberately factual: it states what the competitor product actually
// does and where the Vulnesis Package Firewall differs, rather than disparaging it.

export interface FirewallCompetitor {
    /** URL slug for the /compare/package-firewall-vs-<slug> page. */
    slug: string
    /** Competitor product name, as people search for it. */
    name: string
    /** What the product is, in one line. */
    product: string
    /** What it primarily focuses on. */
    theyFocus: string
    /** Where the Vulnesis Package Firewall is different / stronger. */
    vulnetixEdge: string
}

export const FIREWALL_COMPETITORS: FirewallCompetitor[] = [
    {
        slug: 'aikido-safechain',
        name: 'Aikido SafeChain',
        product: 'A free CLI that wraps npm / pnpm / yarn to block known-malicious packages at install time.',
        theyFocus: 'Malware interception for JavaScript package managers.',
        vulnetixEdge: `Vulnesis firewalls ${PACKAGE_FIREWALL_REGISTRY_COUNT} registries (beyond JavaScript) and layers 12 configurable policies (CVSS, EPSS, Coalition ESS, CISA KEV, end-of-life, exploit maturity) on top of malware blocking, then offers Safe Harbour autofix to a known-clean version.`,
    },
    {
        slug: 'socket',
        name: 'Socket',
        product: 'Socket.dev and Socket Firewall (sfw): behavioural / AI analysis of package signals such as install scripts, obfuscation and network access.',
        theyFocus: 'Detecting and alerting on suspicious package behaviour, mostly across npm and PyPI.',
        vulnetixEdge: 'Vulnesis adds policy-grade gating on CVSS, EPSS, Coalition ESS, CISA KEV, end-of-life and exploit maturity, draws on a de-duplicated malware corpus aggregated from OSSF Malicious Packages, OSV.dev and GitHub Advisory, and turns a block into a fix with Safe Harbour autofix, not just an alert.',
    },
    {
        slug: 'jfrog',
        name: 'JFrog Artifactory, Curation & Xray',
        product: 'Artifactory is a universal repository manager whose remote repositories cache upstream artefacts and can be restricted with include/exclude patterns; Curation gates packages on the way in; Xray scans stored artefacts for CVEs and licence issues.',
        theyFocus: 'Owning the binary as a stored, cached artefact (allow-list patterns, offline resilience and retention), with policy gating and SCA layered on for teams standardised on the JFrog Platform.',
        vulnetixEdge: 'Vulnesis needs no Artifactory because it proxies any package manager directly, and it adds end-of-life and exploit-intelligence policies, threat-actor maintainer attribution and Safe Harbour autofix, with the pkg.go.dev API and AUR free on every plan. Artifactory keeps the edge on artefact storage: it caches what it proxies and Vulnesis does not.',
    },
    {
        slug: 'devguard',
        name: 'DevGuard',
        product: 'An open-source DevSecOps platform covering SCA, SBOM, VEX and in-toto supply-chain attestations.',
        theyFocus: 'Self-hosted, open-source software-composition and supply-chain attestation.',
        vulnetixEdge: `Vulnesis pairs a managed VDB and de-duplicated malware corpus with exploit intelligence, a ${PACKAGE_FIREWALL_REGISTRY_COUNT} registry install-time firewall, and Safe Harbour autofix, with no infrastructure to run.`,
    },
]

// The three pillars that set the Vulnesis Package Firewall apart from every product above.
export interface FirewallDifferentiator {
    label: string
    title: string
    body: string
}

export const FIREWALL_DIFFERENTIATORS: FirewallDifferentiator[] = [
    {
        label: 'Largest malware corpus',
        title: 'One de-duplicated corpus, every major feed',
        body: 'The firewall checks each install against a malware corpus that aggregates OSSF Malicious Packages, OSV.dev malware advisories, GitHub Advisory and Vulnesis first-party research into one de-duplicated set: one of the largest in the industry, and broader than any single-feed scanner.',
    },
    {
        label: 'Most configurable',
        title: '12 policy controls, including EOL & exploit intelligence',
        body: 'Beyond malware, gate installs on CVSS, EPSS, Coalition ESS, CISA KEV, weaponized / active / PoC exploit maturity, bad-actor association, cooldown and version lag, plus end-of-life blocking that competitors do not offer. Tune every threshold per ecosystem.',
    },
    {
        label: 'Curation you can audit',
        title: 'Your own allow-list and deny-list, with a review queue',
        body: 'Signals decide most packages; you decide the rest. Keep per-ecosystem allow and deny lists scoped to an exact version or a whole package, each with an append-only audit trail, a last-seen timestamp recorded when the entry actually stops or permits traffic, and a staleness queue that surfaces waivers nobody has reviewed or used. An allow entry waives policy, never exact-version malware, a known-bad hash or a malscan verdict.',
    },
    {
        label: 'Roll out without an outage',
        title: 'Observe first, then enforce or default-deny',
        body: 'Warn mode downgrades every block to a logged advisory carrying the reason and the status that would have been returned, so you can measure blast radius against a live build fleet before enforcing. Allow-list-only mode inverts the default so nothing installs without approval, and falls back to normal enforcement when the list is empty rather than halting every build. Set either org-wide or per ecosystem; the deny-list is enforced in all of them.',
    },
    {
        label: 'Safe Harbour autofix',
        title: 'Block, then fix',
        body: 'When a version is blocked, Safe Harbour resolves the safest, latest, stable or rolling version that clears the finding and autofixes to it. This remediation step is unique to Vulnesis, found nowhere else among package firewalls.',
    },
]

// Competitor SEO terms. Merged into each page's existing keyword set (de-duplicated)
// so the marketing pages that focus on, or CTA to, the Package Firewall rank for the
// searches people run when comparing tools.
export const FIREWALL_COMPETITOR_KEYWORDS = 'Aikido SafeChain, Aikido SafeChain alternative, Socket, Socket.dev, Socket Firewall, Socket alternative, DevGuard, DevGuard alternative, JFrog Artifactory, JFrog Artifactory alternative, JFrog Curation, JFrog Xray, JFrog Curation alternative, Artifactory package blocking, Artifactory remote repository cache, package firewall comparison, malicious package blocking, dependency firewall, package deny list, package allow list, block bad maintainer, malware corpus, end-of-life policy, exploit intelligence, EPSS, CISA KEV, safe harbour autofix, supply chain firewall'
