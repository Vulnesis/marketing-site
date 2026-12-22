// Single source of truth for the "How Vulnesis compares" section shown on every
// /tools/<slug> integration guide. Imported by BOTH the SSR worker
// (src/ssr/pages.ts, served to crawlers) and the human-facing Vue component
// (src/components/sast-tools/SastToolCompareSection.vue), so bots and people see
// the same comparison, anything served only to crawlers would count as cloaking.
//
// The framing is deliberately COMPATIBLE, not competitive: Vulnesis sits on top of
// the tool you already run, it does not replace it. Every `era`/`blindSpots` line
// states the orchestration gap that exists for ANY single tool in a multi-scanner
// estate: it never disparages the tool's own quality. `vulnetixAdds` is grounded
// in real product capabilities (dedup, EPSS/CISA KEV/Coalition ESS, reachability,
// versioned VEX, Safe Harbour autofix).

import type { SastToolMeta } from '../components/sast-tools/tools'

export interface ToolComparison {
    /** One-line frame of the tool's role, e.g. "a DAST scanner, run on its own". */
    era: string
    /** The orchestration gaps a single tool leaves, true regardless of the tool's own quality. */
    blindSpots: string[]
    /** The layer Vulnesis adds on top of the tool (and every other scanner). */
    vulnetixAdds: string[]
}

// The consistent Vulnesis layer, reused as the default `vulnetixAdds`. Tailored
// entries may replace the lead line but should keep the rest so the value story is
// uniform across every tool page.
/**
 * One sentence under the comparison on every /tools/<slug> page, whichever view the page shows.
 * It states what Vulnesis adds and says nothing about the tool, so the framing stays compatible,
 * not competitive. The matrix rows compare the tool, so this sentence lives outside them.
 */
export const TOOL_COMPARE_SF_NOTE = 'Software Factory agents on a Keleustes Sandbox can then turn the findings from any scanner into pull requests that a person approves.'

export const VULNETIX_LAYER: string[] = [
    'Deduplicates and correlates findings against every other scanner into one queue',
    'Prioritises what is actually exploitable with EPSS, CISA KEV and Coalition ESS exploit intelligence',
    'Reachability surface (tree-sitter + CVEAffected) shows which findings truly reach your code',
    'Immutable, versioned VEX with a full triage audit trail, shareable with customers and auditors',
    'Safe Harbour resolves the nearest safe version and autofixes, turning a finding into a fix',
    'One dashboard across every repository, team and scanner you already own',
    'Software Factory agents on a Keleustes Sandbox turn findings from any scanner into pull requests that a person approves',
]

// Tailored per-tool copy. Grounded strictly in each tool's real scope; frames the
// gap as "one tool among many", never as the tool being obsolete or low quality.
// Any slug missing here falls back to getToolComparison()'s generic derivation, so
// every page renders the section: tailored entries simply enrich it.
export const TOOL_COMPARISONS: Record<string, ToolComparison> = {
    acunetix: {
        era: 'a DAST scanner built for the pre-CI, perimeter-testing era',
        blindSpots: [
            'Dynamic web findings sit in their own console, disconnected from your SCA, SAST and secrets results',
            'No cross-scanner deduplication, the same underlying issue is counted again by every other tool',
            'Prioritisation stops at its own findings, not your whole exploitable surface',
            'No unified, versioned VEX or audit trail spanning the rest of your toolchain',
        ],
        vulnetixAdds: [
            'Folds Acunetix DAST findings into one queue alongside every SAST, SCA, secrets and container scanner',
            ...VULNETIX_LAYER.slice(1),
        ],
    },
    'socket-security': {
        era: 'a modern supply-chain behavioural analyzer, powerful but still one feed',
        blindSpots: [
            'Behavioural package signals live in Socket’s own view, separate from your SAST, DAST and container findings',
            'No cross-scanner queue that deduplicates and routes ownership across every tool',
            'Exploit-intelligence prioritisation (EPSS, CISA KEV, Coalition ESS) is not the core model',
            'No single versioned VEX + audit trail spanning your whole estate',
        ],
        vulnetixAdds: [
            'Ingests Socket’s package findings into one estate-wide queue with every other scanner',
            ...VULNETIX_LAYER.slice(1),
        ],
    },
    'snyk-code': {
        era: 'a developer-first SAST engine, capable but siloed to its own results',
        blindSpots: [
            'Snyk Code findings live in the Snyk platform, apart from other vendors’ SAST, DAST and IaC tools you also run',
            'No neutral cross-scanner deduplication across mixed toolchains',
            'One vendor’s prioritisation, not a unified exploitable-surface view across every scanner',
            'No portable, versioned VEX + audit trail independent of the vendor',
        ],
        vulnetixAdds: [
            'Unifies Snyk Code with every other SAST, SCA and DAST scanner in one vendor-neutral queue',
            ...VULNETIX_LAYER.slice(1),
        ],
    },
    'burp-suite': {
        era: 'a manual-first DAST / pentest toolkit born in the perimeter era',
        blindSpots: [
            'Burp findings live in the tester’s project file, disconnected from CI scanners and dependency results',
            'No automated deduplication or correlation with your SAST, SCA and secrets tooling',
            'No continuous exploit-intelligence prioritisation across the whole estate',
            'No versioned VEX or audit trail to hand auditors and customers',
        ],
        vulnetixAdds: [
            'Pulls Burp Suite results into the same queue as every automated scanner in CI',
            ...VULNETIX_LAYER.slice(1),
        ],
    },
    semgrep: {
        era: 'a fast pattern-based SAST engine, great coverage but still one feed',
        blindSpots: [
            'Semgrep findings are one SARIF stream among many, not correlated with SCA, DAST or secrets',
            'No cross-scanner deduplication across your other tools',
            'Prioritisation is rule-severity, not estate-wide exploit intelligence',
            'No unified versioned VEX + audit trail across the toolchain',
        ],
        vulnetixAdds: [
            'Merges Semgrep SARIF with every other scanner into one deduplicated queue',
            ...VULNETIX_LAYER.slice(1),
        ],
    },
}


