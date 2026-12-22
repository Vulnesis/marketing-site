<script setup lang="ts">
import MkBand from '@/components/marketing/mk-band.vue'
import MkCta from '@/components/marketing/mk-cta.vue'
import MkHero from '@/components/marketing/mk-hero.vue'
import SeoPageLayout from '@/components/SeoPageLayout.vue'
import { useGA4 } from '@shared/ga4-client'
import { nextTick, onMounted, onUnmounted } from 'vue'
import { DOCS } from '@/shared/docs-links'
import { EDITOR_SURFACE } from '@shared/agent-surface'
import { VDB_SOURCES } from '@shared/marketing-counts'

const ga4 = useGA4()

const openVsxUrl = 'https://open-vsx.org/extension/vulnetix/vulnetix'
const docsUrl = DOCS.vscode
const editorsDocsUrl = DOCS.vscodeEditors
const notYetDocsUrl = DOCS.vscodeNotYet

// Published from vdb-manager/terraform/marketing-images/ via
// `terraform apply -target=aws_s3_object.marketing_images`.
const SHOTS = 'https://vulnes.is/marketing/images'
const sastShot = `${SHOTS}/vscode-sast-visual-info-screenshot.png`
const scaShot = `${SHOTS}/vscode-sca-visual-info-screenshot.png`

const observeReveal = () => {
    const observer = new IntersectionObserver(entries => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.classList.add('revealed')
                observer.unobserve(entry.target)
            }
        })
    }, { threshold: 0.1, rootMargin: '0px 0px -50px 0px' })

    document.querySelectorAll('.reveal-on-scroll').forEach(el => observer.observe(el))
}

onMounted(() => {
    ga4.trackPageView('/features/vscode-plugin')
    nextTick(() => observeReveal())

    const script = document.createElement('script')

    script.type = 'application/ld+json'
    script.textContent = JSON.stringify({
        '@context': 'https://schema.org',
        '@graph': [
            {
                '@type': 'SoftwareApplication',
                '@id': 'https://www.vulnes.is/features/vscode-plugin#software',
                name: 'Vulnesis for VS Code',
                applicationCategory: 'DeveloperApplication',
                operatingSystem: 'Windows, macOS, Linux',
                downloadUrl: openVsxUrl,
                offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD', description: 'Free on the Community plan' },
                featureList: [
                    'Vulnerable dependency detection across 40+ ecosystems',
                    'Static analysis for injection, deserialization and cryptography flaws',
                    'Secret detection with 1,090+ credential patterns',
                    'Dockerfile, Compose, Terraform and Kubernetes misconfiguration checks',
                    'A quick fix that bumps a vulnerable dependency to a safe version',
                    'CISA KEV, EPSS and exploit activity on dependency findings',
                    'End-of-life and malware records on dependencies',
                    'Local scanning: source code never leaves the machine',
                    `Works in VS Code, Cursor, Windsurf, VSCodium, Gitpod and ${EDITOR_SURFACE.editors - 5} more editors`,
                ],
                creator: { '@id': 'https://www.vulnes.is/#organization' },
            },
        ],
    })
    document.head.appendChild(script)
})

onUnmounted(() => {
    const script = document.head.querySelector('script[type="application/ld+json"]')

    if (script) script.remove()
})

// Grouped by what a developer is actually worried about, not by scanner name.
const coverage = [
    {
        icon: 'mdi-package-variant-closed',
        title: 'The dependency you did not choose',
        body: 'Vulnerable packages across npm, PyPI, Go, Maven, Cargo, RubyGems, NuGet, Composer and 30 more ecosystems. Direct and transitive, with the safe version to move to and the chain that pulled it in.',
    },
    {
        icon: 'mdi-code-braces',
        title: 'The line you just wrote',
        body: 'Command and SQL injection, unsafe deserialization, weak cryptography, path traversal, SSRF and authentication mistakes. 790 rules across the languages people actually ship.',
    },
    {
        icon: 'mdi-key-alert-outline',
        title: 'The credential you meant to remove',
        body: '1,090 detection patterns for cloud keys, tokens, private keys and connection strings, checked when you save the file.',
    },
    {
        icon: 'mdi-docker',
        title: 'The base image nobody updated',
        body: 'End-of-life images, running as root, remote ADD, unpinned installs, secrets baked into layers, privileged containers and the Docker socket mounted where it should not be.',
    },
    {
        icon: 'mdi-cloud-lock-outline',
        title: 'The bucket that became public',
        body: 'Terraform, OpenTofu, Kubernetes and Helm checked for open security groups, IAM wildcards, unencrypted storage and publicly accessible databases, while you are still writing the resource.',
    },
]

