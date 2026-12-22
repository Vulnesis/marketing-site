/**
 * VDB intelligence-layer content: upstream data sources, scoring frameworks,
 * AI enrichment and the processing pipeline.
 *
 * Single source of truth for the /vdb page. The Vue sections
 * (components/vdb-console/VdbSourcesSection.vue, VdbIntelligenceSection.vue)
 * and the bot-facing SSR body (ssr/pages.ts) both render from these arrays, so
 * crawlers and browsers never see a different set of sources.
 */

export interface VdbDataSource {
    id: string
    name: string
    /** One-line scope of what this source covers, rendered as a badge. */
    coverage: string
    description: string
    features: string[]
    /** Logo under /icons/logo/, preferred over `icon` when present. */
    logo?: string
    /** Vuetify mdi- icon name, used when no logo asset exists. */
    icon?: string
}

export interface VdbScoringSystem {
    id: string
    name: string
    description: string
    features: string[]
    logo?: string
    icon?: string
}

export interface VdbAiCapability {
    id: string
    title: string
    description: string
    example: string
    icon: string
    /** Rendered instead of the icon (the Strix mark is a brand asset). */
    image?: string
}

export interface VdbProcessingCapability {
    id: string
    title: string
    description: string
    details: string[]
    icon: string
}

export const VDB_DATA_SOURCES: VdbDataSource[] = [
    {
        id: 'osv',
        name: 'OSV.dev',
        coverage: 'Largest vulnerability data source',
        description: 'Open Source Vulnerabilities aggregator including GitHub Security Advisories, PyPA, RustSec, and Global Security Database.',
        features: ['GitHub Security Advisories', 'PyPA vulnerabilities', 'RustSec database', 'Global Security Database'],
        logo: 'osv.png',
    },
    {
        id: 'vulncheck',
        name: 'VulnCheck Community',
        coverage: 'USA-centric',
        description: 'NIST NVD and CISA KEV catalog with daily CVE updates stored locally for instant enrichment.',
        features: ['NIST NVD database', 'CISA KEV catalog', 'Daily CVE updates', 'Browser-based enrichment'],
        logo: 'vulncheck.png',
    },
    {
        id: 'mitre_cve',
        name: 'CVE.org',
        coverage: 'Global standard',
        description: 'Official MITRE CVE Records in CVE JSON 5.0 format. Authoritative, but fewer than 1% of known vulnerabilities ever get a CVE record.',
        features: ['CVE JSON 5.0 format', 'Official CVE records', 'VEX production support', 'Real-time checking'],
        logo: 'cve.png',
    },
    {
        id: 'mitre_cwe',
        name: 'MITRE CWE',
        coverage: 'Attack vector analysis',
        description: 'Common Weakness Enumeration with automatic integration for weakness classification and attack vectors.',
        features: ['Weakness classification', 'Attack vector analysis', 'Mitigation strategies'],
        logo: 'cwe.png',
    },
    {
        id: 'cisa',
        name: 'CISA',
        coverage: 'USA critical infrastructure',
        description: 'Known Exploited Vulnerabilities catalog and Vulnrichment data from the US cybersecurity agency.',
        features: ['Known Exploited Vulnerabilities (KEV)', 'Vulnrichment data enrichment'],
        logo: 'cisa.svg',
    },
    {
        id: 'github_advisory',
        name: 'GitHub Security Advisory',
        coverage: 'Open source',
        description: "Comprehensive vulnerability information from GitHub's curated security advisory ecosystem.",
        features: ['Ecosystem-specific advisories', 'GHSA identifiers without a CVE'],
        logo: 'octocat.png',
    },
    {
        id: 'psf_advisory',
        name: 'Python Software Foundation',
        coverage: 'Python ecosystem',
        description: 'Python ecosystem-specific vulnerability information including PyPI packages and interpreter issues.',
        features: ['Python interpreter vulnerabilities', 'Community security research'],
        icon: 'mdi-language-python',
    },
    {
        id: 'rustsec_advisory',
        name: 'RustSec Advisory Database',
        coverage: 'Rust ecosystem',
        description: 'Rust ecosystem vulnerability database with crate advisories and memory safety analysis.',
        features: ['Crate advisories', 'Memory safety analysis'],
        icon: 'mdi-language-rust',
    },
    {
        id: 'govulndb',
        name: 'Go Security Advisory',
        coverage: 'Go ecosystem',
        description: 'Go vulnerability database with module advisories and standard library security information.',
        features: ['Go module advisories', 'Standard library security'],
        icon: 'mdi-language-go',
    },
    {
        id: 'oss_fuzz',
        name: 'OSS-Fuzz',
        coverage: 'Dynamic analysis',
        description: "Google's continuous fuzzing discoveries with memory safety vulnerabilities and automated bug detection.",
        features: ['Memory safety vulnerabilities', 'Open source security analysis', 'Early vulnerability detection'],
        logo: 'google.png',
    },
    {
        id: 'openssf_malicious',
        name: 'OpenSSF Malicious Packages',
        coverage: 'Supply chain security',
        description: 'Malicious package database identifying supply chain threats and registry violations.',
        features: ['Malicious package detection', 'Registry violation identification', 'Package integrity assessment'],
        logo: 'openssf.png',
    },
    {
        id: 'linux_distros',
        name: 'Linux Distribution Security',
        coverage: 'Linux kernel and distros',
        description: 'Comprehensive coverage of Debian, Ubuntu, Alpine, and AlmaLinux security advisories.',
        features: ['Distribution-specific remediation', 'Container security analysis', 'Cloud infrastructure security'],
        icon: 'mdi-linux',
    },
]