// Auto-generated per-tool comparisons for every remaining tool, classified by
// category from its curated tagline. era/blindSpots state the multi-scanner
// orchestration gap (true for any single tool); vulnetixAdds names the finding
// type it feeds. Bespoke entries in TOOL_COMPARISONS above take precedence.
export const AUTO_COMPARISONS: Record<string, ToolComparison> = {
    'gosec': {
        era: 'a source-code scanner, run on its own',
        blindSpots: [
            'Code findings sit in their own report, disconnected from your SCA, DAST, secrets and container results',
            'No single cross-scanner queue, deduplication or ownership routing',
            'Prioritisation stops at its own findings, not your whole exploitable surface',
            'No unified, versioned VEX and audit trail spanning every tool',
        ],
        vulnetixAdds: ['Ingests GoSec\'s code findings into one queue alongside every other scanner', ...VULNETIX_LAYER.slice(1)],
    },
    'govulncheck': {
        era: 'a network vulnerability scanner, run on its own',
        blindSpots: [
            'Network findings sit in their own console, disconnected from your code, dependency and container results',
            'No single cross-scanner queue, deduplication or ownership routing',
            'Prioritisation stops at its own findings, not your whole exploitable surface',
            'No unified, versioned VEX and audit trail spanning every tool',
        ],
        vulnetixAdds: ['Ingests govulncheck\'s network findings into one queue alongside every other scanner', ...VULNETIX_LAYER.slice(1)],
    },
    'bandit': {
        era: 'a source-code scanner, run on its own',
        blindSpots: [
            'Code findings sit in their own report, disconnected from your SCA, DAST, secrets and container results',
            'No single cross-scanner queue, deduplication or ownership routing',
            'Prioritisation stops at its own findings, not your whole exploitable surface',
            'No unified, versioned VEX and audit trail spanning every tool',
        ],
        vulnetixAdds: ['Ingests Bandit\'s code findings into one queue alongside every other scanner', ...VULNETIX_LAYER.slice(1)],
    },
    'flawfinder': {
        era: 'a source-code scanner, run on its own',
        blindSpots: [
            'Code findings sit in their own report, disconnected from your SCA, DAST, secrets and container results',
            'No single cross-scanner queue, deduplication or ownership routing',
            'Prioritisation stops at its own findings, not your whole exploitable surface',
            'No unified, versioned VEX and audit trail spanning every tool',
        ],
        vulnetixAdds: ['Ingests Flawfinder\'s code findings into one queue alongside every other scanner', ...VULNETIX_LAYER.slice(1)],
    },
    'ruff': {
        era: 'a source-code scanner, run on its own',
        blindSpots: [
            'Code findings sit in their own report, disconnected from your SCA, DAST, secrets and container results',
            'No single cross-scanner queue, deduplication or ownership routing',
            'Prioritisation stops at its own findings, not your whole exploitable surface',
            'No unified, versioned VEX and audit trail spanning every tool',
        ],
        vulnetixAdds: ['Ingests Ruff\'s code findings into one queue alongside every other scanner', ...VULNETIX_LAYER.slice(1)],
    },
    'njsscan': {
        era: 'a source-code scanner, run on its own',
        blindSpots: [
            'Code findings sit in their own report, disconnected from your SCA, DAST, secrets and container results',
            'No single cross-scanner queue, deduplication or ownership routing',
            'Prioritisation stops at its own findings, not your whole exploitable surface',
            'No unified, versioned VEX and audit trail spanning every tool',
        ],
        vulnetixAdds: ['Ingests njsscan\'s code findings into one queue alongside every other scanner', ...VULNETIX_LAYER.slice(1)],
    },
    'hadolint': {
        era: 'a container & image scanner, run on its own',
        blindSpots: [
            'Image findings sit in their own report, disconnected from your SAST, SCA, DAST and IaC results',
            'No single cross-scanner queue, deduplication or ownership routing',
            'Prioritisation stops at its own findings, not your whole exploitable surface',
            'No unified, versioned VEX and audit trail spanning every tool',
        ],
        vulnetixAdds: ['Ingests Hadolint\'s container findings into one queue alongside every other scanner', ...VULNETIX_LAYER.slice(1)],
    },
    'zizmor': {
        era: 'a source-code scanner, run on its own',
        blindSpots: [
            'Code findings sit in their own report, disconnected from your SCA, DAST, secrets and container results',
            'No single cross-scanner queue, deduplication or ownership routing',
            'Prioritisation stops at its own findings, not your whole exploitable surface',
            'No unified, versioned VEX and audit trail spanning every tool',
        ],
        vulnetixAdds: ['Ingests zizmor\'s code findings into one queue alongside every other scanner', ...VULNETIX_LAYER.slice(1)],
    },
    'eslint': {
        era: 'a source-code scanner, run on its own',
        blindSpots: [
            'Code findings sit in their own report, disconnected from your SCA, DAST, secrets and container results',
            'No single cross-scanner queue, deduplication or ownership routing',
            'Prioritisation stops at its own findings, not your whole exploitable surface',
            'No unified, versioned VEX and audit trail spanning every tool',
        ],
        vulnetixAdds: ['Ingests ESLint\'s code findings into one queue alongside every other scanner', ...VULNETIX_LAYER.slice(1)],
    },
    'bearer': {
        era: 'a source-code scanner, run on its own',
        blindSpots: [
            'Code findings sit in their own report, disconnected from your SCA, DAST, secrets and container results',
            'No single cross-scanner queue, deduplication or ownership routing',
            'Prioritisation stops at its own findings, not your whole exploitable surface',
            'No unified, versioned VEX and audit trail spanning every tool',
        ],
        vulnetixAdds: ['Ingests Bearer CLI\'s code findings into one queue alongside every other scanner', ...VULNETIX_LAYER.slice(1)],
    },
    'shellcheck': {
        era: 'a source-code scanner, run on its own',
        blindSpots: [
            'Code findings sit in their own report, disconnected from your SCA, DAST, secrets and container results',
            'No single cross-scanner queue, deduplication or ownership routing',
            'Prioritisation stops at its own findings, not your whole exploitable surface',
            'No unified, versioned VEX and audit trail spanning every tool',
        ],
        vulnetixAdds: ['Ingests ShellCheck\'s code findings into one queue alongside every other scanner', ...VULNETIX_LAYER.slice(1)],
    },
    'codeql': {
        era: 'a source-code platform, run on its own',
        blindSpots: [
            'Code findings sit in their own report, disconnected from your SCA, DAST, secrets and container results',
            'No single cross-scanner queue, deduplication or ownership routing',
            'Prioritisation stops at its own findings, not your whole exploitable surface',
            'No unified, versioned VEX and audit trail spanning every tool',
        ],
        vulnetixAdds: ['Ingests GitHub CodeQL\'s code findings into one queue alongside every other scanner', ...VULNETIX_LAYER.slice(1)],
    },
    'sonarqube': {
        era: 'a source-code platform, run on its own',
        blindSpots: [
            'Code findings sit in their own report, disconnected from your SCA, DAST, secrets and container results',
            'No single cross-scanner queue, deduplication or ownership routing',
            'Prioritisation stops at its own findings, not your whole exploitable surface',
            'No unified, versioned VEX and audit trail spanning every tool',
        ],
        vulnetixAdds: ['Ingests SonarQube\'s code findings into one queue alongside every other scanner', ...VULNETIX_LAYER.slice(1)],
    },
    'sonarcloud': {
        era: 'a source-code platform, run on its own',
        blindSpots: [
            'Code findings sit in their own report, disconnected from your SCA, DAST, secrets and container results',
            'No single cross-scanner queue, deduplication or ownership routing',
            'Prioritisation stops at its own findings, not your whole exploitable surface',
            'No unified, versioned VEX and audit trail spanning every tool',
        ],
        vulnetixAdds: ['Ingests SonarCloud\'s code findings into one queue alongside every other scanner', ...VULNETIX_LAYER.slice(1)],
    },
    'checkmarx': {
        era: 'a source-code platform, run on its own',
        blindSpots: [
            'Code findings sit in their own report, disconnected from your SCA, DAST, secrets and container results',
            'No single cross-scanner queue, deduplication or ownership routing',
            'Prioritisation stops at its own findings, not your whole exploitable surface',
            'No unified, versioned VEX and audit trail spanning every tool',
        ],
        vulnetixAdds: ['Ingests Checkmarx One\'s code findings into one queue alongside every other scanner', ...VULNETIX_LAYER.slice(1)],
    },
    'veracode': {
        era: 'a source-code platform, run on its own',
        blindSpots: [
            'Code findings sit in their own report, disconnected from your SCA, DAST, secrets and container results',
            'No single cross-scanner queue, deduplication or ownership routing',
            'Prioritisation stops at its own findings, not your whole exploitable surface',
            'No unified, versioned VEX and audit trail spanning every tool',
        ],
        vulnetixAdds: ['Ingests Veracode\'s code findings into one queue alongside every other scanner', ...VULNETIX_LAYER.slice(1)],
    },
    'contrast': {
        era: 'a source-code platform, run on its own',
        blindSpots: [
            'Code findings sit in their own report, disconnected from your SCA, DAST, secrets and container results',
            'No single cross-scanner queue, deduplication or ownership routing',
            'Prioritisation stops at its own findings, not your whole exploitable surface',
            'No unified, versioned VEX and audit trail spanning every tool',
        ],
        vulnetixAdds: ['Ingests Contrast Security\'s code findings into one queue alongside every other scanner', ...VULNETIX_LAYER.slice(1)],
    },
    'trunk-check': {
        era: 'a source-code platform, run on its own',
        blindSpots: [
            'Code findings sit in their own report, disconnected from your SCA, DAST, secrets and container results',
            'No single cross-scanner queue, deduplication or ownership routing',
            'Prioritisation stops at its own findings, not your whole exploitable surface',
            'No unified, versioned VEX and audit trail spanning every tool',
        ],
        vulnetixAdds: ['Ingests Trunk Check\'s code findings into one queue alongside every other scanner', ...VULNETIX_LAYER.slice(1)],
    },
    'msdo': {
        era: 'a source-code platform, run on its own',
        blindSpots: [
            'Code findings sit in their own report, disconnected from your SCA, DAST, secrets and container results',
            'No single cross-scanner queue, deduplication or ownership routing',
            'Prioritisation stops at its own findings, not your whole exploitable surface',
            'No unified, versioned VEX and audit trail spanning every tool',
        ],
        vulnetixAdds: ['Ingests Microsoft Security DevOps\'s code findings into one queue alongside every other scanner', ...VULNETIX_LAYER.slice(1)],
    },
    '42crunch': {
        era: 'a dynamic (DAST) platform, run on its own',
        blindSpots: [
            'Dynamic findings sit in their own console, disconnected from your SAST, SCA, secrets and container results',
            'No single cross-scanner queue, deduplication or ownership routing',
            'Prioritisation stops at its own findings, not your whole exploitable surface',
            'No unified, versioned VEX and audit trail spanning every tool',
        ],
        vulnetixAdds: ['Ingests 42Crunch\'s DAST findings into one queue alongside every other scanner', ...VULNETIX_LAYER.slice(1)],
    },
    'security-code-scan': {
        era: 'a source-code scanner, run on its own',
        blindSpots: [
            'Code findings sit in their own report, disconnected from your SCA, DAST, secrets and container results',
            'No single cross-scanner queue, deduplication or ownership routing',
            'Prioritisation stops at its own findings, not your whole exploitable surface',
            'No unified, versioned VEX and audit trail spanning every tool',
        ],
        vulnetixAdds: ['Ingests Security Code Scan\'s code findings into one queue alongside every other scanner', ...VULNETIX_LAYER.slice(1)],
    },
    'opengrep': {
        era: 'a source-code scanner, run on its own',
        blindSpots: [
            'Code findings sit in their own report, disconnected from your SCA, DAST, secrets and container results',
            'No single cross-scanner queue, deduplication or ownership routing',
            'Prioritisation stops at its own findings, not your whole exploitable surface',
            'No unified, versioned VEX and audit trail spanning every tool',
        ],
        vulnetixAdds: ['Ingests OpenGrep\'s code findings into one queue alongside every other scanner', ...VULNETIX_LAYER.slice(1)],
    },
    'cppcheck': {
        era: 'a source-code scanner, run on its own',
        blindSpots: [
            'Code findings sit in their own report, disconnected from your SCA, DAST, secrets and container results',
            'No single cross-scanner queue, deduplication or ownership routing',
            'Prioritisation stops at its own findings, not your whole exploitable surface',
            'No unified, versioned VEX and audit trail spanning every tool',
        ],
        vulnetixAdds: ['Ingests cppcheck\'s code findings into one queue alongside every other scanner', ...VULNETIX_LAYER.slice(1)],
    },
    'clippy': {
        era: 'a source-code scanner, run on its own',
        blindSpots: [
            'Code findings sit in their own report, disconnected from your SCA, DAST, secrets and container results',
            'No single cross-scanner queue, deduplication or ownership routing',
            'Prioritisation stops at its own findings, not your whole exploitable surface',
            'No unified, versioned VEX and audit trail spanning every tool',
        ],
        vulnetixAdds: ['Ingests Rust Clippy\'s code findings into one queue alongside every other scanner', ...VULNETIX_LAYER.slice(1)],
    },
    'brakeman': {
        era: 'a source-code scanner, run on its own',
        blindSpots: [
            'Code findings sit in their own report, disconnected from your SCA, DAST, secrets and container results',
            'No single cross-scanner queue, deduplication or ownership routing',
            'Prioritisation stops at its own findings, not your whole exploitable surface',
            'No unified, versioned VEX and audit trail spanning every tool',
        ],
        vulnetixAdds: ['Ingests Brakeman\'s code findings into one queue alongside every other scanner', ...VULNETIX_LAYER.slice(1)],
    },
    'pmd': {
        era: 'a source-code scanner, run on its own',
        blindSpots: [
            'Code findings sit in their own report, disconnected from your SCA, DAST, secrets and container results',
            'No single cross-scanner queue, deduplication or ownership routing',
            'Prioritisation stops at its own findings, not your whole exploitable surface',
            'No unified, versioned VEX and audit trail spanning every tool',
        ],
        vulnetixAdds: ['Ingests PMD\'s code findings into one queue alongside every other scanner', ...VULNETIX_LAYER.slice(1)],
    },
    'spotbugs': {
        era: 'a source-code scanner, run on its own',
        blindSpots: [
            'Code findings sit in their own report, disconnected from your SCA, DAST, secrets and container results',
            'No single cross-scanner queue, deduplication or ownership routing',
            'Prioritisation stops at its own findings, not your whole exploitable surface',
            'No unified, versioned VEX and audit trail spanning every tool',
        ],
        vulnetixAdds: ['Ingests SpotBugs\'s code findings into one queue alongside every other scanner', ...VULNETIX_LAYER.slice(1)],
    },
    'detekt': {
        era: 'a source-code scanner, run on its own',
        blindSpots: [
            'Code findings sit in their own report, disconnected from your SCA, DAST, secrets and container results',
            'No single cross-scanner queue, deduplication or ownership routing',
            'Prioritisation stops at its own findings, not your whole exploitable surface',
            'No unified, versioned VEX and audit trail spanning every tool',
        ],
        vulnetixAdds: ['Ingests Detekt\'s code findings into one queue alongside every other scanner', ...VULNETIX_LAYER.slice(1)],
    },
    'infer': {
        era: 'a source-code scanner, run on its own',
        blindSpots: [
            'Code findings sit in their own report, disconnected from your SCA, DAST, secrets and container results',
            'No single cross-scanner queue, deduplication or ownership routing',
            'Prioritisation stops at its own findings, not your whole exploitable surface',
            'No unified, versioned VEX and audit trail spanning every tool',
        ],
        vulnetixAdds: ['Ingests Facebook Infer\'s code findings into one queue alongside every other scanner', ...VULNETIX_LAYER.slice(1)],
    },
    'devskim': {
        era: 'a source-code scanner, run on its own',
        blindSpots: [
            'Code findings sit in their own report, disconnected from your SCA, DAST, secrets and container results',
            'No single cross-scanner queue, deduplication or ownership routing',
            'Prioritisation stops at its own findings, not your whole exploitable surface',
            'No unified, versioned VEX and audit trail spanning every tool',
        ],
        vulnetixAdds: ['Ingests DevSkim\'s code findings into one queue alongside every other scanner', ...VULNETIX_LAYER.slice(1)],
    },
    'roslyn': {
        era: 'a source-code scanner, run on its own',
        blindSpots: [
            'Code findings sit in their own report, disconnected from your SCA, DAST, secrets and container results',
            'No single cross-scanner queue, deduplication or ownership routing',
            'Prioritisation stops at its own findings, not your whole exploitable surface',
            'No unified, versioned VEX and audit trail spanning every tool',
        ],
        vulnetixAdds: ['Ingests Roslyn Analyzers\'s code findings into one queue alongside every other scanner', ...VULNETIX_LAYER.slice(1)],
    },
    'binskim': {
        era: 'a source-code scanner, run on its own',
        blindSpots: [
            'Code findings sit in their own report, disconnected from your SCA, DAST, secrets and container results',
            'No single cross-scanner queue, deduplication or ownership routing',
            'Prioritisation stops at its own findings, not your whole exploitable surface',
            'No unified, versioned VEX and audit trail spanning every tool',
        ],
        vulnetixAdds: ['Ingests BinSkim\'s code findings into one queue alongside every other scanner', ...VULNETIX_LAYER.slice(1)],
    },
    'psalm': {
        era: 'a source-code scanner, run on its own',
        blindSpots: [
            'Code findings sit in their own report, disconnected from your SCA, DAST, secrets and container results',
            'No single cross-scanner queue, deduplication or ownership routing',
            'Prioritisation stops at its own findings, not your whole exploitable surface',
            'No unified, versioned VEX and audit trail spanning every tool',
        ],
        vulnetixAdds: ['Ingests Psalm\'s code findings into one queue alongside every other scanner', ...VULNETIX_LAYER.slice(1)],
    },
    'phpstan': {
        era: 'a source-code scanner, run on its own',
        blindSpots: [
            'Code findings sit in their own report, disconnected from your SCA, DAST, secrets and container results',
            'No single cross-scanner queue, deduplication or ownership routing',
            'Prioritisation stops at its own findings, not your whole exploitable surface',
            'No unified, versioned VEX and audit trail spanning every tool',
        ],
        vulnetixAdds: ['Ingests PHPStan\'s code findings into one queue alongside every other scanner', ...VULNETIX_LAYER.slice(1)],
    },
    'megalinter': {
        era: 'a container & image scanner, run on its own',
        blindSpots: [
            'Image findings sit in their own report, disconnected from your SAST, SCA, DAST and IaC results',
            'No single cross-scanner queue, deduplication or ownership routing',
            'Prioritisation stops at its own findings, not your whole exploitable surface',
            'No unified, versioned VEX and audit trail spanning every tool',
        ],
        vulnetixAdds: ['Ingests MegaLinter\'s container findings into one queue alongside every other scanner', ...VULNETIX_LAYER.slice(1)],
    },
    'insider': {
        era: 'a source-code scanner, run on its own',
        blindSpots: [
            'Code findings sit in their own report, disconnected from your SCA, DAST, secrets and container results',
            'No single cross-scanner queue, deduplication or ownership routing',
            'Prioritisation stops at its own findings, not your whole exploitable surface',
            'No unified, versioned VEX and audit trail spanning every tool',
        ],
        vulnetixAdds: ['Ingests Insider\'s code findings into one queue alongside every other scanner', ...VULNETIX_LAYER.slice(1)],
    },
    'fortify': {
        era: 'a source-code platform, run on its own',
        blindSpots: [
            'Code findings sit in their own report, disconnected from your SCA, DAST, secrets and container results',
            'No single cross-scanner queue, deduplication or ownership routing',
            'Prioritisation stops at its own findings, not your whole exploitable surface',
            'No unified, versioned VEX and audit trail spanning every tool',
        ],
        vulnetixAdds: ['Ingests OpenText Fortify\'s code findings into one queue alongside every other scanner', ...VULNETIX_LAYER.slice(1)],
    },
    'coverity': {
        era: 'a source-code platform, run on its own',
        blindSpots: [
            'Code findings sit in their own report, disconnected from your SCA, DAST, secrets and container results',
            'No single cross-scanner queue, deduplication or ownership routing',
            'Prioritisation stops at its own findings, not your whole exploitable surface',
            'No unified, versioned VEX and audit trail spanning every tool',
        ],
        vulnetixAdds: ['Ingests Coverity\'s code findings into one queue alongside every other scanner', ...VULNETIX_LAYER.slice(1)],
    },
    'pumascan': {
        era: 'a source-code platform, run on its own',
        blindSpots: [
            'Code findings sit in their own report, disconnected from your SCA, DAST, secrets and container results',
            'No single cross-scanner queue, deduplication or ownership routing',
            'Prioritisation stops at its own findings, not your whole exploitable surface',
            'No unified, versioned VEX and audit trail spanning every tool',
        ],
        vulnetixAdds: ['Ingests Puma Scan Pro\'s code findings into one queue alongside every other scanner', ...VULNETIX_LAYER.slice(1)],
    },
    'shiftleft': {
        era: 'a source-code platform, run on its own',
        blindSpots: [
            'Code findings sit in their own report, disconnected from your SCA, DAST, secrets and container results',
            'No single cross-scanner queue, deduplication or ownership routing',
            'Prioritisation stops at its own findings, not your whole exploitable surface',
            'No unified, versioned VEX and audit trail spanning every tool',
        ],
        vulnetixAdds: ['Ingests ShiftLeft / Qwiet AI\'s code findings into one queue alongside every other scanner', ...VULNETIX_LAYER.slice(1)],
    },
    'apiiro': {
        era: 'a source-code platform, run on its own',
        blindSpots: [
            'Code findings sit in their own report, disconnected from your SCA, DAST, secrets and container results',
            'No single cross-scanner queue, deduplication or ownership routing',
            'Prioritisation stops at its own findings, not your whole exploitable surface',
            'No unified, versioned VEX and audit trail spanning every tool',
        ],
        vulnetixAdds: ['Ingests Apiiro\'s code findings into one queue alongside every other scanner', ...VULNETIX_LAYER.slice(1)],
    },
    'cycode': {
        era: 'a source-code platform, run on its own',
        blindSpots: [
            'Code findings sit in their own report, disconnected from your SCA, DAST, secrets and container results',
            'No single cross-scanner queue, deduplication or ownership routing',
            'Prioritisation stops at its own findings, not your whole exploitable surface',
            'No unified, versioned VEX and audit trail spanning every tool',
        ],
        vulnetixAdds: ['Ingests Cycode\'s code findings into one queue alongside every other scanner', ...VULNETIX_LAYER.slice(1)],
    },
    'mend-sast': {
        era: 'a source-code platform, run on its own',
        blindSpots: [
            'Code findings sit in their own report, disconnected from your SCA, DAST, secrets and container results',
            'No single cross-scanner queue, deduplication or ownership routing',
            'Prioritisation stops at its own findings, not your whole exploitable surface',
            'No unified, versioned VEX and audit trail spanning every tool',
        ],
        vulnetixAdds: ['Ingests Mend SAST\'s code findings into one queue alongside every other scanner', ...VULNETIX_LAYER.slice(1)],
    },
    'aikido': {
        era: 'a source-code platform, run on its own',
        blindSpots: [
            'Code findings sit in their own report, disconnected from your SCA, DAST, secrets and container results',
            'No single cross-scanner queue, deduplication or ownership routing',
            'Prioritisation stops at its own findings, not your whole exploitable surface',
            'No unified, versioned VEX and audit trail spanning every tool',
        ],
        vulnetixAdds: ['Ingests Aikido Security\'s code findings into one queue alongside every other scanner', ...VULNETIX_LAYER.slice(1)],
    },
    'snyk-oss': {
        era: 'a dependency (SCA) platform, run on its own',
        blindSpots: [
            'Dependency findings sit in their own report, disconnected from your SAST, DAST, secrets and container results',
            'No single cross-scanner queue, deduplication or ownership routing',
            'Prioritisation stops at its own findings, not your whole exploitable surface',
            'No unified, versioned VEX and audit trail spanning every tool',
        ],
        vulnetixAdds: ['Ingests Snyk Open Source\'s dependency findings into one queue alongside every other scanner', ...VULNETIX_LAYER.slice(1)],
    },
    'blackduck': {
        era: 'a dependency (SCA) platform, run on its own',
        blindSpots: [
            'Dependency findings sit in their own report, disconnected from your SAST, DAST, secrets and container results',
            'No single cross-scanner queue, deduplication or ownership routing',
            'Prioritisation stops at its own findings, not your whole exploitable surface',
            'No unified, versioned VEX and audit trail spanning every tool',
        ],
        vulnetixAdds: ['Ingests Black Duck\'s dependency findings into one queue alongside every other scanner', ...VULNETIX_LAYER.slice(1)],
    },
    'mend-sca': {
        era: 'a dependency (SCA) platform, run on its own',
        blindSpots: [
            'Dependency findings sit in their own report, disconnected from your SAST, DAST, secrets and container results',
            'No single cross-scanner queue, deduplication or ownership routing',
            'Prioritisation stops at its own findings, not your whole exploitable surface',
            'No unified, versioned VEX and audit trail spanning every tool',
        ],
        vulnetixAdds: ['Ingests Mend SCA\'s dependency findings into one queue alongside every other scanner', ...VULNETIX_LAYER.slice(1)],
    },
    'fossa': {
        era: 'a dependency (SCA) platform, run on its own',
        blindSpots: [
            'Dependency findings sit in their own report, disconnected from your SAST, DAST, secrets and container results',
            'No single cross-scanner queue, deduplication or ownership routing',
            'Prioritisation stops at its own findings, not your whole exploitable surface',
            'No unified, versioned VEX and audit trail spanning every tool',
        ],
        vulnetixAdds: ['Ingests FOSSA\'s dependency findings into one queue alongside every other scanner', ...VULNETIX_LAYER.slice(1)],
    },
    'endorlabs': {
        era: 'a dependency (SCA) platform, run on its own',
        blindSpots: [
            'Dependency findings sit in their own report, disconnected from your SAST, DAST, secrets and container results',
            'No single cross-scanner queue, deduplication or ownership routing',
            'Prioritisation stops at its own findings, not your whole exploitable surface',
            'No unified, versioned VEX and audit trail spanning every tool',
        ],
        vulnetixAdds: ['Ingests Endor Labs\'s dependency findings into one queue alongside every other scanner', ...VULNETIX_LAYER.slice(1)],
    },
    'gemnasium': {
        era: 'a dependency (SCA) platform, run on its own',
        blindSpots: [
            'Dependency findings sit in their own report, disconnected from your SAST, DAST, secrets and container results',
            'No single cross-scanner queue, deduplication or ownership routing',
            'Prioritisation stops at its own findings, not your whole exploitable surface',
            'No unified, versioned VEX and audit trail spanning every tool',
        ],
        vulnetixAdds: ['Ingests Gemnasium / GitLab\'s dependency findings into one queue alongside every other scanner', ...VULNETIX_LAYER.slice(1)],
    },
    'owasp-dependency-check': {
        era: 'a dependency (SCA) scanner, run on its own',
        blindSpots: [
            'Dependency findings sit in their own report, disconnected from your SAST, DAST, secrets and container results',
            'No single cross-scanner queue, deduplication or ownership routing',
            'Prioritisation stops at its own findings, not your whole exploitable surface',
            'No unified, versioned VEX and audit trail spanning every tool',
        ],
        vulnetixAdds: ['Ingests OWASP Dependency-Check\'s dependency findings into one queue alongside every other scanner', ...VULNETIX_LAYER.slice(1)],
    },
    'osv-scanner': {
        era: 'a network vulnerability scanner, run on its own',
        blindSpots: [
            'Network findings sit in their own console, disconnected from your code, dependency and container results',
            'No single cross-scanner queue, deduplication or ownership routing',
            'Prioritisation stops at its own findings, not your whole exploitable surface',
            'No unified, versioned VEX and audit trail spanning every tool',
        ],
        vulnetixAdds: ['Ingests OSV Scanner\'s network findings into one queue alongside every other scanner', ...VULNETIX_LAYER.slice(1)],
    },
    'dependabot': {
        era: 'a dependency (SCA) platform, run on its own',
        blindSpots: [
            'Dependency findings sit in their own report, disconnected from your SAST, DAST, secrets and container results',
            'No single cross-scanner queue, deduplication or ownership routing',
            'Prioritisation stops at its own findings, not your whole exploitable surface',
            'No unified, versioned VEX and audit trail spanning every tool',
        ],
        vulnetixAdds: ['Ingests Dependabot\'s dependency findings into one queue alongside every other scanner', ...VULNETIX_LAYER.slice(1)],
    },
    'npm-audit': {
        era: 'a dependency (SCA) scanner, run on its own',
        blindSpots: [
            'Dependency findings sit in their own report, disconnected from your SAST, DAST, secrets and container results',
            'No single cross-scanner queue, deduplication or ownership routing',
            'Prioritisation stops at its own findings, not your whole exploitable surface',
            'No unified, versioned VEX and audit trail spanning every tool',
        ],
        vulnetixAdds: ['Ingests npm audit\'s dependency findings into one queue alongside every other scanner', ...VULNETIX_LAYER.slice(1)],
    },
    'yarn-cyclonedx': {
        era: 'an SBOM / supply-chain tool, run on its own',
        blindSpots: [
            'The SBOM is a static artefact: nothing continuously correlates its components with your other scanners',
            'No single cross-scanner queue, deduplication or ownership routing',
            'Prioritisation stops at its own findings, not your whole exploitable surface',
            'No unified, versioned VEX and audit trail spanning every tool',
        ],
        vulnetixAdds: ['Ingests Yarn CycloneDX\'s SBOM components into one queue alongside every other scanner', ...VULNETIX_LAYER.slice(1)],
    },
    'cdxgen': {
        era: 'an SBOM / supply-chain tool, run on its own',
        blindSpots: [
            'The SBOM is a static artefact: nothing continuously correlates its components with your other scanners',
            'No single cross-scanner queue, deduplication or ownership routing',
            'Prioritisation stops at its own findings, not your whole exploitable surface',
            'No unified, versioned VEX and audit trail spanning every tool',
        ],
        vulnetixAdds: ['Ingests cdxgen\'s SBOM components into one queue alongside every other scanner', ...VULNETIX_LAYER.slice(1)],
    },
    'sonatype-nexus': {
        era: 'a dependency (SCA) platform, run on its own',
        blindSpots: [
            'Dependency findings sit in their own report, disconnected from your SAST, DAST, secrets and container results',
            'No single cross-scanner queue, deduplication or ownership routing',
            'Prioritisation stops at its own findings, not your whole exploitable surface',
            'No unified, versioned VEX and audit trail spanning every tool',
        ],
        vulnetixAdds: ['Ingests Sonatype Nexus IQ\'s dependency findings into one queue alongside every other scanner', ...VULNETIX_LAYER.slice(1)],
    },
    'grype': {
        era: 'a container & image scanner, run on its own',
        blindSpots: [
            'Image findings sit in their own report, disconnected from your SAST, SCA, DAST and IaC results',
            'No single cross-scanner queue, deduplication or ownership routing',
            'Prioritisation stops at its own findings, not your whole exploitable surface',
            'No unified, versioned VEX and audit trail spanning every tool',
        ],
        vulnetixAdds: ['Ingests Anchore Grype\'s container findings into one queue alongside every other scanner', ...VULNETIX_LAYER.slice(1)],
    },
    'syft': {
        era: 'an SBOM / supply-chain tool, run on its own',
        blindSpots: [
            'The SBOM is a static artefact: nothing continuously correlates its components with your other scanners',
            'No single cross-scanner queue, deduplication or ownership routing',
            'Prioritisation stops at its own findings, not your whole exploitable surface',
            'No unified, versioned VEX and audit trail spanning every tool',
        ],
        vulnetixAdds: ['Ingests Anchore Syft\'s SBOM components into one queue alongside every other scanner', ...VULNETIX_LAYER.slice(1)],
    },
    'jfrog-xray': {
        era: 'an SBOM / supply-chain tool, run on its own',
        blindSpots: [
            'The SBOM is a static artefact: nothing continuously correlates its components with your other scanners',
            'No single cross-scanner queue, deduplication or ownership routing',
            'Prioritisation stops at its own findings, not your whole exploitable surface',
            'No unified, versioned VEX and audit trail spanning every tool',
        ],
        vulnetixAdds: ['Ingests JFrog Xray\'s SBOM components into one queue alongside every other scanner', ...VULNETIX_LAYER.slice(1)],
    },
    'oss-review-toolkit': {
        era: 'a pentest / bug-bounty workflow, run on its own',
        blindSpots: [
            'Findings live in the engagement report, disconnected from the scanners running in your pipeline',
            'No single cross-scanner queue, deduplication or ownership routing',
            'Prioritisation stops at its own findings, not your whole exploitable surface',
            'No unified, versioned VEX and audit trail spanning every tool',
        ],
        vulnetixAdds: ['Ingests OSS Review Toolkit\'s pentest findings into one queue alongside every other scanner', ...VULNETIX_LAYER.slice(1)],
    },
    'scancode': {
        era: 'an SBOM / supply-chain tool, run on its own',
        blindSpots: [
            'The SBOM is a static artefact: nothing continuously correlates its components with your other scanners',
            'No single cross-scanner queue, deduplication or ownership routing',
            'Prioritisation stops at its own findings, not your whole exploitable surface',
            'No unified, versioned VEX and audit trail spanning every tool',
        ],
        vulnetixAdds: ['Ingests ScanCode Toolkit\'s SBOM components into one queue alongside every other scanner', ...VULNETIX_LAYER.slice(1)],
    },
    'fossology': {
        era: 'an SBOM / supply-chain tool, run on its own',
        blindSpots: [
            'The SBOM is a static artefact: nothing continuously correlates its components with your other scanners',
            'No single cross-scanner queue, deduplication or ownership routing',
            'Prioritisation stops at its own findings, not your whole exploitable surface',
            'No unified, versioned VEX and audit trail spanning every tool',
        ],
        vulnetixAdds: ['Ingests FOSSology\'s SBOM components into one queue alongside every other scanner', ...VULNETIX_LAYER.slice(1)],
    },
    'amazon-inspector': {
        era: 'a container & image platform, run on its own',
        blindSpots: [
            'Image findings sit in their own report, disconnected from your SAST, SCA, DAST and IaC results',
            'No single cross-scanner queue, deduplication or ownership routing',
            'Prioritisation stops at its own findings, not your whole exploitable surface',
            'No unified, versioned VEX and audit trail spanning every tool',
        ],
        vulnetixAdds: ['Ingests Amazon Inspector\'s container findings into one queue alongside every other scanner', ...VULNETIX_LAYER.slice(1)],
    },
    'checkmarx-sca': {
        era: 'a dependency (SCA) platform, run on its own',
        blindSpots: [
            'Dependency findings sit in their own report, disconnected from your SAST, DAST, secrets and container results',
            'No single cross-scanner queue, deduplication or ownership routing',
            'Prioritisation stops at its own findings, not your whole exploitable surface',
            'No unified, versioned VEX and audit trail spanning every tool',
        ],
        vulnetixAdds: ['Ingests Checkmarx CxSCA\'s dependency findings into one queue alongside every other scanner', ...VULNETIX_LAYER.slice(1)],
    },
    'opentext-debricked': {
        era: 'a dependency (SCA) platform, run on its own',
        blindSpots: [
            'Dependency findings sit in their own report, disconnected from your SAST, DAST, secrets and container results',
            'No single cross-scanner queue, deduplication or ownership routing',
            'Prioritisation stops at its own findings, not your whole exploitable surface',
            'No unified, versioned VEX and audit trail spanning every tool',
        ],
        vulnetixAdds: ['Ingests OpenText Debricked\'s dependency findings into one queue alongside every other scanner', ...VULNETIX_LAYER.slice(1)],
    },
    'coinbase-salus': {
        era: 'a container & image scanner, run on its own',
        blindSpots: [
            'Image findings sit in their own report, disconnected from your SAST, SCA, DAST and IaC results',
            'No single cross-scanner queue, deduplication or ownership routing',
            'Prioritisation stops at its own findings, not your whole exploitable surface',
            'No unified, versioned VEX and audit trail spanning every tool',
        ],
        vulnetixAdds: ['Ingests Coinbase Salus\'s container findings into one queue alongside every other scanner', ...VULNETIX_LAYER.slice(1)],
    },
    'nowsecure': {
        era: 'a pentest / bug-bounty platform, run on its own',
        blindSpots: [
            'Findings live in the engagement report, disconnected from the scanners running in your pipeline',
            'No single cross-scanner queue, deduplication or ownership routing',
            'Prioritisation stops at its own findings, not your whole exploitable surface',
            'No unified, versioned VEX and audit trail spanning every tool',
        ],
        vulnetixAdds: ['Ingests NowSecure\'s pentest findings into one queue alongside every other scanner', ...VULNETIX_LAYER.slice(1)],
    },
    'parlay': {
        era: 'an SBOM / supply-chain tool, run on its own',
        blindSpots: [
            'The SBOM is a static artefact: nothing continuously correlates its components with your other scanners',
            'No single cross-scanner queue, deduplication or ownership routing',
            'Prioritisation stops at its own findings, not your whole exploitable surface',
            'No unified, versioned VEX and audit trail spanning every tool',
        ],
        vulnetixAdds: ['Ingests Parlay\'s SBOM components into one queue alongside every other scanner', ...VULNETIX_LAYER.slice(1)],
    },
    'phylum': {
        era: 'a source-code platform, run on its own',
        blindSpots: [
            'Code findings sit in their own report, disconnected from your SCA, DAST, secrets and container results',
            'No single cross-scanner queue, deduplication or ownership routing',
            'Prioritisation stops at its own findings, not your whole exploitable surface',
            'No unified, versioned VEX and audit trail spanning every tool',
        ],
        vulnetixAdds: ['Ingests Phylum\'s code findings into one queue alongside every other scanner', ...VULNETIX_LAYER.slice(1)],
    },
    'renovate': {
        era: 'a dependency (SCA) scanner, run on its own',
        blindSpots: [
            'Dependency findings sit in their own report, disconnected from your SAST, DAST, secrets and container results',
            'No single cross-scanner queue, deduplication or ownership routing',
            'Prioritisation stops at its own findings, not your whole exploitable surface',
            'No unified, versioned VEX and audit trail spanning every tool',
        ],
        vulnetixAdds: ['Ingests Renovate\'s dependency findings into one queue alongside every other scanner', ...VULNETIX_LAYER.slice(1)],
    },
    'retirejs': {
        era: 'a dependency (SCA) scanner, run on its own',
        blindSpots: [
            'Dependency findings sit in their own report, disconnected from your SAST, DAST, secrets and container results',
            'No single cross-scanner queue, deduplication or ownership routing',
            'Prioritisation stops at its own findings, not your whole exploitable surface',
            'No unified, versioned VEX and audit trail spanning every tool',
        ],
        vulnetixAdds: ['Ingests Retire.js\'s dependency findings into one queue alongside every other scanner', ...VULNETIX_LAYER.slice(1)],
    },
    'dependency-track': {
        era: 'a dependency (SCA) platform, run on its own',
        blindSpots: [
            'Dependency findings sit in their own report, disconnected from your SAST, DAST, secrets and container results',
            'No single cross-scanner queue, deduplication or ownership routing',
            'Prioritisation stops at its own findings, not your whole exploitable surface',
            'No unified, versioned VEX and audit trail spanning every tool',
        ],
        vulnetixAdds: ['Ingests Dependency-Track\'s dependency findings into one queue alongside every other scanner', ...VULNETIX_LAYER.slice(1)],
    },
    'arnica': {
        era: 'a secret platform, run on its own',
        blindSpots: [
            'Secret findings sit in their own report, disconnected from your SAST, SCA, DAST and container results',
            'No single cross-scanner queue, deduplication or ownership routing',
            'Prioritisation stops at its own findings, not your whole exploitable surface',
            'No unified, versioned VEX and audit trail spanning every tool',
        ],
        vulnetixAdds: ['Ingests Arnica\'s exposed-secret findings into one queue alongside every other scanner', ...VULNETIX_LAYER.slice(1)],
    },
    'owasp-zap': {
        era: 'a dynamic (DAST) scanner, run on its own',
        blindSpots: [
            'Dynamic findings sit in their own console, disconnected from your SAST, SCA, secrets and container results',
            'No single cross-scanner queue, deduplication or ownership routing',
            'Prioritisation stops at its own findings, not your whole exploitable surface',
            'No unified, versioned VEX and audit trail spanning every tool',
        ],
        vulnetixAdds: ['Ingests OWASP ZAP\'s DAST findings into one queue alongside every other scanner', ...VULNETIX_LAYER.slice(1)],
    },
    'nuclei': {
        era: 'a network vulnerability scanner, run on its own',
        blindSpots: [
            'Network findings sit in their own console, disconnected from your code, dependency and container results',
            'No single cross-scanner queue, deduplication or ownership routing',
            'Prioritisation stops at its own findings, not your whole exploitable surface',
            'No unified, versioned VEX and audit trail spanning every tool',
        ],
        vulnetixAdds: ['Ingests Nuclei\'s network findings into one queue alongside every other scanner', ...VULNETIX_LAYER.slice(1)],
    },
    'spectral': {
        era: 'a dynamic (DAST) scanner, run on its own',
        blindSpots: [
            'Dynamic findings sit in their own console, disconnected from your SAST, SCA, secrets and container results',
            'No single cross-scanner queue, deduplication or ownership routing',
            'Prioritisation stops at its own findings, not your whole exploitable surface',
            'No unified, versioned VEX and audit trail spanning every tool',
        ],
        vulnetixAdds: ['Ingests Spectral\'s DAST findings into one queue alongside every other scanner', ...VULNETIX_LAYER.slice(1)],
    },
    'invicti': {
        era: 'a dynamic (DAST) platform, run on its own',
        blindSpots: [
            'Dynamic findings sit in their own console, disconnected from your SAST, SCA, secrets and container results',
            'No single cross-scanner queue, deduplication or ownership routing',
            'Prioritisation stops at its own findings, not your whole exploitable surface',
            'No unified, versioned VEX and audit trail spanning every tool',
        ],
        vulnetixAdds: ['Ingests Invicti\'s DAST findings into one queue alongside every other scanner', ...VULNETIX_LAYER.slice(1)],
    },
    'nikto': {
        era: 'a dynamic (DAST) scanner, run on its own',
        blindSpots: [
            'Dynamic findings sit in their own console, disconnected from your SAST, SCA, secrets and container results',
            'No single cross-scanner queue, deduplication or ownership routing',
            'Prioritisation stops at its own findings, not your whole exploitable surface',
            'No unified, versioned VEX and audit trail spanning every tool',
        ],
        vulnetixAdds: ['Ingests Nikto\'s DAST findings into one queue alongside every other scanner', ...VULNETIX_LAYER.slice(1)],
    },
    'wapiti': {
        era: 'a dynamic (DAST) scanner, run on its own',
        blindSpots: [
            'Dynamic findings sit in their own console, disconnected from your SAST, SCA, secrets and container results',
            'No single cross-scanner queue, deduplication or ownership routing',
            'Prioritisation stops at its own findings, not your whole exploitable surface',
            'No unified, versioned VEX and audit trail spanning every tool',
        ],
        vulnetixAdds: ['Ingests Wapiti\'s DAST findings into one queue alongside every other scanner', ...VULNETIX_LAYER.slice(1)],
    },
    'arachni': {
        era: 'a dynamic (DAST) platform, run on its own',
        blindSpots: [
            'Dynamic findings sit in their own console, disconnected from your SAST, SCA, secrets and container results',
            'No single cross-scanner queue, deduplication or ownership routing',
            'Prioritisation stops at its own findings, not your whole exploitable surface',
            'No unified, versioned VEX and audit trail spanning every tool',
        ],
        vulnetixAdds: ['Ingests Arachni\'s DAST findings into one queue alongside every other scanner', ...VULNETIX_LAYER.slice(1)],
    },
    'w3af': {
        era: 'a dynamic (DAST) scanner, run on its own',
        blindSpots: [
            'Dynamic findings sit in their own console, disconnected from your SAST, SCA, secrets and container results',
            'No single cross-scanner queue, deduplication or ownership routing',
            'Prioritisation stops at its own findings, not your whole exploitable surface',
            'No unified, versioned VEX and audit trail spanning every tool',
        ],
        vulnetixAdds: ['Ingests W3AF\'s DAST findings into one queue alongside every other scanner', ...VULNETIX_LAYER.slice(1)],
    },
    'bright-security': {
        era: 'a dynamic (DAST) platform, run on its own',
        blindSpots: [
            'Dynamic findings sit in their own console, disconnected from your SAST, SCA, secrets and container results',
            'No single cross-scanner queue, deduplication or ownership routing',
            'Prioritisation stops at its own findings, not your whole exploitable surface',
            'No unified, versioned VEX and audit trail spanning every tool',
        ],
        vulnetixAdds: ['Ingests Bright Security\'s DAST findings into one queue alongside every other scanner', ...VULNETIX_LAYER.slice(1)],
    },
    'stackhawk': {
        era: 'a dynamic (DAST) platform, run on its own',
        blindSpots: [
            'Dynamic findings sit in their own console, disconnected from your SAST, SCA, secrets and container results',
            'No single cross-scanner queue, deduplication or ownership routing',
            'Prioritisation stops at its own findings, not your whole exploitable surface',
            'No unified, versioned VEX and audit trail spanning every tool',
        ],
        vulnetixAdds: ['Ingests StackHawk\'s DAST findings into one queue alongside every other scanner', ...VULNETIX_LAYER.slice(1)],
    },
    'rapid7-appspider': {
        era: 'a dynamic (DAST) platform, run on its own',
        blindSpots: [
            'Dynamic findings sit in their own console, disconnected from your SAST, SCA, secrets and container results',
            'No single cross-scanner queue, deduplication or ownership routing',
            'Prioritisation stops at its own findings, not your whole exploitable surface',
            'No unified, versioned VEX and audit trail spanning every tool',
        ],
        vulnetixAdds: ['Ingests Rapid7 AppSpider\'s DAST findings into one queue alongside every other scanner', ...VULNETIX_LAYER.slice(1)],
    },
    'qualys-was': {
        era: 'a dynamic (DAST) platform, run on its own',
        blindSpots: [
            'Dynamic findings sit in their own console, disconnected from your SAST, SCA, secrets and container results',
            'No single cross-scanner queue, deduplication or ownership routing',
            'Prioritisation stops at its own findings, not your whole exploitable surface',
            'No unified, versioned VEX and audit trail spanning every tool',
        ],
        vulnetixAdds: ['Ingests Qualys WAS\'s DAST findings into one queue alongside every other scanner', ...VULNETIX_LAYER.slice(1)],
    },
    'aptori': {
        era: 'a dynamic (DAST) platform, run on its own',
        blindSpots: [
            'Dynamic findings sit in their own console, disconnected from your SAST, SCA, secrets and container results',
            'No single cross-scanner queue, deduplication or ownership routing',
            'Prioritisation stops at its own findings, not your whole exploitable surface',
            'No unified, versioned VEX and audit trail spanning every tool',
        ],
        vulnetixAdds: ['Ingests Aptori\'s DAST findings into one queue alongside every other scanner', ...VULNETIX_LAYER.slice(1)],
    },
    'mobsf': {
        era: 'a source-code scanner, run on its own',
        blindSpots: [
            'Code findings sit in their own report, disconnected from your SCA, DAST, secrets and container results',
            'No single cross-scanner queue, deduplication or ownership routing',
            'Prioritisation stops at its own findings, not your whole exploitable surface',
            'No unified, versioned VEX and audit trail spanning every tool',
        ],
        vulnetixAdds: ['Ingests MobSF\'s code findings into one queue alongside every other scanner', ...VULNETIX_LAYER.slice(1)],
    },
    'mobsfscan': {
        era: 'a source-code scanner, run on its own',
        blindSpots: [
            'Code findings sit in their own report, disconnected from your SCA, DAST, secrets and container results',
            'No single cross-scanner queue, deduplication or ownership routing',
            'Prioritisation stops at its own findings, not your whole exploitable surface',
            'No unified, versioned VEX and audit trail spanning every tool',
        ],
        vulnetixAdds: ['Ingests MobSFScan\'s code findings into one queue alongside every other scanner', ...VULNETIX_LAYER.slice(1)],
    },
    'quixxi': {
        era: 'a source-code platform, run on its own',
        blindSpots: [
            'Code findings sit in their own report, disconnected from your SCA, DAST, secrets and container results',
            'No single cross-scanner queue, deduplication or ownership routing',
            'Prioritisation stops at its own findings, not your whole exploitable surface',
            'No unified, versioned VEX and audit trail spanning every tool',
        ],
        vulnetixAdds: ['Ingests Quixxi\'s code findings into one queue alongside every other scanner', ...VULNETIX_LAYER.slice(1)],
    },
    'ostorlab': {
        era: 'a dynamic (DAST) platform, run on its own',
        blindSpots: [
            'Dynamic findings sit in their own console, disconnected from your SAST, SCA, secrets and container results',
            'No single cross-scanner queue, deduplication or ownership routing',
            'Prioritisation stops at its own findings, not your whole exploitable surface',
            'No unified, versioned VEX and audit trail spanning every tool',
        ],
        vulnetixAdds: ['Ingests Ostorlab\'s DAST findings into one queue alongside every other scanner', ...VULNETIX_LAYER.slice(1)],
    },
    'appknox': {
        era: 'a source-code platform, run on its own',
        blindSpots: [
            'Code findings sit in their own report, disconnected from your SCA, DAST, secrets and container results',
            'No single cross-scanner queue, deduplication or ownership routing',
            'Prioritisation stops at its own findings, not your whole exploitable surface',
            'No unified, versioned VEX and audit trail spanning every tool',
        ],
        vulnetixAdds: ['Ingests Appknox\'s code findings into one queue alongside every other scanner', ...VULNETIX_LAYER.slice(1)],
    },
    'trivy': {
        era: 'an IaC misconfiguration scanner, run on its own',
        blindSpots: [
            'Misconfigurations sit in their own report, disconnected from your code, dependency and container findings',
            'No single cross-scanner queue, deduplication or ownership routing',
            'Prioritisation stops at its own findings, not your whole exploitable surface',
            'No unified, versioned VEX and audit trail spanning every tool',
        ],
        vulnetixAdds: ['Ingests Trivy\'s IaC misconfigurations into one queue alongside every other scanner', ...VULNETIX_LAYER.slice(1)],
    },
    'snyk-container': {
        era: 'a container & image platform, run on its own',
        blindSpots: [
            'Image findings sit in their own report, disconnected from your SAST, SCA, DAST and IaC results',
            'No single cross-scanner queue, deduplication or ownership routing',
            'Prioritisation stops at its own findings, not your whole exploitable surface',
            'No unified, versioned VEX and audit trail spanning every tool',
        ],
        vulnetixAdds: ['Ingests Snyk Container\'s container findings into one queue alongside every other scanner', ...VULNETIX_LAYER.slice(1)],
    },
    'prisma-cloud': {
        era: 'a cloud posture platform, run on its own',
        blindSpots: [
            'Cloud findings sit in their own console, disconnected from your code, dependency and container results',
            'No single cross-scanner queue, deduplication or ownership routing',
            'Prioritisation stops at its own findings, not your whole exploitable surface',
            'No unified, versioned VEX and audit trail spanning every tool',
        ],
        vulnetixAdds: ['Ingests Prisma Cloud\'s cloud posture findings into one queue alongside every other scanner', ...VULNETIX_LAYER.slice(1)],
    },
    'wiz': {
        era: 'a cloud posture platform, run on its own',
        blindSpots: [
            'Cloud findings sit in their own console, disconnected from your code, dependency and container results',
            'No single cross-scanner queue, deduplication or ownership routing',
            'Prioritisation stops at its own findings, not your whole exploitable surface',
            'No unified, versioned VEX and audit trail spanning every tool',
        ],
        vulnetixAdds: ['Ingests Wiz\'s cloud posture findings into one queue alongside every other scanner', ...VULNETIX_LAYER.slice(1)],
    },
    'qualys-qscanner': {
        era: 'a container & image platform, run on its own',
        blindSpots: [
            'Image findings sit in their own report, disconnected from your SAST, SCA, DAST and IaC results',
            'No single cross-scanner queue, deduplication or ownership routing',
            'Prioritisation stops at its own findings, not your whole exploitable surface',
            'No unified, versioned VEX and audit trail spanning every tool',
        ],
        vulnetixAdds: ['Ingests Qualys QScanner\'s container findings into one queue alongside every other scanner', ...VULNETIX_LAYER.slice(1)],
    },
    'deepfence': {
        era: 'a cloud posture platform, run on its own',
        blindSpots: [
            'Cloud findings sit in their own console, disconnected from your code, dependency and container results',
            'No single cross-scanner queue, deduplication or ownership routing',
            'Prioritisation stops at its own findings, not your whole exploitable surface',
            'No unified, versioned VEX and audit trail spanning every tool',
        ],
        vulnetixAdds: ['Ingests Deepfence\'s cloud posture findings into one queue alongside every other scanner', ...VULNETIX_LAYER.slice(1)],
    },
    'chainguard-apko': {
        era: 'an SBOM / supply-chain tool, run on its own',
        blindSpots: [
            'The SBOM is a static artefact: nothing continuously correlates its components with your other scanners',
            'No single cross-scanner queue, deduplication or ownership routing',
            'Prioritisation stops at its own findings, not your whole exploitable surface',
            'No unified, versioned VEX and audit trail spanning every tool',
        ],
        vulnetixAdds: ['Ingests Chainguard Apko\'s SBOM components into one queue alongside every other scanner', ...VULNETIX_LAYER.slice(1)],
    },
    'kubeclarity': {
        era: 'an SBOM / supply-chain tool, run on its own',
        blindSpots: [
            'The SBOM is a static artefact: nothing continuously correlates its components with your other scanners',
            'No single cross-scanner queue, deduplication or ownership routing',
            'Prioritisation stops at its own findings, not your whole exploitable surface',
            'No unified, versioned VEX and audit trail spanning every tool',
        ],
        vulnetixAdds: ['Ingests KubeClarity\'s SBOM components into one queue alongside every other scanner', ...VULNETIX_LAYER.slice(1)],
    },
    'docker-sbom': {
        era: 'an SBOM / supply-chain tool, run on its own',
        blindSpots: [
            'The SBOM is a static artefact: nothing continuously correlates its components with your other scanners',
            'No single cross-scanner queue, deduplication or ownership routing',
            'Prioritisation stops at its own findings, not your whole exploitable surface',
            'No unified, versioned VEX and audit trail spanning every tool',
        ],
        vulnetixAdds: ['Ingests docker-sbom\'s SBOM components into one queue alongside every other scanner', ...VULNETIX_LAYER.slice(1)],
    },
    'docker-scout': {
        era: 'an SBOM / supply-chain tool, run on its own',
        blindSpots: [
            'The SBOM is a static artefact: nothing continuously correlates its components with your other scanners',
            'No single cross-scanner queue, deduplication or ownership routing',
            'Prioritisation stops at its own findings, not your whole exploitable surface',
            'No unified, versioned VEX and audit trail spanning every tool',
        ],
        vulnetixAdds: ['Ingests Docker Scout\'s SBOM components into one queue alongside every other scanner', ...VULNETIX_LAYER.slice(1)],
    },
    'clair': {
        era: 'a container & image scanner, run on its own',
        blindSpots: [
            'Image findings sit in their own report, disconnected from your SAST, SCA, DAST and IaC results',
            'No single cross-scanner queue, deduplication or ownership routing',
            'Prioritisation stops at its own findings, not your whole exploitable surface',
            'No unified, versioned VEX and audit trail spanning every tool',
        ],
        vulnetixAdds: ['Ingests Clair\'s container findings into one queue alongside every other scanner', ...VULNETIX_LAYER.slice(1)],
    },
    'dockle': {
        era: 'a container & image scanner, run on its own',
        blindSpots: [
            'Image findings sit in their own report, disconnected from your SAST, SCA, DAST and IaC results',
            'No single cross-scanner queue, deduplication or ownership routing',
            'Prioritisation stops at its own findings, not your whole exploitable surface',
            'No unified, versioned VEX and audit trail spanning every tool',
        ],
        vulnetixAdds: ['Ingests Dockle\'s container findings into one queue alongside every other scanner', ...VULNETIX_LAYER.slice(1)],
    },
    'aqua-security': {
        era: 'a cloud posture platform, run on its own',
        blindSpots: [
            'Cloud findings sit in their own console, disconnected from your code, dependency and container results',
            'No single cross-scanner queue, deduplication or ownership routing',
            'Prioritisation stops at its own findings, not your whole exploitable surface',
            'No unified, versioned VEX and audit trail spanning every tool',
        ],
        vulnetixAdds: ['Ingests Aqua Security\'s cloud posture findings into one queue alongside every other scanner', ...VULNETIX_LAYER.slice(1)],
    },
    'sysdig': {
        era: 'a cloud posture platform, run on its own',
        blindSpots: [
            'Cloud findings sit in their own console, disconnected from your code, dependency and container results',
            'No single cross-scanner queue, deduplication or ownership routing',
            'Prioritisation stops at its own findings, not your whole exploitable surface',
            'No unified, versioned VEX and audit trail spanning every tool',
        ],
        vulnetixAdds: ['Ingests Sysdig\'s cloud posture findings into one queue alongside every other scanner', ...VULNETIX_LAYER.slice(1)],
    },
    'falco-security': {
        era: 'a cloud posture scanner, run on its own',
        blindSpots: [
            'Cloud findings sit in their own console, disconnected from your code, dependency and container results',
            'No single cross-scanner queue, deduplication or ownership routing',
            'Prioritisation stops at its own findings, not your whole exploitable surface',
            'No unified, versioned VEX and audit trail spanning every tool',
        ],
        vulnetixAdds: ['Ingests Falco Security\'s cloud posture findings into one queue alongside every other scanner', ...VULNETIX_LAYER.slice(1)],
    },
    'tern': {
        era: 'an SBOM / supply-chain tool, run on its own',
        blindSpots: [
            'The SBOM is a static artefact: nothing continuously correlates its components with your other scanners',
            'No single cross-scanner queue, deduplication or ownership routing',
            'Prioritisation stops at its own findings, not your whole exploitable surface',
            'No unified, versioned VEX and audit trail spanning every tool',
        ],
        vulnetixAdds: ['Ingests Tern\'s SBOM components into one queue alongside every other scanner', ...VULNETIX_LAYER.slice(1)],
    },
    'kubescape': {
        era: 'an IaC misconfiguration scanner, run on its own',
        blindSpots: [
            'Misconfigurations sit in their own report, disconnected from your code, dependency and container findings',
            'No single cross-scanner queue, deduplication or ownership routing',
            'Prioritisation stops at its own findings, not your whole exploitable surface',
            'No unified, versioned VEX and audit trail spanning every tool',
        ],
        vulnetixAdds: ['Ingests Kubescape\'s IaC misconfigurations into one queue alongside every other scanner', ...VULNETIX_LAYER.slice(1)],
    },
    'orca': {
        era: 'a cloud posture platform, run on its own',
        blindSpots: [
            'Cloud findings sit in their own console, disconnected from your code, dependency and container results',
            'No single cross-scanner queue, deduplication or ownership routing',
            'Prioritisation stops at its own findings, not your whole exploitable surface',
            'No unified, versioned VEX and audit trail spanning every tool',
        ],
        vulnetixAdds: ['Ingests Orca Security\'s cloud posture findings into one queue alongside every other scanner', ...VULNETIX_LAYER.slice(1)],
    },
    'lacework': {
        era: 'a cloud posture platform, run on its own',
        blindSpots: [
            'Cloud findings sit in their own console, disconnected from your code, dependency and container results',
            'No single cross-scanner queue, deduplication or ownership routing',
            'Prioritisation stops at its own findings, not your whole exploitable surface',
            'No unified, versioned VEX and audit trail spanning every tool',
        ],
        vulnetixAdds: ['Ingests Lacework\'s cloud posture findings into one queue alongside every other scanner', ...VULNETIX_LAYER.slice(1)],
    },
    'defender-cloud': {
        era: 'a cloud posture platform, run on its own',
        blindSpots: [
            'Cloud findings sit in their own console, disconnected from your code, dependency and container results',
            'No single cross-scanner queue, deduplication or ownership routing',
            'Prioritisation stops at its own findings, not your whole exploitable surface',
            'No unified, versioned VEX and audit trail spanning every tool',
        ],
        vulnetixAdds: ['Ingests Microsoft Defender for Cloud\'s cloud posture findings into one queue alongside every other scanner', ...VULNETIX_LAYER.slice(1)],
    },
    'defender-devops': {
        era: 'a secret platform, run on its own',
        blindSpots: [
            'Secret findings sit in their own report, disconnected from your SAST, SCA, DAST and container results',
            'No single cross-scanner queue, deduplication or ownership routing',
            'Prioritisation stops at its own findings, not your whole exploitable surface',
            'No unified, versioned VEX and audit trail spanning every tool',
        ],
        vulnetixAdds: ['Ingests Microsoft Defender for DevOps\'s exposed-secret findings into one queue alongside every other scanner', ...VULNETIX_LAYER.slice(1)],
    },
    'prowler': {
        era: 'a cloud posture scanner, run on its own',
        blindSpots: [
            'Cloud findings sit in their own console, disconnected from your code, dependency and container results',
            'No single cross-scanner queue, deduplication or ownership routing',
            'Prioritisation stops at its own findings, not your whole exploitable surface',
            'No unified, versioned VEX and audit trail spanning every tool',
        ],
        vulnetixAdds: ['Ingests Prowler\'s cloud posture findings into one queue alongside every other scanner', ...VULNETIX_LAYER.slice(1)],
    },
    'scoutsuite': {
        era: 'a cloud posture scanner, run on its own',
        blindSpots: [
            'Cloud findings sit in their own console, disconnected from your code, dependency and container results',
            'No single cross-scanner queue, deduplication or ownership routing',
            'Prioritisation stops at its own findings, not your whole exploitable surface',
            'No unified, versioned VEX and audit trail spanning every tool',
        ],
        vulnetixAdds: ['Ingests ScoutSuite\'s cloud posture findings into one queue alongside every other scanner', ...VULNETIX_LAYER.slice(1)],
    },
    'cloudsploit': {
        era: 'a cloud posture scanner, run on its own',
        blindSpots: [
            'Cloud findings sit in their own console, disconnected from your code, dependency and container results',
            'No single cross-scanner queue, deduplication or ownership routing',
            'Prioritisation stops at its own findings, not your whole exploitable surface',
            'No unified, versioned VEX and audit trail spanning every tool',
        ],
        vulnetixAdds: ['Ingests CloudSploit\'s cloud posture findings into one queue alongside every other scanner', ...VULNETIX_LAYER.slice(1)],
    },
    'steampipe': {
        era: 'a cloud posture scanner, run on its own',
        blindSpots: [
            'Cloud findings sit in their own console, disconnected from your code, dependency and container results',
            'No single cross-scanner queue, deduplication or ownership routing',
            'Prioritisation stops at its own findings, not your whole exploitable surface',
            'No unified, versioned VEX and audit trail spanning every tool',
        ],
        vulnetixAdds: ['Ingests Steampipe\'s cloud posture findings into one queue alongside every other scanner', ...VULNETIX_LAYER.slice(1)],
    },
    'cloudquery': {
        era: 'a cloud posture scanner, run on its own',
        blindSpots: [
            'Cloud findings sit in their own console, disconnected from your code, dependency and container results',
            'No single cross-scanner queue, deduplication or ownership routing',
            'Prioritisation stops at its own findings, not your whole exploitable surface',
            'No unified, versioned VEX and audit trail spanning every tool',
        ],
        vulnetixAdds: ['Ingests CloudQuery\'s cloud posture findings into one queue alongside every other scanner', ...VULNETIX_LAYER.slice(1)],
    },
    'crowdstrike-falcon': {
        era: 'a cloud posture platform, run on its own',
        blindSpots: [
            'Cloud findings sit in their own console, disconnected from your code, dependency and container results',
            'No single cross-scanner queue, deduplication or ownership routing',
            'Prioritisation stops at its own findings, not your whole exploitable surface',
            'No unified, versioned VEX and audit trail spanning every tool',
        ],
        vulnetixAdds: ['Ingests CrowdStrike Falcon\'s cloud posture findings into one queue alongside every other scanner', ...VULNETIX_LAYER.slice(1)],
    },
    'aws-security-hub': {
        era: 'a source-code platform, run on its own',
        blindSpots: [
            'Code findings sit in their own report, disconnected from your SCA, DAST, secrets and container results',
            'No single cross-scanner queue, deduplication or ownership routing',
            'Prioritisation stops at its own findings, not your whole exploitable surface',
            'No unified, versioned VEX and audit trail spanning every tool',
        ],
        vulnetixAdds: ['Ingests AWS Security Hub\'s code findings into one queue alongside every other scanner', ...VULNETIX_LAYER.slice(1)],
    },
    'kics': {
        era: 'an IaC misconfiguration scanner, run on its own',
        blindSpots: [
            'Misconfigurations sit in their own report, disconnected from your code, dependency and container findings',
            'No single cross-scanner queue, deduplication or ownership routing',
            'Prioritisation stops at its own findings, not your whole exploitable surface',
            'No unified, versioned VEX and audit trail spanning every tool',
        ],
        vulnetixAdds: ['Ingests KICS\'s IaC misconfigurations into one queue alongside every other scanner', ...VULNETIX_LAYER.slice(1)],
    },
    'checkov': {
        era: 'an IaC misconfiguration scanner, run on its own',
        blindSpots: [
            'Misconfigurations sit in their own report, disconnected from your code, dependency and container findings',
            'No single cross-scanner queue, deduplication or ownership routing',
            'Prioritisation stops at its own findings, not your whole exploitable surface',
            'No unified, versioned VEX and audit trail spanning every tool',
        ],
        vulnetixAdds: ['Ingests Checkov\'s IaC misconfigurations into one queue alongside every other scanner', ...VULNETIX_LAYER.slice(1)],
    },
    'terrascan': {
        era: 'an IaC misconfiguration scanner, run on its own',
        blindSpots: [
            'Misconfigurations sit in their own report, disconnected from your code, dependency and container findings',
            'No single cross-scanner queue, deduplication or ownership routing',
            'Prioritisation stops at its own findings, not your whole exploitable surface',
            'No unified, versioned VEX and audit trail spanning every tool',
        ],
        vulnetixAdds: ['Ingests Terrascan\'s IaC misconfigurations into one queue alongside every other scanner', ...VULNETIX_LAYER.slice(1)],
    },
    'tfsec': {
        era: 'an IaC misconfiguration scanner, run on its own',
        blindSpots: [
            'Misconfigurations sit in their own report, disconnected from your code, dependency and container findings',
            'No single cross-scanner queue, deduplication or ownership routing',
            'Prioritisation stops at its own findings, not your whole exploitable surface',
            'No unified, versioned VEX and audit trail spanning every tool',
        ],
        vulnetixAdds: ['Ingests tfsec\'s IaC misconfigurations into one queue alongside every other scanner', ...VULNETIX_LAYER.slice(1)],
    },
    'snyk-iac': {
        era: 'an IaC misconfiguration platform, run on its own',
        blindSpots: [
            'Misconfigurations sit in their own report, disconnected from your code, dependency and container findings',
            'No single cross-scanner queue, deduplication or ownership routing',
            'Prioritisation stops at its own findings, not your whole exploitable surface',
            'No unified, versioned VEX and audit trail spanning every tool',
        ],
        vulnetixAdds: ['Ingests Snyk IaC\'s IaC misconfigurations into one queue alongside every other scanner', ...VULNETIX_LAYER.slice(1)],
    },
    'templateanalyzer': {
        era: 'an IaC misconfiguration scanner, run on its own',
        blindSpots: [
            'Misconfigurations sit in their own report, disconnected from your code, dependency and container findings',
            'No single cross-scanner queue, deduplication or ownership routing',
            'Prioritisation stops at its own findings, not your whole exploitable surface',
            'No unified, versioned VEX and audit trail spanning every tool',
        ],
        vulnetixAdds: ['Ingests Template Analyzer\'s IaC misconfigurations into one queue alongside every other scanner', ...VULNETIX_LAYER.slice(1)],
    },
    'trivy-iac': {
        era: 'an IaC misconfiguration scanner, run on its own',
        blindSpots: [
            'Misconfigurations sit in their own report, disconnected from your code, dependency and container findings',
            'No single cross-scanner queue, deduplication or ownership routing',
            'Prioritisation stops at its own findings, not your whole exploitable surface',
            'No unified, versioned VEX and audit trail spanning every tool',
        ],
        vulnetixAdds: ['Ingests Trivy IaC\'s IaC misconfigurations into one queue alongside every other scanner', ...VULNETIX_LAYER.slice(1)],
    },
    'cfn-lint': {
        era: 'an IaC misconfiguration scanner, run on its own',
        blindSpots: [
            'Misconfigurations sit in their own report, disconnected from your code, dependency and container findings',
            'No single cross-scanner queue, deduplication or ownership routing',
            'Prioritisation stops at its own findings, not your whole exploitable surface',
            'No unified, versioned VEX and audit trail spanning every tool',
        ],
        vulnetixAdds: ['Ingests cfn-lint\'s IaC misconfigurations into one queue alongside every other scanner', ...VULNETIX_LAYER.slice(1)],
    },
    'cfn-nag': {
        era: 'an IaC misconfiguration scanner, run on its own',
        blindSpots: [
            'Misconfigurations sit in their own report, disconnected from your code, dependency and container findings',
            'No single cross-scanner queue, deduplication or ownership routing',
            'Prioritisation stops at its own findings, not your whole exploitable surface',
            'No unified, versioned VEX and audit trail spanning every tool',
        ],
        vulnetixAdds: ['Ingests cfn-nag\'s IaC misconfigurations into one queue alongside every other scanner', ...VULNETIX_LAYER.slice(1)],
    },
    'terraform-compliance': {
        era: 'an IaC misconfiguration scanner, run on its own',
        blindSpots: [
            'Misconfigurations sit in their own report, disconnected from your code, dependency and container findings',
            'No single cross-scanner queue, deduplication or ownership routing',
            'Prioritisation stops at its own findings, not your whole exploitable surface',
            'No unified, versioned VEX and audit trail spanning every tool',
        ],
        vulnetixAdds: ['Ingests terraform-compliance\'s IaC misconfigurations into one queue alongside every other scanner', ...VULNETIX_LAYER.slice(1)],
    },
    'pulumi-policy': {
        era: 'an IaC misconfiguration scanner, run on its own',
        blindSpots: [
            'Misconfigurations sit in their own report, disconnected from your code, dependency and container findings',
            'No single cross-scanner queue, deduplication or ownership routing',
            'Prioritisation stops at its own findings, not your whole exploitable surface',
            'No unified, versioned VEX and audit trail spanning every tool',
        ],
        vulnetixAdds: ['Ingests Pulumi Policy\'s IaC misconfigurations into one queue alongside every other scanner', ...VULNETIX_LAYER.slice(1)],
    },
    'pike': {
        era: 'an IaC misconfiguration scanner, run on its own',
        blindSpots: [
            'Misconfigurations sit in their own report, disconnected from your code, dependency and container findings',
            'No single cross-scanner queue, deduplication or ownership routing',
            'Prioritisation stops at its own findings, not your whole exploitable surface',
            'No unified, versioned VEX and audit trail spanning every tool',
        ],
        vulnetixAdds: ['Ingests Pike\'s IaC misconfigurations into one queue alongside every other scanner', ...VULNETIX_LAYER.slice(1)],
    },
    'regula': {
        era: 'an IaC misconfiguration scanner, run on its own',
        blindSpots: [
            'Misconfigurations sit in their own report, disconnected from your code, dependency and container findings',
            'No single cross-scanner queue, deduplication or ownership routing',
            'Prioritisation stops at its own findings, not your whole exploitable surface',
            'No unified, versioned VEX and audit trail spanning every tool',
        ],
        vulnetixAdds: ['Ingests Regula\'s IaC misconfigurations into one queue alongside every other scanner', ...VULNETIX_LAYER.slice(1)],
    },
    'gitleaks': {
        era: 'a secret scanner, run on its own',
        blindSpots: [
            'Secret findings sit in their own report, disconnected from your SAST, SCA, DAST and container results',
            'No single cross-scanner queue, deduplication or ownership routing',
            'Prioritisation stops at its own findings, not your whole exploitable surface',
            'No unified, versioned VEX and audit trail spanning every tool',
        ],
        vulnetixAdds: ['Ingests Gitleaks\'s exposed-secret findings into one queue alongside every other scanner', ...VULNETIX_LAYER.slice(1)],
    },
    'trufflehog': {
        era: 'a secret scanner, run on its own',
        blindSpots: [
            'Secret findings sit in their own report, disconnected from your SAST, SCA, DAST and container results',
            'No single cross-scanner queue, deduplication or ownership routing',
            'Prioritisation stops at its own findings, not your whole exploitable surface',
            'No unified, versioned VEX and audit trail spanning every tool',
        ],
        vulnetixAdds: ['Ingests TruffleHog\'s exposed-secret findings into one queue alongside every other scanner', ...VULNETIX_LAYER.slice(1)],
    },
    'gitguardian': {
        era: 'a secret platform, run on its own',
        blindSpots: [
            'Secret findings sit in their own report, disconnected from your SAST, SCA, DAST and container results',
            'No single cross-scanner queue, deduplication or ownership routing',
            'Prioritisation stops at its own findings, not your whole exploitable surface',
            'No unified, versioned VEX and audit trail spanning every tool',
        ],
        vulnetixAdds: ['Ingests GitGuardian\'s exposed-secret findings into one queue alongside every other scanner', ...VULNETIX_LAYER.slice(1)],
    },
    'detect-secrets': {
        era: 'a secret scanner, run on its own',
        blindSpots: [
            'Secret findings sit in their own report, disconnected from your SAST, SCA, DAST and container results',
            'No single cross-scanner queue, deduplication or ownership routing',
            'Prioritisation stops at its own findings, not your whole exploitable surface',
            'No unified, versioned VEX and audit trail spanning every tool',
        ],
        vulnetixAdds: ['Ingests detect-secrets\'s exposed-secret findings into one queue alongside every other scanner', ...VULNETIX_LAYER.slice(1)],
    },
    'github-secret-scanning': {
        era: 'a secret platform, run on its own',
        blindSpots: [
            'Secret findings sit in their own report, disconnected from your SAST, SCA, DAST and container results',
            'No single cross-scanner queue, deduplication or ownership routing',
            'Prioritisation stops at its own findings, not your whole exploitable surface',
            'No unified, versioned VEX and audit trail spanning every tool',
        ],
        vulnetixAdds: ['Ingests GitHub Secret Scanning\'s exposed-secret findings into one queue alongside every other scanner', ...VULNETIX_LAYER.slice(1)],
    },
    'semgrep-secrets': {
        era: 'a secret scanner, run on its own',
        blindSpots: [
            'Secret findings sit in their own report, disconnected from your SAST, SCA, DAST and container results',
            'No single cross-scanner queue, deduplication or ownership routing',
            'Prioritisation stops at its own findings, not your whole exploitable surface',
            'No unified, versioned VEX and audit trail spanning every tool',
        ],
        vulnetixAdds: ['Ingests Semgrep Secrets\'s exposed-secret findings into one queue alongside every other scanner', ...VULNETIX_LAYER.slice(1)],
    },
    'talisman': {
        era: 'a secret scanner, run on its own',
        blindSpots: [
            'Secret findings sit in their own report, disconnected from your SAST, SCA, DAST and container results',
            'No single cross-scanner queue, deduplication or ownership routing',
            'Prioritisation stops at its own findings, not your whole exploitable surface',
            'No unified, versioned VEX and audit trail spanning every tool',
        ],
        vulnetixAdds: ['Ingests Talisman\'s exposed-secret findings into one queue alongside every other scanner', ...VULNETIX_LAYER.slice(1)],
    },
    'whispers': {
        era: 'a secret scanner, run on its own',
        blindSpots: [
            'Secret findings sit in their own report, disconnected from your SAST, SCA, DAST and container results',
            'No single cross-scanner queue, deduplication or ownership routing',
            'Prioritisation stops at its own findings, not your whole exploitable surface',
            'No unified, versioned VEX and audit trail spanning every tool',
        ],
        vulnetixAdds: ['Ingests Whispers\'s exposed-secret findings into one queue alongside every other scanner', ...VULNETIX_LAYER.slice(1)],
    },
    'credscan': {
        era: 'a secret platform, run on its own',
        blindSpots: [
            'Secret findings sit in their own report, disconnected from your SAST, SCA, DAST and container results',
            'No single cross-scanner queue, deduplication or ownership routing',
            'Prioritisation stops at its own findings, not your whole exploitable surface',
            'No unified, versioned VEX and audit trail spanning every tool',
        ],
        vulnetixAdds: ['Ingests CredScan\'s exposed-secret findings into one queue alongside every other scanner', ...VULNETIX_LAYER.slice(1)],
    },
    'betterleaks': {
        era: 'a secret scanner, run on its own',
        blindSpots: [
            'Secret findings sit in their own report, disconnected from your SAST, SCA, DAST and container results',
            'No single cross-scanner queue, deduplication or ownership routing',
            'Prioritisation stops at its own findings, not your whole exploitable surface',
            'No unified, versioned VEX and audit trail spanning every tool',
        ],
        vulnetixAdds: ['Ingests Betterleaks\'s exposed-secret findings into one queue alongside every other scanner', ...VULNETIX_LAYER.slice(1)],
    },
    'nessus': {
        era: 'a network vulnerability platform, run on its own',
        blindSpots: [
            'Network findings sit in their own console, disconnected from your code, dependency and container results',
            'No single cross-scanner queue, deduplication or ownership routing',
            'Prioritisation stops at its own findings, not your whole exploitable surface',
            'No unified, versioned VEX and audit trail spanning every tool',
        ],
        vulnetixAdds: ['Ingests Nessus (Tenable)\'s network findings into one queue alongside every other scanner', ...VULNETIX_LAYER.slice(1)],
    },
    'openvas': {
        era: 'a container & image scanner, run on its own',
        blindSpots: [
            'Image findings sit in their own report, disconnected from your SAST, SCA, DAST and IaC results',
            'No single cross-scanner queue, deduplication or ownership routing',
            'Prioritisation stops at its own findings, not your whole exploitable surface',
            'No unified, versioned VEX and audit trail spanning every tool',
        ],
        vulnetixAdds: ['Ingests OpenVAS / Greenbone\'s container findings into one queue alongside every other scanner', ...VULNETIX_LAYER.slice(1)],
    },
    'qualys-vmdr': {
        era: 'a cloud posture platform, run on its own',
        blindSpots: [
            'Cloud findings sit in their own console, disconnected from your code, dependency and container results',
            'No single cross-scanner queue, deduplication or ownership routing',
            'Prioritisation stops at its own findings, not your whole exploitable surface',
            'No unified, versioned VEX and audit trail spanning every tool',
        ],
        vulnetixAdds: ['Ingests Qualys VMDR\'s cloud posture findings into one queue alongside every other scanner', ...VULNETIX_LAYER.slice(1)],
    },
    'rapid7-insightvm': {
        era: 'a cloud posture platform, run on its own',
        blindSpots: [
            'Cloud findings sit in their own console, disconnected from your code, dependency and container results',
            'No single cross-scanner queue, deduplication or ownership routing',
            'Prioritisation stops at its own findings, not your whole exploitable surface',
            'No unified, versioned VEX and audit trail spanning every tool',
        ],
        vulnetixAdds: ['Ingests Rapid7 InsightVM\'s cloud posture findings into one queue alongside every other scanner', ...VULNETIX_LAYER.slice(1)],
    },
    'nmap': {
        era: 'a network vulnerability scanner, run on its own',
        blindSpots: [
            'Network findings sit in their own console, disconnected from your code, dependency and container results',
            'No single cross-scanner queue, deduplication or ownership routing',
            'Prioritisation stops at its own findings, not your whole exploitable surface',
            'No unified, versioned VEX and audit trail spanning every tool',
        ],
        vulnetixAdds: ['Ingests Nmap\'s network findings into one queue alongside every other scanner', ...VULNETIX_LAYER.slice(1)],
    },
    'nexpose': {
        era: 'a network vulnerability platform, run on its own',
        blindSpots: [
            'Network findings sit in their own console, disconnected from your code, dependency and container results',
            'No single cross-scanner queue, deduplication or ownership routing',
            'Prioritisation stops at its own findings, not your whole exploitable surface',
            'No unified, versioned VEX and audit trail spanning every tool',
        ],
        vulnetixAdds: ['Ingests Nexpose\'s network findings into one queue alongside every other scanner', ...VULNETIX_LAYER.slice(1)],
    },
    'crowdstrike-spotlight': {
        era: 'a network vulnerability platform, run on its own',
        blindSpots: [
            'Network findings sit in their own console, disconnected from your code, dependency and container results',
            'No single cross-scanner queue, deduplication or ownership routing',
            'Prioritisation stops at its own findings, not your whole exploitable surface',
            'No unified, versioned VEX and audit trail spanning every tool',
        ],
        vulnetixAdds: ['Ingests CrowdStrike Spotlight\'s network findings into one queue alongside every other scanner', ...VULNETIX_LAYER.slice(1)],
    },
    'pentest-tools': {
        era: 'a pentest / bug-bounty platform, run on its own',
        blindSpots: [
            'Findings live in the engagement report, disconnected from the scanners running in your pipeline',
            'No single cross-scanner queue, deduplication or ownership routing',
            'Prioritisation stops at its own findings, not your whole exploitable surface',
            'No unified, versioned VEX and audit trail spanning every tool',
        ],
        vulnetixAdds: ['Ingests Pentest-Tools.com\'s pentest findings into one queue alongside every other scanner', ...VULNETIX_LAYER.slice(1)],
    },
    'intruder-io': {
        era: 'an SBOM / supply-chain tool, run on its own',
        blindSpots: [
            'The SBOM is a static artefact: nothing continuously correlates its components with your other scanners',
            'No single cross-scanner queue, deduplication or ownership routing',
            'Prioritisation stops at its own findings, not your whole exploitable surface',
            'No unified, versioned VEX and audit trail spanning every tool',
        ],
        vulnetixAdds: ['Ingests Intruder\'s SBOM components into one queue alongside every other scanner', ...VULNETIX_LAYER.slice(1)],
    },
    'shodan': {
        era: 'a network vulnerability platform, run on its own',
        blindSpots: [
            'Network findings sit in their own console, disconnected from your code, dependency and container results',
            'No single cross-scanner queue, deduplication or ownership routing',
            'Prioritisation stops at its own findings, not your whole exploitable surface',
            'No unified, versioned VEX and audit trail spanning every tool',
        ],
        vulnetixAdds: ['Ingests Shodan\'s network findings into one queue alongside every other scanner', ...VULNETIX_LAYER.slice(1)],
    },
    'llvm-clang': {
        era: 'a source-code scanner, run on its own',
        blindSpots: [
            'Code findings sit in their own report, disconnected from your SCA, DAST, secrets and container results',
            'No single cross-scanner queue, deduplication or ownership routing',
            'Prioritisation stops at its own findings, not your whole exploitable surface',
            'No unified, versioned VEX and audit trail spanning every tool',
        ],
        vulnetixAdds: ['Ingests LLVM / Clang Static Analyzer\'s code findings into one queue alongside every other scanner', ...VULNETIX_LAYER.slice(1)],
    },
    'gcc-sarif': {
        era: 'a source-code scanner, run on its own',
        blindSpots: [
            'Code findings sit in their own report, disconnected from your SCA, DAST, secrets and container results',
            'No single cross-scanner queue, deduplication or ownership routing',
            'Prioritisation stops at its own findings, not your whole exploitable surface',
            'No unified, versioned VEX and audit trail spanning every tool',
        ],
        vulnetixAdds: ['Ingests GCC\'s code findings into one queue alongside every other scanner', ...VULNETIX_LAYER.slice(1)],
    },
    'cmake-sarif': {
        era: 'a source-code scanner, run on its own',
        blindSpots: [
            'Code findings sit in their own report, disconnected from your SCA, DAST, secrets and container results',
            'No single cross-scanner queue, deduplication or ownership routing',
            'Prioritisation stops at its own findings, not your whole exploitable surface',
            'No unified, versioned VEX and audit trail spanning every tool',
        ],
        vulnetixAdds: ['Ingests CMake SARIF\'s code findings into one queue alongside every other scanner', ...VULNETIX_LAYER.slice(1)],
    },
    'golangci-lint': {
        era: 'a source-code scanner, run on its own',
        blindSpots: [
            'Code findings sit in their own report, disconnected from your SCA, DAST, secrets and container results',
            'No single cross-scanner queue, deduplication or ownership routing',
            'Prioritisation stops at its own findings, not your whole exploitable surface',
            'No unified, versioned VEX and audit trail spanning every tool',
        ],
        vulnetixAdds: ['Ingests golangci-lint\'s code findings into one queue alongside every other scanner', ...VULNETIX_LAYER.slice(1)],
    },
    'pylint': {
        era: 'a source-code scanner, run on its own',
        blindSpots: [
            'Code findings sit in their own report, disconnected from your SCA, DAST, secrets and container results',
            'No single cross-scanner queue, deduplication or ownership routing',
            'Prioritisation stops at its own findings, not your whole exploitable surface',
            'No unified, versioned VEX and audit trail spanning every tool',
        ],
        vulnetixAdds: ['Ingests Pylint\'s code findings into one queue alongside every other scanner', ...VULNETIX_LAYER.slice(1)],
    },
    'rubocop': {
        era: 'a source-code scanner, run on its own',
        blindSpots: [
            'Code findings sit in their own report, disconnected from your SCA, DAST, secrets and container results',
            'No single cross-scanner queue, deduplication or ownership routing',
            'Prioritisation stops at its own findings, not your whole exploitable surface',
            'No unified, versioned VEX and audit trail spanning every tool',
        ],
        vulnetixAdds: ['Ingests RuboCop\'s code findings into one queue alongside every other scanner', ...VULNETIX_LAYER.slice(1)],
    },
    'biome': {
        era: 'a source-code scanner, run on its own',
        blindSpots: [
            'Code findings sit in their own report, disconnected from your SCA, DAST, secrets and container results',
            'No single cross-scanner queue, deduplication or ownership routing',
            'Prioritisation stops at its own findings, not your whole exploitable surface',
            'No unified, versioned VEX and audit trail spanning every tool',
        ],
        vulnetixAdds: ['Ingests Biome\'s code findings into one queue alongside every other scanner', ...VULNETIX_LAYER.slice(1)],
    },
    'stylelint': {
        era: 'a source-code scanner, run on its own',
        blindSpots: [
            'Code findings sit in their own report, disconnected from your SCA, DAST, secrets and container results',
            'No single cross-scanner queue, deduplication or ownership routing',
            'Prioritisation stops at its own findings, not your whole exploitable surface',
            'No unified, versioned VEX and audit trail spanning every tool',
        ],
        vulnetixAdds: ['Ingests Stylelint\'s code findings into one queue alongside every other scanner', ...VULNETIX_LAYER.slice(1)],
    },
    'swiftlint': {
        era: 'a source-code scanner, run on its own',
        blindSpots: [
            'Code findings sit in their own report, disconnected from your SCA, DAST, secrets and container results',
            'No single cross-scanner queue, deduplication or ownership routing',
            'Prioritisation stops at its own findings, not your whole exploitable surface',
            'No unified, versioned VEX and audit trail spanning every tool',
        ],
        vulnetixAdds: ['Ingests SwiftLint\'s code findings into one queue alongside every other scanner', ...VULNETIX_LAYER.slice(1)],
    },
    'ktlint': {
        era: 'a source-code scanner, run on its own',
        blindSpots: [
            'Code findings sit in their own report, disconnected from your SCA, DAST, secrets and container results',
            'No single cross-scanner queue, deduplication or ownership routing',
            'Prioritisation stops at its own findings, not your whole exploitable surface',
            'No unified, versioned VEX and audit trail spanning every tool',
        ],
        vulnetixAdds: ['Ingests ktlint\'s code findings into one queue alongside every other scanner', ...VULNETIX_LAYER.slice(1)],
    },
    'android-lint': {
        era: 'a source-code scanner, run on its own',
        blindSpots: [
            'Code findings sit in their own report, disconnected from your SCA, DAST, secrets and container results',
            'No single cross-scanner queue, deduplication or ownership routing',
            'Prioritisation stops at its own findings, not your whole exploitable surface',
            'No unified, versioned VEX and audit trail spanning every tool',
        ],
        vulnetixAdds: ['Ingests Android Lint\'s code findings into one queue alongside every other scanner', ...VULNETIX_LAYER.slice(1)],
    },
    'code-climate': {
        era: 'a source-code platform, run on its own',
        blindSpots: [
            'Code findings sit in their own report, disconnected from your SCA, DAST, secrets and container results',
            'No single cross-scanner queue, deduplication or ownership routing',
            'Prioritisation stops at its own findings, not your whole exploitable surface',
            'No unified, versioned VEX and audit trail spanning every tool',
        ],
        vulnetixAdds: ['Ingests Code Climate\'s code findings into one queue alongside every other scanner', ...VULNETIX_LAYER.slice(1)],
    },
    'lintr': {
        era: 'a source-code scanner, run on its own',
        blindSpots: [
            'Code findings sit in their own report, disconnected from your SCA, DAST, secrets and container results',
            'No single cross-scanner queue, deduplication or ownership routing',
            'Prioritisation stops at its own findings, not your whole exploitable surface',
            'No unified, versioned VEX and audit trail spanning every tool',
        ],
        vulnetixAdds: ['Ingests lintr\'s code findings into one queue alongside every other scanner', ...VULNETIX_LAYER.slice(1)],
    },
    'ms-sbom-tool': {
        era: 'an SBOM / supply-chain tool, run on its own',
        blindSpots: [
            'The SBOM is a static artefact: nothing continuously correlates its components with your other scanners',
            'No single cross-scanner queue, deduplication or ownership routing',
            'Prioritisation stops at its own findings, not your whole exploitable surface',
            'No unified, versioned VEX and audit trail spanning every tool',
        ],
        vulnetixAdds: ['Ingests Microsoft SBOM Tool\'s SBOM components into one queue alongside every other scanner', ...VULNETIX_LAYER.slice(1)],
    },
    'spdx-sbom-generator': {
        era: 'an SBOM / supply-chain tool, run on its own',
        blindSpots: [
            'The SBOM is a static artefact: nothing continuously correlates its components with your other scanners',
            'No single cross-scanner queue, deduplication or ownership routing',
            'Prioritisation stops at its own findings, not your whole exploitable surface',
            'No unified, versioned VEX and audit trail spanning every tool',
        ],
        vulnetixAdds: ['Ingests SPDX SBOM Generator\'s SBOM components into one queue alongside every other scanner', ...VULNETIX_LAYER.slice(1)],
    },
    'distro2sbom': {
        era: 'an SBOM / supply-chain tool, run on its own',
        blindSpots: [
            'The SBOM is a static artefact: nothing continuously correlates its components with your other scanners',
            'No single cross-scanner queue, deduplication or ownership routing',
            'Prioritisation stops at its own findings, not your whole exploitable surface',
            'No unified, versioned VEX and audit trail spanning every tool',
        ],
        vulnetixAdds: ['Ingests DISTRO2SBOM\'s SBOM components into one queue alongside every other scanner', ...VULNETIX_LAYER.slice(1)],
    },
    'cosign': {
        era: 'an SBOM / supply-chain tool, run on its own',
        blindSpots: [
            'The SBOM is a static artefact: nothing continuously correlates its components with your other scanners',
            'No single cross-scanner queue, deduplication or ownership routing',
            'Prioritisation stops at its own findings, not your whole exploitable surface',
            'No unified, versioned VEX and audit trail spanning every tool',
        ],
        vulnetixAdds: ['Ingests Cosign\'s SBOM components into one queue alongside every other scanner', ...VULNETIX_LAYER.slice(1)],
    },
    'cyclonedx-cli': {
        era: 'an SBOM / supply-chain tool, run on its own',
        blindSpots: [
            'The SBOM is a static artefact: nothing continuously correlates its components with your other scanners',
            'No single cross-scanner queue, deduplication or ownership routing',
            'Prioritisation stops at its own findings, not your whole exploitable surface',
            'No unified, versioned VEX and audit trail spanning every tool',
        ],
        vulnetixAdds: ['Ingests CycloneDX CLI\'s SBOM components into one queue alongside every other scanner', ...VULNETIX_LAYER.slice(1)],
    },
    'cyclonedx-maven': {
        era: 'an SBOM / supply-chain tool, run on its own',
        blindSpots: [
            'The SBOM is a static artefact: nothing continuously correlates its components with your other scanners',
            'No single cross-scanner queue, deduplication or ownership routing',
            'Prioritisation stops at its own findings, not your whole exploitable surface',
            'No unified, versioned VEX and audit trail spanning every tool',
        ],
        vulnetixAdds: ['Ingests CycloneDX Maven Plugin\'s SBOM components into one queue alongside every other scanner', ...VULNETIX_LAYER.slice(1)],
    },
    'cyclonedx-gradle': {
        era: 'an SBOM / supply-chain tool, run on its own',
        blindSpots: [
            'The SBOM is a static artefact: nothing continuously correlates its components with your other scanners',
            'No single cross-scanner queue, deduplication or ownership routing',
            'Prioritisation stops at its own findings, not your whole exploitable surface',
            'No unified, versioned VEX and audit trail spanning every tool',
        ],
        vulnetixAdds: ['Ingests CycloneDX Gradle Plugin\'s SBOM components into one queue alongside every other scanner', ...VULNETIX_LAYER.slice(1)],
    },
    'cyclonedx-node': {
        era: 'an SBOM / supply-chain tool, run on its own',
        blindSpots: [
            'The SBOM is a static artefact: nothing continuously correlates its components with your other scanners',
            'No single cross-scanner queue, deduplication or ownership routing',
            'Prioritisation stops at its own findings, not your whole exploitable surface',
            'No unified, versioned VEX and audit trail spanning every tool',
        ],
        vulnetixAdds: ['Ingests CycloneDX Node Module\'s SBOM components into one queue alongside every other scanner', ...VULNETIX_LAYER.slice(1)],
    },
    'cyclonedx-python': {
        era: 'an SBOM / supply-chain tool, run on its own',
        blindSpots: [
            'The SBOM is a static artefact: nothing continuously correlates its components with your other scanners',
            'No single cross-scanner queue, deduplication or ownership routing',
            'Prioritisation stops at its own findings, not your whole exploitable surface',
            'No unified, versioned VEX and audit trail spanning every tool',
        ],
        vulnetixAdds: ['Ingests CycloneDX Python\'s SBOM components into one queue alongside every other scanner', ...VULNETIX_LAYER.slice(1)],
    },
    'cyclonedx-php': {
        era: 'an SBOM / supply-chain tool, run on its own',
        blindSpots: [
            'The SBOM is a static artefact: nothing continuously correlates its components with your other scanners',
            'No single cross-scanner queue, deduplication or ownership routing',
            'Prioritisation stops at its own findings, not your whole exploitable surface',
            'No unified, versioned VEX and audit trail spanning every tool',
        ],
        vulnetixAdds: ['Ingests CycloneDX PHP Composer\'s SBOM components into one queue alongside every other scanner', ...VULNETIX_LAYER.slice(1)],
    },
    'cyclonedx-rust': {
        era: 'an SBOM / supply-chain tool, run on its own',
        blindSpots: [
            'The SBOM is a static artefact: nothing continuously correlates its components with your other scanners',
            'No single cross-scanner queue, deduplication or ownership routing',
            'Prioritisation stops at its own findings, not your whole exploitable surface',
            'No unified, versioned VEX and audit trail spanning every tool',
        ],
        vulnetixAdds: ['Ingests CycloneDX Rust Cargo\'s SBOM components into one queue alongside every other scanner', ...VULNETIX_LAYER.slice(1)],
    },
    'cyclonedx-dotnet': {
        era: 'an SBOM / supply-chain tool, run on its own',
        blindSpots: [
            'The SBOM is a static artefact: nothing continuously correlates its components with your other scanners',
            'No single cross-scanner queue, deduplication or ownership routing',
            'Prioritisation stops at its own findings, not your whole exploitable surface',
            'No unified, versioned VEX and audit trail spanning every tool',
        ],
        vulnetixAdds: ['Ingests CycloneDX .NET\'s SBOM components into one queue alongside every other scanner', ...VULNETIX_LAYER.slice(1)],
    },
    'cyclonedx-go': {
        era: 'an SBOM / supply-chain tool, run on its own',
        blindSpots: [
            'The SBOM is a static artefact: nothing continuously correlates its components with your other scanners',
            'No single cross-scanner queue, deduplication or ownership routing',
            'Prioritisation stops at its own findings, not your whole exploitable surface',
            'No unified, versioned VEX and audit trail spanning every tool',
        ],
        vulnetixAdds: ['Ingests CycloneDX Go Module\'s SBOM components into one queue alongside every other scanner', ...VULNETIX_LAYER.slice(1)],
    },
    'cyclonedx-ruby': {
        era: 'an SBOM / supply-chain tool, run on its own',
        blindSpots: [
            'The SBOM is a static artefact: nothing continuously correlates its components with your other scanners',
            'No single cross-scanner queue, deduplication or ownership routing',
            'Prioritisation stops at its own findings, not your whole exploitable surface',
            'No unified, versioned VEX and audit trail spanning every tool',
        ],
        vulnetixAdds: ['Ingests CycloneDX Ruby Gem\'s SBOM components into one queue alongside every other scanner', ...VULNETIX_LAYER.slice(1)],
    },
    'docker-scout-sbom': {
        era: 'an SBOM / supply-chain tool, run on its own',
        blindSpots: [
            'The SBOM is a static artefact: nothing continuously correlates its components with your other scanners',
            'No single cross-scanner queue, deduplication or ownership routing',
            'Prioritisation stops at its own findings, not your whole exploitable surface',
            'No unified, versioned VEX and audit trail spanning every tool',
        ],
        vulnetixAdds: ['Ingests Docker Scout SBOM\'s SBOM components into one queue alongside every other scanner', ...VULNETIX_LAYER.slice(1)],
    },
    'github-sbom': {
        era: 'a dependency (SCA) platform, run on its own',
        blindSpots: [
            'Dependency findings sit in their own report, disconnected from your SAST, DAST, secrets and container results',
            'No single cross-scanner queue, deduplication or ownership routing',
            'Prioritisation stops at its own findings, not your whole exploitable surface',
            'No unified, versioned VEX and audit trail spanning every tool',
        ],
        vulnetixAdds: ['Ingests GitHub SBOM Export\'s dependency findings into one queue alongside every other scanner', ...VULNETIX_LAYER.slice(1)],
    },
    'opa': {
        era: 'an IaC misconfiguration scanner, run on its own',
        blindSpots: [
            'Misconfigurations sit in their own report, disconnected from your code, dependency and container findings',
            'No single cross-scanner queue, deduplication or ownership routing',
            'Prioritisation stops at its own findings, not your whole exploitable surface',
            'No unified, versioned VEX and audit trail spanning every tool',
        ],
        vulnetixAdds: ['Ingests OPA\'s IaC misconfigurations into one queue alongside every other scanner', ...VULNETIX_LAYER.slice(1)],
    },
    'gatekeeper': {
        era: 'an IaC misconfiguration platform, run on its own',
        blindSpots: [
            'Misconfigurations sit in their own report, disconnected from your code, dependency and container findings',
            'No single cross-scanner queue, deduplication or ownership routing',
            'Prioritisation stops at its own findings, not your whole exploitable surface',
            'No unified, versioned VEX and audit trail spanning every tool',
        ],
        vulnetixAdds: ['Ingests Gatekeeper\'s IaC misconfigurations into one queue alongside every other scanner', ...VULNETIX_LAYER.slice(1)],
    },
    'kyverno': {
        era: 'an IaC misconfiguration scanner, run on its own',
        blindSpots: [
            'Misconfigurations sit in their own report, disconnected from your code, dependency and container findings',
            'No single cross-scanner queue, deduplication or ownership routing',
            'Prioritisation stops at its own findings, not your whole exploitable surface',
            'No unified, versioned VEX and audit trail spanning every tool',
        ],
        vulnetixAdds: ['Ingests Kyverno\'s IaC misconfigurations into one queue alongside every other scanner', ...VULNETIX_LAYER.slice(1)],
    },
    'conftest': {
        era: 'an IaC misconfiguration scanner, run on its own',
        blindSpots: [
            'Misconfigurations sit in their own report, disconnected from your code, dependency and container findings',
            'No single cross-scanner queue, deduplication or ownership routing',
            'Prioritisation stops at its own findings, not your whole exploitable surface',
            'No unified, versioned VEX and audit trail spanning every tool',
        ],
        vulnetixAdds: ['Ingests Conftest\'s IaC misconfigurations into one queue alongside every other scanner', ...VULNETIX_LAYER.slice(1)],
    },
    'datree': {
        era: 'an IaC misconfiguration platform, run on its own',
        blindSpots: [
            'Misconfigurations sit in their own report, disconnected from your code, dependency and container findings',
            'No single cross-scanner queue, deduplication or ownership routing',
            'Prioritisation stops at its own findings, not your whole exploitable surface',
            'No unified, versioned VEX and audit trail spanning every tool',
        ],
        vulnetixAdds: ['Ingests Datree\'s IaC misconfigurations into one queue alongside every other scanner', ...VULNETIX_LAYER.slice(1)],
    },
    'polaris': {
        era: 'an IaC misconfiguration scanner, run on its own',
        blindSpots: [
            'Misconfigurations sit in their own report, disconnected from your code, dependency and container findings',
            'No single cross-scanner queue, deduplication or ownership routing',
            'Prioritisation stops at its own findings, not your whole exploitable surface',
            'No unified, versioned VEX and audit trail spanning every tool',
        ],
        vulnetixAdds: ['Ingests Polaris\'s IaC misconfigurations into one queue alongside every other scanner', ...VULNETIX_LAYER.slice(1)],
    },
    'mitre-saf': {
        era: 'a source-code scanner, run on its own',
        blindSpots: [
            'Code findings sit in their own report, disconnected from your SCA, DAST, secrets and container results',
            'No single cross-scanner queue, deduplication or ownership routing',
            'Prioritisation stops at its own findings, not your whole exploitable surface',
            'No unified, versioned VEX and audit trail spanning every tool',
        ],
        vulnetixAdds: ['Ingests MITRE SAF\'s code findings into one queue alongside every other scanner', ...VULNETIX_LAYER.slice(1)],
    },
    'sw360': {
        era: 'an SBOM / supply-chain tool, run on its own',
        blindSpots: [
            'The SBOM is a static artefact: nothing continuously correlates its components with your other scanners',
            'No single cross-scanner queue, deduplication or ownership routing',
            'Prioritisation stops at its own findings, not your whole exploitable surface',
            'No unified, versioned VEX and audit trail spanning every tool',
        ],
        vulnetixAdds: ['Ingests SW360\'s SBOM components into one queue alongside every other scanner', ...VULNETIX_LAYER.slice(1)],
    },
    'clearlydefined': {
        era: 'an SBOM / supply-chain tool, run on its own',
        blindSpots: [
            'The SBOM is a static artefact: nothing continuously correlates its components with your other scanners',
            'No single cross-scanner queue, deduplication or ownership routing',
            'Prioritisation stops at its own findings, not your whole exploitable surface',
            'No unified, versioned VEX and audit trail spanning every tool',
        ],
        vulnetixAdds: ['Ingests ClearlyDefined\'s SBOM components into one queue alongside every other scanner', ...VULNETIX_LAYER.slice(1)],
    },
    'licensefinder': {
        era: 'a dependency (SCA) scanner, run on its own',
        blindSpots: [
            'Dependency findings sit in their own report, disconnected from your SAST, DAST, secrets and container results',
            'No single cross-scanner queue, deduplication or ownership routing',
            'Prioritisation stops at its own findings, not your whole exploitable surface',
            'No unified, versioned VEX and audit trail spanning every tool',
        ],
        vulnetixAdds: ['Ingests LicenseFinder\'s dependency findings into one queue alongside every other scanner', ...VULNETIX_LAYER.slice(1)],
    },
    'aflplusplus': {
        era: 'a fuzzing engine, run in isolation',
        blindSpots: [
            'Crashes and findings live in the fuzzing harness, disconnected from your SAST, SCA and DAST results',
            'No single cross-scanner queue, deduplication or ownership routing',
            'Prioritisation stops at its own findings, not your whole exploitable surface',
            'No unified, versioned VEX and audit trail spanning every tool',
        ],
        vulnetixAdds: ['Ingests AFL++\'s fuzzing crashes into one queue alongside every other scanner', ...VULNETIX_LAYER.slice(1)],
    },
    'libfuzzer': {
        era: 'a fuzzing engine, run in isolation',
        blindSpots: [
            'Crashes and findings live in the fuzzing harness, disconnected from your SAST, SCA and DAST results',
            'No single cross-scanner queue, deduplication or ownership routing',
            'Prioritisation stops at its own findings, not your whole exploitable surface',
            'No unified, versioned VEX and audit trail spanning every tool',
        ],
        vulnetixAdds: ['Ingests libFuzzer\'s fuzzing crashes into one queue alongside every other scanner', ...VULNETIX_LAYER.slice(1)],
    },
    'oss-fuzz': {
        era: 'a fuzzing engine, run in isolation',
        blindSpots: [
            'Crashes and findings live in the fuzzing harness, disconnected from your SAST, SCA and DAST results',
            'No single cross-scanner queue, deduplication or ownership routing',
            'Prioritisation stops at its own findings, not your whole exploitable surface',
            'No unified, versioned VEX and audit trail spanning every tool',
        ],
        vulnetixAdds: ['Ingests OSS-Fuzz\'s fuzzing crashes into one queue alongside every other scanner', ...VULNETIX_LAYER.slice(1)],
    },
    'honggfuzz': {
        era: 'a fuzzing engine, run in isolation',
        blindSpots: [
            'Crashes and findings live in the fuzzing harness, disconnected from your SAST, SCA and DAST results',
            'No single cross-scanner queue, deduplication or ownership routing',
            'Prioritisation stops at its own findings, not your whole exploitable surface',
            'No unified, versioned VEX and audit trail spanning every tool',
        ],
        vulnetixAdds: ['Ingests Honggfuzz\'s fuzzing crashes into one queue alongside every other scanner', ...VULNETIX_LAYER.slice(1)],
    },
    'jazzer': {
        era: 'a fuzzing engine, run in isolation',
        blindSpots: [
            'Crashes and findings live in the fuzzing harness, disconnected from your SAST, SCA and DAST results',
            'No single cross-scanner queue, deduplication or ownership routing',
            'Prioritisation stops at its own findings, not your whole exploitable surface',
            'No unified, versioned VEX and audit trail spanning every tool',
        ],
        vulnetixAdds: ['Ingests Jazzer\'s fuzzing crashes into one queue alongside every other scanner', ...VULNETIX_LAYER.slice(1)],
    },
    'clusterfuzz': {
        era: 'a fuzzing engine, run in isolation',
        blindSpots: [
            'Crashes and findings live in the fuzzing harness, disconnected from your SAST, SCA and DAST results',
            'No single cross-scanner queue, deduplication or ownership routing',
            'Prioritisation stops at its own findings, not your whole exploitable surface',
            'No unified, versioned VEX and audit trail spanning every tool',
        ],
        vulnetixAdds: ['Ingests ClusterFuzz\'s fuzzing crashes into one queue alongside every other scanner', ...VULNETIX_LAYER.slice(1)],
    },
    'atheris': {
        era: 'a fuzzing engine, run in isolation',
        blindSpots: [
            'Crashes and findings live in the fuzzing harness, disconnected from your SAST, SCA and DAST results',
            'No single cross-scanner queue, deduplication or ownership routing',
            'Prioritisation stops at its own findings, not your whole exploitable surface',
            'No unified, versioned VEX and audit trail spanning every tool',
        ],
        vulnetixAdds: ['Ingests Atheris\'s fuzzing crashes into one queue alongside every other scanner', ...VULNETIX_LAYER.slice(1)],
    },
    'boofuzz': {
        era: 'a fuzzing engine, run in isolation',
        blindSpots: [
            'Crashes and findings live in the fuzzing harness, disconnected from your SAST, SCA and DAST results',
            'No single cross-scanner queue, deduplication or ownership routing',
            'Prioritisation stops at its own findings, not your whole exploitable surface',
            'No unified, versioned VEX and audit trail spanning every tool',
        ],
        vulnetixAdds: ['Ingests Boofuzz\'s fuzzing crashes into one queue alongside every other scanner', ...VULNETIX_LAYER.slice(1)],
    },
    'plextrac': {
        era: 'a pentest / bug-bounty platform, run on its own',
        blindSpots: [
            'Findings live in the engagement report, disconnected from the scanners running in your pipeline',
            'No single cross-scanner queue, deduplication or ownership routing',
            'Prioritisation stops at its own findings, not your whole exploitable surface',
            'No unified, versioned VEX and audit trail spanning every tool',
        ],
        vulnetixAdds: ['Ingests PlexTrac\'s pentest findings into one queue alongside every other scanner', ...VULNETIX_LAYER.slice(1)],
    },
    'dradis': {
        era: 'a pentest / bug-bounty platform, run on its own',
        blindSpots: [
            'Findings live in the engagement report, disconnected from the scanners running in your pipeline',
            'No single cross-scanner queue, deduplication or ownership routing',
            'Prioritisation stops at its own findings, not your whole exploitable surface',
            'No unified, versioned VEX and audit trail spanning every tool',
        ],
        vulnetixAdds: ['Ingests Dradis\'s pentest findings into one queue alongside every other scanner', ...VULNETIX_LAYER.slice(1)],
    },
    'faraday': {
        era: 'a container & image platform, run on its own',
        blindSpots: [
            'Image findings sit in their own report, disconnected from your SAST, SCA, DAST and IaC results',
            'No single cross-scanner queue, deduplication or ownership routing',
            'Prioritisation stops at its own findings, not your whole exploitable surface',
            'No unified, versioned VEX and audit trail spanning every tool',
        ],
        vulnetixAdds: ['Ingests Faraday\'s container findings into one queue alongside every other scanner', ...VULNETIX_LAYER.slice(1)],
    },
    'ghostwriter': {
        era: 'a pentest / bug-bounty platform, run on its own',
        blindSpots: [
            'Findings live in the engagement report, disconnected from the scanners running in your pipeline',
            'No single cross-scanner queue, deduplication or ownership routing',
            'Prioritisation stops at its own findings, not your whole exploitable surface',
            'No unified, versioned VEX and audit trail spanning every tool',
        ],
        vulnetixAdds: ['Ingests Ghostwriter\'s pentest findings into one queue alongside every other scanner', ...VULNETIX_LAYER.slice(1)],
    },
    'attackforge': {
        era: 'a pentest / bug-bounty platform, run on its own',
        blindSpots: [
            'Findings live in the engagement report, disconnected from the scanners running in your pipeline',
            'No single cross-scanner queue, deduplication or ownership routing',
            'Prioritisation stops at its own findings, not your whole exploitable surface',
            'No unified, versioned VEX and audit trail spanning every tool',
        ],
        vulnetixAdds: ['Ingests AttackForge\'s pentest findings into one queue alongside every other scanner', ...VULNETIX_LAYER.slice(1)],
    },
    'hackerone': {
        era: 'a pentest / bug-bounty platform, run on its own',
        blindSpots: [
            'Findings live in the engagement report, disconnected from the scanners running in your pipeline',
            'No single cross-scanner queue, deduplication or ownership routing',
            'Prioritisation stops at its own findings, not your whole exploitable surface',
            'No unified, versioned VEX and audit trail spanning every tool',
        ],
        vulnetixAdds: ['Ingests HackerOne\'s pentest findings into one queue alongside every other scanner', ...VULNETIX_LAYER.slice(1)],
    },
    'bugcrowd': {
        era: 'a pentest / bug-bounty platform, run on its own',
        blindSpots: [
            'Findings live in the engagement report, disconnected from the scanners running in your pipeline',
            'No single cross-scanner queue, deduplication or ownership routing',
            'Prioritisation stops at its own findings, not your whole exploitable surface',
            'No unified, versioned VEX and audit trail spanning every tool',
        ],
        vulnetixAdds: ['Ingests Bugcrowd\'s pentest findings into one queue alongside every other scanner', ...VULNETIX_LAYER.slice(1)],
    },
    'intigriti-pentest': {
        era: 'a pentest / bug-bounty platform, run on its own',
        blindSpots: [
            'Findings live in the engagement report, disconnected from the scanners running in your pipeline',
            'No single cross-scanner queue, deduplication or ownership routing',
            'Prioritisation stops at its own findings, not your whole exploitable surface',
            'No unified, versioned VEX and audit trail spanning every tool',
        ],
        vulnetixAdds: ['Ingests Intigriti\'s pentest findings into one queue alongside every other scanner', ...VULNETIX_LAYER.slice(1)],
    },
    'yeswehack': {
        era: 'a pentest / bug-bounty platform, run on its own',
        blindSpots: [
            'Findings live in the engagement report, disconnected from the scanners running in your pipeline',
            'No single cross-scanner queue, deduplication or ownership routing',
            'Prioritisation stops at its own findings, not your whole exploitable surface',
            'No unified, versioned VEX and audit trail spanning every tool',
        ],
        vulnetixAdds: ['Ingests YesWeHack\'s pentest findings into one queue alongside every other scanner', ...VULNETIX_LAYER.slice(1)],
    },
    'synack': {
        era: 'a pentest / bug-bounty platform, run on its own',
        blindSpots: [
            'Findings live in the engagement report, disconnected from the scanners running in your pipeline',
            'No single cross-scanner queue, deduplication or ownership routing',
            'Prioritisation stops at its own findings, not your whole exploitable surface',
            'No unified, versioned VEX and audit trail spanning every tool',
        ],
        vulnetixAdds: ['Ingests Synack\'s pentest findings into one queue alongside every other scanner', ...VULNETIX_LAYER.slice(1)],
    },
    'cobalt-pentest': {
        era: 'a pentest / bug-bounty platform, run on its own',
        blindSpots: [
            'Findings live in the engagement report, disconnected from the scanners running in your pipeline',
            'No single cross-scanner queue, deduplication or ownership routing',
            'Prioritisation stops at its own findings, not your whole exploitable surface',
            'No unified, versioned VEX and audit trail spanning every tool',
        ],
        vulnetixAdds: ['Ingests Cobalt\'s pentest findings into one queue alongside every other scanner', ...VULNETIX_LAYER.slice(1)],
    },
}