// Described in the docs (vscode/reference/not-available-yet) and not in the
// extension yet. Shown as a labelled strip so the cards above stay true.
const coming = [
    {
        title: 'SBOM and VEX generation',
        body: 'CycloneDX and SPDX SBOMs and OpenVEX statements. Today: vulnesis scan and vulnesis vex in a terminal.',
    },
    {
        title: 'Licence findings and policy',
        body: 'Copyleft and policy checks on dependencies. Today: vulnesis license in a terminal.',
    },
    {
        title: 'Package-manager overrides',
        body: 'Pinning a transitive dependency you cannot upgrade through its parent. Today: fix the parent, or write the override yourself.',
    },
    {
        title: 'Sign in from the editor',
        body: 'Signing in without leaving VS Code. Today: vulnesis auth login in a terminal, which the extension then uses.',
    },
]

// The data behind a finding, named by the record it comes from. Every row is a
// table in the VDB, not a category we invented for the page, so a reader can
// ask for the record and get one.
const intelSources = [
    {
        icon: 'mdi-alarm-light-outline',
        title: 'Four KEV catalogues, not one',
        body: 'CISA, the EU/ENISA catalogue, VulnCheck and the Vulnesis KEV. CISA entries carry the binding remediation due date and required action; the others do not, and the finding says which catalogue it came from.',
    },
    {
        icon: 'mdi-target',
        title: '20 exploit sources, counted per source',
        body: 'ExploitDB, Metasploit, Nuclei, VulnCheck XDB, CrowdSec, GitHub proof-of-concepts, HackerOne, Bugcrowd, Intigriti, MISP, nmap NSE and Shadowserver among them, each with its own count and first and last observation dates.',
    },
    {
        icon: 'mdi-calendar-remove-outline',
        title: 'End-of-life release data',
        body: 'A runtime, framework or base image that stopped receiving security fixes has no CVE announcing it. Lifecycle records cover the product, its releases and their support dates, so the extension can flag a version nobody will ever patch.',
    },
    {
        icon: 'mdi-bug-outline',
        title: 'Malware and typosquat records',
        body: 'Published packages confirmed malicious, with the evidence, the indicators and, where attribution exists, the actor. This is a separate record type to advisories: a malicious package usually has no CVE at all.',
    },
]

// Deliberately framed as "the question", not "the competitor". Each right-hand
// cell names the record the answer comes from, so every row is checkable.
const comparisonRows = [
    {
        question: 'Is this dependency vulnerable?',
        typical: 'Advisory match on name and version range',
        ours: 'Same match, plus the exploit count per source, KEV membership and remediation deadline, EPSS, SSVC decision and dated sightings',
        isUs: true,
    },
    {
        question: 'Is anyone actually exploiting it?',
        typical: 'A CVSS score, which measures impact if exploited, not whether it is',
        ours: 'Exploit records across 20 sources, in-the-wild sightings with dates, exploitation maturity, and the threat actors attributed to it',
        isUs: true,
    },
    {
        question: 'Is this version still supported?',
        typical: 'Not answered: no CVE is issued when support ends',
        ours: 'End-of-life product and release records, so an unsupported runtime or base image is a finding rather than a silence',
        isUs: true,
    },
    {
        question: 'Is this package malicious?',
        typical: 'Not answered by advisory data: malicious packages rarely receive a CVE',
        ours: 'Malware records with evidence, indicators of compromise and actor attribution, separate from the advisory feed',
        isUs: true,
    },
    {
        question: 'Can I detect it while I wait for a patch?',
        typical: 'Not answered: detection content is a different product',
        ours: 'Deployable Snort and Suricata signatures, YARA rules and Nuclei templates returned whole, because a summary of a rule cannot be deployed',
        isUs: true,
    },
    {
        question: 'What do I actually change?',
        typical: 'A newer version number',
        ours: 'A safe version inside the major-version budget you set, offered as a quick fix on the line that declares the dependency, with what each candidate leaves unfixed',
        isUs: true,
    },
]

// The reasons this is not a linter, in the order they matter commercially.
const differentiators = [
    {
        icon: 'mdi-laptop',
        title: 'Your code stays on your machine',
        body: 'Scanning is local. The rule set is compiled into a binary on your disk and evaluated in a process on your machine. Matching a dependency to advisories sends package coordinates, never code.',
    },
    {
        icon: 'mdi-source-branch-sync',
        title: 'Identical to your pipeline',
        body: 'The same binary and the same rules run in the editor and in CI. What vulnesis scan reports in the pipeline is what your editor already showed you, so nothing is a surprise at the pull request.',
    },
    {
        icon: 'mdi-fire',
        title: 'Severity that means something',
        body: 'CISA KEV membership and EPSS probability on every dependency finding, and exploit activity on Pro. Ten weaponised issues you can work through beats three hundred theoretical ones you cannot.',
    },
    {
        icon: 'mdi-auto-fix',
        title: 'It tells you what to change',
        body: 'Safe version selection within a major-version budget you set, applied as an editor edit to the manifest line, so undo works. A version flagged as malware is never offered.',
    },
    {
        icon: 'mdi-lightning-bolt-outline',
        title: 'Fast enough to leave on',
        body: 'A language server holds the compiled rule set warm, so a check as you type costs around 10 milliseconds. The expensive rules are deferred to save rather than throttled everywhere.',
    },
]

