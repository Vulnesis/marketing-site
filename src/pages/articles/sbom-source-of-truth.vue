<script setup lang="ts">
import MkBand from '@/components/marketing/mk-band.vue'
import MkCta from '@/components/marketing/mk-cta.vue'
import MkHero from '@/components/marketing/mk-hero.vue'
import SeoPageLayout from '@/components/SeoPageLayout.vue'
import { useVdbConsoleStore } from '@/stores/vdb-console'
import { useGA4 } from '@shared/ga4-client'
import { useIntersectionObserver } from '@vueuse/core'
import { onMounted, ref } from 'vue'
import { VDB_SOURCES } from '@shared/marketing-counts'

const ga4 = useGA4()
const vdbStore = useVdbConsoleStore()

interface VdbSummary {
    database: {
        distinctCveIds: number
        totalExploits: number
        maliciousPackages: number
    }
}

const vdbData = ref<VdbSummary | null>(null)

const fmtNumber = (n: number): string => {
    if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1).replace(/\.0$/, '')}M+`
    if (n >= 1_000) return `${Math.floor(n / 1_000)}K+`

    return `${n}+`
}

const fetchVdbSummary = async (): Promise<void> => {
    if (!vdbStore.token) {
        const ok = await vdbStore.fetchToken()
        if (!ok || !vdbStore.token) return
    }
    try {
        const resp = await fetch('/api/vdb/v1/summary', {
            headers: { Authorization: `Bearer ${vdbStore.token}` },
        })

        if (resp.ok) {
            vdbData.value = await resp.json() as VdbSummary
        }
    }
    catch { /* best-effort */ }
}

onMounted(() => {
    ga4.trackPageView(window.location.pathname)
    fetchVdbSummary()
})

// Bands fade up once as they scroll in.
const useCasesRef = ref<HTMLElement>()
const vendorProblemsRef = ref<HTMLElement>()
const purlRef = ref<HTMLElement>()
const comparisonRef = ref<HTMLElement>()

const useCasesVisible = ref(false)
const vendorProblemsVisible = ref(false)
const purlVisible = ref(false)
const comparisonVisible = ref(false)

useIntersectionObserver(useCasesRef, ([{ isIntersecting }]) => {
    if (isIntersecting) useCasesVisible.value = true
})
useIntersectionObserver(vendorProblemsRef, ([{ isIntersecting }]) => {
    if (isIntersecting) vendorProblemsVisible.value = true
})
useIntersectionObserver(purlRef, ([{ isIntersecting }]) => {
    if (isIntersecting) purlVisible.value = true
})
useIntersectionObserver(comparisonRef, ([{ isIntersecting }]) => {
    if (isIntersecting) comparisonVisible.value = true
})

const ecosystems = [
    { lang: 'JavaScript', managers: ['npm', 'yarn', 'pnpm', 'bun'] },
    { lang: 'Python', managers: ['pip', 'Poetry', 'Pipenv', 'uv'] },
    { lang: 'Go', managers: ['go mod', 'go sum'] },
    { lang: 'Rust', managers: ['Cargo.toml', 'Cargo.lock'] },
    { lang: 'JVM', managers: ['Maven', 'Gradle', 'sbt'] },
    { lang: '.NET', managers: ['NuGet', 'Paket'] },
]

const useCases = [
    {
        icon: 'mdi-alarm-light',
        title: 'Incident Response',
        headline: 'Know in seconds, not days',
        description: 'When Log4Shell dropped, teams without SBOMs spent weeks manually grepping codebases. With a central SBOM store you query your entire portfolio in seconds: which repos ship the vulnerable component, which version, which teams own them. Response time collapses from days to minutes.',
    },
    {
        icon: 'mdi-newspaper-variant-outline',
        title: 'Threat Advisory Response',
        headline: 'Query your portfolio before the attacker does',
        description: 'A new CVE drops at 5pm on Friday. Without SBOMs you are dark. With them, you run a structured query across every application, container, and service you operate, and have a prioritised impact list before the weekend begins.',
    },
    {
        icon: 'mdi-certificate-outline',
        title: 'Trust Verification',
        headline: 'Attestations and supply chain integrity',
        description: 'SBOMs carry attestations: who built this artifact, which CI system, which commit hash, and whether the output was signed. Paired with Sigstore and in-toto, an SBOM becomes cryptographic proof of provenance, the foundation of zero-trust software supply chains.',
    },
    {
        icon: 'mdi-timeline-clock-outline',
        title: 'Lifecycle Management',
        headline: 'Track EOL and deprecated deps org-wide',
        description: 'OpenSSL 1.x. Python 2. jQuery 1.x. Every organisation has components quietly drifting toward end-of-life. An SBOM gives you a queryable inventory to surface these risks before they become exploits, not after.',
    },
    {
        icon: 'mdi-magnify-scan',
        title: 'Threat Hunting',
        headline: 'Proactively search for unexpected packages',
        description: 'A typosquatted npm package. A dependency sneaked in via a malicious PR. Threat hunting against your SBOM lets you find packages that should not be there: components from unexpected registries, suspicious namespaces, or with no known origin.',
    },
    {
        icon: 'mdi-database-search-outline',
        title: 'Software Composition Analysis',
        headline: 'The authoritative source for open source vuln queries',
        description: 'Standalone SCA tools query vulnerability databases against whatever they can detect. An SBOM-first approach inverts this: you start from a complete, signed inventory and query OSV, NVD, and GitHub Advisory against it. No more blind spots from missed files or misidentified package managers.',
    },
    {
        icon: 'mdi-stairs-up',
        title: 'SLSA Assurance',
        headline: 'Report coverage and gaps against the SLSA framework',
        description: 'SLSA (Supply-chain Levels for Software Artifacts) is fast becoming a procurement requirement. An SBOM with build provenance lets you demonstrate SLSA level compliance to customers, auditors, and regulators, and identify where your pipeline still has gaps.',
    },
    {
        icon: 'mdi-file-tree-outline',
        title: 'Provenance',
        headline: 'Audit trail for fraud detection and compliance',
        description: 'Regulators under EO 14028, the EU CRA, and DORA ask one question: can you prove what is in your software? An SBOM is the audit trail. It records which components were present, at which version, at which point in time, essential for fraud detection, licence audits, and regulatory evidence packages.',
    },
]

const vendorProblems = [
    {
        icon: 'mdi-eye-off-outline',
        problem: 'Which files does a git-clone scanner actually detect?',
        detail: 'Vendors rarely publish what their scanners look for. A repository may contain five different package manifests across five directories. A git-clone scanner may silently miss three of them. You will never know unless you ask, and most vendors won\'t tell you.',
        vulnetixAnswer: 'Vulnesis hooks fire on actual package manager operations. The plugin sees exactly what the build system resolved, not what a static file scan could find from the outside.',
    },
    {
        icon: 'mdi-package-variant-closed',
        problem: 'Does it locate vendored binaries and library sources?',
        detail: 'Many teams vendor dependencies, checking in source or binaries directly. A JAR file in a lib/ folder is not the same as a Maven dependency. Few scanners understand the distinction, and even fewer surface it correctly in the SBOM output.',
        vulnetixAnswer: 'Vulnesis supports 25+ ecosystems and explicitly identifies JAR files, vendored source trees, and embedded binaries as distinct component types in its CycloneDX output, not lumped in with registry dependencies.',
    },
    {
        icon: 'mdi-hammer-screwdriver',
        problem: 'How does it know the build system? Does it guess?',
        detail: 'A monorepo may use npm scripts, yarn workspaces, pnpm, and Gradle in different directories. A scanner that guesses the build system produces incoherent results: wrong dependency graphs, missed transitive deps, or duplicate entries that make the SBOM unreliable.',
        vulnetixAnswer: 'The Vulnesis plugin detects build system identity by observing which manifest files exist AND which install commands were actually executed, no guessing required.',
    },
    {
        icon: 'mdi-test-tube-off',
        problem: 'Does it understand test deps vs app deps?',
        detail: 'devDependencies in npm, [dev-dependencies] in Cargo, extras_require in setuptools: test dependencies should never appear in a production SBOM. Conflating them inflates the attack surface count and generates noise that causes security teams to lose trust in the data.',
        vulnetixAnswer: 'Ecosystem-specific parsers in Vulnesis distinguish test, runtime, optional, and build dependencies using the same resolution rules as the package manager itself.',
    },
    {
        icon: 'mdi-docker',
        problem: 'Does it understand build deps (Dockerfile) as separate from app deps?',
        detail: 'A Python app may use GCC to compile a C extension at build time. GCC is not a runtime dependency. Including it in the production SBOM is misleading at best and a compliance liability at worst. Most scanners make no such distinction.',
        vulnetixAnswer: 'Dockerfile and CI build-time dependencies are tracked in a separate component scope, clearly labelled so they never pollute runtime dependency analysis.',
    },
    {
        icon: 'mdi-source-branch-sync',
        problem: 'Does it know the resolution strategy or assume defaults?',
        detail: 'npm install and npm ci resolve packages differently. poetry.lock and requirements.txt can co-exist with different resolution outcomes. A scanner that assumes npm defaults on a pnpm workspace project will produce a subtly wrong dependency graph every time.',
        vulnetixAnswer: 'Resolution strategy is inferred per ecosystem and per configuration file, including workspace protocols, pinned lockfiles, and custom resolution overrides.',
    },
    {
        icon: 'mdi-server-network',
        problem: 'Does it know private registry URLs and credentials?',
        detail: 'If your team pulls packages from a private Artifactory, Nexus, or GitHub Packages registry, a git-clone scanner has no credentials. It fails silently or falls back to public registry metadata, producing an SBOM that does not match your actual software.',
        vulnetixAnswer: 'Private registry configuration is supplied via .vulnetix/memory.yaml, which travels with the repo. The plugin gets the same access the developer\'s machine has.',
    },
    {
        icon: 'mdi-alert-decagram-outline',
        problem: 'How does it resolve conflicts between local and public registry for the same lib+version?',
        detail: 'Dependency confusion attacks exploit the gap between private registry packages and their public namesakes. If a scanner resolves a package against public NVD metadata when the private version was actually installed, the SBOM is wrong, and the attack is invisible.',
        vulnetixAnswer: 'Vulnesis tracks the full resolution order explicitly and raises ambiguity alerts when a package name exists in both private and public registries at the same version.',
    },
    {
        icon: 'mdi-card-account-details-outline',
        problem: 'Why does the SBOM omit project metadata?',
        detail: 'An SBOM without an app name, git repo URL, or branch is nearly useless for cross-repo analysis. You cannot match a finding back to a team, a service, or a deployment if all you have is a list of package names.',
        vulnetixAnswer: 'Every Vulnesis SBOM includes full project metadata: manifest path, git repo URL, branch, commit SHA, and timestamps, all sourced from the .vulnetix/memory.yaml config file that lives in the repo.',
    },
    {
        icon: 'mdi-draw-pen',
        problem: 'Why does no vendor SBOM include signatures?',
        detail: 'An unsigned SBOM is an unsigned bill of materials. Anyone can alter it in transit. Not a single major SBOM vendor signs their output by default. The chain of custody evidence your auditors need simply does not exist.',
        vulnetixAnswer: 'Vulnesis produces CycloneDX SBOMs with cryptographic signatures as standard. Zero-trust provenance is built in from the first artifact, not bolted on later as an afterthought.',
    },
    {
        icon: 'mdi-cog-outline',
        problem: 'Can the SBOM tool be configured per-repo via a config file?',
        detail: 'Enterprise portfolios have hundreds of repos with different ecosystems, private registries, and build conventions. A tool that requires central configuration cannot scale. A tool with no configuration at all cannot handle real-world edge cases.',
        vulnetixAnswer: 'The .vulnetix/memory.yaml file lives in the repo itself. It configures private registries, project metadata, ecosystems to include or exclude, and signing preferences, committed alongside the code it describes.',
    },
]

const cpeProblems = [
    { icon: 'mdi-close-circle-outline', text: 'CPE identifiers exist for less than half of all CVEs: the rest are invisible to CPE-based tools' },
    { icon: 'mdi-close-circle-outline', text: 'Hardly any OSV advisories have CPE mappings, so the largest advisory databases are unreachable' },
    { icon: 'mdi-close-circle-outline', text: 'Vendor string matching is brittle: "Apache" vs "apache" vs "The Apache Software Foundation" all produce different results' },
    { icon: 'mdi-close-circle-outline', text: 'Path-based CPE lookups create false duplicates that look like distinct vulnerabilities but are not' },
    { icon: 'mdi-close-circle-outline', text: 'Tools cannot prove their matching efficacy: customers are forced to compare tools and get confused by differing results' },
]

const purlAdvantages = [
    { icon: 'mdi-check-circle', text: 'Ecosystem-native: pkg:npm/express@4.17.1 maps directly to the registry, package, and version' },
    { icon: 'mdi-check-circle', text: 'Matches exactly what the SBOM contains: same package, same registry, same version, no ambiguity' },
    { icon: 'mdi-check-circle', text: 'No vendor string guessing: the identifier IS the package coordinate' },
    { icon: 'mdi-check-circle', text: 'Deterministic and provably correct: same input, same output, every time' },
    { icon: 'mdi-check-circle', text: 'vulnesis scan uses PURL natively across all 25+ ecosystems for authoritative SCA' },
]

const comparisonRows = [
    {
        dimension: 'Vuln Data Sources',
        icon: 'mdi-database-outline',
        mostSca: '1 (NVD)',
        wiz: '2 (NVD + GHSA)',
        snykEndorMend: '~3 (CVE + OSV + proprietary)',
        chainguard: '1 (CVE)',
        vulnetix: VDB_SOURCES,
    },
    {
        dimension: 'Package Identifier',
        icon: 'mdi-identifier',
        mostSca: 'CPE',
        wiz: 'CPE + GHSA IDs',
        snykEndorMend: 'CPE + proprietary',
        chainguard: 'CPE',
        vulnetix: 'PURL',
    },
    {
        dimension: 'CERT / PSIRT Coverage',
        icon: 'mdi-shield-alert-outline',
        mostSca: 'None',
        wiz: 'None',
        snykEndorMend: 'Partial',
        chainguard: 'None',
        vulnetix: '13 CERTs + industrial PSIRTs',
    },
    {
        dimension: 'Exploit Intelligence',
        icon: 'mdi-bug-outline',
        mostSca: 'None',
        wiz: 'Limited',
        snykEndorMend: 'Proprietary',
        chainguard: 'None',
        vulnetix: 'ExploitDB, Nuclei, Metasploit, PoC repos + 8 more',
    },
    {
        dimension: 'Malware Detection',
        icon: 'mdi-virus-outline',
        mostSca: 'None',
        wiz: 'None',
        snykEndorMend: 'Some',
        chainguard: 'None',
        vulnetix: 'OpenSSF Malicious + OSM feeds',
    },
    {
        dimension: 'Matching Provability',
        icon: 'mdi-check-decagram',
        mostSca: 'Cannot prove',
        wiz: 'Cannot prove',
        snykEndorMend: 'Cannot prove',
        chainguard: 'Cannot prove',
        vulnetix: 'Deterministic, auditable',
    },
    {
        dimension: '"Zero Vulns" Means',
        icon: 'mdi-trophy-outline',
        mostSca: 'Zero-CVE',
        wiz: 'Zero-CVE + zero-GHSA',
        snykEndorMend: 'Zero in their DB',
        chainguard: 'Zero-CVE',
        vulnetix: `Zero across all ${VDB_SOURCES} sources`,
    },
]
</script>

<template>
    <SeoPageLayout
        title="SBOM: source of truth for software supply chain security"
        description="Why every software team needs an SBOM. From incident response to regulatory compliance, plus the 11 hidden problems with vendor SBOM generators that Vulnesis solves."
        keywords="SBOM, software bill of materials, CycloneDX, SPDX, supply chain security, vulnerability management, SCA, incident response, SLSA, EO 14028, EU CRA, dependency confusion, signed SBOM, provenance"
    >
        <MkHero
            eyebrow="Research"
            lede="Every modern project touches dozens of package managers. npm. pip. Cargo. Go modules. Poetry. Gradle. Each captures dependency data in its own format, with its own lock file semantics. No tool speaks all of them fluently. A Software Bill of Materials (CycloneDX or SPDX) is the common declarative standard they all converge on. From that single source of truth, you can do something no fragmented toolchain can: authoritative, complete vulnerability matching across your entire portfolio."
        >
            <template #title>
                SBOM: source of truth for software supply chain security
            </template>
        </MkHero>

        <div class="sbom">
            <!-- The fragmentation problem -->
            <section
                class="mk-section"
                data-band="cream"
            >
                <div class="mk-wrap">
                    <div class="sbom-tiles mk-g3">
                        <div class="mk-card sbom-tile">
                            <span class="mk-stat sbom-tile__n">{{ VDB_SOURCES }}</span>
                            <span class="mk-card__desc">Data Sources</span>
                        </div>
                        <div class="mk-card sbom-tile">
                            <span class="mk-stat sbom-tile__n">25+</span>
                            <span class="mk-card__desc">Ecosystems</span>
                        </div>
                        <div class="mk-card sbom-tile">
                            <span class="mk-stat sbom-tile__n">{{ vdbData ? fmtNumber(vdbData.database.distinctCveIds) : `---` }}</span>
                            <span class="mk-card__desc">Vulnerabilities Tracked</span>
                        </div>
                    </div>

                    <div class="sbom-measure">
                        <span class="mk-ey">Why SBOM</span>
                        <h2 class="mk-h2 mk-h2--sm">
                            The fragmentation problem
                        </h2>
                        <p class="mk-lede">
                            A single project can ship with five package managers and zero common vocabulary between them
                        </p>
                    </div>

                    <div class="sbom-flow">
                        <div class="mk-card sbom-flow__chaos">
                            <span class="mk-card__ey">The chaos</span>
                            <div class="ecosystem-stack">
                                <div
                                    v-for="eco in ecosystems"
                                    :key="eco.lang"
                                    class="stack-row"
                                >
                                    <span class="lang-label">{{ eco.lang }}</span>
                                    <div class="stack-row__mgrs">
                                        <span
                                            v-for="mgr in eco.managers"
                                            :key="mgr"
                                            class="mk-pill sbom-mgr"
                                        >{{ mgr }}</span>
                                    </div>
                                </div>
                            </div>
                        </div>

                        <div
                            class="sbom-flow__arrow"
                            aria-hidden="true"
                        >
                            <VIcon size="40">
                                mdi-arrow-right-bold
                            </VIcon>
                        </div>

                        <div class="mk-card sbom-flow__one">
                            <VIcon
                                size="40"
                                class="sbom-flow__icon"
                            >
                                mdi-file-document-check-outline
                            </VIcon>
                            <div class="solution-badge">
                                CycloneDX / SPDX
                            </div>
                            <span class="mk-card__title">One format. All ecosystems.</span>
                            <span class="mk-card__desc">Authoritative source of truth</span>
                            <ul class="sbom-checks">
                                <li>
                                    <VIcon size="16">
                                        mdi-check
                                    </VIcon>Complete dependency graph
                                </li>
                                <li>
                                    <VIcon size="16">
                                        mdi-check
                                    </VIcon>Signed &amp; verifiable
                                </li>
                                <li>
                                    <VIcon size="16">
                                        mdi-check
                                    </VIcon>Machine-readable
                                </li>
                            </ul>
                        </div>
                    </div>

                    <div class="sbom-measure mk-prose">
                        <p>
                            Lock files are the closest thing each ecosystem has to a complete dependency graph. But a <code>package-lock.json</code> and a <code>poetry.lock</code> are as readable to each other as English and Mandarin. The SBOM standard is the universal translator. From it, vulnerability databases can match precisely because there is no ambiguity about what component, what version, from what registry. This is the core reason SBOM exists: not bureaucratic compliance, but engineering clarity.
                        </p>
                    </div>
                </div>
            </section>

            <!-- 8 use cases -->
            <section
                ref="useCasesRef"
                class="mk-section sbom-reveal"
                data-band="cream"
                :class="{ 'animate-in': useCasesVisible }"
            >
                <div class="mk-wrap">
                    <div class="sbom-measure mk-head">
                        <span class="mk-ey">Use cases</span>
                        <h2 class="mk-h2 mk-h2--sm">
                            8 ways an SBOM changes your security posture
                        </h2>
                        <p class="mk-lede">
                            From reacting to incidents to proactively proving compliance: what becomes possible when you have a complete, signed inventory of your software
                        </p>
                    </div>

                    <div class="mk-g4">
                        <div
                            v-for="(useCase, index) in useCases"
                            :key="useCase.title"
                            class="mk-card use-case-card"
                        >
                            <div class="use-case-card__top">
                                <VIcon
                                    size="24"
                                    :icon="useCase.icon"
                                    class="use-case-card__icon"
                                />
                                <span class="mk-card__ey">0{{ index + 1 }}</span>
                            </div>
                            <span class="mk-card__title">{{ useCase.title }}</span>
                            <span class="use-case-card__headline">{{ useCase.headline }}</span>
                            <span class="mk-card__desc">{{ useCase.description }}</span>
                        </div>
                    </div>
                </div>
            </section>

            <!-- 11 vendor problems -->
            <section
                ref="vendorProblemsRef"
                class="mk-section sbom-reveal"
                data-band="cream"
                :class="{ 'animate-in': vendorProblemsVisible }"
            >
                <div class="mk-wrap">
                    <div class="sbom-measure mk-head">
                        <span class="mk-ey">Vendor questions</span>
                        <h2 class="mk-h2 mk-h2--sm">
                            11 questions your SBOM vendor cannot answer
                        </h2>
                        <p class="mk-lede">
                            Static git-clone scanning is the industry default. It is also fundamentally broken. Here is what to ask any SBOM vendor, and why the answers matter.
                        </p>
                    </div>

                    <div class="mk-g2">
                        <div
                            v-for="(item, index) in vendorProblems"
                            :key="item.problem"
                            class="mk-card problem-card"
                        >
                            <div class="problem-card__top">
                                <VIcon
                                    size="22"
                                    :icon="item.icon"
                                    class="problem-card__icon"
                                />
                                <span class="problem-number">{{ index + 1 }}</span>
                            </div>
                            <span class="mk-card__title problem-title">{{ item.problem }}</span>
                            <p class="problem-detail">
                                {{ item.detail }}
                            </p>
                            <div class="problem-answer">
                                <span class="problem-answer__label">
                                    <VIcon size="14">mdi-check-circle</VIcon>
                                    Vulnesis
                                </span>
                                <p class="answer-text">
                                    {{ item.vulnetixAnswer }}
                                </p>
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            <!-- PURL vs CPE -->
            <section
                ref="purlRef"
                class="mk-section mk-section--sand sbom-reveal"
                data-band="sand"
                :class="{ 'animate-in': purlVisible }"
            >
                <div class="mk-wrap">
                    <div class="sbom-measure mk-head">
                        <span class="mk-ey">Identifiers</span>
                        <h2 class="mk-h2 mk-h2--sm">
                            PURL, not CPE: why the identifier matters
                        </h2>
                        <p class="mk-lede">
                            The identifier you use to match vulnerabilities to packages determines whether your results are trustworthy or theatre
                        </p>
                    </div>

                    <div class="mk-g2">
                        <div class="mk-card purl-card">
                            <div class="purl-card__head">
                                <VIcon
                                    size="22"
                                    class="purl-glyph purl-glyph--bad"
                                >
                                    mdi-close-octagon-outline
                                </VIcon>
                                <span class="mk-card__title">The CPE problem</span>
                            </div>
                            <p class="purl-card__lead">
                                Common Platform Enumeration (CPE) was designed for operating systems and enterprise software, not for the open source package ecosystem. When SCA tools use CPE to match vulnerabilities, the results are structurally unreliable.
                            </p>
                            <ul class="purl-list">
                                <li
                                    v-for="item in cpeProblems"
                                    :key="item.text"
                                >
                                    <VIcon
                                        size="18"
                                        class="purl-glyph purl-glyph--bad"
                                    >
                                        {{ item.icon }}
                                    </VIcon>
                                    <span>{{ item.text }}</span>
                                </li>
                            </ul>
                            <div class="purl-example">
                                <span class="purl-example__label">CPE example: fragile</span>
                                cpe:2.3:a:apache:log4j:2.14.1:*:*:*:*:*:*:*
                            </div>
                        </div>

                        <div class="mk-card purl-card">
                            <div class="purl-card__head">
                                <VIcon
                                    size="22"
                                    class="purl-glyph purl-glyph--good"
                                >
                                    mdi-check-decagram
                                </VIcon>
                                <span class="mk-card__title">The PURL solution</span>
                            </div>
                            <p class="purl-card__lead">
                                Package URL (PURL) was purpose-built for software packages. It encodes the ecosystem, namespace, name, and version in a single URI, exactly matching what your SBOM already contains. No translation layer. No ambiguity.
                            </p>
                            <ul class="purl-list">
                                <li
                                    v-for="item in purlAdvantages"
                                    :key="item.text"
                                >
                                    <VIcon
                                        size="18"
                                        class="purl-glyph purl-glyph--good"
                                    >
                                        {{ item.icon }}
                                    </VIcon>
                                    <span>{{ item.text }}</span>
                                </li>
                            </ul>
                            <div class="purl-example purl-example--good">
                                <span class="purl-example__label">PURL example: deterministic</span>
                                pkg:maven/org.apache.logging.log4j/log4j-core@2.14.1
                            </div>
                        </div>
                    </div>

                    <div class="sbom-measure mk-prose sbom-after">
                        <p>
                            The Vulnesis CLI <code>vulnesis scan</code> generates CycloneDX SBOMs with PURL identifiers for every component, then queries {{ VDB_SOURCES }} vulnerability sources using those PURLs directly. No CPE translation. No proprietary matching heuristics. The result is provably complete and provably correct.
                        </p>
                    </div>
                </div>
            </section>

            <!-- Data source comparison -->
            <section
                ref="comparisonRef"
                class="mk-section sbom-reveal"
                data-band="cream"
                :class="{ 'animate-in': comparisonVisible }"
            >
                <div class="mk-wrap">
                    <div class="sbom-measure mk-head">
                        <span class="mk-ey">Coverage</span>
                        <h2 class="mk-h2 mk-h2--sm">
                            Not all vulnerability databases are equal
                        </h2>
                        <p class="mk-lede">
                            Most tools query one or two sources and rely on CPE identifiers that break at scale. Here is how the coverage actually compares.
                        </p>
                    </div>

                    <!-- Dynamic stats from VDB API -->
                    <div class="mk-g4 comparison-stats">
                        <div class="mk-card sbom-tile">
                            <span class="mk-stat sbom-tile__n">{{ VDB_SOURCES }}</span>
                            <span class="mk-card__desc">Data Sources</span>
                        </div>
                        <div class="mk-card sbom-tile">
                            <span
                                v-if="vdbData"
                                class="mk-stat sbom-tile__n"
                            >{{ fmtNumber(vdbData.database.distinctCveIds) }}</span>
                            <span
                                v-else
                                class="sbom-tile__loading"
                            />
                            <span class="mk-card__desc">Vulnerabilities Tracked</span>
                        </div>
                        <div class="mk-card sbom-tile">
                            <span
                                v-if="vdbData"
                                class="mk-stat sbom-tile__n"
                            >{{ fmtNumber(vdbData.database.totalExploits) }}</span>
                            <span
                                v-else
                                class="sbom-tile__loading"
                            />
                            <span class="mk-card__desc">Exploits Mapped</span>
                        </div>
                        <div class="mk-card sbom-tile">
                            <span
                                v-if="vdbData"
                                class="mk-stat sbom-tile__n"
                            >{{ fmtNumber(vdbData.database.maliciousPackages) }}</span>
                            <span
                                v-else
                                class="sbom-tile__loading"
                            />
                            <span class="mk-card__desc">Malware Packages Indexed</span>
                        </div>
                    </div>

                    <div class="comparison-table-card">
                        <div class="comparison-table-wrapper">
                            <table class="comparison-table">
                                <thead>
                                    <tr>
                                        <th class="comparison-table__dimension" />
                                        <th>Most SCA Tools</th>
                                        <th>Wiz</th>
                                        <th>Snyk / Endor Labs / Mend</th>
                                        <th>Chainguard</th>
                                        <th class="comparison-table__vulnetix">
                                            Vulnesis
                                        </th>
                                    </tr>
                                </thead>
                                <tbody>
                                    <tr
                                        v-for="row in comparisonRows"
                                        :key="row.dimension"
                                    >
                                        <td class="comparison-table__dimension">
                                            <VIcon
                                                size="16"
                                                class="comparison-table__icon"
                                            >
                                                {{ row.icon }}
                                            </VIcon>
                                            {{ row.dimension }}
                                        </td>
                                        <td>
                                            <span class="comparison-table__cell comparison-table__cell--weak">{{ row.mostSca }}</span>
                                        </td>
                                        <td>
                                            <span class="comparison-table__cell comparison-table__cell--partial">{{ row.wiz }}</span>
                                        </td>
                                        <td>
                                            <span class="comparison-table__cell comparison-table__cell--partial">{{ row.snykEndorMend }}</span>
                                        </td>
                                        <td>
                                            <span class="comparison-table__cell comparison-table__cell--weak">{{ row.chainguard }}</span>
                                        </td>
                                        <td class="comparison-table__vulnetix">
                                            <span class="comparison-table__cell comparison-table__cell--strong">{{ row.vulnetix }}</span>
                                        </td>
                                    </tr>
                                </tbody>
                            </table>
                        </div>
                    </div>

                    <div class="sbom-measure mk-prose sbom-after">
                        <p>
                            When Vulnesis reports <strong>zero vulnerabilities</strong> after remediation, that means zero across every source: NVD, GHSA, OSV, 13 national CERTs, industrial PSIRTs, exploit databases, malware feeds, and regional advisories. Not "zero-CVE" while GHSA, OSV and every other source go unchecked. CVE is one source of {{ VDB_SOURCES }}, and it is no longer the largest. GHSA and OSV each individually contain more advisories today.
                        </p>
                    </div>
                </div>
            </section>
        </div>

        <MkCta
            eyebrow="Vulnesis SBOM"
            lede="Vulnesis generates SBOMs by observing what actually happens during your build, not by guessing from a static file scan. The result is a signed, complete, metadata-rich CycloneDX artifact that answers the questions your customers, auditors, and security team are actually asking."
            location="article_sbom_source_of_truth"
            secondary-text="Explore Vulnerability Intelligence"
            secondary-to="/features/intelligence"
        >
            <template #title>
                The SBOM that <em>actually works</em>
            </template>
            <ul class="sbom-cta-checks">
                <li>
                    <VIcon size="16">
                        mdi-check
                    </VIcon>Build-time observation, not static scanning
                </li>
                <li>
                    <VIcon size="16">
                        mdi-check
                    </VIcon>CycloneDX with cryptographic signatures
                </li>
                <li>
                    <VIcon size="16">
                        mdi-check
                    </VIcon>Per-repo config via .vulnetix/memory.yaml
                </li>
            </ul>
        </MkCta>
    </SeoPageLayout>
</template>

<style lang="scss" scoped>
@use "@styles/marketing" as mk;

.sbom {
    @include mk.root;
    @include mk.all;
    @include mk.prose;
}

// Prose and section heads hold the 720px reading measure; tiles, cards and the
// table break out to the full column.
.sbom-measure {
    max-width: 720px;
}

.sbom-after {
    margin-top: 40px;
}

.sbom-reveal {
    opacity: 0;
    transform: translateY(30px);
    transition: opacity 0.7s ease, transform 0.7s ease;

    &.animate-in {
        opacity: 1;
        transform: none;
    }

    @media (prefers-reduced-motion: reduce) {
        opacity: 1;
        transform: none;
        transition: none;
    }
}

// Stat tiles
.sbom-tiles {
    margin-bottom: 72px;
}

.sbom-tile {
    display: flex;
    flex-direction: column;
    gap: 4px;

    &__n {
        color: mk.$mint-on-light;
    }

    &__loading {
        display: block;
        width: 80px;
        height: 40px;
        border-radius: 6px;
        background: var(--vx-ink-05);
        animation: sbom-pulse 1.5s infinite;

        @media (prefers-reduced-motion: reduce) {
            animation: none;
        }
    }
}

@keyframes sbom-pulse {
    0%, 100% { opacity: 0.4; }
    50% { opacity: 0.8; }
}

// Fragmentation figure
.sbom-flow {
    display: grid;
    grid-template-columns: minmax(0, 5fr) auto minmax(0, 5fr);
    gap: 24px;
    align-items: center;
    margin: 40px 0;

    @media (max-width: mk.$bp-md) {
        grid-template-columns: minmax(0, 1fr);

        .sbom-flow__arrow { transform: rotate(90deg); justify-self: center; }
    }

    &__arrow {
        color: var(--vx-mint-strong);
    }

    &__one {
        text-align: center;
    }

    &__icon {
        color: var(--vx-mint-strong);
        margin-bottom: 12px;
    }
}

.ecosystem-stack {
    margin-top: 12px;

    .stack-row {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 12px;
        padding: 10px 0;
        border-bottom: 1px solid mk.$hair-soft;

        &:last-child {
            border-bottom: none;
        }

        &__mgrs {
            display: flex;
            flex-wrap: wrap;
            gap: 4px;
            justify-content: flex-end;
        }

        .lang-label {
            font-family: mk.$mono;
            font-size: 12px;
            letter-spacing: 0.12em;
            text-transform: uppercase;
            color: var(--vx-fg-muted);
            min-width: 80px;
            flex-shrink: 0;
        }
    }
}

// Package manager names keep their case.
.sbom-mgr {
    text-transform: none;
    letter-spacing: 0;
}

.solution-badge {
    font-family: mk.$display;
    font-size: 34px;
    line-height: 1.1;
    color: var(--vx-ink);
}

.sbom-checks,
.sbom-cta-checks {
    list-style: none;
    padding: 0;
    margin: 16px 0 0;
    display: flex;
    flex-wrap: wrap;
    justify-content: center;
    gap: 8px 20px;
    font-size: 14px;

    li {
        display: inline-flex;
        align-items: center;
        gap: 6px;
    }
}

.sbom-checks {
    color: var(--vx-ink);

    :deep(.v-icon) { color: mk.$mint-on-light; }
}

.sbom-cta-checks {
    margin: 24px auto 0;
    color: mk.$on-dark-body;

    :deep(.v-icon) { color: var(--vx-mint); }
}

// Use cases
.use-case-card {
    display: flex;
    flex-direction: column;

    &__top {
        display: flex;
        justify-content: space-between;
        align-items: center;
    }

    &__icon {
        color: var(--vx-mint-strong);
    }

    &__headline {
        display: block;
        margin-top: 4px;
        font-size: 14px;
        font-weight: 500;
        color: mk.$mint-on-light;
    }
}

// Vendor problems
.problem-card {
    display: flex;
    flex-direction: column;

    &__top {
        display: flex;
        justify-content: space-between;
        align-items: center;
    }

    &__icon {
        color: var(--vx-sand-amber);
    }
}

.problem-number {
    font-family: mk.$mono;
    font-size: 12px;
    letter-spacing: 0.12em;
    color: mk.$mint-on-light;
}

.problem-title {
    line-height: 1.4;
}

.problem-detail {
    margin: 10px 0 0;
    font-size: 14px;
    line-height: 1.6;
    color: var(--vx-fg-muted);
}

.problem-answer {
    margin-top: 16px;
    padding-top: 16px;
    border-top: 1px solid mk.$hair-soft;

    &__label {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        font-family: mk.$mono;
        font-size: 11px;
        letter-spacing: 0.12em;
        text-transform: uppercase;
        color: mk.$mint-on-light;
    }
}

.answer-text {
    margin: 6px 0 0;
    font-size: 14px;
    line-height: 1.6;
    color: var(--vx-ink);
}

// PURL vs CPE
.purl-card {
    &__head {
        display: flex;
        align-items: center;
        gap: 10px;

        .mk-card__title { margin-top: 0; }
    }

    &__lead {
        margin: 12px 0 16px;
        font-size: 14px;
        line-height: 1.6;
        color: var(--vx-fg-muted);
    }
}

.purl-glyph {
    flex-shrink: 0;

    &--bad { color: var(--vx-coral); }
    &--good { color: var(--vx-mint-strong); }
}

.purl-list {
    list-style: none;
    padding: 0;
    margin: 0;

    li {
        display: flex;
        gap: 10px;
        align-items: flex-start;
        padding: 6px 0;
        font-size: 14px;
        line-height: 1.5;
    }
}

.purl-example {
    margin-top: 16px;
    padding: 12px 16px;
    border-radius: 10px;
    font-family: mk.$mono;
    font-size: 13px;
    word-break: break-all;
    color: var(--vx-ink);
    background: var(--vx-coral-15);

    &--good {
        background: var(--vx-ink-05);
    }

    &__label {
        display: block;
        margin-bottom: 4px;
        font-size: 11px;
        letter-spacing: 0.12em;
        text-transform: uppercase;
        color: var(--vx-fg-muted);
    }
}

// Comparison
.comparison-stats {
    margin-bottom: 40px;
}

.comparison-table-card {
    border-radius: 14px;
    overflow: hidden;
    background: var(--vx-white);
    border: 1px solid mk.$hair-soft;
}

.comparison-table-wrapper {
    overflow-x: auto;
    -webkit-overflow-scrolling: touch;
}

.comparison-table {
    width: 100%;
    min-width: 720px;
    border-collapse: collapse;
    font-size: 14px;

    th, td {
        padding: 14px 16px;
        text-align: left;
        border-bottom: 1px solid mk.$hair-soft;
        vertical-align: top;
    }

    thead th {
        font-family: mk.$mono;
        font-size: 11px;
        font-weight: 400;
        text-transform: uppercase;
        letter-spacing: 0.12em;
        color: var(--vx-fg-muted);
        background: var(--vx-ink-05);
        white-space: nowrap;
    }

    tbody tr:last-child td {
        border-bottom: none;
    }

    &__dimension {
        font-weight: 600;
        color: var(--vx-ink);
        white-space: nowrap;
        min-width: 180px;
    }

    &__icon {
        margin-right: 8px;
        color: var(--vx-mint-strong);
    }

    &__vulnetix {
        background: color-mix(in srgb, var(--vx-mint) 10%, transparent);
    }

    thead &__vulnetix {
        color: var(--vx-ink);
    }

    &__cell {
        display: inline-block;
        line-height: 1.4;

        &--weak { color: mk.ink(55%); }
        &--partial { color: var(--vx-fg-muted); }

        &--strong {
            color: var(--vx-ink);
            font-weight: 600;
        }
    }
}
</style>
