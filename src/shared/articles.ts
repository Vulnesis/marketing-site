// Manifest of blog articles under src/pages/articles/.
// Mirrors each article's SeoPageLayout attributes (title, description, keywords)
// so the Blog index (Vue + SSR) can render a list without loading every page.

import { PIX_PA_DATE, PIX_PA_DESC, PIX_PA_KEYWORDS, PIX_PA_PATH, PIX_PA_SLUG, PIX_PA_TAGS, PIX_PA_TITLE } from './pix-pocket'
import { DOCS } from './docs-links'
import { PIX_ARTICLE_DESC } from './pix-retired-note'
import {
    SF_ARTICLE_DATE,
    SF_ARTICLE_DESC,
    SF_ARTICLE_KEYWORDS,
    SF_ARTICLE_PATH,
    SF_ARTICLE_SLUG,
    SF_ARTICLE_TAGS,
    SF_ARTICLE_TITLE,
} from './sf-announcement'
import { VR_DATE, VR_DESC, VR_KEYWORDS, VR_PATH, VR_SLUG, VR_TAGS, VR_TITLE } from './vulnerability-reduction-meta'
import { BROWSER_ID_SCHEME_COUNT, VDB_SOURCES } from './marketing-counts'

export interface ArticleMeta {
    slug: string
    path: string
    title: string
    description: string
    keywords: string
    tags: string[]
    publishDate: string
    category: string
    type: string
    featured: Boolean
    vendor?: string

    /** Pages on docs.vulnes.is for the product the article is about. Research and archive pieces have none. */
    docs?: { label: string; href: string }[]
}

