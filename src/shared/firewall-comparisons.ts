// Rich data for the /compare/package-firewall-vs-<slug> SEO landing pages.
// Layers a feature-by-feature matrix, honest "their strengths", per-page SEO meta
// and an FAQ on top of the base competitor identity in ./firewall-competitors.ts.
// This is the single source of truth shared by the SSR render (src/ssr/pages.ts)
// and the Vue page (src/components/firewall/PackageFirewallComparePage.vue) - both
// must show the same matrix to avoid cloaking.
//
// Verdicts are deliberately factual and conservative: where a competitor partly
// covers a capability it is marked `partial` (never `no`), and every page lists
// what the competitor genuinely does well. Review with marketing before indexing.

import { FIREWALL_COMPETITORS, type FirewallCompetitor } from './firewall-competitors'
import { PACKAGE_FIREWALL_REGISTRY_COUNT } from './marketing-counts'

export type Verdict = 'yes' | 'partial' | 'no'

export interface CompareCell {
    v: Verdict
    /** Short qualifier shown under the glyph. */
    note?: string
    /** The vendor page the competitor verdict rests on. Required on every competitor cell. */
    sourceUrl?: string
    /** When the claim was last checked against sourceUrl, YYYY-MM-DD. */
    checked?: string
}

/** The date every competitor cell was last checked against its source. */
export const COMPETITOR_CLAIMS_CHECKED = '2026-11-05'

/** A vendor page a competitor claim is sourced from. */
export interface ClaimSource {
    url: string
    title: string
}

const S = {
    safechain: { url: 'https://github.com/AikidoSec/safe-chain', title: 'Aikido Safe Chain README' },
    socketFirewall: { url: 'https://docs.socket.dev/docs/socket-firewall-overview', title: 'Socket Firewall overview' },
    socketFirewallFree: { url: 'https://github.com/SocketDev/sfw-free', title: 'Socket Firewall Free README' },
    socketFix: { url: 'https://docs.socket.dev/docs/socket-fix', title: 'socket fix' },
    socketOwnership: { url: 'https://socket.dev/alerts/unstableOwnership', title: 'Socket alert: Unstable ownership' },
    socketUnmaintained: { url: 'https://socket.dev/alerts/unmaintained', title: 'Socket alert: Unmaintained' },
    jfrogConditions: { url: 'https://docs.jfrog.com/security/docs/list-of-available-conditions', title: 'JFrog Curation: list of available conditions' },
    jfrogPolicies: { url: 'https://docs.jfrog.com/security/docs/create-policies-1', title: 'JFrog Curation: create policies' },
    jfrogCurationApi: { url: 'https://jfrog.com/help/r/jfrog-rest-apis/create-curation-policy', title: 'JFrog REST API: create Curation policy' },
    jfrogRemote: { url: 'https://docs.jfrog.com/artifactory/docs/remote-repositories', title: 'JFrog Artifactory: remote repositories' },
    jfrogXray: { url: 'https://jfrog.com/xray/', title: 'JFrog Xray' },
    jfrogPricing: { url: 'https://jfrog.com/pricing/', title: 'JFrog pricing' },
    devguardProxy: { url: 'https://devguard.org/dependency-proxy', title: 'DevGuard dependency firewall' },
    devguardRisk: { url: 'https://docs.devguard.org/explanations/core-concepts/risk-scoring', title: 'DevGuard risk scoring' },
    devguardHome: { url: 'https://devguard.org/', title: 'DevGuard' },
} satisfies Record<string, ClaimSource>

const SOURCE_TITLES: Record<string, string> = Object.fromEntries(Object.values(S).map(x => [x.url, x.title]))

const cite = (src: ClaimSource): Pick<CompareCell, 'sourceUrl' | 'checked'> => ({ sourceUrl: src.url, checked: COMPETITOR_CLAIMS_CHECKED })

/** The distinct sources behind one competitor column, in row order, for the list under the table. */
export function comparisonSources(c: { cells: Record<string, CompareCell> }): ClaimSource[] {
    const urls = [...new Set(Object.values(c.cells).map(cell => cell.sourceUrl).filter((u): u is string => !!u))]

    return urls.map(url => ({ url, title: SOURCE_TITLES[url] ?? url }))
}

/** A capability row. The Vulnesis column is constant across every comparison. */
export interface CompareFeature {
    key: string
    label: string
    vulnetix: CompareCell
}

