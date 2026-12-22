// The /features/sca page (src/pages/features/sca.vue) and its crawler copy (the
// `sca` entry of SCANNER_FEATURE_PAGES in src/ssr/pages.ts) both render from
// these lists, so the six sources and the seven gates read the same to people
// and to crawlers.

export interface ScaSource {
    title: string
    desc: string
}

// Where a dependency can come from. A tool that only reads the first of these
// reports on the project somebody described, not the one that got built.
export const SCA_SOURCES: ScaSource[] = [
    {
        title: 'Manifests and lockfiles',
        desc: 'Read across every supported ecosystem. A lockfile gives exact versions rather than ranges, so the answer is what resolves.',
    },
    {
        title: 'The package tree on disk',
        desc: 'node_modules, site-packages, vendor, the Cargo registry, the local Maven repository and their equivalents are read directly. A package that is installed but not declared is reported as exactly that.',
    },
    {
        title: 'CI configuration',
        desc: 'Install commands in GitHub Actions, GitLab CI, CircleCI, Azure Pipelines, Buildkite, Jenkins and dozens more. Tooling installed by the pipeline is part of the build even though it appears in no manifest.',
    },
    {
        title: 'Shell, Makefile and task recipes',
        desc: 'A bare apt-get or pip install line in a build script has no manifest anywhere near it. It still puts software on the machine that produces your artefact.',
    },
    {
        title: 'Images and package databases',
        desc: 'Base images, Compose services, Kubernetes pod templates and Helm charts, plus the installed package database inside an image root filesystem.',
    },
    {
        title: 'Compiled artefacts',
        desc: 'Go build info, Rust cargo auditable data and JVM archive coordinates recovered from binaries that ship with no manifest at all.',
    },
]

export interface ScaGate {
    flag: string
    desc: string
}

export const SCA_GATES: ScaGate[] = [
    { flag: '--severity', desc: 'Fail on any finding at or above a severity.' },
    { flag: '--exploits', desc: 'Fail on known exploitation, weighted by how the exploit is evidenced.' },
    { flag: '--block-malware', desc: 'Fail when a dependency is a known malicious package.' },
    { flag: '--block-eol', desc: 'Fail when a runtime or package has passed its end of life date.' },
    { flag: '--block-unpinned', desc: 'Fail when a dependency resolves through a range rather than a pin.' },
    { flag: '--version-lag', desc: 'Fail when a dependency is more than N major versions behind.' },
    { flag: '--cooldown-days', desc: 'Fail on releases younger than N days, which is where compromised versions live.' },
]

export interface ScaRecord {
    figure: string
    title: string
    desc: string
}

/** The records every finding carries. */
export const SCA_RECORDS: ScaRecord[] = [
    { figure: '4', title: 'KEV catalogues', desc: 'CISA, ENISA, Vulnesis and VulnCheck.' },
    { figure: '20', title: 'exploit sources', desc: 'Exploit maturity from proof of concept to weaponised, with EPSS and Coalition ESS.' },
    { figure: 'EOL', title: 'end-of-life records', desc: 'Runtimes and packages past support, as their own queue.' },
    { figure: 'MAL', title: 'malware and scorecards', desc: 'Known malicious packages, typosquats and OpenSSF Scorecard.' },
]

export const SCA_ECOSYSTEM_COUNT = 36

/** A sample of the ecosystems the CLI reads, as shown on the page. */
export const SCA_ECOSYSTEMS: string[] = `npm, PyPI, Conda, Go, Cargo, Deno, RubyGems, Maven, Gradle, sbt, Clojars, NuGet, Conan, vcpkg, Bazel, Swift PM, CocoaPods, Carthage, Pub, Hex, Cabal, Stack, Julia, opam, Composer, CRAN, Zig, Nix, Helm, Terraform, Docker, GitHub Actions`.split(', ')

export const SCA_OUTPUT_FORMATS: string[] = ['CycloneDX 1.7', 'SPDX 2.3', 'SARIF', 'OpenVEX', 'CSAF VEX']