export const articles: ArticleMeta[] = [
    {
        slug: VR_SLUG,
        path: VR_PATH,
        title: VR_TITLE,
        description: VR_DESC,
        keywords: VR_KEYWORDS,
        tags: VR_TAGS,
        publishDate: VR_DATE,
        category: 'Supply Chain',
        type: 'Articles',
        featured: true,
        docs: [{ label: 'Vulnerability management docs', href: DOCS.vulnManagement }, { label: 'Remediation policy and SLAs', href: DOCS.remediationPolicy }],
    },
    {
        slug: PIX_PA_SLUG,
        path: PIX_PA_PATH,
        title: PIX_PA_TITLE,
        description: PIX_PA_DESC,
        keywords: PIX_PA_KEYWORDS,
        tags: PIX_PA_TAGS,
        publishDate: PIX_PA_DATE,
        category: 'Product',
        type: 'Articles',
        featured: true,
        docs: [{ label: 'Strix docs', href: DOCS.pix }, { label: 'Voice calls', href: DOCS.pixCalls }],
    },
    {
        slug: SF_ARTICLE_SLUG,
        path: SF_ARTICLE_PATH,
        title: SF_ARTICLE_TITLE,
        description: SF_ARTICLE_DESC,
        keywords: SF_ARTICLE_KEYWORDS,
        tags: SF_ARTICLE_TAGS,
        publishDate: SF_ARTICLE_DATE,
        category: 'Product',
        type: 'Articles',
        featured: true,
        docs: [{ label: 'Software Factory docs', href: DOCS.softwareFactory }, { label: 'Quickstart', href: DOCS.factoryQuickstart }],
    },
    {
        slug: 'closed-source-transparency-tea',
        path: '/articles/closed-source-transparency-tea',
        title: 'Closed source does not have to mean take our word for it',
        description: 'Closed source and transparency are not incompatible. Our open source tools, the Vulnesis CLI (AGPL-3.0) and Belai (Apache-2.0), publish signed SLSA v1 provenance, SBOMs and per-binary digests to the Transparency Exchange API on every release. Keleustes Sandbox, which is closed source, publishes CycloneDX and SPDX SBOMs, a signed provenance bundle for the exact image digest and a record of the verification for every image. All of it is public, so you can check a download yourself and gate your own deploys on it. What it proves, and where the claims stop.',
        keywords: 'Transparency Exchange API, TEA, SLSA provenance, SLSA v1, Sigstore, cosign, Rekor, SBOM, CycloneDX, SPDX, closed source transparency, open source supply chain, software supply chain security, reproducible build, verify provenance, Keleustes Sandbox, Belai, Vulnesis CLI, AGPL-3.0, Apache-2.0, in-toto, attestation, vendor risk, Vulnesis',
        tags: ['TEA', 'SLSA', 'Supply Chain', 'Keleustes Sandbox', 'Open Source'],
        publishDate: '2026-10-25',
        category: 'Supply Chain',
        type: 'Articles',
        featured: true,
        docs: [{ label: 'TEA docs', href: DOCS.tea }, { label: 'Publisher', href: DOCS.teaPublisher }],
    },
    {
        slug: 'announcing-keleustes-sandbox',
        path: '/articles/announcing-keleustes-sandbox',
        title: 'The Software Factory has a machine to run on, guarded on every path out',
        description: `Announcing Keleustes Sandbox, the machine the Software Factory runs on: Belai on a machine Vulnesis runs for you around the clock, on its own Cloudflare Sandbox container. Point the Software Factory at any finding, pull request or idea and a crew of agents works it to a draft PR behind four gates: a System One decision model on every tool call, the AI Firewall on every model call, the Package Firewall on every install and deny-by-default egress. Provider keys stay in an AWS KMS vault and are swapped in at the Cloudflare edge, so the machine only holds a placeholder. The image is a pinned Nix flake built twice to the same hash, with CycloneDX and SPDX SBOMs and SLSA v1.0 Build Level 2 provenance signed with Sigstore. Live tools over ${VDB_SOURCES} reconciled intelligence sources give the agent what a model trained before the latest CVE, KEV listing or malicious package cannot know. Small, Medium and Large sizes.`,
        keywords: 'Keleustes Sandbox, Software Factory, Belai, hosted coding agent, always-on AI agent, autonomous remediation, AI security agent, agent sandbox, Cloudflare Sandbox, Nix, NixOS, reproducible build, SLSA provenance, Sigstore, cosign, SBOM, CycloneDX, SPDX, Transparency Exchange, TEA, prompt injection defence, System One decision model, AI Firewall, Package Firewall, egress control, bubblewrap, Landlock, AWS KMS, Safe Harbour, VEX, draft pull request, code review agent, KEV, EPSS, Tech Stack Graph, MCP server, Agent Skills, Vulnesis',
        tags: ['Keleustes Sandbox', 'Software Factory', 'Belai', 'AI Agents', 'Announcement'],
        publishDate: '2026-10-20',
        category: 'Product',
        type: 'Articles',
        featured: true,
        docs: [{ label: 'Keleustes Sandboxes', href: DOCS.factorySandboxes }, { label: 'Launch configurations and egress', href: DOCS.pixSandboxes }],
    },
    {
        slug: 'announcing-campaigns',
        path: '/articles/announcing-campaigns',
        title: 'Campaigns are live: your burndown finally lands on zero',
        description: 'Announcing Campaigns: a named remediation push whose cohort is frozen when you commit to it, so the denominator cannot move while the team works. Three targets (vulnerabilities, dependencies, repositories), seven ways an item can be judged finished, and a closure that only counts when a later scan of the same repository confirms it. Closures with that evidence are reported separately from closures without. Covers the work every team already runs under a different name: AppSec remediation campaigns, risk reduction sprints, AppSec debt liquidation, flaw eradication, exploitation surface reduction, security hygiene sprints, dependency upgrade waves, SLA breach remediation, audit readiness sprints and policy enforcement waves.',
        keywords: 'remediation campaign, AppSec remediation campaign, vulnerability remediation campaign, risk reduction sprint, AppSec debt liquidation, flaw eradication campaign, exploitation surface reduction, security hygiene sprint, dependency upgrade wave, SLA breach remediation, audit readiness sprint, policy enforcement wave, vulnerability burndown, remediation burndown, mean time to remediate, MTTR, SLA compliance, remediation SLA, security debt, technical debt, CWE eradication, CISA KEV due date, verified remediation, VEX evidence, exposure management, CTEM, vulnerability management program, Vulnesis',
        tags: ['Campaigns', 'Remediation', 'Announcement'],
        publishDate: '2026-07-29',
        category: 'Product',
        type: 'Articles',
        featured: false,
        docs: [{ label: 'Campaigns docs', href: DOCS.campaigns }],
    },
    {
        slug: 'release-jails',
        path: '/articles/release-jails',
        title: 'Your build lands in release jail. You\'re welcome',
        description: 'Announcing Release Jails: a pipeline gate on a repository\'s accumulated state rather than on one scan. Fail CI when findings sit past the remediation window your triage policy already publishes, when a runtime goes end-of-life, when a migration misses its date, or when secrets, licence, container and infrastructure hygiene regress. Four rule kinds sharing one shape, org-wide policy with per-repository overrides, time-boxed exemptions carrying a reason and an approver, and OpenVEX, CycloneDX and SARIF attestations written on every run including failing ones. Stale or missing scan coverage gets its own exit code, because a pipeline that quietly stopped scanning is not the same problem as a vulnerability and does not have the same owner.',
        keywords: 'security policy gate, vulnerability SLA enforcement, remediation window, CISA KEV, end-of-life dependencies, technical debt policy, migration tracking, dependency migration, ratchet, CI security gate, exit code, scan coverage, OpenVEX, CycloneDX VEX, SARIF, policy as code, AppSec governance, exception management, risk acceptance, security exemptions, audit evidence, DevSecOps, quality gate, Vulnesis',
        tags: ['Release Jails', 'Policy', 'Announcement'],
        publishDate: '2026-08-21',
        category: 'Product',
        type: 'Articles',
        featured: true,
        docs: [{ label: 'Jail docs', href: DOCS.jail }, { label: 'Jail exemptions', href: DOCS.jailExemptions }],
    },
    {
        slug: 'announcing-agent-governance',
        path: '/articles/announcing-agent-governance',
        title: 'Nobody knows which MCP servers your developers wired in. Now you do, and you can say no.',
        description: 'The Vulnesis AI Firewall now governs the agent capability plane: the tools a coding agent offers the model, the MCP servers wired into the session, the skills it exposes, and which client is driving. Four rule families (tool, MCP, skill, client) with four actions, including strip, which removes one tool from the request so the model is never offered it and the session keeps working. Alongside it, a runtime AI inventory of every tool, MCP server, skill and client your agents actually carry, built from live traffic and free on every plan. An MCP server added to a developer local config appears in no pull request, no procurement record and no repository scan, but it is in every request that agent makes. Pairs with AI-BOM: a scan finds what is written down, this finds what ran. Metadata only, still no prompts logged.',
        keywords: 'MCP security, shadow MCP, MCP governance, agent tool allowlist, AI firewall, LLM gateway, AI inventory, AI asset inventory, agentic AI security, Claude Code security, Codex CLI security, Cursor security, tool allowlist, MCP server policy, OWASP LLM06 excessive agency, ISO 42001 AI inventory, NIST AI RMF, EU AI Act record keeping, AI governance, shadow AI, LiteLLM alternative, Portkey alternative, Cloudflare AI Gateway alternative, agent capability, AI-BOM, runtime AI discovery, Vulnesis',
        tags: ['AI Firewall', 'MCP', 'AI Governance', 'Announcement'],
        publishDate: '2026-08-11',
        category: 'Product',
        type: 'Articles',
        featured: true,
        docs: [{ label: 'Agent tool policy', href: DOCS.aiFirewallTools }, { label: 'Limitations', href: DOCS.aiFirewallLimitations }],
    },
    {
        slug: 'announcing-mcp-server',
        path: '/articles/announcing-mcp-server',
        title: 'Your coding agent is confidently wrong about CVEs. The MCP server fixes that.',
        description: 'Announcing the Vulnesis MCP server: 31 vulnerability intelligence tools and 33 expert security workflows for every Model Context Protocol client, including Claude Code, Cursor, VS Code, Windsurf, Zed, Cline, Goose, JetBrains and Codex CLI. One URL and one header, nothing to install. CISA KEV deadlines, exploit intelligence across 20 sources, EPSS and SSVC signals, ranked remediation plans and pre-install dependency risk gating, answered from live data instead of training data. Responses are shaped server-side from 2.6 MB to 10.6 KB so they fit a context window, and no source code ever leaves your machine.',
        keywords: 'MCP server, Model Context Protocol, vulnerability intelligence, Claude Code MCP, Cursor MCP, VS Code MCP, Windsurf MCP, Zed MCP, Cline MCP, Goose MCP, JetBrains MCP, Codex CLI MCP, CISA KEV, EPSS, SSVC, exploit intelligence, dependency risk gating, AI coding agent security, remote MCP server, streamable HTTP, agentic security, Vulnesis',
        tags: ['MCP', 'AI Coding Agents', 'Announcement'],
        publishDate: '2026-08-10',
        category: 'Product',
        type: 'Articles',
        featured: true,
        docs: [{ label: 'MCP server docs', href: DOCS.mcp }, { label: 'Quickstart', href: DOCS.mcpQuickstart }],
    },
    {
        slug: 'announcing-browser-plugin',
        path: '/articles/announcing-browser-plugin',
        title: 'Vulnesis now runs in your browser: every identifier on the page, answered where you found it',
        description: `Announcing the Vulnesis browser extension: every vulnerability identifier on every page becomes live. Hover one for severity, age, affected product and exploitation status, or open a real browser sidebar listing every identifier on the tab, sorted KEV-first and filtered to what is exploited, malicious or critical. Detects ${BROWSER_ID_SCHEME_COUNT} identifier schemes including CVE, GHSA, OSV, EUVD, GCVE, MAL, RUSTSEC, PYSEC, DSA, USN, RHSA and ALAS. Published in the Chrome Web Store and on Firefox Add-ons, and runs in Chrome, Edge, Brave, Arc, Opera, Vivaldi and Firefox. Detection is local: page content, URLs, titles and anything you type are never transmitted, the credential never reaches page scripts, and there is no telemetry of any kind.`,
        keywords: 'browser extension CVE, CVE lookup extension, vulnerability browser plugin, Chrome Web Store, Firefox Add-ons, addons.mozilla.org, Chrome CVE extension, Firefox CVE extension, Edge security extension, Brave, Arc, Opera, Vivaldi, GHSA lookup, OSV lookup, EUVD, RUSTSEC, PYSEC, USN, DSA, RHSA, ALAS, MAL, CISA KEV browser, EPSS, exploit intelligence, vulnerability triage, threat intelligence extension, security research, patch tuesday triage, Vulnesis',
        tags: ['Browser Extension', 'Developer Tools', 'Announcement'],
        publishDate: '2026-09-01',
        category: 'Product',
        type: 'Articles',
        featured: true,
        docs: [{ label: 'Browser extension docs', href: DOCS.browserExtension }],
    },
    {
        slug: 'announcing-vscode-plugin',
        path: '/articles/announcing-vscode-plugin',
        title: 'You already fixed it. You just did not know yet. Vulnesis is now in your editor.',
        description: 'Announcing Vulnesis for VS Code: dependencies across 40+ ecosystems, 790 static analysis rules, 1,090 secret patterns, container and infrastructure-as-code checks, surfacing findings on the line that causes them. Scanning runs locally, so source code never leaves the machine, and the extension drives the same binary and the same rules as your pipeline. Published to the Visual Studio Marketplace and Open VSX, so it works in 13 editors including Cursor, Windsurf, VSCodium, Gitpod, Coder, Kiro, Positron and Trae. Every dependency finding carries the records that decide urgency: four KEV catalogues, exploit counts across 20 sources, end-of-life release data and malware records.',
        keywords: 'VS Code security extension, VS Code vulnerability scanner, Cursor security extension, Windsurf security plugin, VSCodium security, Open VSX, SCA VS Code, SAST VS Code, secret scanning VS Code, IDE security scanning, local security scanning, CISA KEV, EPSS, end-of-life detection, malware detection, typosquat, shift left security, Gitpod, Coder, Kiro, Positron, Trae, Vulnesis',
        tags: ['VS Code', 'Developer Tools', 'Announcement'],
        publishDate: '2026-08-10',
        category: 'Product',
        type: 'Articles',
        featured: true,
        docs: [{ label: 'VS Code extension docs', href: DOCS.vscode }, { label: 'Install', href: DOCS.vscodeInstall }],
    },
    {
        slug: 'announcing-cbom',
        path: '/articles/announcing-cbom',
        title: 'Cryptography inventory is live: know your post-quantum exposure',
        description: 'Announcing the Cryptography Bill of Materials (CBOM) for the Vulnesis Code Scanner. vulnesis cbom inventories every algorithm, certificate and crypto library across your code and config, classifies each for post-quantum readiness (quantum-safe / vulnerable / deprecated / hybrid), and scores the whole estate against nine national standards bodies, including NIST, CNSA 2.0, BSI, NCSC and more. CycloneDX 1.7 native, metadata only, no source or key bytes leave your machine.',
        keywords: 'CBOM, cryptography bill of materials, post-quantum, PQC readiness, quantum-safe, quantum-vulnerable, CycloneDX, ML-KEM, ML-DSA, SLH-DSA, NIST, CNSA 2.0, BSI, NCSC, AIVD, ACSC, CCCS, NUKIB, KpqC, crypto inventory, TLS, SSH, X.509, certificate, harvest now decrypt later, Vulnesis, vulnesis cbom',
        tags: ['CBOM', 'Post-Quantum', 'Announcement'],
        publishDate: '2026-06-30',
        category: 'Product',
        type: 'Articles',
        featured: false,
        docs: [{ label: 'CBOM docs', href: DOCS.cbom }],
    },
    {
        slug: 'announcing-ai-bom',
        path: '/articles/announcing-ai-bom',
        title: 'AI bill of materials is live: inventory the AI in your code',
        description: 'Announcing the AI Bill of Materials (AI-BOM) for the Vulnesis Code Scanner. vulnesis aibom discovers every AI coding agent, SDK and model touching a project across four evidence passes (environment-variable names, config and instruction files, source-level SDK and model literals, and commit authorship) and emits a CycloneDX 1.7 AI-BOM. Catches shadow AI and autonomous agents like Devin and Jules that leave only a commit trailer. Env-var values are never read.',
        keywords: 'AI-BOM, AIBOM, AI bill of materials, shadow AI, AI governance, CycloneDX, machine-learning-model, modelCard, AI coding agents, AI SDK inventory, model inventory, Claude Code, Cursor, Codex, Gemini CLI, Devin, Jules, Copilot, Anthropic, OpenAI, Bedrock, LangChain, AI inventory, Vulnesis, vulnesis aibom',
        tags: ['AI-BOM', 'AI Governance', 'Announcement'],
        publishDate: '2026-06-30',
        category: 'Product',
        type: 'Articles',
        featured: true,
        docs: [{ label: 'AI-BOM docs', href: DOCS.aibom }],
    },
    {
        slug: 'announcing-strix',
        path: '/articles/announcing-strix',
        title: 'The bird is back: three ways to ask Strix',
        description: PIX_ARTICLE_DESC,
        keywords: 'Strix AI Assistant, Resolve Platform, AI security chatbot, vulnerability triage AI, SOC triage, AppSec assistant, provenance analysis, SBOM, software supply chain, malware in CI/CD, threat intelligence, PixLog, audit trail, Rubber Duck, Kremvax, Dark Avenger, remediation guidance, exploit intelligence, open source AppSec, AI autofix, Snyk Agent Fix, Endor Labs AURI, Aikido AutoTriage, GitHub Copilot Autofix, Semgrep Assistant, Vulnesis',
        tags: ['Strix', 'AI', 'Announcement'],
        publishDate: '2026-07-05',
        category: 'Product',
        type: 'Articles',
        featured: false,
        docs: [{ label: 'Strix docs', href: DOCS.pix }, { label: 'Install', href: DOCS.pixInstall }],
    },
    {
        slug: 'announcing-malscan',
        path: '/articles/announcing-malscan',
        title: 'Malscan is live: in-process malware scanning, and free STIX threat feeds',
        description: 'Announcing Malscan, the Vulnesis in-process malware engine: four detector families (iocscan, detect, ioc, badhash) scan the dependencies already installed on disk across ten ecosystems, inside vulnesis scan or standalone with SARIF output. The headline: the intelligence is free, with per-ecosystem STIX 2.1 DNS and URL feeds at vulnes.is/malscan-stix/, refreshed every 15 minutes with sha256 sidecars, AGPL-3.0 licensed, ready for your SIEM, firewall, EDR or CTI platform.',
        keywords: 'Malscan, malware scanning, supply chain malware, STIX 2.1, free threat feed, threat intelligence, IOC feed, malicious domains, C2 URLs, npm malware, PyPI malware, SARIF, package firewall, iocscan, badhash, curl pipe bash, postinstall malware, OpenCTI, MISP, Sentinel, Splunk, Vulnesis, vulnesis malscan',
        tags: ['Malware', 'STIX', 'Threat Intel', 'Announcement'],
        publishDate: '2026-06-26',
        category: 'Product',
        type: 'Articles',
        featured: false,
        docs: [{ label: 'Malware detection docs', href: DOCS.malware }, { label: 'Flag reference', href: DOCS.malwareFlags }],
    },
    {
        slug: 'announcing-safe-harbour',
        path: '/articles/announcing-safe-harbour',
        title: 'Safe Harbour is live: upgrade to the closest clean version',
        description: 'Announcing Safe Harbour, the Vulnesis remediation-confidence engine: every published version of a dependency scored across four axes (vulnerabilities, exploits, malware and end-of-life), with the closest clean version recommended, not just the newest. Four presets (safest, latest, stable, rolling), full per-version evidence (exploit maturity, KEV, EPSS, CESS, CVSS), and consistency with the Package Firewall so remediation and prevention agree. No source upload; it works from the package name in the Resolve Platform, API and agent skills.',
        keywords: 'Safe Harbour, safest version, safe version, dependency upgrade, remediation, version bump, closest safe version, safe harbour autofix, exploit maturity, CISA KEV, EPSS, CVSS, end of life, malware version, package firewall, version safety matrix, Vulnesis, safe patching',
        tags: ['Safe Harbour', 'Remediation', 'Announcement'],
        publishDate: '2026-06-03',
        category: 'Product',
        type: 'Articles',
        featured: false,
        docs: [{ label: 'Safe Harbour strategies', href: DOCS.scaAutofixStrategies }, { label: 'vulnesis fix', href: DOCS.scaAutofix }],
    },
    {
        slug: 'announcing-reports',
        path: '/articles/announcing-reports',
        title: 'Reports are live: eight exec-ready reports, built from the daily work',
        description: 'Announcing the Vulnesis reporting suite: eight period-scoped reports produced continuously from your findings, SBOMs, firewall telemetry and triage decisions. Six map to the regulations and frameworks your auditors ask about (EU AI Act, NIST AI RMF, ISO 42001, OWASP Top 10, PCI DSS, EU Cyber Resilience Act); two are native operational reads (Scan Coverage, and Exposure and Remediation Performance). Org-wide or per-repository, honest about their own maturity, exportable as PDF, OSCAL JSON and evidence bundles with SHA-256 sums.',
        keywords: 'compliance reports, security reporting, exec-ready reports, board reporting, GRC, EU AI Act, Regulation 2024/1689, NIST AI RMF, ISO 42001, ISO/IEC 42001, OWASP Top 10, OWASP Top 10 2025, PCI DSS, PCI DSS v4.0.1, ROC, Report on Compliance, scan coverage, exposure report, remediation performance, CTEM, Continuous Threat Exposure Management, EU Cyber Resilience Act, EU CRA, Regulation 2024/2847, OSCAL, evidence bundle, SBOM, VEX, AI governance, AI-BOM, CBOM, compliance evidence, audit readiness, Vulnesis',
        tags: ['Reports', 'Compliance', 'GRC', 'Announcement'],
        publishDate: '2026-07-20',
        category: 'Product',
        type: 'Articles',
        featured: true,
        docs: [{ label: 'Compliance report docs', href: DOCS.compliance }, { label: 'Create a report', href: DOCS.complianceCreate }],
    },
    {
        slug: 'announcing-risk-prioritization',
        path: '/articles/announcing-risk-prioritization',
        title: 'Risk prioritization is live: you set the order, not the scores',
        description: `Announcing per-organisation risk prioritization: an ordered rule strategy that decides how Vulnesis ranks your open findings. Fifteen signals you can drag into any order, from known malware and four KEV catalogues (CISA, ENISA EU, Vulnesis, VulnCheck) through weaponized exploits and live honeypot sightings, to EPSS and Coalition ESS prediction, CVSS and CWSS impact, and the custom scores your own analysts set. First matching rule wins, the shipped default is 23 rules, and every signal is backed by the Vulnesis VDB across ${VDB_SOURCES} upstream sources.`,
        keywords: 'risk prioritization, vulnerability prioritisation, risk-based vulnerability management, RBVM, prioritisation strategy, what to fix first, triage queue, exploit intelligence, CISA KEV, Vulnesis KEV, VulnCheck KEV, ENISA EU KEV, EPSS, CESS, Coalition ESS, CVSS, CWSS, custom scoring, org scored, weaponized exploit, Metasploit, Nuclei, Snort, Nmap NSE, CrowdSec, Shadowserver, MISP, CIRCL, Exploit-DB, VulnCheck XDB, Project Zero, malware, OpenSSF Malicious Packages, end of life, Vulnesis VDB, Vulnesis',
        tags: ['Risk Prioritization', 'Triage', 'VDB', 'Announcement'],
        publishDate: '2026-07-21',
        category: 'Product',
        type: 'Articles',
        featured: false,
        docs: [{ label: 'Risk strategy docs', href: DOCS.risk }],
    },
    {
        slug: 'announcing-suppression',
        path: '/articles/announcing-suppression',
        title: 'Ignore rules are live: suppress findings from the CLI, in code, and org-wide',
        description: 'Announcing the Vulnesis suppression system: manage ignore rules with vulnesis ignore (add, list, remove, sync), suppress in source with gosec-compatible nosec comments, keep rules in a local .vulnesis/memory.yaml that works offline, and sync them to the backend so the whole organisation shares one policy. Anchor a rule by rego ruleId, finding id (CVE), or file path, scope it by scanner category, set a suppression type and reason, and auto-expire it. Every anchor must match before a finding is silenced.',
        keywords: 'suppression, ignore rules, vulnesis ignore, suppress findings, false positive, risk accepted, nosec, gosec nosec, inline suppression, ruleId, SARIF ruleId, memory.yaml, .vulnetix, org-wide policy, suppression policies, finding triage, SAST, SCA, secrets, IaC, container, license, malware, expire suppression, Vulnesis CLI',
        tags: ['Suppression', 'Ignore Rules', 'CLI', 'Announcement'],
        publishDate: '2026-07-17',
        category: 'Product',
        type: 'Articles',
        featured: false,
        docs: [{ label: 'Ignore rules', href: DOCS.suppression }, { label: 'Suppressions in the Resolve Platform', href: DOCS.suppressions }],
    },
    {
        slug: 'announcing-virtual-patching',
        path: '/articles/announcing-virtual-patching',
        title: 'Every exploit we hold is now a defence you can deploy',
        description: 'Virtual Patching and Countermeasures are live. Vulnesis evaluates every exploit it ingests for where the attack can actually be caught, then builds the blocking rule or the detection that fits: Snort, Suricata, ModSecurity, nginx, AWS WAF, Cloudflare, Sigma, YARA, STIX and OpenIOC.',
        keywords: 'virtual patching, countermeasures, compensating controls, WAF rules, ModSecurity, AWS WAF, Cloudflare WAF, Snort, Suricata, Sigma rules, YARA rules, STIX, OpenIOC, detection engineering, exploit mitigation',
        tags: ['Virtual Patching', 'Countermeasures', 'Detection Engineering', 'SOC', 'Announcement'],
        publishDate: '2026-09-09',
        category: 'Product',
        type: 'Articles',
        featured: true,
        docs: [{ label: 'Virtual patching docs', href: DOCS.virtualPatching }],
    },
    {
        slug: 'announcing-detection-rules',
        path: '/articles/announcing-detection-rules',
        title: 'Detection rules are live: patch what you can, detect what you can\'t',
        description: 'Announcing Detection Rules in the Vulnesis VDB: Snort and YARA rules from the Snort community, Emerging Threats and Vulnesis research, correlated automatically to the CVEs in your findings, parsed into one schema with MITRE ATT&CK technique and tactic IDs, and ranked by Threat Exposure Score. Cross-referenced with Safe Harbour: when a CVE has no safe version to upgrade to, its detection rule is flagged as the best mitigation. CLI commands, the VDB API and the Resolve Platform included.',
        keywords: 'detection rules, Snort rules, YARA rules, Suricata, IDS rules, IPS rules, threat hunting, SOC, CVE detection, Emerging Threats, MITRE ATT&CK, threat exposure, rule catalog, correlated rules, best mitigation, vulnesis vdb snort-rules, vulnesis vdb yara-rules, Vulnesis',
        tags: ['Detection Rules', 'SOC', 'Announcement'],
        publishDate: '2026-05-10',
        category: 'Product',
        type: 'Articles',
        featured: false,
        docs: [{ label: 'Detection rule feeds', href: DOCS.virtualPatchingFeeds }, { label: 'vulnesis defend', href: DOCS.defend }],
    },
    {
        slug: 'malware-intelligence',
        path: '/articles/malware-intelligence',
        title: 'Malware campaigns and threat actors',
        description: 'An interactive, data-driven catalogue of the software supply-chain malware campaigns Vulnesis tracks and the threat actors behind them. Choose any campaign for an impact-and-mitigations teardown, or any actor for a motivations-tools-tradecraft profile, with live indicators of compromise from the Vulnesis VDB. Where our data is partial we show the IOCs and say so.',
        keywords: 'malware campaign, threat actor, supply chain attack, IOC, indicators of compromise, threat intelligence, attacker email, attacker handle, npm, PyPI, AUR, NuGet, Packagist, RubyGems, dependency confusion, typosquat, C2, package firewall, Vulnesis VDB',
        tags: ['Malware', 'Threat Actors', 'Supply Chain', 'IOC'],
        publishDate: '2026-06-16',
        category: 'Intelligence',
        type: 'Research Lab',
        featured: true,
        docs: [{ label: 'Malware curation', href: DOCS.malwareCuration }],
    },
    {
        slug: 'malware-trends',
        path: '/articles/malware-trends',
        title: 'Supply-chain malware trends',
        description: 'A live, data-led view of software supply-chain malware across four feeds: OSSF Malicious Packages, OpenSourceMalware, Vulnesis CLI Malscan and the Vulnesis VDB. Malware advisories, malicious packages, IOC samples and bad actors, tracked per ecosystem, per month, straight from the Vulnesis VDB, with an honest reckoning of which feeds a scanner can actually act on.',
        keywords: 'supply chain malware, malicious packages, OSSF malicious packages, OSV MAL, OpenSourceMalware, Malscan, IOC, indicators of compromise, threat actors, npm, PyPI, AUR, NuGet, Packagist, RubyGems, malware trends, malware advisories, package firewall, Vulnesis VDB',
        tags: ['Malware', 'Trends', 'Supply Chain', 'IOC'],
        publishDate: '2026-07-04',
        category: 'Intelligence',
        type: 'Research Lab',
        featured: true,
    },
    {
        slug: 'atomic-arch',
        path: '/articles/atomic-arch',
        title: 'Atomic Arch, and other tracked malware campaigns',
        description: 'Our threat intelligence on the supply-chain malware campaigns Vulnesis investigates. Starting wiht Atomic Arch (hijacked AUR maintainer accounts), and others like TeamPCP / Miasma (PyPI) that we have some insights to share. Threat-actor accounts, recovered emails, file hashes, C2 domains and IPs, and .onion endpoints, grouped by campaign.',
        keywords: 'malware campaign, supply chain attack, threat actor, IOC, indicators of compromise, AUR, Atomic Arch, TeamPCP, Miasma, PyPI, npm, NuGet, Packagist, RubyGems, dependency confusion, typosquat, C2, malicious package, OpenSourceMalware, Vulnesis VDB',
        tags: ['Malware', 'Threat Actors', 'Supply Chain', 'IOC'],
        publishDate: '2026-06-15',
        category: 'Supply Chain',
        type: 'Articles',
        featured: false,
    },
    {
        slug: 'vendor-patching-archives',
        path: '/articles/vendor-patching-archives',
        title: 'Announcing the Vulnesis vendor patching archives',
        description: 'Twelve vendor-specific patching-guidance archives are now live on Vulnesis,  Microsoft Patch Tuesday, Red Hat RHSA, Google / Chrome (incl. Project Zero), Apple, Canonical / Ubuntu, Alpine (with Chainguard + Wolfi + Red Hat hardened-registry variants), SUSE (incl. Rancher portfolio), AWS (Amazon Linux + AWS SDK), Cloudflare, Cisco PSIRT, Broadcom / VMware (incl. Bitnami + Tanzu), and Alibaba Cloud. Each archive ships month-by-month coverage, downloadable CSAF / VEX where the vendor provides it, and live KEV / EPSS / PoC-maturity enrichment from the Vulnesis VDB.',
        keywords: 'Vulnesis vendor archives, vendor patching, Patch Tuesday, RHSA, USN, ALAS, ALINUX, VMSA, GCVE, Project Zero, cisco-sa, KEV, EPSS, EOL, CSAF, VEX, exploit intelligence, vulnerability advisories, monthly archive, Microsoft, Red Hat, Apple, Google, Chrome, Canonical, Ubuntu, Alpine, Chainguard, Wolfi, SUSE, Rancher, AWS, Amazon Linux, Cloudflare, Cisco PSIRT, Broadcom, VMware, Bitnami, Tanzu, Alibaba',
        tags: ['Announcement', 'Vendors', 'Patches'],
        publishDate: '2026-05-26',
        category: 'Product',
        type: 'Articles',
        featured: false,
        docs: [{ label: 'VDB API docs', href: DOCS.vdbApi }],
    },
    {
        slug: 'announcing-reachability',
        path: '/articles/announcing-reachability',
        title: 'Reachability is live: find the code that actually matters',
        description: 'Announcing reachability for the Vulnesis Code Scanner,  precise per-CVE detection patterns, evaluated locally against your source across 17 languages, no source upload. Cuts the SCA queue by 60-90% on mature codebases, ships audit-grade evidence for VEX, and gives security vendors a defensible reachability story without rebuilding the database.',
        keywords: 'reachability, code scanner, SCA, vulnerability prioritisation, VEX, semantic reachability, intent-to-use, reachability, AI coding agents, Vulnesis VDB, NVD alternative, GHSA, OSV, GCVE, CodeQL comparison, Snyk SAST comparison, Strix AI assistant, SBOM',
        tags: ['Reachability', 'Code Scanner', 'Announcement'],
        publishDate: '2026-05-17',
        category: 'Product',
        type: 'Articles',
        featured: false,
        docs: [{ label: 'Reachability docs', href: DOCS.reachability }, { label: 'Reading the output', href: DOCS.reachabilityOutput }],
    },
    {
        slug: 'ai-discovered-vulnerabilities',
        path: '/articles/ai-discovered-vulnerabilities',
        title: 'Vulnerabilities confirmed discovered by AI',
        description: 'A living tracker of every CVE and equivalent ID confirmed discovered by an AI system,  from Big Sleep\'s SQLite stack underflow to Project Glasswing\'s 50+ entries. Includes the models-vs-harness distinction, a leaderboard across AI orgs, live exploitation intelligence from the Vulnesis VDB, and a maintainer\'s honest accounting of the AI-bug-report slop problem.',
        keywords: 'AI security research, CVE, vulnerability discovery, Big Sleep, Project Glasswing, Mythos, OSS-Fuzz, Security Copilot, o3, Claude, AISLE, zero-day, agent harness, autonomous vulnerability discovery',
        tags: ['AI', 'Research', 'CVE'],
        publishDate: '2026-04-25',
        category: 'AI Security Research',
        type: 'Articles',
        featured: false,
    },
    {
        slug: 'vulnetix-kev',
        path: '/articles/vulnetix-kev',
        title: 'Vulnesis KEV: evidence the authority lists haven\'t Reached Yet',
        description: 'A live analysis of Vulnesis KEV,  an independent, evidence-driven catalogue of CVEs with corroborated exploitation signals that aren\'t (yet) on CISA, ENISA, or VulnCheck KEV. Qualifying-signal breakdowns, added-over-time pace, vendor concentration, ransomware overlap, and a searchable table of every entry.',
        keywords: 'Vulnesis KEV, known exploited vulnerabilities, CISA KEV, ENISA, VulnCheck KEV, exploitation evidence, CrowdSec, MISP, Shadowserver, Snort, Nuclei, Metasploit, ransomware, EPSS, vulnerability prioritisation',
        tags: ['KEV', 'Exploits', 'Intelligence'],
        publishDate: '2026-05-13',
        category: 'Intelligence',
        type: 'Research Lab',
        featured: true,
        docs: [{ label: 'VDB API docs', href: DOCS.vdbApi }],
    },
    {
        slug: 'exploit-intelligence-signals',
        path: '/articles/exploit-intelligence-signals',
        title: 'Exploit intelligence signals',
        description: 'A seven-tier view of how the world\'s exploit data actually stacks up,  from social mentions to KEV listings to EPSS predictions. Live counts from the Vulnesis VDB, honestly sourced.',
        keywords: 'exploit intelligence, CVE, KEV, EPSS, CESS, Coalition ESS, Snort rules, Metasploit, Nuclei, ExploitDB, bug bounty, CrowdSec, VulnCheck, exploitation maturity, vulnerability prioritisation',
        tags: ['Exploits', 'Intelligence', 'KEV'],
        publishDate: '2026-05-13',
        category: 'Intelligence',
        type: 'Research Lab',
        featured: true,
        docs: [{ label: 'VDB API docs', href: DOCS.vdbApi }],
    },
    {
        slug: 'vendor-disclosure-trends',
        path: '/articles/vendor-disclosure-trends',
        title: 'Vendor disclosure trends',
        description: `Monthly and yearly vendor disclosure counts, broken down by CVE, GHSA, and everything else. Live data from the Vulnesis VDB, sourced from ${VDB_SOURCES} authorities. An honest look at who's actually writing the world's advisories.`,
        keywords: 'CVE trends, GHSA, vulnerability disclosure, vendor advisories, CNA, vulnerability database, VDB, OSV, supply chain security',
        tags: ['Disclosure', 'Trends', 'VDB'],
        publishDate: '2026-03-26',
        category: 'Intelligence',
        type: 'Research Lab',
        featured: true,
    },
    {
        slug: 'sbom-source-of-truth',
        path: '/articles/sbom-source-of-truth',
        title: 'SBOM: source of truth for software supply chain security',
        description: 'Why every software team needs an SBOM. From incident response to regulatory compliance,  and the 11 hidden problems with vendor SBOM generators that Vulnesis solves.',
        keywords: 'SBOM, software bill of materials, CycloneDX, SPDX, supply chain security, vulnerability management, SCA, incident response, SLSA, EO 14028, EU CRA, dependency confusion, signed SBOM, provenance',
        tags: ['SBOM', 'Supply Chain', 'Compliance'],
        publishDate: '2026-03-17',
        category: 'Supply Chain',
        type: 'Articles',
        featured: false,
        docs: [{ label: 'SBOM docs', href: DOCS.sbom }],
    },
    {
        slug: 'matching-cloud-vulns',
        path: '/articles/matching-cloud-vulns',
        title: 'Matching cloud vulnerabilities',
        description: 'How Vulnesis correlates cloud-provider advisories to your running workloads using the IETF CRIT specification,  deterministic matching across AWS, GCP, and Azure.',
        keywords: 'cloud vulnerabilities, CVE matching, IETF CRIT, cloud security, AWS advisories, GCP advisories, Azure advisories, vulnerability correlation, CPE, purl',
        tags: ['Cloud', 'CRIT', 'Matching'],
        publishDate: '2026-05-03',
        category: 'Cloud',
        type: 'Research Lab',
        featured: false,
        docs: [{ label: 'Cloud security docs', href: DOCS.cloudSecurity }, { label: 'Cloud findings', href: DOCS.cloudFindings }],
    },
    {
        slug: 'bypassing-scanners',
        path: '/articles/bypassing-scanners',
        title: 'Bypassing the need for scanners',
        description: 'Traditional vulnerability scanners fire after the code is already written, committed, and pushed. The feedback loop is architecturally broken. Here\'s why AI coding agents make the old model obsolete.',
        keywords: 'AI coding agents, vulnerability scanners, shift-left, pre-commit security, SCA, SAST, AI assistants, Strix AI, supply chain security, developer workflow',
        tags: ['AI', 'Shift-Left', 'DevSecOps'],
        publishDate: '2026-04-14',
        category: 'AI Coding Agents',
        type: 'Articles',
        featured: false,
        docs: [{ label: 'Strix docs', href: DOCS.pix }, { label: 'Dependency guard', href: DOCS.pixDependencyGuard }],
    },
    {
        slug: 'patch-tuesday',
        path: '/articles/patch-tuesday',
        title: 'Patch Tuesday archive',
        description: 'Every Microsoft Patch Tuesday release, CVE-by-CVE, with downloadable CSAF + VEX documents and live exploit intelligence from the Vulnesis VDB. Navigate the full history or deep-link to any month.',
        keywords: 'Patch Tuesday, MSRC, Microsoft Security Response Center, CVE, CSAF, VEX, Windows patches, KB articles, vulnerability advisories, Microsoft vulnerabilities, exploitability index',
        tags: ['Microsoft', 'Patches', 'CSAF'],
        publishDate: '2026-05-12',
        category: 'Intelligence',
        type: 'Research Lab',
        featured: true,
        vendor: 'Microsoft',
    },
    {
        slug: 'google-archive',
        path: '/articles/google-archive',
        title: 'Google / Chrome security advisory archive',
        description: 'Every Google-attributable CVE across five programmes,  GCVE (Google\'s CNA), Google Cloud Security Bulletins (incl. Chrome stable channel + Android Security Bulletin redistributions), Project Zero in-the-wild tracker, and the ~20 Google-maintained open-source projects (Chromium, Android/AOSP, ChromeOS, Go, Kubernetes, TensorFlow, Angular, Bazel, gRPC, Protocol Buffers, gVisor, Flutter, Dart, Firebase, Skia, Tink, V8, Material, ORTools, Polymer, Istio, googleapis SDKs). Month by month, enriched with live KEV / EPSS / PoC maturity from the Vulnesis VDB.',
        keywords: 'Google, Chrome, Chromium, Android, AOSP, ChromeOS, Google Cloud, GCP, Compute Engine, GKE, Project Zero, 0day in the wild, GCVE, golang, Go, Kubernetes, k8s, TensorFlow, Angular, Bazel, gRPC, Protocol Buffers, gVisor, Flutter, Dart, Firebase, Skia, Tink, V8, Material Design, OR-Tools, Polymer, Istio, googleapis, CVE, vulnerability advisories',
        tags: ['Google', 'Chrome', 'Android', 'Project Zero'],
        publishDate: '2026-05-25',
        category: 'Intelligence',
        type: 'Research Lab',
        featured: true,
        vendor: 'Google / Chrome',
    },
    {
        slug: 'apple-archive',
        path: '/articles/apple-archive',
        title: 'Apple security advisory archive',
        description: 'Every Apple-vendor CVE across macOS, iOS, iPadOS, tvOS, watchOS, visionOS, Safari (WebKit), Xcode, iCloud for Windows, iTunes, Apple TV, HomePod, AirTag, and the broader Apple portfolio,  month by month, enriched with live KEV / EPSS / PoC maturity from the Vulnesis VDB.',
        keywords: 'Apple, macOS, iOS, iPadOS, tvOS, watchOS, visionOS, Safari, WebKit, Xcode, iCloud, iTunes, Apple TV, HomePod, AirTag, AirPods, Apple security release, HT201222, CVE, vulnerability advisories',
        tags: ['Apple', 'macOS', 'iOS', 'Safari'],
        publishDate: '2026-05-25',
        category: 'Intelligence',
        type: 'Research Lab',
        featured: true,
        vendor: 'Apple',
    },
    {
        slug: 'canonical-archive',
        path: '/articles/canonical-archive',
        title: 'Canonical / Ubuntu security advisory archive',
        description: 'Every Ubuntu Security Notice (USN-NNNN-N) across all supported LTS releases, plus Livepatch, Snap store advisories, and the broader Canonical portfolio (MAAS, Juju, Multipass, microK8s, LXD, Incus, Charmed Kubernetes). Month by month, enriched with live KEV / EPSS / PoC maturity from the Vulnesis VDB.',
        keywords: 'Canonical, Ubuntu, USN, Ubuntu Security Notices, Ubuntu LTS, Livepatch, Snapcraft, Snap store, MAAS, Juju, Multipass, microK8s, LXD, Incus, Charmed Kubernetes, Ubuntu Pro, CVE, vulnerability advisories',
        tags: ['Canonical', 'Ubuntu', 'USN', 'Snap'],
        publishDate: '2026-05-25',
        category: 'Intelligence',
        type: 'Research Lab',
        featured: true,
        vendor: 'Canonical',
    },
    {
        slug: 'alpine-archive',
        path: '/articles/alpine-archive',
        title: 'Alpine Linux security advisory archive',
        description: 'Every Alpine Linux security advisory across all supported releases (Alpine 3.18, 3.19, 3.20, 3.21, edge),  aports source packages from the Alpine secdb feed plus the same package as it ships in the Docker Hub Official Alpine image, Chainguard hardened images, Wolfi undistro, and the Red Hat hardened registry. Same upstream package, different vulnerability footprint per registry. Month by month, enriched with live KEV / EPSS / PoC maturity from the Vulnesis VDB.',
        keywords: 'Alpine Linux, Alpine secdb, aports, alpine:3.18, alpine:3.19, alpine:3.20, alpine:3.21, alpine edge, apk, musl, Docker Hub Alpine, Chainguard images, Wolfi, Red Hat hardened registry, distroless, base image, container registry, CVE, vulnerability advisories',
        tags: ['Alpine', 'Containers', 'Chainguard', 'Wolfi'],
        publishDate: '2026-05-25',
        category: 'Intelligence',
        type: 'Research Lab',
        featured: true,
        vendor: 'Alpine',
    },
    {
        slug: 'suse-archive',
        path: '/articles/suse-archive',
        title: 'SUSE security advisory archive',
        description: 'Every SUSE security advisory,  SUSE-SU-* errata for SUSE Linux Enterprise Server and SUSE Manager, openSUSE-SU-* errata for Leap and Tumbleweed, plus Rancher-portfolio CVEs across K3s, RKE2, NeuVector, Harvester, and Longhorn. Month by month, enriched with live KEV / EPSS / PoC maturity from the Vulnesis VDB.',
        keywords: 'SUSE, SLES, SUSE Linux Enterprise, openSUSE, openSUSE Leap, openSUSE Tumbleweed, SUSE Manager, SUSE-SU, openSUSE-SU, Rancher, RKE2, K3s, NeuVector, Harvester, Longhorn, CSAF, CVE, vulnerability advisories',
        tags: ['SUSE', 'SLES', 'openSUSE', 'Rancher'],
        publishDate: '2026-05-25',
        category: 'Intelligence',
        type: 'Research Lab',
        featured: true,
        vendor: 'SUSE',
    },
    {
        slug: 'cloudflare-archive',
        path: '/articles/cloudflare-archive',
        title: 'Cloudflare security advisory archive',
        description: 'Every Cloudflare security advisory,  CNA GHSA entries from the cloudflare/advisories repo, blog disclosures from blog.cloudflare.com/tag/cve, and changelog notices from developers.cloudflare.com/changelog,  covering Workers, Pages, R2, D1, Access, Tunnel, WAF, DNS, Magic Transit, and the rest of the portfolio. Month by month, enriched with live KEV / EPSS / PoC maturity from the Vulnesis VDB.',
        keywords: 'Cloudflare, Cloudflare CNA, cloudflare/advisories, GHSA, Cloudflare Workers, Cloudflare Pages, Cloudflare R2, Cloudflare D1, Cloudflare Access, Cloudflare Tunnel, cloudflared, WARP, Wrangler, Miniflare, Magic Transit, Magic WAN, Cloudflare WAF, Cloudflare DNS, CVE, vulnerability advisories',
        tags: ['Cloudflare', 'CNA', 'Workers', 'WAF'],
        publishDate: '2026-05-25',
        category: 'Intelligence',
        type: 'Research Lab',
        featured: true,
        vendor: 'Cloudflare',
    },
    {
        slug: 'alibaba-archive',
        path: '/articles/alibaba-archive',
        title: 'Alibaba security advisory archive',
        description: 'Every Alibaba Cloud Linux 2 security advisory (ALINUX2-SA-*) and every CVE naming Alibaba or Aliyun as the affected vendor across the Aliyun product portfolio (ECS, OSS, RDS, SLB, PolarDB, Lindorm, MaxCompute, DataWorks) plus Dragonwell JDK,  month by month, enriched with live KEV / EPSS / PoC maturity from the Vulnesis VDB.',
        keywords: 'Alibaba, Alibaba Cloud, Aliyun, ALINUX, ALINUX2-SA, Alibaba Cloud Linux 2, Aliyun ECS, Aliyun OSS, Aliyun RDS, Aliyun SLB, PolarDB, Lindorm, MaxCompute, DataWorks, Dragonwell, Alibaba ACK, CVE, vulnerability advisories',
        tags: ['Alibaba', 'Alibaba Cloud', 'ALINUX', 'Aliyun'],
        publishDate: '2026-05-25',
        category: 'Intelligence',
        type: 'Research Lab',
        featured: true,
        vendor: 'Alibaba',
    },
    {
        slug: 'cisco-archive',
        path: '/articles/cisco-archive',
        title: 'Cisco security advisory archive',
        description: 'Every Cisco PSIRT security advisory (cisco-sa-*) and every CVE naming Cisco as the affected vendor across IOS, IOS-XE, NX-OS, ASA, Firepower, Meraki, Webex, AnyConnect, Catalyst, Nexus, and acquired products (Duo, AppDynamics, ThousandEyes),  month by month, enriched with live KEV / EPSS / PoC maturity from the Vulnesis VDB.',
        keywords: 'Cisco, PSIRT, cisco-sa, Cisco IOS, IOS-XE, NX-OS, ASA, Firepower, FMC, FXOS, Meraki, Webex, AnyConnect, Catalyst, Nexus, Duo Security, AppDynamics, ThousandEyes, CVE, vulnerability advisories',
        tags: ['Cisco', 'PSIRT', 'Networking', 'IOS-XE'],
        publishDate: '2026-05-25',
        category: 'Intelligence',
        type: 'Research Lab',
        featured: true,
        vendor: 'Cisco',
    },
    {
        slug: 'aws-archive',
        path: '/articles/aws-archive',
        title: 'AWS security advisory archive',
        description: 'Every Amazon Linux ALAS advisory (AL1, AL2, AL2023), every AWS Security Bulletin for cloud services (EC2, S3, IAM, EKS, ECS, Lambda, RDS), and every CVE in the official AWS SDKs (Java, Go, JavaScript, Python, CDK),  month by month, enriched with live KEV / EPSS / PoC maturity from the Vulnesis VDB.',
        keywords: 'AWS, Amazon Linux, ALAS, AL1, AL2, AL2023, AWS security bulletins, AWS SDK, aws-sdk-go, aws-sdk-java, aws-sdk-js, boto3, AWS CDK, EC2, S3, IAM, EKS, ECS, Lambda, RDS, CSAF, VEX, CVE, vulnerability advisories',
        tags: ['AWS', 'Amazon Linux', 'ALAS', 'AWS SDK'],
        publishDate: '2026-05-25',
        category: 'Intelligence',
        type: 'Research Lab',
        featured: true,
        vendor: 'AWS',
    },
    {
        slug: 'broadcom-archive',
        path: '/articles/broadcom-archive',
        title: 'Broadcom security advisory archive',
        description: 'Every Broadcom security advisory across the VMware, Bitnami, Cloud Foundry, and Tanzu portfolios,  month by month, with VMSA-coded VMware bulletins, Bitnami packaged-software CVEs, BOSH stemcell + Cloud Foundry buildpack enrichment, downloadable CSAF where available, and live exploit intelligence from the Vulnesis VDB.',
        keywords: 'Broadcom, VMware, VMSA, VMware Security Advisory, vCenter, vSphere, ESXi, Aria Automation, Tanzu, Cloud Foundry, BOSH, Bitnami, Bitnami Helm chart, CSAF, VEX, CVE, vulnerability advisories, kernel CVE, security errata',
        tags: ['Broadcom', 'VMware', 'VMSA', 'Bitnami'],
        publishDate: '2026-05-25',
        category: 'Intelligence',
        type: 'Research Lab',
        featured: true,
        vendor: 'Broadcom / VMware',
    },
    {
        slug: 'redhat-archive',
        path: '/articles/redhat-archive',
        title: 'Red Hat security advisory archive',
        description: 'Every Red Hat Security Advisory (RHSA), month by month, with downloadable CSAF documents, full CVE coverage, affected products, and live exploit intelligence from the Vulnesis VDB. Navigate the full RHSA history or deep-link to any month.',
        keywords: 'RHSA, Red Hat Security Advisory, Red Hat Enterprise Linux, RHEL, errata, CSAF, VEX, CVE, vulnerability advisories, kernel CVE, OpenShift, JBoss, package updates, security errata, Vulnesis VDB',
        tags: ['Red Hat', 'RHSA', 'Patches', 'CSAF'],
        publishDate: '2026-05-24',
        category: 'Intelligence',
        type: 'Research Lab',
        featured: true,
        vendor: 'Red Hat',
    },
    {
        slug: 'just-patch',
        path: '/articles/just-patch',
        title: 'Just patch it',
        description: 'The decline of the CVE program, NVD obsolescence, the CISA ADP downgrade, and GCVE\'s federated takeover,  visualised. Why "just patch" is the security industry\'s alternator joke.',
        keywords: 'CVE program, NVD, NIST, CISA, Vulnrichment, ADP, GCVE, CIRCL, CNA, patch availability, vulnerability disclosure, EO 14028, KEV, vulnerability database',
        tags: ['CVE', 'NVD', 'GCVE', 'Disclosure', 'Supply Chain'],
        publishDate: '2026-05-19',
        category: 'Supply Chain',
        type: 'Articles',
        featured: false,
        docs: [{ label: 'Safe Harbour strategies', href: DOCS.scaAutofixStrategies }],
    },
]