export const FIREWALL_COMPARE_FEATURES: CompareFeature[] = [
    { key: 'malware', label: 'Known-malware blocking', vulnetix: { v: 'yes', note: 'De-duplicated corpus: OSSF, OSV.dev, GitHub Advisory + first-party research' } },
    { key: 'malscan', label: 'Local malware scan of installed code', vulnetix: { v: 'yes', note: 'In-process malscan: STIX IOCs, install-script patterns & bad-hash detection over your node_modules / venv / vendor, runs offline' } },
    { key: 'registries', label: 'Registries covered', vulnetix: { v: 'yes', note: `${PACKAGE_FIREWALL_REGISTRY_COUNT}: npm, PyPI, Cargo, Go, Maven, NuGet, Docker/OCI, OS packages…` } },
    { key: 'cvss', label: 'CVSS / severity policy', vulnetix: { v: 'yes', note: 'Per-ecosystem CVSS threshold' } },
    { key: 'exploit', label: 'Exploit intelligence (EPSS, KEV, weaponized)', vulnetix: { v: 'yes', note: 'EPSS, Coalition ESS, CISA KEV, weaponized / active / PoC' } },
    { key: 'eol', label: 'End-of-life (EOL) blocking', vulnetix: { v: 'yes', note: 'Blocks unsupported, past-EOL packages' } },
    { key: 'badactor', label: 'Block a known-bad maintainer’s whole catalogue', vulnetix: { v: 'yes', note: 'Maintainer account or GPG / SSH signing-key match against the threat-actor graph, with no CVE and no malware verdict required' } },
    { key: 'denylist', label: 'Custom package deny-list', vulnetix: { v: 'yes', note: 'Per ecosystem, an exact version or the whole package; enforced in every mode, including observation; every change audited' } },
    { key: 'allowlist', label: 'Allow-list that waives policy blocks', vulnetix: { v: 'yes', note: 'Waives every policy-derived block, but never exact-version malware, a known-bad hash or a malscan verdict' } },
    { key: 'defaultdeny', label: 'Allow-list-only mode (default deny)', vulnetix: { v: 'yes', note: 'Org-wide or per ecosystem; falls back to normal enforcement if the allow-list is empty, so a half-finished rollout cannot halt every build' } },
    { key: 'observe', label: 'Observation mode before enforcing', vulnetix: { v: 'yes', note: 'Warn mode downgrades every block to a logged advisory with the would-be status on the wire; the deny-list still blocks' } },
    { key: 'cache', label: 'Caches artifacts / serves when upstream is down', vulnetix: { v: 'no', note: 'Streams from upstream with priority mirror failover; nothing is stored, so there is no cache to serve from' } },
    { key: 'autofix', label: 'Safe Harbour autofix to a clean version', vulnetix: { v: 'yes', note: 'Picks and applies the nearest safe version' } },
    { key: 'nolockin', label: 'No platform / Artifactory lock-in', vulnetix: { v: 'yes', note: 'Proxy in front of any package manager' } },
    { key: 'free', label: 'Free tier', vulnetix: { v: 'yes', note: 'pkg.go.dev API and AUR free forever' } },
]

interface RichComparison {
    /** Vendor short name for prose, e.g. "Aikido". */
    vendor: string
    /** Page <title> core (layout appends ", Vulnesis"). */
    title: string
    metaDescription: string
    /** Competitor-specific SEO terms; merged with FIREWALL_COMPETITOR_KEYWORDS. */
    brandedKeywords: string
    /** One-line positioning under the H1. */
    heroSub: string
    /** Fair, honest list of what the competitor genuinely does well. */
    theirStrengths: string[]
    /** Competitor column of the matrix, keyed by CompareFeature.key. */
    cells: Record<string, CompareCell>
    faq: { q: string; a: string }[]
}

