// The /integrations page (src/pages/features/pipeline-integrations.vue) and its
// crawler copy (pipelineIntegrations in src/ssr/pages.ts) both render from this
// module, so a count or a connector cannot say one thing to people and another
// to crawlers. Every number below is derived from the catalogue it counts.
import { platforms } from '../components/ci-cd-tutorials/platforms'
import { stixTools } from '../components/stix-integrations/stix-tools'
import { EDITOR_SURFACE } from './agent-surface'
import { CODING_AGENTS } from './coding-agents'
import { MCP_CLIENTS } from './mcp-server-page'
import { packageFirewallEcosystems } from './package-firewall-config'
import { TOOL_CATEGORIES } from './tool-categories'

/**
 * Tools with their own /tools/<slug> page, the length of `sastTools` in
 * src/components/sast-tools/tools.ts. That module is 700 KB of tutorial content,
 * too heavy to pull into this page's chunk for one number, so the count is kept
 * here and integrations-page.test.ts fails when the two differ.
 */
export const DOCUMENTED_TOOL_COUNT = 216

/** Providers the AI Firewall gateway fronts (AI_FIREWALL_PROVIDERS in src/ssr/pages.ts). */
export const LLM_PROVIDER_COUNT = 13

export interface IntegrationStat {
    n: number
    label: string
    accent?: boolean
}

export const INTEGRATION_STATS: IntegrationStat[] = [
    { n: DOCUMENTED_TOOL_COUNT, label: 'documented security tools' },
    { n: platforms.length, label: 'CI/CD platforms' },
    { n: stixTools.length, label: 'SIEM, SOAR and edge guides' },
    { n: CODING_AGENTS.length, label: 'AI coding agents' },
    { n: LLM_PROVIDER_COUNT, label: 'LLM providers' },
    { n: packageFirewallEcosystems.length, label: 'package registries', accent: true },
]

export interface AdoptionStep {
    title: string
    body: string
}

export const ADOPTION_STEPS: AdoptionStep[] = [
    { title: 'Connect the GitHub App or GitLab.', body: 'Repositories, owners and pull requests arrive with their context.' },
    { title: 'Point your scanners at Vulnesis.', body: 'SARIF, CycloneDX or SPDX from any tool, or the free CLI in any pipeline.' },
    { title: 'Watch coverage fill in.', body: 'Every scanner category shows its volume, reach and recency.' },
]

/** Short row labels for the tool-category bars, keyed by TOOL_CATEGORIES id. */
const CATEGORY_SHORT_LABELS: Record<string, string> = {
    sast: 'SAST',
    sca: 'SCA',
    container: 'Containers',
    dast: 'DAST',
    compilers: 'Compilers and linters',
    sbom: 'SBOM generators',
    cloud: 'CSPM and cloud',
    iac: 'IaC',
    pentest: 'Pentest and bounty',
    secrets: 'Secrets',
    network: 'Network and VM',
    fuzzing: 'Fuzzing',
    compliance: 'Policy engines',
    license: 'Licence',
    mobile: 'Mobile',
}

export interface ScannerBar {
    id: string
    label: string
    count: number

    /** Bar length as a percentage of the largest category. */
    pct: number
}

/** One bar per tool category, largest first. A tool in two categories counts in both. */
export const scannerBars = (): ScannerBar[] => {
    const rows = TOOL_CATEGORIES.map(c => ({
        id: c.id,
        label: CATEGORY_SHORT_LABELS[c.id] ?? c.title,
        count: c.tools.length,
    })).sort((a, b) => b.count - a.count)
    const max = Math.max(1, ...rows.map(r => r.count))

    return rows.map(r => ({ ...r, pct: Math.round((r.count / max) * 100) }))
}

export interface CiCdLink {
    name: string
    to: string
}

/** Every CI/CD platform with a tutorial page under /integrations. */
export const CICD_LINKS: CiCdLink[] = platforms.map(p => ({ name: p.name, to: `/integrations/${p.routeSlug}` }))

export interface ConnectorChip {
    label: string
    to?: string
    featured?: boolean
}

export interface ConnectorCard {
    title: string
    tier: string
    tierTone: 'free' | 'pro'
    body: string
    dark?: boolean
    chips: ConnectorChip[]
}

export const CONNECTOR_CARDS: ConnectorCard[] = [
    {
        title: 'Source control',
        tier: 'free',
        tierTone: 'free',
        body: 'Link repositories, enrich metadata and write results back.',
        chips: [{ label: 'GitHub App', featured: true }, { label: 'GitLab' }],
    },
    {
        title: 'Cloud',
        tier: 'Pro',
        tierTone: 'pro',
        body: 'Findings verified against live resources, matched with the IETF CRIT model.',
        chips: [
            { label: 'AWS Identity Center', featured: true },
            { label: 'Wiz', featured: true },
            { label: 'Amazon Inspector' },
            { label: 'Security Hub' },
            { label: 'GuardDuty' },
            { label: 'AWS Config' },
            { label: 'Macie' },
            { label: 'IAM Access Analyzer' },
            { label: 'AWS WAF' },
        ],
    },
    {
        title: 'Messaging and tickets',
        tier: 'Pro',
        tierTone: 'pro',
        body: 'Finding digests where the team already talks, routed by rule.',
        chips: [
            { label: 'Slack', featured: true },
            { label: 'Microsoft Teams' },
            { label: 'Discord' },
            { label: 'Google Chat' },
            { label: 'Jira Cloud', featured: true },
            { label: 'GitHub Issues' },
            { label: 'Signed webhooks' },
        ],
    },
    {
        title: 'SOC and network edge',
        tier: 'free feeds',
        tierTone: 'free',
        body: 'Malware STIX 2.1 feeds every 15 minutes, with a guide for each tool.',
        dark: true,
        chips: stixTools.map(t => ({ label: t.name, to: `/integrations/stix/${t.slug}` })),
    },
    {
        title: 'Where developers work',
        tier: 'free',
        tierTone: 'free',
        body: 'The same engine in the agent, the editor and the browser.',
        chips: [
            { label: `${CODING_AGENTS.length} coding agents`, to: '/agents' },
            { label: `${MCP_CLIENTS.length} MCP clients`, to: '/features/mcp-server' },
            { label: `${EDITOR_SURFACE.editors} editors`, to: '/features/vscode-plugin' },
            { label: 'Chrome and Firefox', to: '/features/browser-plugin' },
        ],
    },
    {
        title: 'Firewalls',
        tier: 'free start',
        tierTone: 'free',
        body: 'Prevention at the proxy for models and packages.',
        chips: [
            { label: `${LLM_PROVIDER_COUNT} LLM providers`, to: '/features/ai-firewall' },
            { label: `${packageFirewallEcosystems.length} package registries`, to: '/features/package-firewall' },
        ],
    },
    {
        title: 'Your own apps and APIs',
        tier: 'add-on',
        tierTone: 'pro',
        body: 'Access Broker puts a sign-in, a check and a log in front of them, and accepts the accounts you have.',
        chips: ['OpenID Connect', 'SAML', 'Tailscale', 'SSH keys', 'Terraform'].map(label => ({ label, to: '/features/access-broker' })),
    },
]

/** The open formats in the closing band. */
export const STANDARD_FORMATS: string[] = ['SARIF', 'CycloneDX 1.7', 'SPDX 2.3', 'OpenVEX', 'CSAF', 'STIX 2.1', 'OSCAL', 'TEA']
