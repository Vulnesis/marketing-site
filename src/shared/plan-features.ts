// Frontend plan-entitlement registry, the single source of truth the plan
// components (PlanExplainer, PlanGate, PlanPip, UpgradeCta) read to decide what
// each vdb-* page unlocks at which tier, and to cross-check the server's
// `_entitlements` markers.
//
// Feature `key`s MUST match the backend feature identifiers exactly:
//   - vdb-site: api/internal/handler/entitlements.go  (FeatureMinTier)
//   - vdb-api:  internal/middleware/profields.go       (rule Feature)
// Tier names/labels come from the pricing catalogue (single source), never
// re-declared here.

import { GUARDIAN_SMALLEST_PACK, packPriceWords } from './guardian-packs'
import type { TierKey } from './pricing-catalogue'
import { consoleTiers, tierKeyOf } from './pricing-catalogue'
import type { AddonId } from './addons'
import { addonPackageFirewallEcosystems, freePackageFirewallEcosystems } from './package-firewall-config'

// Tier ordering: mirrors planRank in the Go backends.
export const TIER_ORDER: TierKey[] = ['community', 'pro', 'teams', 'enterprise']

export function planRank(tier: TierKey | string | null | undefined): number {
    const i = TIER_ORDER.indexOf((tier || 'community') as TierKey)
    
    return i < 0 ? 0 : i
}

/** Whether `have` satisfies the `min` tier. */
export function planMeets(have: TierKey | string | null | undefined, min: TierKey): boolean {
    return planRank(have) >= planRank(min)
}

// Human labels for the four tiers, sourced from the pricing catalogue so the
// plan UI and the /pricing page can never drift.
export const tierLabels: Record<TierKey, string> = consoleTiers.reduce((acc, p) => {
    acc[tierKeyOf(p.slug)] = p.name
    
    return acc
}, {} as Record<TierKey, string>)

/** The plan badge in the console chrome: the tier's name (Business, not the `teams` key), upper-cased like a chip. */
export const planBadge = (plan: string | null | undefined): string => {
    const key = plan || `community`

    return (tierLabels[key as TierKey] ?? key).toUpperCase()
}

export interface PlanSection {

    /** Feature key, matches the backend marker feature. */
    key: string

    /** Short label shown in the explainer and section pip. */
    label: string

    /** Minimum tier that unlocks this section. */
    requiredPlan: TierKey

    /** One-line explanation of what the tier unlocks on this page. */
    description: string

    /**
     * Set when the tier is enforced somewhere other than vdb-site's
     * FeatureMinTier (pinned in plan-feature-tiers.json): vdb-api's Pro field
     * rules, the package firewall proxy, or the Guardian Worker (siem
     * worker/src/plan.ts GUARDIAN_MIN). A paid section without it must
     * match the pinned catalogue (plan-pages.test.ts).
     */
    enforcedBy?: 'vdb-api' | 'package-firewall' | 'guardian-worker'

    /**
     * The paid add-on this section also needs (src/shared/addons.ts), shown in
     * the explainer's Add-ons row with its price. A section with an add-on and
     * the Community tier is the add-on alone (the Package Firewall registries);
     * with a higher tier it needs both. The tier test still applies, so set
     * `enforcedBy` where the add-on key is not in plan-feature-tiers.json.
     */
    addon?: AddonId
}

const communitySection = (key: string, label: string, description: string): PlanSection =>
    ({ key, label, requiredPlan: 'community', description })

const ecosystemNames = (which: 'free' | 'addon'): string =>
    (which === 'free' ? freePackageFirewallEcosystems() : addonPackageFirewallEcosystems()).map(e => e.name).join(', ')

// End-of-life records from endoflife.date stay Community: that data is public,
// and an EOL warning is a safety message. Lifecycle data Vulnesis collects from
// vendor pages and feeds is Pro, and the server withholds it below Pro.
const EOL_VENDOR: PlanSection = {
    key: 'eol-vendor-lifecycle',
    label: 'Vendor end-of-life data',
    requiredPlan: 'pro',
    description: 'Lifecycle dates Vulnesis collects from vendor pages and feeds that endoflife.date does not carry.',
}