// The support list is a differentiator, not a footnote: most security
// extensions publish to Microsoft's marketplace only, which excludes every
// fork. Ordered by how many developers each has.
const editors = [
    { name: 'VS Code', slug: 'vscode' },
    { name: 'Cursor', slug: 'cursor' },
    { name: 'Windsurf', slug: 'windsurf' },
    { name: 'VSCodium', slug: 'vscodium' },
    { name: 'code-server', slug: 'code-server' },
    { name: 'Gitpod', slug: 'gitpod' },
    { name: 'Coder', slug: 'coder' },
    { name: 'Eclipse Theia', slug: 'theia' },
    { name: 'OpenVSCode Server', slug: 'openvscode-server' },
    { name: 'Firebase Studio', slug: 'firebase-studio' },
    { name: 'Kiro', slug: 'kiro' },
    { name: 'Positron', slug: 'positron' },
    { name: 'Trae', slug: 'trae' },
]
</script>

<template>
    <SeoPageLayout
        title="VS Code plugin: security findings on the line that causes them"
        description="Vulnerable dependencies, insecure code, leaked secrets, container and infrastructure misconfiguration, surfaced in your editor as you type. Scanning runs locally, so your source code never leaves your machine. Same engine as your CI, so nothing surprises you at the pull request. Works in VS Code, Cursor, Windsurf, VSCodium, Gitpod, Coder, Kiro, Positron and more."
        keywords="VS Code security extension, VS Code vulnerability scanner, Cursor security extension, Windsurf security plugin, VSCodium security, SCA VS Code, SAST VS Code, secret scanning VS Code, dependency vulnerabilities editor, IDE security scanning, local security scanning, CISA KEV, EPSS, end-of-life detection, malware detection, shift left security, developer security tooling, Vulnesis"
    >
        <div class="vscode-page">
            <!-- 1. Hero -->
            <MkHero eyebrow="Vulnesis for VS Code">
                <template #title>
                    Security findings on the line<br>
                    <em>that causes them.</em>
                </template>
                <template #lede>
                    <p class="mk-hero__lede">
                        Vulnerable dependencies, insecure code, leaked secrets, container and
                        infrastructure misconfiguration, in your editor while you are still
                        holding the problem in your head. Dependency findings carry the lifecycle
                        and malware records, and on Pro the exploit records, that decide whether
                        it is worth your afternoon.
                    </p>
                    <div class="vs-note">
                        <VIcon
                            icon="mdi-shield-lock-outline"
                            size="20"
                            class="vs-note__icon"
                        />
                        <p>Scanning runs on your machine. Your source code never leaves it.</p>
                    </div>
                </template>
                <template #actions>
                    <a
                        :href="openVsxUrl"
                        target="_blank"
                        rel="noopener noreferrer"
                        class="mk-hero-btn mk-hero-btn--sand"
                        @click="ga4.trackEvent('cta_click', { button_location: 'hero', button_text: 'Install for VS Code', page: 'vscode-plugin' })"
                    >Install for VS Code</a>
                    <a
                        :href="docsUrl"
                        target="_blank"
                        rel="noopener noreferrer"
                        class="mk-hero-btn mk-hero-btn--mint"
                        @click="ga4.trackEvent('cta_click', { button_location: 'hero', button_text: 'Read the documentation', page: 'vscode-plugin' })"
                    >Read the documentation</a>
                </template>
                <template #visual>
                    <div class="vs-hero-panel">
                        <div
                            class="editor-mock"
                            aria-hidden="true"
                        >
                            <div class="editor-mock__chrome">
                                <i /><i /><i />
                                <span class="editor-mock__file">package.json</span>
                            </div>
                            <pre class="editor-mock__code"><code>  "dependencies": {
    "express": "4.16.0",
    <span class="squiggle">"lodash": "4.17.20"</span>,
    "minimist": "0.0.8"
  }</code></pre>
                            <div class="editor-mock__tooltip">
                                <span class="sev sev--critical">CRITICAL</span>
                                <strong>lodash@4.17.20</strong>
                                <span class="tooltip-line">7 vulnerabilities &middot; 2 critical, 3 high</span>
                                <span class="tooltip-line tooltip-line--kev">CVE-2021-23337 &middot; exploit available</span>
                                <span class="tooltip-fix">Quick fix: bump to 4.17.21</span>
                            </div>
                        </div>
                        <p class="vs-hero-free">
                            Free on the <RouterLink
                                to="/features/community"
                                class="vs-hero-free__lk"
                            >
                                Community plan
                            </RouterLink>. No account required to start scanning.
                        </p>
                    </div>
                </template>
            </MkHero>

            <!-- 2. The problem -->
            <MkBand
                id="problem"
                tone="sand"
            >
                <div class="mk-head">
                    <p class="mk-ey reveal-on-scroll">
                        Why this matters
                    </p>
                    <h2 class="mk-h2 reveal-on-scroll">
                        CI tells you after you have moved on
                    </h2>
                    <p class="mk-lede reveal-on-scroll">
                        Scanning in a pipeline is not wrong, it is late. By the time it reports
                        something you have written the code, opened the pull request and started
                        on the next thing. The change itself is usually one line. Everything
                        around it is the expensive part.
                    </p>
                </div>
                <div class="mk-g2">
                    <div class="mk-card compare-card reveal-on-scroll">
                        <span class="mk-card__ey compare-tag compare-tag--bad">
                            <VIcon
                                icon="mdi-close"
                                size="14"
                            />
                            Found in CI
                        </span>
                        <ul class="compare-list">
                            <li>Context rebuilt from scratch</li>
                            <li>Queued behind the work you moved on to</li>
                            <li>Argued about in review</li>
                            <li>Sometimes shipped anyway, with a ticket</li>
                        </ul>
                    </div>
                    <div class="mk-card compare-card reveal-on-scroll">
                        <span class="mk-card__ey compare-tag">
                            <VIcon
                                icon="mdi-check"
                                size="14"
                            />
                            Found in the editor
                        </span>
                        <ul class="compare-list">
                            <li>Context already in your head</li>
                            <li>Fixed before the commit exists</li>
                            <li>Never reaches review</li>
                            <li>No ticket, no exception, no deadline</li>
                        </ul>
                    </div>
                </div>
            </MkBand>

            <!-- 3. Coverage -->
            <MkBand id="coverage">
                <div class="mk-head">
                    <p class="mk-ey reveal-on-scroll">
                        {{ EDITOR_SURFACE.scanners }} kinds of finding
                    </p>
                    <h2 class="mk-h2 reveal-on-scroll">
                        Not another linter
                    </h2>
                    <p class="mk-lede reveal-on-scroll">
                        Most editor security extensions cover one thing: dependencies, or
                        secrets, or static analysis. Attackers do not respect the boundary
                        between your code and the code you depend on, so neither does this.
                    </p>
                </div>
                <div class="vs-stats reveal-on-scroll">
                    <div class="vs-stats__item">
                        <span class="mk-stat">{{ EDITOR_SURFACE.scanners }}</span>
                        <span class="vs-stats__label">Kinds of finding</span>
                    </div>
                    <div class="vs-stats__item">
                        <span class="mk-stat">{{ EDITOR_SURFACE.editors }}</span>
                        <span class="vs-stats__label">Editors</span>
                    </div>
                    <div class="vs-stats__item">
                        <span class="mk-stat">0</span>
                        <span class="vs-stats__label">Lines uploaded</span>
                    </div>
                </div>
                <div class="mk-g3">
                    <div
                        v-for="item in coverage"
                        :key="item.title"
                        class="mk-card vs-card reveal-on-scroll"
                    >
                        <VIcon
                            :icon="item.icon"
                            size="24"
                            class="vs-icon"
                        />
                        <h3>{{ item.title }}</h3>
                        <p>{{ item.body }}</p>
                    </div>
                </div>
            </MkBand>

            <!-- 3a. Not in the extension yet -->
            <MkBand
                id="coming"
                tone="sand"
            >
                <div class="mk-head">
                    <p class="mk-ey reveal-on-scroll">
                        Coming
                    </p>
                    <h2 class="mk-h2 reveal-on-scroll">
                        Not in the extension yet
                    </h2>
                    <p class="mk-lede reveal-on-scroll">
                        The CLI does these today; the editor does not. Dependency findings and
                        the version-bump quick fix are on the pre-release line (0.3.x); the
                        stable line has the code, secret, container and infrastructure checks.
                        <a
                            :href="notYetDocsUrl"
                            target="_blank"
                            rel="noopener noreferrer"
                            class="mk-lk"
                        >The full list is in the docs</a>.
                    </p>
                </div>
                <div class="mk-g4">
                    <div
                        v-for="item in coming"
                        :key="item.title"
                        class="mk-card vs-card reveal-on-scroll"
                    >
                        <span class="mk-pill">Coming</span>
                        <h3>{{ item.title }}</h3>
                        <p>{{ item.body }}</p>
                    </div>
                </div>
            </MkBand>

            <!-- 3b. What it looks like -->
            <MkBand
                id="in-the-editor"
                flush
            >
                <div class="mk-head">
                    <p class="mk-ey reveal-on-scroll">
                        In the editor
                    </p>
                    <h2 class="mk-h2 reveal-on-scroll">
                        Two of those {{ EDITOR_SURFACE.scanners }}, actually running
                    </h2>
                    <p class="mk-lede reveal-on-scroll">
                        No panel to open and no scan to start. The finding is on the line, the
                        rule that fired is named, and the version to move to is written next to
                        the one you have.
                    </p>
                </div>
                <!--
                  Stacked rather than side by side: these are 1.9:1 and 2.6:1
                  captures of editor text, and at half width the lockfile
                  is a 3.7x downscale that nobody can read.
                -->
                <div class="vs-shots">
                    <figure class="shot-figure reveal-on-scroll">
                        <div class="mk-frame">
                            <div
                                class="mk-frame__bar"
                                aria-hidden="true"
                            >
                                <i /><i /><i />
                            </div>
                            <img
                                :src="sastShot"
                                alt="A Python file open in VS Code. A Vulnesis diagnostic underlines a print call and the hover card reads 'Syntactic conversion without error path', naming the rule vulnetix-sast VNX-1286 as a link, with View Problem and Fix actions beneath it."
                                width="1387"
                                height="719"
                                loading="lazy"
                            >
                        </div>
                        <figcaption class="vs-cap">
                            <span class="mk-pill">Static analysis</span>
                            The rule identifier is a link, not a label. <code>VNX-1286</code> opens
                            the rule behind the underline, so "why is this flagged?" is
                            one click rather than a search.
                        </figcaption>
                    </figure>
                    <figure class="shot-figure reveal-on-scroll">
                        <div class="mk-frame">
                            <div
                                class="mk-frame__bar"
                                aria-hidden="true"
                            >
                                <i /><i /><i />
                            </div>
                            <img
                                :src="scaShot"
                                alt="A poetry.lock file open in VS Code with inline Vulnesis annotations: the certifi package pinned at 2024.7.4 is marked with an arrow to 2024.12.14, and the colorama package at 0.4.6 carries a tick."
                                width="2105"
                                height="807"
                                loading="lazy"
                            >
                        </div>
                        <figcaption class="vs-cap">
                            <span class="mk-pill">Dependencies</span>
                            Annotated in the lockfile, where the version is actually pinned.
                            <code>certifi</code> carries the version to move to; <code>colorama</code>
                            carries a tick, because knowing what is fine matters as much as
                            knowing what is not.
                        </figcaption>
                    </figure>
                </div>
            </MkBand>

            <!-- 4. The data behind a finding: the proof band -->
            <MkBand
                id="intelligence"
                tone="ink"
            >
                <div class="mk-head">
                    <p class="mk-ey mk-ey--mint reveal-on-scroll">
                        What is behind the underline
                    </p>
                    <h2 class="mk-h2 mk-h2--on-dark reveal-on-scroll">
                        An extension is a delivery mechanism. The data is the product.
                    </h2>
                    <p class="mk-lede mk-lede--on-dark reveal-on-scroll">
                        Two extensions can look identical, draw the same squiggle and disagree
                        completely about what you should do next, because the difference is not
                        in the editor integration. It is in what the underline can be joined
                        to. The Vulnesis VDB holds far more than advisories, and every one of
                        these is a record type the extension can attach to a finding.
                    </p>
                </div>
                <div class="mk-g3">
                    <div
                        v-for="item in intelSources"
                        :key="item.title"
                        class="mk-card mk-card--dark vs-card vs-card--dark reveal-on-scroll"
                    >
                        <VIcon
                            :icon="item.icon"
                            size="24"
                            class="vs-icon vs-icon--on-dark"
                        />
                        <h3>{{ item.title }}</h3>
                        <p>{{ item.body }}</p>
                    </div>
                </div>
                <div class="scale-strip reveal-on-scroll">
                    <div class="scale-item">
                        <span class="mk-stat mk-stat--mint">{{ VDB_SOURCES }}</span>
                        <span class="scale-label">Upstream sources aggregated, enumerable through the public <code>/v1/sources</code> endpoint</span>
                    </div>
                    <div class="scale-item">
                        <span class="mk-stat mk-stat--mint">4.8M</span>
                        <span class="scale-label">Advisory records, across CVE, GHSA, OSV, EUVD and vendor feeds</span>
                    </div>
                    <div class="scale-item">
                        <span class="mk-stat mk-stat--mint">173M</span>
                        <span class="scale-label">Affected-version rows, which is what makes a version-range answer precise</span>
                    </div>
                </div>
            </MkBand>

            <!-- 5. How it compares -->
            <MkBand id="compare">
                <div class="mk-head">
                    <p class="mk-ey reveal-on-scroll">
                        How it compares
                    </p>
                    <h2 class="mk-h2 reveal-on-scroll">
                        Four of these six questions have no CVE to answer them
                    </h2>
                    <p class="mk-lede reveal-on-scroll">
                        Nothing here is a claim about a competitor's roadmap. It is a claim
                        about data: an extension backed by an advisory feed can answer advisory
                        questions, and end-of-life, malware, detection content and project
                        health are not advisories. Every answer on the right names the record
                        it comes from, so you can ask for it and check.
                    </p>
                </div>
                <div class="compare-table-wrap reveal-on-scroll">
                    <table class="compare-table">
                        <thead>
                            <tr>
                                <th class="compare-table__col-q">
                                    The question in front of you
                                </th>
                                <th>What advisory data alone can answer</th>
                                <th>What Vulnesis answers, and from where</th>
                            </tr>
                        </thead>
                        <tbody>
                            <tr
                                v-for="row in comparisonRows"
                                :key="row.question"
                                class="compare-table__row--us"
                            >
                                <td class="compare-table__q">
                                    {{ row.question }}
                                </td>
                                <td class="compare-table__typical">
                                    {{ row.typical }}
                                </td>
                                <td>{{ row.ours }}</td>
                            </tr>
                        </tbody>
                    </table>
                </div>
                <p class="vs-note-line reveal-on-scroll">
                    The same records answer the same questions in the CLI, in CI, in the
                    Resolve Platform and through the
                    <RouterLink
                        to="/features/mcp-server"
                        class="mk-lk"
                    >
                        MCP server
                    </RouterLink>. The editor
                    is one more place to read them, not a separate, thinner product.
                </p>
            </MkBand>

            <!-- 6. Why it is different -->
            <MkBand
                id="differentiators"
                flush
            >
                <div class="mk-head">
                    <p class="mk-ey reveal-on-scroll">
                        Why this one
                    </p>
                    <h2 class="mk-h2 reveal-on-scroll">
                        {{ differentiators.length }} things that are architecture, not preference
                    </h2>
                </div>
                <div class="mk-g2 vs-diff">
                    <div
                        v-for="item in differentiators"
                        :key="item.title"
                        class="diff-row reveal-on-scroll"
                    >
                        <VIcon
                            :icon="item.icon"
                            size="24"
                            class="vs-icon"
                        />
                        <div>
                            <h3 class="mk-item-title">
                                {{ item.title }}
                            </h3>
                            <p class="mk-item-desc">
                                {{ item.body }}
                            </p>
                        </div>
                    </div>
                </div>
            </MkBand>

            <!-- 7. Editors -->
            <MkBand id="editors">
                <div class="mk-head">
                    <p class="mk-ey reveal-on-scroll">
                        {{ EDITOR_SURFACE.editors }} editors
                    </p>
                    <h2 class="mk-h2 reveal-on-scroll">
                        Your editor, whichever one it is
                    </h2>
                    <p class="mk-lede reveal-on-scroll">
                        Only Microsoft's own builds may use the Visual Studio Marketplace, so
                        most security extensions quietly exclude every fork. Vulnesis publishes
                        to Open VSX as well, which is why this list is as long as it is.
                    </p>
                </div>
                <div class="editor-grid reveal-on-scroll">
                    <a
                        v-for="editor in editors"
                        :key="editor.slug"
                        class="editor-chip"
                        :href="editorsDocsUrl"
                        target="_blank"
                        rel="noopener noreferrer"
                        @click="ga4.trackEvent('cta_click', { button_location: 'editors', button_text: editor.name, page: 'vscode-plugin' })"
                    >{{ editor.name }}</a>
                </div>
                <p class="vs-note-line reveal-on-scroll">
                    Cloud workspaces included, and worth being precise about: Gitpod, Coder,
                    code-server and Firebase Studio present a browser interface, but the
                    extension runs next to your files rather than in the browser sandbox, so
                    scanning there is exactly as capable as on a laptop. The exception is
                    <code>vscode.dev</code> and <code>github.dev</code>: they have no
                    filesystem and cannot load the extension at all.
                </p>
            </MkBand>

            <!-- 8. Privacy: the sand pause -->
            <MkBand
                id="privacy"
                tone="sand"
            >
                <div class="privacy-card reveal-on-scroll">
                    <VIcon
                        icon="mdi-shield-lock-outline"
                        size="32"
                        class="vs-icon"
                    />
                    <h2 class="mk-h2 mk-h2--sm">
                        What actually leaves your machine
                    </h2>
                    <p class="mk-lede">
                        Security tooling asks for a lot of trust. Here is the whole answer,
                        rather than a reassuring adjective.
                    </p>
                    <ul class="privacy-list">
                        <li><strong>Never sent:</strong> your source code, file contents, snippets, file paths or repository names.</li>
                        <li><strong>Sent for dependency checks:</strong> package coordinates only, such as <code>pkg:npm/lodash@4.17.20</code>. There is no local copy of the vulnerability database, so something has to be asked.</li>
                        <li><strong>Telemetry:</strong> honours your editor's setting; counts are bucketed so a number cannot fingerprint a repository.</li>
                    </ul>
                    <p class="mk-body">
                        Local by architecture, not by policy: the scanner is a binary on your
                        disk evaluating rules compiled into it. Disable dependency lookups
                        entirely and code, secret, container and infrastructure scanning
                        still work in full, offline.
                    </p>
                </div>
            </MkBand>

            <!-- 9. CTA -->
            <MkCta
                id="get-started"
                eyebrow="Vulnesis for VS Code"
                lede="Free on the Community plan. Nothing to configure, no account needed to start."
                location="vscode_plugin_bottom"
            >
                <template #title>
                    Find it before <em>the pull request</em> does
                </template>
                <template #actions>
                    <a
                        :href="openVsxUrl"
                        target="_blank"
                        rel="noopener noreferrer"
                        class="mk-cta__btn mk-cta__btn--sand"
                        @click="ga4.trackEvent('cta_click', { button_location: 'footer_cta', button_text: 'Install for VS Code', page: 'vscode-plugin' })"
                    >Install for VS Code</a>
                    <a
                        :href="docsUrl"
                        target="_blank"
                        rel="noopener noreferrer"
                        class="mk-cta__btn mk-cta__btn--ghost"
                        @click="ga4.trackEvent('cta_click', { button_location: 'footer_cta', button_text: 'Read the documentation', page: 'vscode-plugin' })"
                    >Read the documentation</a>
                </template>
                <p class="cta-links">
                    <RouterLink to="/features/code-scanner">
                        Code Scanner
                    </RouterLink>
                    <span aria-hidden="true">&middot;</span>
                    <RouterLink to="/features/mcp-server">
                        MCP Server
                    </RouterLink>
                    <span aria-hidden="true">&middot;</span>
                    <RouterLink to="/articles/announcing-vscode-plugin">
                        The announcement
                    </RouterLink>
                </p>
            </MkCta>
        </div>
    </SeoPageLayout>