const RICH: Record<string, RichComparison> = {
    'aikido-safechain': {
        vendor: 'Aikido',
        title: 'Package Firewall vs Aikido SafeChain',
        metaDescription: `Aikido SafeChain blocks malicious npm and PyPI packages at install. The Vulnesis Package Firewall does that across ${PACKAGE_FIREWALL_REGISTRY_COUNT} registries and adds EOL, exploit-intel policy and Safe Harbour autofix.`,
        brandedKeywords: 'Aikido SafeChain alternative, Aikido SafeChain vs Vulnesis, Aikido SafeChain vs Package Firewall, Aikido Security alternative, SafeChain npm malware, Aikido package firewall',
        heroSub: `The Aikido SafeChain alternative that blocks malicious packages across ${PACKAGE_FIREWALL_REGISTRY_COUNT} registries, beyond JavaScript and Python, and adds CVSS, EOL and exploit-intelligence policy plus Safe Harbour autofix.`,
        theirStrengths: [
            'Free and frictionless: shell aliases wrap npm, pnpm, yarn, pip and more, with no token needed.',
            'Install-time malware interception for JavaScript and Python projects, plus a minimum package age that holds new releases for 48 hours by default.',
            'Part of the broader Aikido platform if you also want SAST, DAST and SCA.',
        ],
        cells: {
            malware: { v: 'yes', note: 'Blocks known-malicious packages against Aikido Intel', ...cite(S.safechain) },
            malscan: { v: 'partial', note: 'Inspects each download through a local proxy; not a scan of the bytes already installed', ...cite(S.safechain) },
            registries: { v: 'partial', note: 'npm, yarn, pnpm, bun and rush, plus pip, uv, poetry, pipx and pdm', ...cite(S.safechain) },
            cvss: { v: 'no', note: 'Gates on malware and package age; no CVE or CVSS gate documented', ...cite(S.safechain) },
            exploit: { v: 'no', note: 'No EPSS or KEV gate documented', ...cite(S.safechain) },
            eol: { v: 'no', note: 'No end-of-life gate documented', ...cite(S.safechain) },
            badactor: { v: 'no', note: 'Gates on the malware verdict for a package, not on maintainer identity', ...cite(S.safechain) },
            denylist: { v: 'no', note: 'Blocks what Aikido Intel flags; no org-authored deny-list documented', ...cite(S.safechain) },
            allowlist: { v: 'partial', note: 'Exclusions waive only the minimum package age check', ...cite(S.safechain) },
            defaultdeny: { v: 'no', note: 'No default-deny mode documented', ...cite(S.safechain) },
            observe: { v: 'no', note: 'Prompts you to exit when malware is found; no observe-only mode documented', ...cite(S.safechain) },
            cache: { v: 'no', note: 'Local proxy that inspects downloads; no artifact cache documented', ...cite(S.safechain) },
            autofix: { v: 'no', note: 'Blocks; no autofix to a safe version documented', ...cite(S.safechain) },
            nolockin: { v: 'yes', note: 'Standalone CLI and local proxy', ...cite(S.safechain) },
            free: { v: 'yes', note: 'Free to use, no token required', ...cite(S.safechain) },
        },
        faq: [
            { q: 'Is Vulnesis a good Aikido SafeChain alternative?', a: `Yes. SafeChain blocks malicious JavaScript and Python packages at install; the Vulnesis Package Firewall does the same across ${PACKAGE_FIREWALL_REGISTRY_COUNT} registries and adds CVSS, EPSS, CISA KEV, end-of-life and exploit-maturity policy, plus Safe Harbour autofix to a known-clean version.` },
            { q: 'Does Vulnesis only cover JavaScript and Python like SafeChain?', a: `No. SafeChain wraps JavaScript and Python package managers; Vulnesis proxies ${PACKAGE_FIREWALL_REGISTRY_COUNT} registries including npm, PyPI, Cargo, Go, Maven, NuGet, Docker/OCI and OS packages.` },
            { q: 'What does Vulnesis add beyond malware blocking?', a: 'Configurable policy on severity (CVSS), exploitation probability (EPSS), exploit availability (Coalition ESS), CISA KEV, end-of-life status and exploit maturity, plus Safe Harbour autofix, which SafeChain does not offer.' },
            { q: 'Can I deny a package SafeChain considers clean?', a: 'Not with SafeChain, which enforces the Aikido Intel malware verdict. Vulnesis keeps a per-ecosystem deny-list you author yourself, scoped to an exact version or the whole package. It is enforced in every mode, including observation mode, so an incident response is one entry rather than a wait for a feed to catch up.' },
            { q: 'Can I block everything a compromised maintainer publishes?', a: 'Yes. Vulnesis matches a package’s maintainer account, and its GPG or SSH signing-key fingerprint, against a threat-actor graph, and blocks that maintainer’s whole catalogue, with no CVE and no malware verdict needed. SafeChain gates on the malware verdict for a specific package.' },
        ],
    },
    socket: {
        vendor: 'Socket',
        title: 'Package Firewall vs Socket',
        metaDescription: `Socket detects and alerts on risky package behaviour. The Vulnesis Package Firewall turns that into enforceable policy (CVSS, EPSS, KEV, EOL) plus Safe Harbour autofix, across ${PACKAGE_FIREWALL_REGISTRY_COUNT} registries.`,
        brandedKeywords: 'Socket alternative, Socket.dev alternative, Socket Firewall alternative, Socket vs Vulnesis, sfw alternative, Socket security alternative, Socket dependency firewall',
        heroSub: 'The Socket alternative that turns supply-chain detection into enforceable install-time policy (CVSS, EPSS, CISA KEV, EOL) with a de-duplicated malware corpus and Safe Harbour autofix.',
        theirStrengths: [
            'AI-based threat detection that warns on suspicious packages, alongside confirmed-malware blocking.',
            'socket fix upgrades vulnerable dependencies and, in CI, opens a pull request per vulnerability.',
            'A free firewall for npm, PyPI and Cargo, with Enterprise adding Go, Maven, RubyGems and NuGet.',
        ],
        cells: {
            malware: { v: 'yes', note: 'Blocks confirmed malware and warns on AI-detected threats', ...cite(S.socketFirewall) },
            malscan: { v: 'partial', note: 'Checks packages against Socket analysis as they download; not an offline scan of your installed bytes', ...cite(S.socketFirewall) },
            registries: { v: 'partial', note: 'Free: npm, yarn, pnpm, pip, uv and cargo. Enterprise adds Go, Maven, Gradle, RubyGems and NuGet; no OS packages documented', ...cite(S.socketFirewall) },
            cvss: { v: 'partial', note: 'Enterprise policy can act on packages with CVEs; Free blocks malware', ...cite(S.socketFirewall) },
            exploit: { v: 'no', note: 'No EPSS or KEV gate documented', ...cite(S.socketFirewall) },
            eol: { v: 'partial', note: 'An Unmaintained alert flags stale packages; no end-of-life block documented in the firewall', ...cite(S.socketUnmaintained) },
            badactor: { v: 'partial', note: 'Alerts when a new collaborator starts publishing (Unstable ownership); not a threat-actor catalogue block', ...cite(S.socketOwnership) },
            denylist: { v: 'partial', note: 'Configurable security policies on Firewall Enterprise; no per-package deny-list documented', ...cite(S.socketFirewall) },
            allowlist: { v: 'partial', note: 'Enterprise allow-list overrides a blocking decision for a named package', ...cite(S.socketFirewall) },
            defaultdeny: { v: 'no', note: 'No default-deny mode documented', ...cite(S.socketFirewall) },
            observe: { v: 'partial', note: 'Free warns on AI-detected threats and blocks confirmed malware; no observe-only mode documented', ...cite(S.socketFirewall) },
            cache: { v: 'no', note: 'No artifact cache documented', ...cite(S.socketFirewallFree) },
            autofix: { v: 'partial', note: 'socket fix upgrades vulnerable dependencies, with a pull request per vulnerability in CI; the firewall does not apply a fix', ...cite(S.socketFix) },
            nolockin: { v: 'yes', note: 'Wraps the package manager command; no repository manager needed', ...cite(S.socketFirewallFree) },
            free: { v: 'yes', note: 'Socket Firewall Free, no paid plan required', ...cite(S.socketFirewall) },
        },
        faq: [
            { q: 'How is Vulnesis different from Socket?', a: 'Socket analyses package behaviour and alerts on suspicious signals. Vulnesis turns that into enforceable install-time policy, gating on CVSS, EPSS, Coalition ESS, CISA KEV, end-of-life and exploit maturity against a de-duplicated malware corpus, and remediates with Safe Harbour autofix instead of only warning.' },
            { q: 'Does Vulnesis block at install like Socket Firewall (sfw)?', a: `Yes. The Vulnesis Package Firewall is a proxy in front of ${PACKAGE_FIREWALL_REGISTRY_COUNT} registries that returns an HTTP 403 with a reason when a request violates your policy, then streams clean packages from upstream mirrors.` },
            { q: 'Can Vulnesis fix a vulnerable dependency as well as flag it?', a: 'Yes. Safe Harbour resolves the safest, latest, stable or rolling version that clears the finding and autofixes to it. Socket upgrades vulnerable dependencies with socket fix and a pull request; its firewall does not apply a fix.' },
            { q: 'Socket Firewall Enterprise has an allow-list. How is the Vulnesis one different?', a: 'Socket’s allow-list overrides a blocking decision for a named package. Vulnesis runs both directions, an allow-list and a deny-list, per ecosystem, scoped to an exact version or the whole package, with an audit row per change and a last-seen timestamp so stale waivers surface for review. And a Vulnesis allow entry deliberately cannot waive exact-version malware, a known-bad artefact hash or a malscan verdict: the escape hatch stops short of the things that should never be overridden.' },
            { q: 'Can I run Vulnesis in observation mode before I enforce it?', a: 'Yes. Warn mode downgrades every block to a logged advisory and still emits the reason and the status that would have been returned, so you can measure the blast radius against a live build fleet before switching to enforcement. The deny-list keeps blocking throughout, because the packages you have explicitly forbidden are not the ones you are still measuring.' },
        ],
    },
    jfrog: {
        vendor: 'JFrog',
        title: 'Package Firewall vs JFrog Artifactory, Curation & Xray',
        metaDescription: 'JFrog Artifactory stores and caches packages, Curation gates them and Xray scans them. The Vulnesis Package Firewall needs no Artifactory, proxies any package manager, and adds KEV and exploit intel, threat-actor attribution and Safe Harbour autofix.',
        brandedKeywords: 'JFrog Artifactory alternative, JFrog Curation alternative, JFrog Xray alternative, Artifactory package blocking alternative, Artifactory remote repository alternative, JFrog Artifactory vs Vulnesis, JFrog Curation vs Vulnesis, JFrog Xray vs Vulnesis, Artifactory firewall alternative',
        heroSub: 'The JFrog alternative with no Artifactory to run: a firewall in front of any package manager that adds exploit-intelligence policy, threat-actor maintainer attribution and Safe Harbour autofix.',
        theirStrengths: [
            'Artifactory is a genuine repository manager: remote repositories cache every artefact they proxy, so builds keep working when an upstream registry is down or has yanked a version.',
            'Include / exclude patterns on a remote repository give a real default-deny allow-list of what may be pulled at all.',
            'Deep, mature SCA and broad ecosystem coverage through Xray.',
            'Curation conditions for end-of-life, immature and aged versions, plus dry-run policies to measure a rule before it blocks.',
            'Contextual / applicability analysis to cut false positives on CVEs.',
            'A natural fit if your org already runs everything through Artifactory.',
        ],
        cells: {
            malware: { v: 'yes', note: 'Curation Malicious package condition, from JFrog Security Research', ...cite(S.jfrogConditions) },
            malscan: { v: 'partial', note: 'Xray scans the artefacts stored in Artifactory; scoped to what you host, not to an arbitrary working tree', ...cite(S.jfrogXray) },
            registries: { v: 'yes', note: 'Broad, via Artifactory remote repositories; Curation covers npm, PyPI, Maven, Go, NuGet, Gems, Conan, Gradle, Docker and more', ...cite(S.jfrogCurationApi) },
            cvss: { v: 'yes', note: 'Curation CVE with CVSS condition', ...cite(S.jfrogConditions) },
            exploit: { v: 'partial', note: 'EPSS can relax the CVSS condition; no KEV or exploit-availability gate documented', ...cite(S.jfrogConditions) },
            eol: { v: 'yes', note: 'Curation End of Life condition, for versions JFrog Catalog marks as end of life', ...cite(S.jfrogConditions) },
            badactor: { v: 'no', note: 'No Curation condition on maintainer identity', ...cite(S.jfrogConditions) },
            denylist: { v: 'yes', note: 'Block packages listed by Catalog labels, or a named CVE', ...cite(S.jfrogConditions) },
            allowlist: { v: 'yes', note: 'Policy waivers for specific packages or versions', ...cite(S.jfrogPolicies) },
            defaultdeny: { v: 'yes', note: 'Allow only packages listed by Catalog labels', ...cite(S.jfrogConditions) },
            observe: { v: 'yes', note: 'Dry-run policies write audit logs and never block', ...cite(S.jfrogCurationApi) },
            cache: { v: 'yes', note: 'Remote repositories cache every artefact they proxy, and offline mode serves only what is already cached', ...cite(S.jfrogRemote) },
            autofix: { v: 'no', note: 'Curates and blocks; no autofix to a safe version documented', ...cite(S.jfrogPolicies) },
            nolockin: { v: 'no', note: 'Curation gates Artifactory remote repositories, so it needs the JFrog Platform', ...cite(S.jfrogCurationApi) },
            free: { v: 'no', note: 'No free plan listed; Curation is a priced extra on Enterprise X and Enterprise+, or part of a security bundle', ...cite(S.jfrogPricing) },
        },
        faq: [
            { q: 'Do I need Artifactory to use the Vulnesis Package Firewall?', a: 'No. JFrog Curation gates packages entering Artifactory and Xray scans artefacts within the JFrog Platform. Vulnesis is a standalone proxy in front of any package manager, with no Artifactory required.' },
            { q: 'Is Vulnesis a JFrog Curation alternative?', a: 'Yes. Both block risky packages by policy, including end-of-life versions. Vulnesis adds exploit-intelligence gating (CISA KEV, weaponized, exploit availability), threat-actor maintainer blocking and Safe Harbour autofix, and the pkg.go.dev API and AUR are free on every plan.' },
            { q: 'How does Vulnesis compare to Xray for vulnerabilities?', a: 'Both gate on CVE severity, and Curation can relax its CVSS condition by EPSS. Vulnesis also gates on exploit availability (Coalition ESS) and CISA KEV status, then autofixes to a clean version with Safe Harbour.' },
            { q: 'Does the Vulnesis Package Firewall cache packages the way an Artifactory remote repository does?', a: 'No, and this is the clearest difference between the two products. Artifactory is a repository manager: it stores every artefact it proxies and its offline mode will serve that cache with no upstream at all. Vulnesis streams from upstream and stores nothing, so availability comes from trying your configured mirrors in priority order rather than from a local copy. If you need builds to survive a dead registry, you need a cache, and Artifactory is a legitimate answer.' },
            { q: 'Can I run the Vulnesis Package Firewall in front of Artifactory?', a: 'Yes, and it is the combination we would suggest if you already run Artifactory. Point a Vulnesis upstream mirror at your Artifactory remote repository: Artifactory keeps the cache and the offline resilience, and Vulnesis applies malware, exploit-intelligence, end-of-life, threat-actor and curation-list policy in front of it. You are not choosing between the artefact store and the policy layer.' },
            { q: 'Both have allow-lists and deny-lists. What is different?', a: 'Curation blocks a package from external sources and from the cache alike, which is strong. Vulnesis scopes each entry to an ecosystem and either an exact version or the whole package, records an append-only audit row for every change, stamps a last-seen timestamp when the entry actually stops or permits traffic, and surfaces entries nobody has reviewed or used inside your staleness window. The list is designed to be pruned, not just written.' },
        ],
    },
    devguard: {
        vendor: 'DevGuard',
        title: 'Package Firewall vs DevGuard',
        metaDescription: 'DevGuard is an open-source DevSecOps platform with SCA, risk scoring and a dependency firewall. The Vulnesis Package Firewall is a managed install-time firewall with a malware corpus, exploit intel and Safe Harbour autofix.',
        brandedKeywords: 'DevGuard alternative, DevGuard vs Vulnesis, open source package firewall, DevGuard SCA alternative, devguard.dev alternative, l3montree DevGuard',
        heroSub: `The DevGuard alternative with nothing to self-host: a managed install-time firewall across ${PACKAGE_FIREWALL_REGISTRY_COUNT} registries with a de-duplicated malware corpus, exploit intelligence and Safe Harbour autofix.`,
        theirStrengths: [
            'Open source under AGPL-3.0 and self-hostable: full control, no vendor lock-in.',
            'A dependency firewall for npm, Go, PyPI, Maven, Composer and OCI images, with an on-disk cache checked against SHA-256 on every read.',
            'Plain-text rules in gitignore syntax, scoped to an organisation, project or repository, including deny-by-default rule sets.',
            'A minimum release age that holds new versions until they have been published for a set period.',
            'Risk scores that combine context-adjusted CVSS, EPSS and dependency depth.',
        ],
        cells: {
            malware: { v: 'yes', note: 'Checks OSV malicious-package advisories before serving a package', ...cite(S.devguardProxy) },
            malscan: { v: 'partial', note: 'Scores known vulnerabilities in your dependencies; not an in-process scan of installed bytes', ...cite(S.devguardRisk) },
            registries: { v: 'partial', note: 'npm, Go, PyPI, Maven, Composer and OCI images; no OS packages documented', ...cite(S.devguardProxy) },
            cvss: { v: 'yes', note: 'Context-adjusted CVSS in its risk score', ...cite(S.devguardRisk) },
            exploit: { v: 'partial', note: 'EPSS feeds the risk score; no KEV gate documented', ...cite(S.devguardRisk) },
            eol: { v: 'no', note: 'No end-of-life gate documented', ...cite(S.devguardProxy) },
            badactor: { v: 'no', note: 'Rules match package names, not maintainer identity', ...cite(S.devguardProxy) },
            denylist: { v: 'yes', note: 'Plain-text rules in gitignore syntax, per organisation, project or repository', ...cite(S.devguardProxy) },
            allowlist: { v: 'partial', note: 'Exceptions with ! in the same rules; no waiver audit trail documented', ...cite(S.devguardProxy) },
            defaultdeny: { v: 'yes', note: 'Deny-by-default rule sets that allow named packages', ...cite(S.devguardProxy) },
            observe: { v: 'no', note: 'No warn-only mode documented; known-bad releases are refused', ...cite(S.devguardProxy) },
            cache: { v: 'yes', note: 'Caches packages on disk and checks each read against its SHA-256', ...cite(S.devguardProxy) },
            autofix: { v: 'no', note: 'No autofix to a safe version documented', ...cite(S.devguardProxy) },
            nolockin: { v: 'yes', note: 'Open source and self-hostable (you run the infra)', ...cite(S.devguardProxy) },
            free: { v: 'yes', note: 'Open source under AGPL-3.0', ...cite(S.devguardHome) },
        },
        faq: [
            { q: 'How does Vulnesis compare to DevGuard?', a: `DevGuard is an open-source DevSecOps platform you can self-host, with SCA, risk scoring and a dependency firewall. Vulnesis is a managed service that pairs a de-duplicated malware corpus and exploit intelligence with a ${PACKAGE_FIREWALL_REGISTRY_COUNT} registry install-time firewall and Safe Harbour autofix, with no infrastructure to run.` },
            { q: 'Is there an open-source package firewall like DevGuard?', a: 'DevGuard is open-source and self-hostable. Vulnesis is managed: you point your package manager at the firewall and get a malware corpus, exploit intel, EOL policy and autofix without running or maintaining any servers.' },
            { q: 'Does DevGuard block packages at install time?', a: `Yes. DevGuard's dependency firewall covers npm, Go, PyPI, Maven, Composer and OCI images, refuses known-malicious releases, and applies your allow and deny rules and a minimum release age. Vulnesis covers ${PACKAGE_FIREWALL_REGISTRY_COUNT} registries, adds CVSS, CISA KEV, weaponized and end-of-life gating and threat-actor maintainer attribution, and runs as a managed service with nothing to host.` },
            { q: 'Can I keep a custom allow-list and deny-list in either tool?', a: 'Both express curation as policy. DevGuard does it in gitignore-style rule files scoped to an organisation, project or repository. Vulnesis keeps per-ecosystem allow and deny lists in the Resolve Platform with an append-only audit trail, a last-seen timestamp per entry and a staleness review queue, so a waiver added during an incident two years ago surfaces for re-approval instead of quietly persisting.' },
        ],
    },
}

export interface FirewallComparison extends FirewallCompetitor, RichComparison {}

export const FIREWALL_COMPARISONS: FirewallComparison[] = FIREWALL_COMPETITORS.map(c => ({ ...c, ...RICH[c.slug] }))

export const getComparisonBySlug = (slug: string): FirewallComparison | undefined =>
    FIREWALL_COMPARISONS.find(c => c.slug === slug)

// Hub page (/compare/package-firewall-alternatives) copy.
export const FIREWALL_ALTERNATIVES_HUB = {
    title: 'Package Firewall alternatives: Vulnesis vs Aikido SafeChain, Socket, JFrog & DevGuard',
    metaDescription: 'Compare the Vulnesis Package Firewall with Aikido SafeChain, Socket, JFrog Artifactory and DevGuard across malware corpus, registries, EOL and exploit-intel policy, and Safe Harbour autofix.',
    keywords: 'package firewall alternatives, dependency firewall comparison, supply chain firewall comparison, Aikido SafeChain vs Socket vs JFrog vs DevGuard, best package firewall, malicious package blocking comparison',
}