const SAFE_HARBOUR: PlanSection = {
    key: 'safe-harbour',
    label: 'Safe Harbour versions',
    requiredPlan: 'pro',
    description: 'Which version of each package has no known vulnerability, exploit or malware report.',
}

const CLOUD: PlanSection = {
    key: 'cloud-integrations',
    label: 'Cloud posture',
    requiredPlan: 'pro',
    description: 'Cloud configuration and workload findings from the cloud providers you connect, such as AWS or Cloudflare, correlated with the repositories that deploy them.',
}

const FACTORY_SECTIONS: PlanSection[] = [
    {
        key: 'pix-sandbox',
        label: 'Software Factory on one free host or a Keleustes Sandbox',
        requiredPlan: 'community',
        description: 'Run the Software Factory free on one self-hosted Belai host, or buy a Keleustes Sandbox on any plan and run it there. A sandbox is billed on its own, not by plan.',
    },
    {
        key: 'software-factory',
        label: 'Software Factory on more of your own hosts',
        requiredPlan: 'pro',
        description: 'Run the Software Factory on as many Belai hosts as you run yourself. Community includes one.',
    },
]

// Per-page section registry. Every console page in plan-pages.ts has an entry,
// free pages included: a page whose sections are all Community says so, rather
// than showing an empty ladder.
export const pagePlanFeatures: Record<string, PlanSection[]> = {
    // TEA Explorer. Split deliberately: a signed-in community user sees REAL
    // Insights data from the Vulnesis transparency log, because showing a mock
    // to someone who has an account teaches them nothing, and browses the
    // open-source catalogue and every record opened to them for real. What is
    // Pro is the organisation's own INTERNAL records, publishing,
    // and registering other organisations' TEA endpoints.
    'vdb-tea': [
        // Listed first, and at the lowest tier, because it is the one part of
        // TEA that is not ours to gate. A publisher's public records are
        // readable by anyone: that is what makes TEA an exchange rather than a
        // portal, and a pricing page that implied otherwise would be claiming a
        // restriction the protocol does not have. Two roots serve them, the
        // first-party one (www.vulnes.is/tea) and the open-source catalogue
        // (www.vulnes.is/tea/public), and both answer with no credential at all.
        // Signed out, the catalogue is limited per visitor. Signing in, on any
        // plan, adds the records publishers opened to every signed-in user.
        {
            key: 'tea-public',
            label: 'Open-source catalogue and public records',
            requiredPlan: 'community',
            description: 'Read any publisher’s public TEA records: products, releases, collections, SBOMs, VEX and download links. None of it needs an account, in the Explorer or over the API, and that includes the open-source catalogue. A free account adds the records publishers opened to every signed-in user.',
        },
        {
            key: 'tea-insights',
            label: 'Vulnesis Insights',
            requiredPlan: 'community',
            description: 'Real Insights data from the Vulnesis transparency log, and signing in is all it takes.',
        },
        {
            key: 'tea-publish',
            label: 'Publishing & sharing',
            requiredPlan: 'pro',
            description: 'Publish your own products, releases and artifacts, and choose who may read them: your organisation, named counterparties, any signed-in user, or anyone.',
        },
        {
            key: 'tea-explorer',
            label: 'Your own records & providers',
            requiredPlan: 'pro',
            description: 'Explore your own organisation’s internal records in the log (public records are open to everyone), and register other organisations’ TEA endpoints to browse theirs through the same client.',
        },
    ],
    // Guardian (the SIEM): search, alert rules, triggers and scheduled sends
    // over the organisation's AWS and Cloudflare logs. vdb-site
    // FeatureGuardian is Business (key teams) and above. Guardian is an
    // add-on to it: the Worker also needs an active ingest pack, so every
    // section here is locked by the Guardian gate (guardian-offer.ts), never
    // by the plan alone.
    'vdb-guardian': [
        {
            key: 'guardian-addon',
            label: 'Guardian add-on',
            requiredPlan: 'teams',
            enforcedBy: 'guardian-worker',
            addon: 'guardian',
            description: `Guardian is an add-on bought on the Business plan, in daily ingest packs from ${GUARDIAN_SMALLEST_PACK.label} (${GUARDIAN_SMALLEST_PACK.ingestGbPerDay} GB a day, ${packPriceWords(GUARDIAN_SMALLEST_PACK.priceCents)} a month). Business alone does not include it.`,
        },
        {
            key: 'guardian-search',
            label: 'Log search and Sigma',
            requiredPlan: 'teams',
            enforcedBy: 'guardian-worker',
            addon: 'guardian',
            description: 'Search AWS flow, DNS and CloudTrail logs and Cloudflare WAF, DNS, HTTP, Gateway and audit logs in the search language or in Sigma, save searches and graph the result.',
        },
        {
            key: 'guardian-rules',
            label: 'Alert rules',
            requiredPlan: 'teams',
            enforcedBy: 'guardian-worker',
            addon: 'guardian',
            description: 'Run your Sigma rules, Vulnesis countermeasures and SigmaHQ rules about every two minutes and route matches to Slack, Teams, Google Chat, webhooks or email.',
        },
        {
            key: 'guardian-triggers',
            label: 'Triggers, sends and investigation workflows',
            requiredPlan: 'teams',
            enforcedBy: 'guardian-worker',
            addon: 'guardian',
            description: 'Send a search on a schedule, or let it start a Software Factory investigation that checks AWS and Cloudflare read only and proposes a remediation.',
        },
    ],
    'vdb-threat-model': [
        {
            key: 'threat-model',
            label: 'Threat Model',
            requiredPlan: 'pro',
            description: 'Overlay an attack path on your tech-stack graph, annotate trust boundaries and secrets, and export OSCAL or an evidence pack.',
        },
    ],
    // Virtual patching and countermeasures. The rule COUNT is community on
    // purpose and so is not listed here: telling someone a deployable defence
    // exists for a vulnerability they have is the warning, and withholding the
    // warning would be withholding the safety message. What Pro buys is the
    // rule itself, and the ability to curate it into a feed their tooling
    // fetches.
    'vdb-virtual-patching': [
        {
            key: 'virtual-patches',
            label: 'Virtual patch rules',
            requiredPlan: 'pro',
            description: 'The rule text for Snort, Suricata, ModSecurity, nginx, AWS WAF, Cloudflare and layer 7 patterns, ready to deploy.',
        },
        {
            key: 'detection-rule-feeds',
            label: 'Virtual patch feeds',
            requiredPlan: 'pro',
            addon: 'soc_intelligence',
            description: 'Curate virtual patches into a published feed your sensor or edge fetches directly. Pro holds 1 feed per format, Business 50, and Enterprise has no cap.',
        },
        {
            key: 'detection-rules-catalog',
            label: 'Snort rule catalogue',
            requiredPlan: 'pro',
            description: 'Search every indexed Snort and Suricata rule by CVE linkage and source, and curate them into the same feeds.',
        },
        {
            key: 'waf-posture',
            label: 'WAF posture',
            requiredPlan: 'pro',
            description: 'Your web ACLs and their rules, which are blocking and which only count, managed rule group versions, logging configuration, and the internet-facing resources with no firewall in front of them.',
        },
    ],
    'vdb-countermeasures': [
        {
            key: 'countermeasures',
            label: 'Countermeasure rules',
            requiredPlan: 'pro',
            description: 'The rule text for Sigma, YARA, STIX and OpenIOC, ready to load into your SIEM, EDR or threat platform.',
        },
        {
            key: 'detection-rule-feeds',
            label: 'Countermeasure feeds',
            requiredPlan: 'pro',
            addon: 'soc_intelligence',
            description: 'Curate countermeasures into a published feed your SIEM or threat platform fetches directly. Pro holds 1 feed per format, Business 50, and Enterprise has no cap.',
        },
        {
            key: 'detection-rules-catalog',
            label: 'YARA rule catalogue',
            requiredPlan: 'pro',
            description: 'Search every indexed YARA rule by CVE linkage and source, and curate them into the same feeds.',
        },
    ],
    'vdb-kev': [
        {
            key: 'kev-org-overlap',
            label: 'KEV overlap',
            requiredPlan: 'pro',
            description: 'Which CISA/ENISA Known-Exploited CVEs intersect your findings.',
        },
    ],
    'vdb-safe-harbour': [
        {
            key: 'safe-harbour',
            label: 'Safe Harbour packages',
            requiredPlan: 'pro',
            description: 'Move the packages in your manifests to versions with no known vulnerability, exploit or malware report, regenerate or generate the lockfiles, and open one pull request.',
        },
        {
            key: 'container-curation',
            label: 'Safe Harbour containers',
            requiredPlan: 'pro',
            description: 'The base each of your images was built FROM, its equivalents on other registries, and a migration guide with pinned package versions.',
        },
    ],
    'vdb-container-curation': [
        {
            key: 'container-curation',
            label: 'Container curation',
            requiredPlan: 'pro',
            description: 'The base each of your images was built FROM, its equivalents on other registries, where it runs, and a migration guide with pinned package versions.',
        },
    ],
    'vdb-xdb': [
        {
            key: 'exploit-database',
            label: 'Exploit Database',
            requiredPlan: 'pro',
            description: 'Package and version search over every exploit source, the in-the-wild detection rules, and sightings.',
        },
        {
            key: 'exploit-archive',
            label: 'Archived exploit files',
            requiredPlan: 'pro',
            enforcedBy: 'vdb-api',
            description: 'Download the exploit file Vulnesis archived from its source, with its SHA-256. Available over the API.',
        },
    ],
    'vdb-bug-bounty': [
        {
            key: 'bug-bounty-org-overlap',
            label: 'Bounty overlap',
            requiredPlan: 'pro',
            description: 'Public bug-bounty reports that reference CVEs in your stack.',
        },
    ],
    'vdb-integrations': [
        {
            key: 'sensor-provisioning',
            label: 'Device management and threat intelligence',
            requiredPlan: 'pro',
            addon: 'soc_intelligence',
            description: 'MDM enrollment keys and threat intelligence connectors for sensor provisioning.',
        },
        {
            key: 'notification-integrations',
            label: 'Chat & issue delivery',
            requiredPlan: 'pro',
            description: 'Connect Slack, Discord, Google Chat and GitHub Issues, then route filtered finding digests with per-scope notification rules.',
        },
        {
            key: 'cloud-integrations',
            label: 'Cloud posture',
            requiredPlan: 'pro',
            description: 'Ingest cloud configuration and workload findings, correlated with the repositories that deploy them.',
        },
        {
            key: 'saas-integrations',
            label: 'Vendor platforms',
            requiredPlan: 'pro',
            description: 'Pull results from commercial scanning platforms (Snyk, Sonar, Wiz, Black Duck and the rest) into one queue.',
        },
        {
            key: 'registry-credentials',
            label: 'Registry logins',
            requiredPlan: 'pro',
            description: 'Connect container registries that need a login (Docker Hardened Images, Iron Bank, SUSE and others). Your login is used only for images the vendor publishes and your organisation uses.',
        },
    ],

    // Remediation campaigns. Pro rather than community because a campaign is not
    // another view of findings a community org can already see — it is the
    // commitment, the frozen denominator, and the evidence that the work
    // actually happened.
    'vdb-campaigns': [
        {
            key: 'campaigns',
            label: 'Remediation campaigns',
            requiredPlan: 'pro',
            description: 'Freeze a set of vulnerabilities, dependencies or repositories into a named push, define what "done" means, and burn it down against verifiable evidence rather than a claim.',
        },
    ],

    // Finding detail. The Vulnesis exploitability VERDICT is community — it is
    // a safety message, and withholding "we proved this is exploitable" would
    // be withholding the warning. Pro buys the artifact behind it: the runnable
    // reproduction to pin against the vulnerable version, confirm the bug, and
    // keep as a regression test after the upgrade.
    'vdb-finding': [
        {
            key: 'finding-detail',
            label: 'Finding detail and triage',
            requiredPlan: 'community',
            description: 'The finding, its evidence, the Vulnesis exploitability verdict, triage, VEX and a Strix session to fix it.',
        },
        {
            key: 'exploit-poc',
            label: 'Verified exploit proof-of-concept',
            requiredPlan: 'pro',
            description: 'Read the proof-of-concept Vulnesis wrote from the published patch. Reproduce the bug against your vulnerable version, confirm your upgrade closed it, then keep it as a regression test. Also available over the API.',
        },
        {
            key: 'detection-rules-catalog',
            label: 'Detection rule text',
            requiredPlan: 'pro',
            description: 'The text of the detection rules linked to this vulnerability, ready to load into your sensor.',
        },
        {
            key: 'cloud-integrations',
            label: 'Attack surface',
            requiredPlan: 'pro',
            description: 'Where the affected code runs in your cloud accounts, from the cloud posture integrations.',
        },
    ],
    'vdb-ai-inventory': [
        {
            key: 'ai-inventory',
            label: 'AI inventory',
            requiredPlan: 'community',
            description: 'The AI tools, SDKs and models each repository uses, from your AI-BOM scans.',
        },
        {
            key: 'ai-inventory-compliance',
            label: 'EU AI Act mapping',
            requiredPlan: 'pro',
            description: 'AI-BOM compliance evidence mapping for post-market monitoring.',
        },
        {
            key: 'compliance-reports',
            label: 'Compliance snapshots',
            requiredPlan: 'pro',
            description: 'Period-scoped compliance reports over your AI inventory.',
        },
    ],

    // AI Firewall. The gateway and the BYOK vault are community, because a
    // firewall you cannot route through is not a product. What a paid plan
    // buys is policy: which providers and models are permitted (Pro), and
    // screening what crosses the perimeter (Business).
    //
    // The keys match the backend exactly — vdb-site's entitlements.go and
    // vdb-api's ai_firewall_rules.go — and the gateway enforces the same
    // ladder at request time (ai-firewall's internal/plan), so a downgrade
    // stops enforcement rather than leaving a rule half-applied.
    'vdb-ai-firewall': [
        {
            key: 'ai-firewall-gateway',
            label: 'Gateway & BYOK vault',
            requiredPlan: 'community',
            description: 'Route every LLM call through guardrails.vulnes.is with your own provider keys, held KMS-encrypted and injected just in time. Includes the runtime AI inventory of the tools and MCP servers your agents carry.',
        },
        {
            key: 'ai-firewall-policy',
            label: 'Provider & model allow / deny',
            requiredPlan: 'pro',
            description: 'Say which providers your organisation may reach and which models it may call, enforced on every request.',
        },
        {
            key: 'ai-firewall-custom-providers',
            label: 'Custom providers',
            requiredPlan: 'pro',
            description: 'Route to any server that speaks one of the gateway protocols, under the same policy, guardrails and logging as the built-in providers.',
        },
        {
            key: 'inference-logging',
            label: 'Inference logging',
            requiredPlan: 'pro',
            description: 'Persist per-request inference metadata for audit and analytics. Never prompts or completions.',
        },
        {
            key: 'ai-firewall-guardrails',
            label: 'Guardrails & agent governance',
            requiredPlan: 'teams',
            description: 'Screen every request for secrets and PII, and govern the tools, MCP servers, skills and clients your coding agents carry.',
        },
    ],
    'vdb-eu-ai-act': complianceSections(),
    'vdb-nist-ai-rmf': complianceSections(),
    'vdb-iso-42001': complianceSections(),
    'vdb-owasp-top-10': complianceSections(),
    'vdb-compliance-targets': complianceSections(),
    'vdb-pci-dss': complianceSections(),
    'vdb-coverage': complianceSections(),
    'vdb-exposure': complianceSections(),
    'vdb-eu-cra': complianceSections(),
    'vdb-iso-27001': complianceSections(),
    'vdb-owasp-dsomm': complianceSections(),
    'vdb-members': [
        {
            key: 'team-management',
            label: 'Team management',
            requiredPlan: 'teams',
            description: 'Invite members, allocate API keys and manage roles.',
        },
    ],
    'vdb-usage': [
        {
            key: 'usage-analytics',
            label: 'Team usage analytics',
            requiredPlan: 'teams',
            description: 'Per-member request breakdown and org-wide usage analytics.',
        },
    ],
    'vdb-logs': [
        {
            key: 'usage-analytics',
            label: 'Member audit filters',
            requiredPlan: 'teams',
            description: 'Filter API usage and its charts by member key for Business and Enterprise accounts.',
        },
        {
            key: 'inference-logging',
            label: 'Inference logging',
            requiredPlan: 'pro',
            description: 'Turn on AI Firewall inference logging. Reading the inference and Keleustes Sandbox logs you already have is open on every plan.',
        },
    ],

    // Findings and estate. The findings themselves are Community: they are the
    // warning. What Pro adds on these pages is data Vulnesis collects or
    // derives: vendor end-of-life records endoflife.date does not carry, Safe
    // Harbour picks, and the cloud context from the posture integrations.
    'vdb-findings': [communitySection('findings', 'Findings', 'Every open finding from your scans, with triage, suppression and the open row in the address bar.'), EOL_VENDOR],
    'vdb-sca': [communitySection('sca-findings', 'Supply-chain findings', 'Vulnerable dependencies with reachability, fixability, exploitability, malware and endoflife.date signals.'), EOL_VENDOR],
    'vdb-sast': [communitySection('sast-findings', 'Static analysis findings', 'Code findings from your SAST scans, with triage and suppression.')],
    'vdb-secrets': [communitySection('secret-findings', 'Secret findings', 'Leaked credentials from your secrets scans, with triage and suppression.')],
    'vdb-iac': [communitySection('iac-findings', 'Infrastructure findings', 'Misconfigurations from your IaC scans, with triage and suppression.')],
    'vdb-licenses': [communitySection('license-findings', 'License findings', 'License risk across your dependencies, with triage and suppression.')],
    'vdb-containers': [communitySection('container-findings', 'Container findings', 'Dockerfile and image hardening findings from your container scans.')],
    'vdb-dashboard': [communitySection('dashboard', 'Dashboard', 'Your organisation at a glance: open findings, trends and the work waiting on you.'), EOL_VENDOR],
    'vdb-repositories': [communitySection('repositories', 'Repositories', 'Every repository you scan, with its findings, health and last scan.')],
    'vdb-repository': [communitySection('repository', 'Repository detail', 'One repository: findings, dependencies, scans and contributors.'), SAFE_HARBOUR, EOL_VENDOR],
    'vdb-packages': [communitySection('packages', 'Packages', 'Every package your repositories depend on, by ecosystem, with findings.'), SAFE_HARBOUR, EOL_VENDOR],
    'vdb-dependency': [communitySection('dependency', 'Dependency detail', 'One package: where you use it, its versions and their vulnerabilities.'), SAFE_HARBOUR],
    'vdb-scanner-results': [communitySection('scanner-results', 'Scanner results', 'Every scan snapshot from the CLI and your uploads, with its findings, SBOM, VEX and gate.')],
    'vdb-awaiting-review': [communitySection('awaiting-review', 'Awaiting review', 'Findings waiting on a triage decision.')],
    'vdb-uploads': [communitySection('uploads', 'Uploads', 'SBOM, SARIF and VEX files you upload, checked when you upload them.')],
    'vdb-monitor': [{ key: 'monitor', label: 'Repository monitor', requiredPlan: 'pro', description: 'The repositories you add, scanned on a schedule. Pro 5, Business 30, Enterprise 100, counted over a rolling 28 days.' }],
    'vdb-graph': [communitySection('graph', 'Tech-stack graph', 'Your repositories and the packages they share, as one graph.'), EOL_VENDOR],
    'vdb-contributors': [communitySection('contributors', 'Contributors', 'Who commits to your repositories, and the findings in what they touched.')],
    'vdb-crypto-inventory': [communitySection('crypto-inventory', 'Cryptography inventory', 'Algorithms, keys and certificates from your CBOM scans, with post-quantum readiness.')],
    'vdb-malware': [communitySection('malware', 'Malware', 'Malicious packages found in your dependencies, with the threat actor behind them.')],
    'vdb-malware-threat': [communitySection('malware-threat', 'Malware case file', 'One malicious package: indicators, affected versions and where you use it.'), SAFE_HARBOUR],
    'vdb-threat-actor': [communitySection('threat-actor', 'Threat actor', 'One threat actor: their packages, campaigns and indicators.')],
    'vdb-eol': [communitySection('eol', 'End-of-life detail', 'One product\'s lifecycle from endoflife.date, and where you run it.'), EOL_VENDOR],
    'vdb-eol-software': [communitySection('eol-software', 'End-of-life software', 'Software you run that is end of life or close to it, from endoflife.date.'), EOL_VENDOR],
    'vdb-kev-detail': [communitySection('kev-detail', 'KEV entry', 'One Known Exploited Vulnerabilities entry, open to everyone.')],
    'vdb-lookup': [
        communitySection('lookup', 'Vulnerability lookup', 'Query the Vulnesis vulnerability database from the console.'),
        {
            key: 'full-enrichment',
            label: 'Full enrichment',
            requiredPlan: 'pro',
            enforcedBy: 'vdb-api',
            description: 'Exploit maturity, malware, threat actor, Safe Harbour and KEV fields in every answer.',
        },
    ],
    'vdb-github-posture': [communitySection('github-posture', 'GitHub posture', 'GitHub misconfigurations the Vulnesis GitHub App found, per repository and organisation.')],
    'vdb-github-risk': [communitySection('github-risk', 'Risky GitHub events', 'Risky changes the Vulnesis GitHub App saw in your organisation.')],

    // Cloud. Every part of these pages rides the cloud posture integrations.
    'vdb-cloud': [CLOUD],
    'vdb-cloud-finding': [CLOUD],
    'vdb-runtime': [CLOUD],
    'vdb-sensor': [{ ...CLOUD, label: 'Runtime sensors', description: 'The sensors running in your workloads, the holds waiting on you, and what each sensor can enforce.' }],
    'vdb-sensor-provisioning': [{ key: 'sensor-provisioning', label: 'Sensor provisioning', requiredPlan: 'pro', addon: 'soc_intelligence', description: 'Profiles that give each sensor install its credential, configuration and rule feeds, the devices enrolled under them, the feeds your org owns, and MDM enrollment.' }],

    // Policies. Every policy is Community: they decide what the CLI does with
    // findings a Community organisation already has.
    'vdb-quality-gate': [communitySection('quality-gate', 'Quality gate', 'The rules that fail a build in the CLI.')],
    'vdb-jail': [communitySection('jail', 'Jail', 'Packages and versions the CLI refuses.')],
    'vdb-triage-policy': [communitySection('triage-policy', 'Triage policy', 'Rules that triage findings as they arrive.')],
    'vdb-suppression-policies': [communitySection('suppression-policies', 'Suppression policies', 'Suppressions with an owner, a reason and an expiry.')],
    'vdb-malware-curation': [communitySection('malware-curation', 'Malware curation', 'How the CLI treats packages flagged as malware.')],
    'vdb-risk-strategy': [communitySection('risk-strategy', 'Risk strategy', 'The rules that order your findings by priority.')],
    'vdb-ssvc': [communitySection('ssvc', 'SSVC decisions', 'The CISA Track, Track*, Attend or Act decision for every open finding, and the policy behind it.')],
    'vdb-registries': [{
        key: 'registry-credentials',
        label: 'Private registries',
        requiredPlan: 'pro',
        description: 'Give scans the credential for your own npm, PyPI, Maven or container registry, kept in your secrets vault and checked with the registry before it is stored.',
    }],
    // The ecosystem names come from the firewall's own table, so this ladder
    // and the mirrors rail cannot disagree. Only go-dev and aur are free, on
    // every plan; every other registry is the Package Firewall add-on, which
    // Enterprise includes. The add-on is not a tier, so it is listed under
    // Add-ons, not under a plan.
    'vdb-package-firewall': [
        {
            key: 'package-firewall',
            label: 'Policies, curation and mirrors',
            requiredPlan: 'community',
            description: `Policies, curation and mirrors for ${ecosystemNames('free')}, free on every plan.`,
        },
        {
            key: 'package-firewall-registries',
            label: 'Every other registry',
            requiredPlan: 'community',
            enforcedBy: 'package-firewall',
            addon: 'package_firewall',
            description: `Adds ${ecosystemNames('addon')}, with their mirrors, lists and policies.`,
        },
    ],
    'vdb-messaging': [
        {
            key: 'notification-integrations',
            label: 'Messaging',
            requiredPlan: 'pro',
            description: 'Send findings, sandbox and agent activity and sensitive account activity to Slack, Teams, Discord, Google Chat, Jira, GitHub Issues or a signed webhook, with a template per route.',
        },
    ],
    'vdb-vault': [communitySection('vault', 'Secrets vault', 'AI provider keys and sandbox environment variables, KMS-encrypted, with access rules per entry.')],

    'vdb-api-specs': [
        communitySection('api-specs', 'API specifications', 'Every OpenAPI and Swagger description Vulnesis finds in your repositories, with its routes and versions.'),
        { key: 'api-spec-remote-discovery', label: 'Remote discovery and connectors', requiredPlan: 'teams', description: 'Fetch specs from a host or a connected gateway, and probe hosts you own or authorize for well-known spec paths.' },
    ],
    'vdb-attack-surface': [
        { key: 'attack-surface', label: 'Attack surface', requiredPlan: 'teams', addon: 'soc_intelligence', description: 'Which of your routes, hosts and cloud resources are reachable from outside, correlated with your findings.' },
        { key: 'api-finding-correlation', label: 'Route correlation on findings', requiredPlan: 'teams', description: 'The API routes and exposure chain a finding sits on, on its Attack Surface tab.' },
    ],
    'vdb-account': [communitySection('account', 'Account', 'Your API key, account settings and subscription.')],
    'vdb-intel-feeds': [
        communitySection('intel-feeds', 'Intel Feeds', 'The feeds your organisation curates and publishes, listed on any plan.'),
        { key: 'detection-rule-feeds', label: 'Publishing feeds', requiredPlan: 'pro', addon: 'soc_intelligence', description: 'Create and publish feeds, and keep them updating. When the add-on ends, published feeds stay at their last version.' },
    ],
    'vdb-registry': [communitySection('registry', 'AI Registry', 'Search and download the agents, crews, skills, prompts, commands and hooks organisations publish.')],
    'vdb-stix-catalog': [communitySection('stix-catalog', 'STIX catalogue', 'The malware STIX 2.1 domain and URL indicators Vulnesis publishes for every ecosystem, free to read and to fetch.')],
    'vdb-home': [communitySection('home', 'Waiting for you', 'Each role\'s onboarding steps, anything that stopped being true, a missing scan and your top 10 risks.')],
    'vdb-settings': [communitySection('settings', 'Resolve settings', 'Every Resolve configuration page in one place; each page keeps its own plan tiers.')],
    'vdb-preferences': [communitySection('preferences', 'Preferences', 'Your theme, which role your home page opens on, and links to your notifications and API keys.')],
    'vdb-factory-home': [communitySection('factory-home', 'Waiting for you', 'The factory\'s setup steps, checkpoints that need you, and what to build next. Without a Keleustes Sandbox, how to get one.')],
    'vdb-billing': [
        communitySection('billing', 'Billing and quota', 'Your subscriptions, the quota each buys and how close you are to it, invoices and payment details.'),
        {
            key: 'usage-analytics',
            label: 'Quota by member',
            requiredPlan: 'teams',
            description: 'Quota use counted across every member key in the organisation, not only yours.',
        },
    ],

    // Software Factory. Open on Pro and above, where it runs on your own Belai
    // hosts. A Community organisation gets it by buying a Keleustes Sandbox, which is
    // billed per sandbox and not by plan (.repo/software-factory.md "Access").
    'vdb-factory': FACTORY_SECTIONS,
    'vdb-belai-hosts': [
        {
            key: 'pix-sandbox',
            label: 'Keleustes Sandboxes',
            requiredPlan: 'community',
            description: 'Buy and run a Keleustes Sandbox on any plan. It is billed per sandbox.',
        },
        {
            key: 'software-factory',
            label: 'More of your own Belai hosts',
            requiredPlan: 'pro',
            description: 'Community includes one self-hosted Belai host. Pro enrols as many machines as you run.',
        },
    ],
}

function complianceSections(): PlanSection[] {
    return [
        {
            key: 'compliance-reports',
            label: 'Compliance reports',
            requiredPlan: 'pro',
            description: 'Generate and export period-scoped evidence reports for this framework.',
        },
    ]
}

/** Sections registered for a page, or [] when none. */
export function sectionsForPage(page: string): PlanSection[] {
    return pagePlanFeatures[page] ?? []
}

/** The required tier for one feature key, or null when unregistered. */
export function requiredPlanForFeature(feature: string): TierKey | null {
    for (const sections of Object.values(pagePlanFeatures)) {
        const hit = sections.find(s => s.key === feature)
        if (hit) return hit.requiredPlan
    }
    
    return null
}