</template>

<style scoped lang="scss">
@use "@styles/marketing" as mk;

.vscode-page {
    @include mk.root;
    @include mk.all;
    @include mk.reveal;

    code {
        font-family: mk.$mono;
        font-size: 0.9em;
        padding: 1px 6px;
        border-radius: 6px;
        background: var(--vx-ink-05);
    }
}

// ── Hero ─────────────────────────────────────────────────────────────────────

.vs-note {
    display: flex;
    gap: 12px;
    align-items: flex-start;
    max-width: 560px;
    margin: -8px 0 32px;
    padding: 14px 18px;
    border: 1px solid mk.mint(22%);
    border-radius: 12px;
    background: color-mix(in srgb, var(--vx-white) 4%, transparent);

    p { margin: 0; font-size: 15px; line-height: 1.6; color: mk.$on-dark-body; }
}

.vs-note__icon { flex-shrink: 0; margin-top: 1px; color: var(--vx-mint); }

// The hero's visual panel, the homepage's: a faint fill and hairline on the ink.
.vs-hero-panel {
    padding: 24px;
    border-radius: 16px;
    background: color-mix(in srgb, var(--vx-white) 3%, transparent);
    border: 1px solid color-mix(in srgb, var(--vx-white) 8%, transparent);
    box-shadow: mk.$frame-shadow;
}