export const articlesBySlug: Record<string, ArticleMeta> = Object.fromEntries(
    articles.map(a => [a.slug, a]),
)

// Vendor patching advisory pages that have not yet shipped. Footer renders
// these as "coming soon" entries to set expectations for the wider programme.
export const upcomingVendorArchives: { vendor: string }[] = [
]

export function vendorArchives(): ArticleMeta[] {
    return articles.filter(a => !!a.vendor)
}

// Vendor branding lookups. Every vendor with a shipped archive (or upcoming
// tile) must have either an MDI icon or an inline Simple Icons SVG path here
//,  no vendor should fall back to a letter mark.
export const VENDOR_MDI_MAP: Record<string, string> = {
    'Microsoft': 'mdi-microsoft',
    'Red Hat': 'mdi-redhat',
    'AWS': 'mdi-aws',
    'Apple': 'mdi-apple',
    'Canonical': 'mdi-ubuntu',
    'Canonical / Ubuntu': 'mdi-ubuntu',
    'Google / Chrome': 'mdi-google-chrome',
}

// Simple Icons (https://simpleicons.org/) path data, MIT-licensed.
// Stored as raw `d` strings; consumers wrap in <svg viewBox="0 0 24 24">.
export const VENDOR_SVG_MAP: Record<string, string> = {
    'Cloudflare': 'M16.5088 16.8447c.1475-.5068.0908-.9707-.1553-1.3154-.2246-.3164-.6045-.499-1.0615-.5205l-8.6592-.1123a.1559.1559 0 0 1-.1333-.0713c-.0283-.042-.0351-.0986-.021-.1553.0278-.084.1123-.1484.2036-.1562l8.7359-.1123c1.0351-.0489 2.1601-.8868 2.5537-1.9136l.499-1.3013c.0215-.0561.0293-.1128.0147-.168-.5625-2.5463-2.835-4.4453-5.5499-4.4453-2.5039 0-4.6284 1.6177-5.3876 3.8614-.4927-.3658-1.1187-.5625-1.794-.499-1.2026.119-2.1665 1.083-2.2861 2.2856-.0283.31-.0069.6128.0635.894C1.5683 13.171 0 14.7754 0 16.752c0 .1748.0142.3515.0352.5273.0141.083.0844.1475.1689.1475h15.9814c.0909 0 .1758-.0645.2032-.1553l.12-.4268zm2.7568-5.5634c-.0771 0-.1611 0-.2383.0112-.0566 0-.1054.0415-.127.0976l-.3378 1.1744c-.1475.5068-.0918.9707.1543 1.3164.2256.3164.6055.498 1.0625.5195l1.8437.1133c.0557 0 .1055.0263.1329.0703.0283.043.0351.1074.0214.1562-.0283.084-.1132.1485-.204.1553l-1.921.1123c-1.041.0488-2.1582.8867-2.5527 1.914l-.1406.3585c-.0283.0713.0215.1416.0986.1416h6.5977c.0771 0 .1474-.0489.169-.126.1122-.4082.1757-.837.1757-1.2803 0-2.6025-2.125-4.727-4.7344-4.727',
    'Cisco': 'M16.331 18.171V17.06l-.022.01c-.25.121-.522.19-.801.203a1.186 1.186 0 01-.806-.237 1.038 1.038 0 01-.352-.498 1.21 1.21 0 01-.023-.667c.052-.225.178-.426.357-.569.16-.134.355-.218.562-.242a1.85 1.85 0 011.061.198l.024.013v-1.117l-.051-.014a2.862 2.862 0 00-1.011-.132 2.34 2.34 0 00-.903.206c-.287.132-.54.327-.739.571a2.221 2.221 0 00-.04 2.705c.295.378.709.645 1.175.756.491.12 1.006.102 1.487-.052l.082-.023M5.336 18.171V17.06l-.022.01c-.25.121-.522.19-.801.203a1.183 1.183 0 01-.806-.237 1.03 1.03 0 01-.351-.498 1.202 1.202 0 01-.024-.667c.052-.225.177-.426.357-.569.16-.134.355-.218.562-.242a1.85 1.85 0 011.061.198l.024.013v-1.117l-.051-.014a2.862 2.862 0 00-1.011-.132 2.344 2.344 0 00-.903.206 2.08 2.08 0 00-.74.571 2.224 2.224 0 00-.041 2.705 2.11 2.11 0 001.176.756c.491.12 1.005.102 1.487-.052l.083-.023M9.26 17.249l-.004.957.07.012c.22.041.441.069.664.085.195.019.391.022.587.012.187-.014.372-.049.551-.104.21-.06.405-.163.571-.305a1.16 1.16 0 00.333-.478 1.31 1.31 0 00-.007-.96 1.068 1.068 0 00-.298-.414 1.261 1.261 0 00-.438-.255l-.722-.268a.388.388 0 01-.197-.188.245.245 0 01.008-.219.382.382 0 01.154-.142.798.798 0 01.257-.074c.153-.022.308-.021.46.005.18.02.358.051.533.096l.038.008v-.883l-.069-.015a4.749 4.749 0 00-.543-.097 2.844 2.844 0 00-.714-.003c-.3.027-.585.143-.821.33-.16.126-.281.293-.351.484-.104.29-.105.608 0 .899.054.145.14.274.252.381.097.093.207.173.327.236.157.084.324.149.497.195.057.017.114.035.17.054l.085.031.024.01c.084.03.162.078.226.14.045.042.08.094.101.151a.325.325 0 01.001.161.339.339 0 01-.166.198.856.856 0 01-.275.086 2.032 2.032 0 01-.427.021 5.208 5.208 0 01-.557-.074 9.195 9.195 0 01-.287-.067l-.033-.006zm-2.475.995h1.05v-4.167h-1.05v4.167zm12.162-2.936a1.095 1.095 0 011.541.158 1.094 1.094 0 01-.157 1.541l-.017.014a1.096 1.096 0 01-1.367-1.713m-1.525.854a2.193 2.193 0 002.666 2.107 2.139 2.139 0 00.701-3.937 2.207 2.207 0 00-3.367 1.83M22.961 10.728a.52.52 0 001.039 0V9.573a.52.52 0 00-1.039 0v1.155M20.117 10.728a.522.522 0 001.041 0V8.139a.521.521 0 00-1.04 0v2.589M17.231 11.771a.521.521 0 001.039 0V6.17a.52.52 0 00-1.039 0v5.601M14.393 10.728a.521.521 0 001.04 0V8.139a.52.52 0 00-1.039 0v2.589M11.494 10.728a.522.522 0 001.039 0V9.573a.52.52 0 00-1.039 0v1.155M8.624 10.728a.52.52 0 001.039 0V8.139a.52.52 0 00-1.039 0v2.589M5.737 11.771a.52.52 0 001.039 0V6.17a.52.52 0 00-1.039 0v5.601M2.876 10.728a.522.522 0 001.04 0V8.139a.52.52 0 00-1.039 0v2.589M0 10.728a.521.521 0 001.039 0V9.573a.52.52 0 00-1.039 0v1.155',
    'Broadcom / VMware': 'M.5 10.1a.505.505 0 00-.197.048.497.497 0 00-.25.68l1.138 2.475c.179.38.38.592.721.592.342 0 .542-.22.72-.592l1.003-2.186a.144.144 0 01.144-.092.16.16 0 01.157.16v2.118a.535.535 0 101.066 0v-1.73a.531.531 0 01.566-.552.52.52 0 01.541.551v1.73a.531.531 0 00.53.593.539.539 0 00.535-.592v-1.73a.531.531 0 01.564-.552.52.52 0 01.543.551v1.73a.531.531 0 00.528.593.535.535 0 00.535-.592v-1.969a1.234 1.234 0 00-1.283-1.23 1.647 1.647 0 00-1.14.486 1.26 1.26 0 00-1.095-.483 1.807 1.807 0 00-1.074.483 1.287 1.287 0 00-.961-.483 1.177 1.177 0 00-1.158.786l-.729 1.716-.933-2.203.011-.004A.505.505 0 00.5 10.1zm18.43.06a.27.27 0 00-.266.274h.002v3.142a.27.27 0 10.535 0v-1.222c0-1.037.571-1.56 1.27-1.643a.266.266 0 00.238-.274.258.258 0 00-.266-.269 1.465 1.465 0 00-1.242.88v-.614a.266.266 0 00-.271-.274zm-6.735.008a.273.273 0 00-.25.217l-.912 2.627-.902-2.62a.28.28 0 00-.274-.22.266.266 0 00-.27.258.493.493 0 00.034.144l1.09 3.037.02-.007a.319.319 0 00.298.242.3.3 0 00.293-.242l.903-2.583.896 2.583a.3.3 0 00.293.242h.018a.319.319 0 00.293-.242l1.097-3.038a.512.512 0 00.033-.144.258.258 0 00-.265-.25.262.262 0 00-.258.209l-.918 2.63-.904-2.626a.285.285 0 00-.278-.217h-.025a.273.273 0 00-.012 0zm10.168.008a1.75 1.75 0 00-1.691 1.851 1.765 1.765 0 001.76 1.858l-.008.013a1.784 1.784 0 001.33-.539.228.228 0 00.082-.17.228.228 0 00-.379-.168 1.435 1.435 0 01-1.018.415 1.237 1.237 0 01-1.24-1.207h2.555a.247.247 0 00.246-.247c0-.945-.593-1.806-1.637-1.806zm-5.744.002a1.571 1.571 0 00-.158.006 2.384 2.384 0 00-1.078.205.22.22 0 00-.143.222.24.24 0 00.235.229.266.266 0 00.095-.024 1.822 1.822 0 01.834-.162c.691 0 1.07.334 1.07.979v.125a3.796 3.796 0 00-1.103-.15c-.892 0-1.52.4-1.52 1.16l-.003-.004c0 .736.671 1.117 1.34 1.117a1.575 1.575 0 001.298-.62v.343a.247.247 0 00.254.25.254.254 0 00.258-.262v-1.983a1.416 1.416 0 00-.379-1.046 1.571 1.571 0 00-1-.385zm5.719.43c.714 0 1.085.565 1.139 1.214h-2.278a1.222 1.222 0 011.139-1.215zm-5.885 1.382a3.75 3.75 0 011.057.153V12.49c0 .57-.539.973-1.2.973-.485 0-.904-.261-.904-.713 0-.467.375-.76 1.047-.76Z',
    'Alpine': 'M5.998 1.607L0 12l5.998 10.393h12.004L24 12 18.002 1.607H5.998zM9.965 7.12L12.66 9.9l1.598 1.595.002-.002 2.41 2.363c-.2.14-.386.252-.563.344a3.756 3.756 0 01-.496.217 2.702 2.702 0 01-.425.111c-.131.023-.25.034-.358.034-.13 0-.242-.014-.338-.034a1.317 1.317 0 01-.24-.072.95.95 0 01-.2-.113l-1.062-1.092-3.039-3.041-1.1 1.053-3.07 3.072a.974.974 0 01-.2.111 1.274 1.274 0 01-.237.073c-.096.02-.209.033-.338.033-.108 0-.227-.009-.358-.031a2.7 2.7 0 01-.425-.114 3.748 3.748 0 01-.496-.217 5.228 5.228 0 01-.563-.343l6.803-6.727zm4.72.785l4.579 4.598 1.382 1.353a5.24 5.24 0 01-.564.344 3.73 3.73 0 01-.494.217 2.697 2.697 0 01-.426.111c-.13.023-.251.034-.36.034-.129 0-.241-.014-.337-.034a1.285 1.285 0 01-.385-.146c-.033-.02-.05-.036-.053-.04l-1.232-1.218-2.111-2.111-.334.334L12.79 9.8l1.896-1.897zm-5.966 4.12v2.529a2.128 2.128 0 01-.356-.035 2.765 2.765 0 01-.422-.116 3.708 3.708 0 01-.488-.214 5.217 5.217 0 01-.555-.34l1.82-1.825Z',
    'Alibaba': 'M3.996 4.517h5.291L8.01 6.324 4.153 7.506a1.668 1.668 0 0 0-1.165 1.601v5.786a1.668 1.668 0 0 0 1.165 1.6l3.857 1.183 1.277 1.807H3.996A3.996 3.996 0 0 1 0 15.487V8.513a3.996 3.996 0 0 1 3.996-3.996m16.008 0h-5.291l1.277 1.807 3.857 1.182c.715.227 1.17.889 1.165 1.601v5.786a1.668 1.668 0 0 1-1.165 1.6l-3.857 1.183-1.277 1.807h5.291A3.996 3.996 0 0 0 24 15.487V8.513a3.996 3.996 0 0 0-3.996-3.996m-4.007 8.345H8.002v-1.804h7.995Z',
    'SUSE': 'M10.724 0a12 12 0 0 0-9.448 4.623c1.464.391 2.5.727 2.81.832.005-.19.037-1.893.037-1.893s.004-.04.025-.06c.026-.026.065-.018.065-.018.385.056 8.602 1.274 12.066 3.292.427.25.638.517.902.786.958.99 2.223 5.108 2.359 5.957.005.033-.036.07-.054.083a5.177 5.177 0 0 1-.313.228c-.82.55-2.708 1.872-5.13 1.656-2.176-.193-5.018-1.44-8.445-3.699.336.79.668 1.58 1 2.371.497.258 5.287 2.7 7.651 2.651 1.904-.04 3.941-.968 4.756-1.458 0 0 .179-.108.257-.048.085.066.061.167.041.27-.05.234-.164.66-.242.863l-.065.165c-.093.25-.183.482-.356.625-.48.436-1.246.784-2.446 1.305-1.855.812-4.865 1.328-7.66 1.31-1.001-.022-1.968-.133-2.817-.232-1.743-.197-3.161-.357-4.026.269A12 12 0 0 0 10.724 24a12 12 0 0 0 12-12 12 12 0 0 0-12-12zM13.4 6.963a3.503 3.503 0 0 0-2.521.942 3.498 3.498 0 0 0-1.114 2.449 3.528 3.528 0 0 0 3.39 3.64 3.48 3.48 0 0 0 2.524-.946 3.504 3.504 0 0 0 1.114-2.446 3.527 3.527 0 0 0-3.393-3.64zm-.03 1.035a2.458 2.458 0 0 1 2.368 2.539 2.43 2.43 0 0 1-.774 1.706 2.456 2.456 0 0 1-1.762.659 2.461 2.461 0 0 1-2.364-2.542c.02-.655.3-1.26.777-1.707a2.419 2.419 0 0 1 1.756-.655zm.402 1.23c-.602 0-1.087.325-1.087.727 0 .4.485.725 1.087.725.6 0 1.088-.326 1.088-.725 0-.402-.487-.726-1.088-.726Z',
}