// Fallback for any tool without a tailored entry, derived from its own metadata so
// the section always renders. Claims stay about the multi-scanner orchestration gap,
// which holds for any single tool regardless of how good it is on its own.
export function getToolComparison(tool: SastToolMeta): ToolComparison {
    const tailored = TOOL_COMPARISONS[tool.slug] ?? AUTO_COMPARISONS[tool.slug]
    if (tailored) return tailored

    const era = tool.type === 'saas'
        ? 'a standalone platform built for a single-tool workflow'
        : 'a focused scanner, run on its own'

    return {
        era,
        blindSpots: [
            `${tool.name}’s results are one feed among many. Nothing correlates them with your other scanners`,
            'No single cross-scanner queue, deduplication or ownership routing',
            'Prioritisation stops at its own findings, not your whole exploitable surface',
            'No unified, versioned VEX and audit trail spanning every tool',
        ],
        vulnetixAdds: [
            `Folds ${tool.name}’s findings into one queue alongside every other scanner`,
            ...VULNETIX_LAYER.slice(1),
        ],
    }
}

// SEO terms merged into tool-page keyword sets so the pages rank for the searches
// people run when comparing a tool to an orchestration layer.
export const TOOL_COMPARISON_KEYWORDS = 'vulnerability orchestration, vulnerability management platform, scanner consolidation, deduplicate security findings, cross-scanner correlation, EPSS, CISA KEV, Coalition ESS, reachability analysis, VEX, Safe Harbour autofix, ASPM, application security posture management'