.vs-hero-free {
    margin: 18px 0 0;
    font-size: 14px;
    line-height: 1.6;
    color: mk.$on-dark-faint;
}

.vs-hero-free__lk { color: var(--vx-mint); text-decoration: none; &:hover { text-decoration: underline; } }

.editor-mock {
    overflow: hidden;
    border-radius: 12px;
    background: var(--vx-ink-3);
    border: 1px solid mk.mint(20%);
}

.editor-mock__chrome {
    display: flex;
    align-items: center;
    gap: 6px;
    height: 30px;
    padding: 0 12px;
    background: var(--vx-ink-2);

    i { display: block; width: 9px; height: 9px; border-radius: 50%; background: mk.bone(25%); }
}

.editor-mock__file {
    margin-left: 8px;
    font-family: mk.$mono;
    font-size: 11px;
    color: mk.bone(65%);
}

.editor-mock__code {
    margin: 0;
    padding: 18px 20px 8px;
    font-family: mk.$mono;
    font-size: 13px;
    line-height: 1.7;
    color: mk.$on-dark-body;
    white-space: pre;
    overflow-x: auto;

    code { padding: 0; background: none; }
}

.squiggle {
    text-decoration: underline wavy var(--vx-coral);
    text-underline-offset: 4px;
    color: var(--vx-cream);
}

