// Data behind the /features/code-scanner and /features/sast diagrams: the twelve
// scan categories and the files each one writes, the two worked SAST findings, and
// the open benchmark. Kept out of the pages so the fan-out diagram, the category
// picker and their tests read one list (`.repo/code-scanner-page.md`).

export type ScanArtefact = 'sarif' | 'cdx' | 'vex' | 'exit'

export interface ScanCategory {
    id: string
    abbr: string
    title: string
    description: string
    features: string[]

    /** Feature page of its own, when there is one. */
    to?: string

    /** The files the category writes to. */
    artefacts: ScanArtefact[]

    /** Ray colour in the fan-out diagram, a brand token that reads on the ink background. */
    colour: string
}

export const SCAN_ARTEFACTS: Record<ScanArtefact, { label: string, detail: string }> = {
    sarif: { label: 'SARIF 2.1.0', detail: '.vulnetix/sast.sarif' },
    cdx: { label: 'CycloneDX 1.2 to 1.7', detail: '.vulnetix/sbom.cdx.json' },
    vex: { label: 'VEX', detail: 'OpenVEX, CycloneDX VEX' },
    exit: { label: 'Exit code', detail: '--block-malware gate' },
}

export const SCAN_CATEGORIES: ScanCategory[] = [
    { id: 'sca', abbr: 'SCA', colour: 'var(--vx-mint)', artefacts: ['cdx'], to: '/features/sca', title: 'Software composition analysis', description: 'Identify every direct and transitive dependency across 40+ ecosystems. Match installed versions against known vulnerabilities with multi-source severity scoring.', features: ['Direct and transitive detection', 'Version-range matching', 'CVE and GHSA correlation', 'Scope-aware analysis'] },
    { id: 'sast', abbr: 'SAST', colour: 'var(--vx-cyan)', artefacts: ['sarif'], to: '/features/sast', title: 'Static application security testing', description: 'Evaluate source files against Rego security rules for injection, insecure deserialisation, weak cryptography, unsafe DOM manipulation, prototype pollution and more.', features: ['2995+ built-in rules', 'CWE, CAPEC and ATT&CK mapped', 'SARIF 2.1.0 output', 'gosec, trivy, regula and ruff packs'] },
    { id: 'secrets', abbr: 'Secrets', colour: 'var(--vx-violet)', artefacts: ['sarif'], to: '/features/secrets-scanning', title: 'Secrets detection', description: 'Find hardcoded credentials, API keys, tokens and private keys in source before they reach a registry or a CI log.', features: ['AWS access keys', 'GitHub and GitLab tokens', 'Private keys', 'Configurable rule severity'] },
    { id: 'iac', abbr: 'IaC', colour: 'var(--vx-sand-amber)', artefacts: ['sarif'], to: '/features/iac-scanning', title: 'Infrastructure as code', description: 'Scan Terraform, Dockerfiles, GitHub Actions workflows, Bazel workspaces and Buck build files for misconfigurations and vulnerable references.', features: ['Terraform provider and module versions', 'GitHub Actions pinning', 'Bazel and Buck dependencies', 'HCL and Starlark parsing'] },
    { id: 'containers', abbr: 'Containers', colour: 'var(--vx-mint-light)', artefacts: ['sarif', 'cdx'], to: '/features/container-scanning', title: 'Container scanning', description: 'Extract images from Dockerfiles, Compose files, Kubernetes manifests and Helm charts as pkg:oci components, each with its registry type and a private-registry flag.', features: ['Dockerfile and Compose parsing', 'Kubernetes pod-template images', 'Helm Chart.yaml and values.yaml', 'Registry-type flags'] },
    { id: 'licences', abbr: 'Licences', colour: 'var(--vx-sand)', artefacts: ['cdx'], to: '/features/license-compliance', title: 'Licence compliance', description: 'Detect SPDX licence identifiers across every dependency and flag restricted, copyleft and proprietary licences before they reach production.', features: ['SPDX detection', 'GPL and AGPL flagging', 'Inclusive compliance mode', 'Per-package classification'] },
    { id: 'sbom', abbr: 'SBOM', colour: 'var(--vx-mint)', artefacts: ['cdx'], title: 'SBOM generation', description: 'Every scan writes a CycloneDX software bill of materials, versions 1.2 through 1.7, a complete machine-readable inventory of your supply chain.', features: ['CycloneDX 1.2 to 1.7', 'SPDX 2.3 import', 'Package URL for every component', 'Lifecycle and tools metadata'] },
    { id: 'vex', abbr: 'VEX', colour: 'var(--vx-blue)', artefacts: ['vex'], title: 'VEX statements', description: 'Developer decisions become VEX: resolved, in triage and not affected, as attestations you can prove.', features: ['Auto-resolved for fixed CVEs', 'In-triage for active findings', 'Decision audit trail', 'OpenVEX and CycloneDX VEX'] },
    { id: 'malware', abbr: 'Malware', colour: 'var(--vx-coral)', artefacts: ['sarif', 'exit'], to: '/features/malscan', title: 'Malware scanning', description: 'Scan the installed bytes, not the manifest name. STIX IOC matching, install-script and shell-obfuscation detectors and a known-bad artefact-hash blocklist run over every resolved install directory.', features: ['STIX IOC filesystem scan', 'Install-script and obfuscation detectors', 'Known-bad artefact hashes', 'SARIF output and the --block-malware gate'] },
    { id: 'cbom', abbr: 'CBOM', colour: 'var(--vx-sand)', artefacts: ['cdx'], to: '/features/cbom', title: 'Cryptography bill of materials', description: 'Find algorithms, certificates and crypto libraries in code and config, and classify each for post-quantum posture with a per-country approval matrix.', features: ['CycloneDX 1.6+ cryptographic assets', 'Post-quantum posture', 'X.509 cert and key metadata', 'NIST quantum-security levels'] },
    { id: 'aibom', abbr: 'AI-BOM', colour: 'var(--vx-bone)', artefacts: ['cdx'], to: '/features/ai-bom', title: 'AI bill of materials', description: 'Inventory the coding agents, SDKs and models in a project, from tool config dirs and provider env-var names to model-name literals and AI-authored commit trailers.', features: ['84+ AI agents and assistants', 'AI SDK usage per language', 'Model-name literal extraction', 'AI-authored commit detection'] },
    { id: 'quality', abbr: 'Quality', colour: 'var(--vx-fg-on-dark-soft)', artefacts: ['sarif'], title: 'Code quality linting', description: 'Supply-chain hygiene that is not a vulnerability but signals risk: missing lock files, unpinned base images, missing USER directives, open Spring actuators and Django debug in production.', features: ['Missing lock file detection', 'Dockerfile best practice', 'Framework misconfiguration', 'Language-aware rule sets'] },
]

