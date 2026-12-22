import { INTEGRATION_TOOL_COUNT, VDB_SOURCES } from '../shared/marketing-counts'
// Hero pipeline pools - the cycling content behind the homepage hero diagram
// (intel + context converge into Resolve, emitting the right actions).
// Illustrative marketing copy: the hero card is aria-hidden decoration.
// Tool slugs must exist as public/icons/tools/<slug>.svg.

export interface HeroChip {
    key: string
    kind: 'tool' | 'intel'
    slug?: string
    icon?: string
    label: string
}

export interface HeroContextChip {
    icon: string
    label: string
}

export interface HeroAction {
    tier: string
    accent: 'crit' | 'high' | 'med' | 'low' | 'mint'
    subject: string
    label: string
}

export const heroIntelChips: readonly HeroChip[] = [
    { key: 'vulns', kind: 'intel', icon: 'mdi-bug-outline', label: 'Vulnerabilities' },
    { key: 'semgrep', kind: 'tool', slug: 'semgrep', label: 'Semgrep' },
    { key: 'eol', kind: 'intel', icon: 'mdi-timer-sand', label: 'End-of-life' },
    { key: 'trivy', kind: 'tool', slug: 'trivy', label: 'Trivy' },
    { key: 'exploits', kind: 'intel', icon: 'mdi-lightning-bolt-outline', label: 'Exploits' },
    { key: 'snyk', kind: 'tool', slug: 'snyk', label: 'Snyk' },
    { key: 'patches', kind: 'intel', icon: 'mdi-bandage', label: 'Patches' },
    { key: 'gitleaks', kind: 'tool', slug: 'gitleaks', label: 'Gitleaks' },
    { key: 'ids', kind: 'intel', icon: 'mdi-radar', label: 'IDS rules' },
    { key: 'grype', kind: 'tool', slug: 'grype', label: 'Grype' },
    { key: 'malware', kind: 'intel', icon: 'mdi-virus-outline', label: 'Malware' },
    { key: 'checkov', kind: 'tool', slug: 'checkov', label: 'Checkov' },
    { key: 'github', kind: 'tool', slug: 'github', label: 'GitHub' },
    { key: 'dependabot', kind: 'tool', slug: 'dependabot', label: 'Dependabot' },
    { key: 'burpsuite', kind: 'tool', slug: 'burpsuite', label: 'Burp Suite' },
    { key: 'sonarqube', kind: 'tool', slug: 'sonarqube', label: 'SonarQube' },
]

export const heroIntelCaptions: readonly string[] = [
    `${VDB_SOURCES} intel sources`,
    `${INTEGRATION_TOOL_COUNT} tool integrations`,
    '~100 CI/CD & OS',
]

export const heroContextChips: readonly HeroContextChip[] = [
    { icon: 'mdi-domain', label: 'crown-jewel apps' },
    { icon: 'mdi-history', label: 'past decisions' },
    { icon: 'mdi-source-branch', label: 'decision-tree policies' },
    { icon: 'mdi-gauge', label: 'risk scores' },
    { icon: 'mdi-earth', label: 'internet-facing' },
    { icon: 'mdi-account-group', label: 'team ownership' },
    { icon: 'mdi-shield-check', label: 'remediation SLAs' },
]

export const heroContextCaptions: readonly string[] = [
    'your business context',
    'every past decision',
    'your policies & scores',
]

export const heroActionPool: readonly HeroAction[] = [
    { tier: 'P1', accent: 'crit', subject: 'CVE-2021-44228', label: 'reachable, internet-facing → fix now' },
    { tier: 'FIX', accent: 'high', subject: 'axios 0.32.0 → 0.30.4', label: 'Safe Harbour · latest patch flagged malware' },
    { tier: 'VEX', accent: 'mint', subject: 'not_affected × 41', label: 'attestations auto-generated' },
    { tier: 'IDS', accent: 'med', subject: 'Suricata rule shipped', label: 'no patch available yet' },
    { tier: 'BOM', accent: 'mint', subject: 'SBOM + AI-BOM', label: 'auto-generated on merge' },
    { tier: 'EOL', accent: 'high', subject: 'node 16 past end-of-life', label: 'upgrade path planned' },
    { tier: 'BOM', accent: 'mint', subject: 'CBOM crypto inventory', label: 'generated for compliance' },
    { tier: 'P4', accent: 'low', subject: '1,240 findings', label: 'deduped to backlog' },
]

// Wrapping window into a pool: window slides one slot per offset increment,
// so consecutive offsets share items and TransitionGroup renders a conveyor.
export function rotateWindow<T>(pool: readonly T[], offset: number, size: number): T[] {
    if (pool.length === 0 || size <= 0) return []
    const n = Math.min(size, pool.length)
    const start = ((offset % pool.length) + pool.length) % pool.length
    return Array.from({ length: n }, (_, i) => pool[(start + i) % pool.length])
}