.editor-mock__tooltip {
    display: flex;
    flex-direction: column;
    gap: 5px;
    margin: 4px 16px 18px;
    padding: 14px 16px;
    border-radius: 10px;
    background: color-mix(in srgb, var(--vx-white) 5%, transparent);
    border: 1px solid var(--vx-hairline-on-dark);
    font-size: 13px;

    strong { font-family: mk.$mono; color: var(--vx-cream); }
}

.sev {
    align-self: flex-start;
    padding: 2px 8px;
    border-radius: 6px;
    font-family: mk.$mono;
    font-size: 11px;
    letter-spacing: 0.08em;
}

.sev--critical { background: color-mix(in srgb, var(--vx-coral) 20%, transparent); color: var(--vx-coral); }

.tooltip-line {
    font-family: mk.$mono;
    font-size: 12px;
    color: mk.$on-dark-body;

    &--kev { color: var(--vx-sand-amber); }
}

.tooltip-fix { margin-top: 6px; font-weight: 600; color: var(--vx-mint); }

// ── Shared band pieces ───────────────────────────────────────────────────────

.vs-icon {
    color: mk.$mint-on-light;

    &--on-dark { color: var(--vx-mint); }
}

.vs-card {
    h3 { margin: 14px 0 8px; font-size: 17px; font-weight: 600; color: var(--vx-ink); }
    p { margin: 0; font-size: 15px; line-height: 1.6; color: var(--vx-fg-muted); }

    &--dark {
        h3 { color: var(--vx-cream); }
        p { color: mk.$on-dark-body; }
    }
}