/** The overview shown before a category is picked. */
export const SCAN_OVERVIEW = {
    title: 'Twelve categories, one read of the repository',
    description: 'Pick a category to light its path from the repository to the files it writes. Nine have a page of their own.',
    features: ['SARIF for code findings', 'CycloneDX for inventories', 'VEX for decisions', 'One exit code for the gate'],
}

/** Which categories write to an artefact. */
export const categoriesWriting = (artefact: ScanArtefact): ScanCategory[] =>
    SCAN_CATEGORIES.filter(c => c.artefacts.includes(artefact))

export interface SastSample {
    id: string
    language: string
    severity: 'CRIT' | 'HIGH'
    location: string
    title: string
    cwe: string
    capec: string
    attack: string
    cwss: string
}

/** The two findings printed by `vulnesis sast` on both pages. */
export const SAST_SAMPLES: SastSample[] = [
    { id: 'VNX-GO-014', language: 'Go', severity: 'HIGH', location: 'internal/api/handler.go:142', title: 'SQL query built by string concatenation', cwe: 'CWE-89', capec: 'CAPEC-66', attack: 'T1190', cwss: '84.2' },
    { id: 'VNX-NODE-007', language: 'TypeScript', severity: 'CRIT', location: 'web/src/render.ts:88', title: 'User input reaches innerHTML without sanitisation', cwe: 'CWE-79', capec: 'CAPEC-63', attack: 'T1059.007', cwss: '91.0' },
]

export interface BenchmarkRow {
    tool: string
    score: number
    href: string
}

// Head-to-head capability scores from the open vuln-coordinator capability matrix:
// 132 distinguishing capabilities counted across 13 sections. A cell counts as a win
// when it begins with "Native" (after stripping bold markers).
export const BENCHMARK_URL = 'https://0x73746f66.github.io/vuln-coordinator/scanners/'
export const BENCHMARK_TOTAL = 132

export const BENCHMARK: BenchmarkRow[] = [
    { tool: 'Vulnesis', score: 98, href: `${BENCHMARK_URL}vulnetix/` },
    { tool: 'Trivy', score: 26, href: `${BENCHMARK_URL}trivy/` },
    { tool: 'Prisma', score: 24, href: `${BENCHMARK_URL}twistcli/` },
    { tool: 'KICS', score: 20, href: `${BENCHMARK_URL}kics/` },
    { tool: 'Grype', score: 14, href: `${BENCHMARK_URL}grype/` },
    { tool: 'osv-scanner', score: 13, href: `${BENCHMARK_URL}osv-scanner/` },
    { tool: 'Dep-Track', score: 13, href: `${BENCHMARK_URL}dependency-track/` },
    { tool: 'Semgrep', score: 8, href: `${BENCHMARK_URL}semgrep-opengrep/` },
    { tool: 'Ruff', score: 8, href: `${BENCHMARK_URL}ruff/` },
    { tool: 'gosec', score: 7, href: `${BENCHMARK_URL}gosec/` },
    { tool: 'CodeQL', score: 6, href: `${BENCHMARK_URL}github-codeql/` },
    { tool: 'GH Secrets', score: 6, href: `${BENCHMARK_URL}github-secrets/` },
    { tool: 'GL Deps', score: 6, href: `${BENCHMARK_URL}gitlab-dependencies/` },
    { tool: 'GL SAST', score: 6, href: `${BENCHMARK_URL}gitlab-dependencies/` },
    { tool: 'Snyk OSS', score: 6, href: `${BENCHMARK_URL}snyk-oss/` },
    { tool: 'Snyk SAST', score: 6, href: `${BENCHMARK_URL}snyk-sast/` },
    { tool: 'GL Secrets', score: 5, href: `${BENCHMARK_URL}gitlab-secrets/` },
    { tool: 'GL DAST', score: 5, href: `${BENCHMARK_URL}gitlab-dast/` },
    { tool: 'Dependabot', score: 4, href: `${BENCHMARK_URL}github-dependabot/` },
]

/** A score as a percentage of the capability total, one decimal place. */
export const benchmarkPct = (score: number): number => Math.round(score / BENCHMARK_TOTAL * 1000) / 10
