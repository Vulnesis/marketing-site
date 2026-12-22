// Real, researched per-tool comparison matrix for the /tools/<slug> pages.
// Ports the fair yes/partial/no model from src/shared/firewall-comparisons.ts.
// Single source of truth for BOTH the Vue component
// (src/components/sast-tools/SastToolCompareSection.vue) and the SSR render
// (src/ssr/pages.ts renderToolCompare): identical output to avoid cloaking.
//
// FAIRNESS RULES (enforced in authoring + adversarial review):
//  - Verdicts are conservative: partial (never no) where a tool partly covers a
//    capability; every note is evidence-backed.
//  - Every tool lists genuine `theirStrengths`. Framing stays "better together":
//    Vulnesis layers on top, it does not replace the tool's core job.
//  - Vulnesis's OWN column is honest: it has no native DAST / fuzzing / pentest /
//    MAST / network engine. Those are ingest-only (partial/no here).
//  - Comparative claims carry `sources`.

import { RESEARCHED_PROFILES } from './tool-comparison-profiles.generated'
import { PACKAGE_FIREWALL_REGISTRY_COUNT } from './marketing-counts'

export type Verdict = 'yes' | 'partial' | 'no'

export interface CompareCell {
    v: Verdict
    /** Short evidence qualifier shown under the glyph. */
    note?: string
}

export interface CompareFeature {
    key: string
    label: string
    /** 'category' = security-coverage rows (shows multi-category reach); 'layer' = Vulnesis orchestration differentiators. */
    group: 'category' | 'layer'
    /** The Vulnesis column, constant across every tool page, and deliberately honest. */
    vulnetix: CompareCell
}

// The comparison dimensions. Category rows first (a tool is strong in its own +
// may partly cover others, exactly like Vulnesis), then the orchestration layer.
export const COMPARE_DIMENSIONS: CompareFeature[] = [
    // ── Security coverage ────────────────────────────────────────────────────
    { key: 'sast', label: 'SAST (static code analysis)', group: 'category', vulnetix: { v: 'yes', note: 'Built-in rules + Semgrep augmentation' } },
    { key: 'sca', label: 'SCA / dependencies', group: 'category', vulnetix: { v: 'yes', note: '40+ ecosystems, transitive graph' } },
    { key: 'dast', label: 'DAST (dynamic testing)', group: 'category', vulnetix: { v: 'partial', note: 'Ingests DAST results; no native dynamic engine' } },
    { key: 'container', label: 'Container & image', group: 'category', vulnetix: { v: 'yes', note: 'Image CVEs, base image, Dockerfile' } },
    { key: 'iac', label: 'IaC / misconfiguration', group: 'category', vulnetix: { v: 'yes', note: 'Terraform, k8s, CloudFormation' } },
    { key: 'secrets', label: 'Secret scanning', group: 'category', vulnetix: { v: 'yes', note: '1,000+ rules, source + binary + git history' } },
    { key: 'cloud', label: 'Cloud / CSPM', group: 'category', vulnetix: { v: 'yes', note: 'Cloud-posture findings, compliance tab' } },
    { key: 'mast', label: 'Mobile (MAST)', group: 'category', vulnetix: { v: 'partial', note: 'Ingests mobile scanner output; no native mobile engine' } },
    { key: 'license', label: 'License compliance', group: 'category', vulnetix: { v: 'yes', note: 'SPDX, copyleft/AGPL/SSPL policy' } },
    { key: 'sbom', label: 'SBOM generation', group: 'category', vulnetix: { v: 'yes', note: 'CycloneDX 1.7 + SPDX 2.3, cosign-signable' } },
    { key: 'malware', label: 'Malware / supply-chain', group: 'category', vulnetix: { v: 'yes', note: `De-duplicated corpus + install-time firewall (${PACKAGE_FIREWALL_REGISTRY_COUNT} registries)` } },
    { key: 'network', label: 'Network / infra vuln', group: 'category', vulnetix: { v: 'partial', note: 'Ingests network scanner output; no native network scanner' } },
    { key: 'fuzzing', label: 'Fuzzing', group: 'category', vulnetix: { v: 'no', note: 'Ingests fuzzing crashes; no native fuzzer' } },
    { key: 'pentest', label: 'Pentest / bug bounty', group: 'category', vulnetix: { v: 'no', note: 'Ingests pentest/bug-bounty findings; not a testing service' } },

    // ── The Vulnesis orchestration layer (most single tools = no) ─────────────
    { key: 'dedup', label: 'Cross-scanner dedup & one queue (ASPM)', group: 'layer', vulnetix: { v: 'yes', note: 'Correlates every scanner into one prioritised queue with ownership routing' } },
    { key: 'exploitintel', label: 'Exploit-intel prioritisation', group: 'layer', vulnetix: { v: 'yes', note: 'EPSS, CISA KEV, Coalition ESS, CWSS, Vulnesis LEV' } },
    { key: 'reachability', label: 'Reachability analysis', group: 'layer', vulnetix: { v: 'yes', note: 'Tree-sitter + CVEAffected; direct/transitive/semantic' } },
    { key: 'vex', label: 'Versioned VEX + audit trail', group: 'layer', vulnetix: { v: 'yes', note: 'Immutable OpenVEX/CycloneDX, cosign-signable' } },
    { key: 'autofix', label: 'Safe Harbour autofix', group: 'layer', vulnetix: { v: 'yes', note: 'Resolves + applies the nearest safe version' } },
    { key: 'eol', label: 'End-of-life policy', group: 'layer', vulnetix: { v: 'yes', note: 'Flags/blocks past-EOL runtimes & packages' } },
    { key: 'ssvc', label: 'SSVC / risk-based policy', group: 'layer', vulnetix: { v: 'yes', note: 'SSVC v2 + CISA/FedRAMP/Essential-8 presets' } },
]