.vs-note-line {
    max-width: 80ch;
    margin: 32px 0 0;
    font-size: 15px;
    line-height: 1.6;
    color: var(--vx-fg-muted);
}

// ── Problem ──────────────────────────────────────────────────────────────────

.compare-tag {
    display: inline-flex;
    align-items: center;
    gap: 6px;

    &--bad { color: var(--vx-ink); }
}

.compare-list {
    margin: 16px 0 0;
    padding: 0;
    list-style: none;

    li {
        padding: 10px 0;
        border-top: 1px solid mk.$hair-soft;
        font-size: 15px;
        line-height: 1.5;
        color: var(--vx-fg-muted);

        &:first-child { border-top: 0; }
    }
}

// ── Coverage ─────────────────────────────────────────────────────────────────

.vs-stats {
    display: flex;
    flex-wrap: wrap;
    gap: 48px;
    margin-bottom: 40px;
}

.vs-stats__item { display: flex; flex-direction: column; gap: 8px; }

.vs-stats__label {
    font-family: mk.$mono;
    font-size: 12px;
    letter-spacing: 0.12em;
    text-transform: uppercase;
    color: var(--vx-fg-muted);
}

// ── Screenshots ──────────────────────────────────────────────────────────────

.vs-shots { display: grid; gap: 48px; }