export const VDB_SCORING_SYSTEMS: VdbScoringSystem[] = [
    {
        id: 'first',
        name: 'FIRST.org',
        description: 'Exploit Prediction Scoring System (EPSS) and Common Vulnerability Scoring System (CVSS) standards.',
        features: ['EPSS scoring system', 'CVSS v2/v3/v4 severity ratings'],
        logo: 'first.png',
    },
    {
        id: 'cess',
        name: 'Coalition ESS',
        description: 'Coalition Exploit Scoring System providing Exploit Availability and Usage Probability analysis.',
        features: ['Exploit Availability Probability (EAP)', 'Exploit Usage Probability (EUP)'],
        logo: 'cess.png',
    },
    {
        id: 'cwss',
        name: 'CWSS',
        description: 'Common Weakness Scoring System, a developer-friendly scoring system focused on code weaknesses rather than deployed vulnerabilities.',
        features: ['Code weakness assessment', 'Implementation complexity metrics'],
        icon: 'mdi-code-tags',
    },
    {
        id: 'ssvc',
        name: 'SSVC',
        description: 'Stakeholder-Specific Vulnerability Categorization, an infinitely customisable policy-based prioritisation system.',
        features: ['Customisable decision trees', 'Context-aware scoring'],
        icon: 'mdi-file-tree-outline',
    },
]

export const VDB_AI_CAPABILITIES: VdbAiCapability[] = [
    {
        id: 'affected-functions',
        title: 'Affected functions extraction',
        description: 'AI extracts function names from vulnerability descriptions to enable precise reachability analysis and cut false positives.',
        example: 'Extracts parseXML() from the description for targeted code analysis',
        icon: 'mdi-function-variant',
    },
    {
        id: 'version-ranges',
        title: 'Version range intelligence',
        description: 'Smart parsing of vulnerable and fixed version ranges from natural-language descriptions, giving accurate vulnerability windows.',
        example: 'Converts "fixed in 2.1.3" to the semantic range >=2.1.3',
        icon: 'mdi-source-branch',
    },
    {
        id: 'commit-hashes',
        title: 'Git commit hash detection',
        description: 'Identifies and extracts git commit hashes from advisories, linking straight to the security fix.',
        example: 'Finds "commit abc123f" and links to the actual code change',
        icon: 'mdi-source-commit',
    },
    {
        id: 'remediation-advice',
        title: 'Remediation advice generation',
        description: 'Context-aware guidance generated from your technology stack, the vulnerability type, and your organisational policies.',
        example: 'Suggests the specific configuration change for your environment',
        icon: 'mdi-wrench-outline',
    },
    {
        id: 'agent-triage',
        title: 'Triage agents',
        description: 'Two built-in Software Factory agents work from this data: belai:triage takes one vulnerability by its advisory identifier, and belai:triage-vulns takes the findings of a project and proposes fixes.',
        example: 'Starts from a session on a Keleustes Sandbox or a machine you host',
        icon: 'mdi-robot-excited-outline',
        image: '/strix.svg',
    },
    {
        id: 'vulnetix-lev',
        title: 'Vulnesis LEV',
        description: 'Likely Exploited Vulnerabilities (LEV) predicts exploitation likelihood beyond traditional scoring systems.',
        example: 'Predicts exploitation probability from attack vectors, vulnerability age, and threat-actor intelligence',
        icon: 'mdi-target-variant',
    },
]

export const VDB_PROCESSING_CAPABILITIES: VdbProcessingCapability[] = [
    {
        id: 'syntax-extraction',
        title: 'Syntax pattern extraction',
        description: 'NLP extracts structured data from unstructured vulnerability descriptions.',
        details: ['Function signatures', 'Version constraints', 'Configuration parameters', 'File paths and locations'],
        icon: 'mdi-text-recognition',
    },
    {
        id: 'multi-scoring',
        title: 'Multi-scoring integration',
        description: 'Unified scoring framework with automatic CVSS/CWSS/EPSS/ESS integration.',
        details: ['Custom score overrides', 'Temporal scoring', 'Environmental adjustments', 'Confidence indicators'],
        icon: 'mdi-calculator-variant',
    },
    {
        id: 'timeline',
        title: 'Vulnerability timeline',
        description: 'Automated lifecycle tracking from discovery to remediation.',
        details: ['Discovery timestamps', 'Disclosure timeline', 'Fix availability', 'Patch deployment status'],
        icon: 'mdi-timeline-clock',
    },
    {
        id: 'url-categorisation',
        title: 'Smart URL categorisation',
        description: 'Automatic classification and validation of advisory and reference URLs.',
        details: ['Vendor advisories', 'Proof-of-concept code', 'Technical details', 'Mitigation resources'],
        icon: 'mdi-link-variant',
    },
]