export const COMPARE_DIMENSION_KEYS = COMPARE_DIMENSIONS.map(d => d.key)

export interface ToolProfile {
    slug: string
    /** Its core category id (from tool-categories.ts, validated in research). */
    primaryCategory: string
    /** Other category ids it genuinely carries features in. */
    alsoCovers: string[]
    /** 2-4 fair, specific, sourced strengths. */
    theirStrengths: string[]
    /** This tool's matrix column, keyed by CompareFeature.key. Absent key ⇒ treated as 'no'. */
    cells: Record<string, CompareCell>
    /** The complement story: what Vulnesis layers on top (never "replaces"). */
    vulnetixEdge: string
    /** URLs backing the comparative claims. */
    sources: string[]
}

// Hand-authored exemplar profiles (the quality bar for the researched set).
export const TOOL_PROFILES: Record<string, ToolProfile> = {
    semgrep: {
        slug: 'semgrep',
        primaryCategory: 'sast',
        alsoCovers: ['secrets', 'sca'],
        theirStrengths: [
            'Fast pattern matching plus taint/dataflow tracking across 35+ languages, with rules that read like the code they match.',
            'Huge community + Semgrep-maintained registry (thousands of rules) and first-class custom-rule authoring in YAML.',
            'Clean CI story: SARIF and CycloneDX output, no build required, low-friction pre-merge scanning.',
        ],
        cells: {
            sast: { v: 'yes', note: '35+ languages; pattern + taint, cross-file in Pro' },
            secrets: { v: 'partial', note: 'p/secrets ruleset (validation via Pro)' },
            sca: { v: 'partial', note: 'Semgrep Supply Chain (Pro): reachable dependency findings' },
            iac: { v: 'partial', note: 'Community rules for k8s / Terraform' },
        },
        vulnetixEdge: 'Vulnesis ingests Semgrep SARIF and keeps it as your SAST engine, then deduplicates it against every other scanner, prioritises with EPSS/CISA KEV/Coalition ESS, adds reachability, versioned VEX and Safe Harbour autofix, the cross-tool layer a single SAST engine does not provide.',
        sources: ['https://semgrep.dev/docs/', 'https://semgrep.dev/products/semgrep-supply-chain'],
    },
    'snyk-code': {
        slug: 'snyk-code',
        primaryCategory: 'sast',
        alsoCovers: [],
        theirStrengths: [
            'Fast AI/semantic SAST (DeepCode engine) with real cross-file dataflow and low false-positive rates.',
            'Excellent developer experience: IDE plugins, inline fixes, and PR checks that meet developers where they work.',
            'Security-team curated rules maintained by Snyk research.',
        ],
        cells: {
            sast: { v: 'yes', note: 'AI/semantic, cross-file dataflow' },
            sca: { v: 'partial', note: 'Separate product (Snyk Open Source)' },
        },
        vulnetixEdge: 'Vulnesis is vendor-neutral: it unifies Snyk Code with every other SAST/SCA/DAST scanner you run (not just Snyk’s own), deduplicates across them, and layers estate-wide exploit-intel prioritisation, reachability, versioned VEX and Safe Harbour autofix on top.',
        sources: ['https://docs.snyk.io/scan-with-snyk/snyk-code'],
    },
    acunetix: {
        slug: 'acunetix',
        primaryCategory: 'dast',
        alsoCovers: ['network'],
        theirStrengths: [
            'Mature web + API DAST with the DeepScan crawler and an IAST sensor (AcuSensor) for deeper coverage and low false positives.',
            'Handles authenticated flows, modern SPAs and API specs that static tools cannot exercise.',
            'Proof-of-exploit reporting that shortens triage for dynamic findings.',
        ],
        cells: {
            dast: { v: 'yes', note: 'Web + API DAST, DeepScan crawler, AcuSensor IAST' },
            network: { v: 'partial', note: 'Network scanning via integrated engine' },
        },
        vulnetixEdge: 'Vulnesis does not run dynamic tests: it ingests and orchestrates Acunetix’s DAST findings alongside your SAST, SCA, secrets and container scanners, deduplicates them, prioritises by real exploitability, and adds versioned VEX and remediation. Acunetix stays your dynamic scanner.',
        sources: ['https://www.acunetix.com/support/docs/'],
    },
    'burp-suite': {
        slug: 'burp-suite',
        primaryCategory: 'dast',
        alsoCovers: [],
        theirStrengths: [
            'The gold standard for manual web application testing: intercepting proxy, Repeater, Intruder and a deep extension ecosystem (BApp Store).',
            'Automated active/passive scanning (Burp Scanner) plus unmatched hands-on tester control.',
            'Enterprise edition for scheduled, scaled DAST across many targets.',
        ],
        cells: {
            dast: { v: 'yes', note: 'Manual + automated web DAST, extensible' },
        },
        vulnetixEdge: 'Vulnesis ingests Burp findings (SARIF) into the same queue as every automated scanner in CI. It does not perform manual pentesting. It deduplicates, prioritises with exploit intelligence, and tracks remediation with versioned VEX, so Burp’s findings stop living in a project file.',
        sources: ['https://portswigger.net/burp/documentation'],
    },
    'socket-security': {
        slug: 'socket-security',
        primaryCategory: 'sca',
        alsoCovers: ['malware', 'secrets'],
        theirStrengths: [
            'Best-in-class behavioural / AI analysis of package risk: install scripts, obfuscation, network and filesystem access.',
            'Smooth GitHub-native developer experience with PR-level warnings on new dependencies.',
            'Fast-moving coverage of npm and PyPI supply-chain threats.',
        ],
        cells: {
            sca: { v: 'yes', note: 'Dependency + behavioural package analysis' },
            malware: { v: 'yes', note: 'Behavioural / AI package-risk detection' },
            secrets: { v: 'partial', note: 'Detects some exposed secrets in packages' },
        },
        vulnetixEdge: `Vulnesis turns Socket’s detection into enforceable install-time policy across ${PACKAGE_FIREWALL_REGISTRY_COUNT} registries and gates on CVSS/EPSS/CISA KEV/EOL, then deduplicates with every other scanner and remediates via Safe Harbour autofix instead of only alerting.`,
        sources: ['https://docs.socket.dev/'],
    },
}

export function getToolProfile(slug: string): ToolProfile | undefined {
    return TOOL_PROFILES[slug] ?? RESEARCHED_PROFILES[slug]
}