// Microsoft's archive is the Patch Tuesday programme,  surface the full brand
// on the tile rather than just "Microsoft". Other vendors render as-is.
export const VENDOR_DISPLAY_NAME: Record<string, string> = {
    'Microsoft': 'Microsoft Patch Tuesday',
}

export interface VendorTile {
    name: string
    label: string
    to?: string
    mdi?: string
    svg?: string
    soon?: boolean
}

export function buildTile(vendor: string, to?: string, soon = false): VendorTile {
    return {
        name: vendor,
        label: VENDOR_DISPLAY_NAME[vendor] ?? vendor,
        to,
        mdi: VENDOR_MDI_MAP[vendor],
        svg: VENDOR_SVG_MAP[vendor],
        soon,
    }
}

export function articleByPath(path: string): ArticleMeta | undefined {
    return articles.find(a => a.path === path)
}

export function allKeywords(): string[] {
    const seen = new Set<string>()
    for (const a of articles) {
        for (const k of a.keywords.split(',').map(s => s.trim()).filter(Boolean)) {
            seen.add(k)
        }
    }

    return [...seen].sort((a, b) => a.localeCompare(b))
}

export function allTags(): string[] {
    const seen = new Set<string>()
    for (const a of articles) {
        for (const t of a.tags) seen.add(t)
    }

    return [...seen].sort((a, b) => a.localeCompare(b))
}