.shot-figure { margin: 0; }

.vs-cap {
    max-width: 80ch;
    margin: 16px 0 0;
    font-size: 14px;
    line-height: 1.6;
    color: var(--vx-fg-muted);

    .mk-pill { margin-right: 8px; }
}

// ── Intelligence ─────────────────────────────────────────────────────────────

.scale-strip {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 20px;
    margin-top: 48px;
    padding-top: 32px;
    border-top: 1px solid var(--vx-hairline-on-dark);
}

.scale-item { display: flex; flex-direction: column; gap: 10px; }

.scale-label {
    font-size: 14px;
    line-height: 1.55;
    color: mk.$on-dark-body;

    code { color: var(--vx-mint); background: mk.bone(8%); }
}

// ── Compare table ────────────────────────────────────────────────────────────

.compare-table-wrap {
    overflow-x: auto;
    border-radius: 14px;
    border: 1px solid mk.$hair-soft;
    background: var(--vx-white);
}

.compare-table {
    width: 100%;
    min-width: 720px;
    border-collapse: collapse;
    font-size: 15px;
    line-height: 1.55;

    th {
        padding: 16px 20px;
        text-align: left;
        font-family: mk.$mono;
        font-size: 12px;
        font-weight: 400;
        letter-spacing: 0.12em;
        text-transform: uppercase;
        color: var(--vx-fg-muted);
        border-bottom: 1px solid mk.$hair;
    }

    td {
        padding: 16px 20px;
        vertical-align: top;
        color: var(--vx-ink);
        border-top: 1px solid mk.$hair-soft;
    }

    tbody tr:first-child td { border-top: 0; }
}

.compare-table__col-q { width: 24%; }
.compare-table__q { font-weight: 600; }
.compare-table td.compare-table__typical { color: var(--vx-fg-muted); }

// ── Differentiators ──────────────────────────────────────────────────────────

.vs-diff { row-gap: 28px; }

.diff-row {
    display: flex;
    gap: 16px;
    align-items: flex-start;
    padding-top: 18px;
    border-top: 1px solid mk.$hair;
}

// ── Editors ──────────────────────────────────────────────────────────────────

.editor-grid { display: flex; flex-wrap: wrap; gap: 10px; }

.editor-chip {
    padding: 10px 16px;
    border-radius: 999px;
    border: 1px solid mk.$hair;
    background: var(--vx-white);
    font-size: 15px;
    font-weight: 600;
    color: var(--vx-ink);
    text-decoration: none;
    transition: border-color 0.2s ease, transform 0.2s ease;

    &:hover { border-color: mk.$mint-on-light; transform: translateY(-1px); }
    &:focus-visible { outline: 2px solid var(--vx-mint-strong); outline-offset: 3px; }

    @media (prefers-reduced-motion: reduce) { transition: none; &:hover { transform: none; } }
}

// ── Privacy ──────────────────────────────────────────────────────────────────

.privacy-card {
    max-width: 880px;

    .mk-h2 { margin-top: 18px; }
    .mk-body { margin-top: 24px; }
}

.privacy-list {
    margin: 28px 0 0;
    padding: 0;
    list-style: none;

    li {
        padding: 14px 0;
        border-top: 1px solid mk.$hair-soft;
        font-size: 15px;
        line-height: 1.6;
        color: var(--vx-fg-muted);

        &:first-child { border-top: 0; }
    }

    strong { color: var(--vx-ink); }
}

// ── CTA ──────────────────────────────────────────────────────────────────────

.cta-links {
    display: flex;
    justify-content: center;
    gap: 12px;
    margin: 24px 0 0;
    font-size: 15px;
    color: mk.$on-dark-faint;

    a { color: var(--vx-mint); text-decoration: none; &:hover { color: var(--vx-cream); } }
}

@media (max-width: mk.$bp-md) {
    .scale-strip { grid-template-columns: minmax(0, 1fr); }
}

@media (max-width: mk.$bp-sm) {
    .vs-stats { gap: 28px; }
}
</style>
