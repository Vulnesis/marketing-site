<script setup lang="ts">
import SeoPageLayout from '@/components/SeoPageLayout.vue'
import { TOOL_CATEGORIES } from '@/shared/tool-categories'
import { useGA4 } from '@shared/ga4-client'
import { MISSION_FIX } from '@shared/sf-stage-copy'
import { nextTick, onMounted, onUnmounted } from 'vue'
import { VDB_SOURCES } from '@shared/marketing-counts'

const ga4 = useGA4()

// The open standards Vulnesis reads and writes. Every one is a file format a customer
// owns and can carry to another vendor; that is the argument this band exists to make.
interface OpenFormat {
    name: string
    spec: string
    role: string
    icon: string
}

const openFormats: OpenFormat[] = [
    { name: 'CycloneDX', spec: 'OWASP / ECMA-424', role: 'Inventory: SBOM, plus the AI-BOM and CBOM variants', icon: 'mdi-package-variant-closed' },
    { name: 'SPDX', spec: 'ISO/IEC 5962', role: 'Inventory and licence disclosure', icon: 'mdi-scale-balance' },
    { name: 'SARIF', spec: 'OASIS', role: 'Findings, in and out, from any scanner', icon: 'mdi-shield-search' },
    { name: 'OpenVEX', spec: 'OpenSSF', role: 'Exception decisions, minted when your team triages', icon: 'mdi-file-check-outline' },
    { name: 'STIX 2.1', spec: 'OASIS', role: 'Malware indicators for SIEM, CTI and EDR', icon: 'mdi-vector-link' },
    { name: 'CRIT', spec: 'IETF draft-vulnetix-crit-02', role: 'Which cloud resources a CVE actually affects', icon: 'mdi-cloud-outline' },
]

// The market sells a licence per category. Sourced from TOOL_CATEGORIES, the same list
// that drives every /tools/<slug> page, so the count cannot drift from what the site
// documents elsewhere. Titles there are written "SAST - Static Application Security
// Testing"; the em dash becomes a colon because site copy does not use em dashes.
const marketCategoryCount = TOOL_CATEGORIES.length

const marketCategories = TOOL_CATEGORIES.map(c => ({
    id: c.id,
    label: c.title.replace(/\s*—\s*/, ': '),
}))

// What one `vulnetix` binary covers, matched to the categories above. Each entry is a
// real subcommand; see cli/cmd in the Vulnesis/cli repository.
const cliCoverage: { command: string, covers: string }[] = [
    { command: 'vulnesis sca', covers: 'Software composition analysis' },
    { command: 'vulnesis sast', covers: 'Static analysis' },
    { command: 'vulnesis secrets', covers: 'Secret detection' },
    { command: 'vulnesis containers', covers: 'Container and image analysis' },
    { command: 'vulnesis iac', covers: 'Infrastructure as code' },
    { command: 'vulnesis license', covers: 'Licence compliance' },
    { command: 'vulnesis malscan', covers: 'Malware in installed dependencies' },
    { command: 'vulnesis aibom', covers: 'AI bill of materials' },
    { command: 'vulnesis cbom', covers: 'Cryptography bill of materials' },
    { command: 'vulnesis scan', covers: 'SBOM generation, VEX and reachability' },
]

const observeReveal = (): void => {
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

let missionLd: HTMLScriptElement | null = null

onMounted(() => {
    ga4.trackPageView('/mission')
    nextTick(() => observeReveal())

    missionLd = document.createElement('script')
    missionLd.type = 'application/ld+json'
    missionLd.textContent = JSON.stringify({
        '@context': 'https://schema.org',
        '@type': 'AboutPage',
        '@id': 'https://www.vulnes.is/mission#about',
        name: 'The Vulnesis mission',
        url: 'https://www.vulnes.is/mission',
        description: 'Why Vulnesis exists: vulnerability data quality has declined, the whole industry is downstream of it, and the fix has to be built on open standards the community can use without us.',
        publisher: { '@id': 'https://www.vulnes.is/#organization' },
        mainEntity: {
            '@type': 'Organization',
            '@id': 'https://www.vulnes.is/#organization',
            name: 'Vulnesis',
            url: 'https://www.vulnes.is',
        },
    })
    document.head.appendChild(missionLd)
})

onUnmounted(() => {
    missionLd?.remove()
})
</script>

<template>
    <SeoPageLayout
        title="Our mission: fixing the industry's vulnerability data"
        :description="`Vulnerability data quality has declined and every security tool is downstream of it. Vulnesis reconciles ${VDB_SOURCES} sources, publishes on open standards anyone can read, and licenses the corrected data to competitors.`"
        keywords="vulnerability data quality, NVD backlog, CVE data quality, open standards security, CycloneDX, SPDX, SARIF, OpenVEX, STIX, IETF CRIT, open source security tooling, vulnerability database"
    >
        <div class="mission-page">
            <!-- 1. Hero -->
            <section
                id="hero"
                class="hero-section"
            >
                <div class="hero-mesh" />
                <VContainer class="hero-content">
                    <VRow>
                        <VCol
                            cols="12"
                            lg="9"
                        >
                            <p class="eyebrow eyebrow--light reveal-on-scroll">
                                Mission
                            </p>
                            <h1 class="hero-headline reveal-on-scroll">
                                The industry has a<br>
                                <span class="text-accent">data quality problem.</span>
                            </h1>
                            <p class="hero-sub reveal-on-scroll">
                                Every security tool you run is downstream of the same vulnerability records, and those
                                records got worse. We are building the correction, in the open, on open formats you keep.
                            </p>
                        </VCol>
                    </VRow>
                </VContainer>
            </section>

            <!-- 2. The problem -->
            <section
                id="problem"
                class="band band--cream"
            >
                <VContainer>
                    <VRow
                        align="center"
                        class="band-row"
                    >
                        <VCol
                            cols="12"
                            lg="6"
                        >
                            <p class="eyebrow reveal-on-scroll">
                                The input nobody owns
                            </p>
                            <h2 class="section-headline reveal-on-scroll">
                                A scanner is only as good as the record it read
                            </h2>
                            <p class="band-copy reveal-on-scroll">
                                Vulnerability data is the input to every security decision an engineering team makes,
                                and it is the part nobody owns. NVD enrichment slowed to a crawl and never recovered.
                                CVE records ship without affected versions, without a fix, sometimes without a working
                                reference. Vendors publish advisories that contradict the registries. Scanners inherit
                                all of it and hand the mess to a developer who has forty minutes.
                            </p>
                            <p class="band-copy reveal-on-scroll">
                                This was never good. It is measurably worse now. Every tool downstream is limited by it,
                                including ours before the VDB existed.
                            </p>
                        </VCol>
                        <VCol
                            cols="12"
                            lg="6"
                        >
                            <div class="terminal-window reveal-on-scroll">
                                <div class="terminal-bar">
                                    <span class="dot red" /><span class="dot yellow" /><span class="dot green" />
                                    <span class="terminal-url">The record as published</span>
                                </div>
                                <pre class="terminal-body"><code><span class="t-dim"># What an unenriched advisory actually gives a scanner</span>
{
  <span class="t-key">"id"</span>:          <span class="t-str">"CVE-YYYY-NNNNN"</span>,
  <span class="t-key">"description"</span>: <span class="t-str">"A vulnerability was found in ..."</span>,
  <span class="t-key">"cvss"</span>:        <span class="t-err">null</span>,
  <span class="t-key">"cwe"</span>:         <span class="t-err">"NVD-CWE-noinfo"</span>,
  <span class="t-key">"affected"</span>:    <span class="t-err">[]</span>,
  <span class="t-key">"fixedIn"</span>:     <span class="t-err">null</span>,
  <span class="t-key">"references"</span>:  [ <span class="t-str">"http://vendor.example/&lt;404&gt;"</span> ]
}

<span class="t-dim"># A scanner has three options here, and all three are bad:</span>
<span class="t-dim">#   flag every version   -> false positives, ignored queue</span>
<span class="t-dim">#   flag no version      -> false negatives, silent risk</span>
<span class="t-dim">#   guess from the text  -> both, unpredictably</span></code></pre>
                            </div>
                        </VCol>
                    </VRow>
                </VContainer>
            </section>

            <!-- 3. What we do about it -->
            <section
                id="what-we-do"
                class="band band--dark"
            >
                <VContainer>
                    <VRow
                        align="center"
                        class="band-row band-row--reverse"
                    >
                        <VCol
                            cols="12"
                            lg="6"
                        >
                            <div class="terminal-window reveal-on-scroll">
                                <div class="terminal-bar">
                                    <span class="dot red" /><span class="dot yellow" /><span class="dot green" />
                                    <span class="terminal-url">The same record, reconciled</span>
                                </div>
                                <pre class="terminal-body"><code><span class="t-prompt">$</span> <span class="t-cmd">vulnesis vdb vuln CVE-2021-44228</span>

<span class="t-key">CVE-2021-44228</span>  ·  Log4Shell
<span class="t-dim">severity  </span> <span class="t-err">CRITICAL</span>  ·  CVSS <span class="t-num">10.0</span>  ·  EPSS <span class="t-num">0.975</span>
<span class="t-dim">weakness  </span> CWE-502: Deserialization of Untrusted Data
<span class="t-dim">affected  </span> pkg:maven/org.apache.logging.log4j/log4j-core
<span class="t-dim" /> <span class="t-warn">&lt;= 2.14.1</span>
<span class="t-dim">fixed in  </span> <span class="t-ok">2.17.1</span>   <span class="t-dim">(resolved from the upstream commit,</span>
<span class="t-dim" />          <span class="t-dim">not named in the original advisory)</span>
<span class="t-dim">exploited </span> <span class="t-err">18 exploits mapped</span>  ·  KEV listed  ·  SSVC: <span class="t-err">Act</span>
<span class="t-dim">detection </span> <span class="t-ok">YARA + Suricata rules available</span></code></pre>
                            </div>
                        </VCol>
                        <VCol
                            cols="12"
                            lg="6"
                        >
                            <p class="eyebrow eyebrow--light reveal-on-scroll">
                                What we do about it
                            </p>
                            <h2 class="section-headline-light reveal-on-scroll">
                                Reconcile it, correct it, then publish it
                            </h2>
                            <p class="band-copy band-copy--light reveal-on-scroll">
                                Vulnesis aggregates {{ VDB_SOURCES }} vulnerability sources, reconciles them against package
                                registries, distribution advisories and upstream commits, and publishes the result as
                                data anyone can query. Where a record is wrong, we correct it and say what we corrected.
                                Where a fix version exists that no advisory names, we find it. Where a CVE has no patch,
                                we ship the detection rule instead.
                            </p>
                            <p class="band-copy band-copy--light reveal-on-scroll">
                                None of that is a feature we can hold back for a pricing tier. It is the substrate. A
                                platform built on bad records produces confident, wrong answers faster.
                            </p>
                            <div class="band-actions reveal-on-scroll">
                                <RouterLink
                                    to="/vdb"
                                    class="btn-primary"
                                    @click="ga4.trackEvent('cta_click', { button_location: 'mission_what_we_do', button_text: 'Explore the VDB', page: 'mission' })"
                                >
                                    Explore the VDB
                                </RouterLink>
                                <a
                                    href="https://docs.vulnes.is/vdb-api/sources/overview/"
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    class="btn-outline"
                                    @click="ga4.trackEvent('cta_click', { button_location: 'mission_what_we_do', button_text: 'See every source', page: 'mission' })"
                                >See every source</a>
                            </div>
                        </VCol>
                    </VRow>
                </VContainer>
            </section>

            <!-- 4. Open standards -->
            <section
                id="open-standards"
                class="band band--cream"
            >
                <VContainer>
                    <VRow
                        align="center"
                        class="band-row"
                    >
                        <VCol
                            cols="12"
                            lg="5"
                        >
                            <p class="eyebrow reveal-on-scroll">
                                Open standards
                            </p>
                            <h2 class="section-headline reveal-on-scroll">
                                Your data has to outlive your vendor
                            </h2>
                            <p class="band-copy reveal-on-scroll">
                                Every artefact Vulnesis produces is a standard file: CycloneDX and SPDX for inventory,
                                SARIF for findings, OpenVEX for exception decisions, STIX for indicators. You can take
                                them to a competitor tomorrow. That is deliberate. A workflow that survives on open
                                files is a workflow you own, and a vendor that needs lock-in to keep you is telling you
                                something about the product.
                            </p>
                            <p class="band-copy reveal-on-scroll">
                                We take this far enough to write specifications. Cloud Resource Identifier Templates is
                                an active IETF draft, <code class="inline-code">draft-vulnetix-crit-02</code>, because
                                the question of which cloud resources a CVE actually affects has no standard answer and
                                every vendor was inventing a private one.
                            </p>
                            <div class="band-actions reveal-on-scroll">
                                <a
                                    href="https://datatracker.ietf.org/doc/draft-vulnetix-crit/"
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    class="btn-primary"
                                    @click="ga4.trackEvent('cta_click', { button_location: 'mission_standards', button_text: 'Read the CRIT draft', page: 'mission' })"
                                >Read the CRIT draft</a>
                                <RouterLink
                                    to="/integrations/stix"
                                    class="btn-outline"
                                    @click="ga4.trackEvent('cta_click', { button_location: 'mission_standards', button_text: 'STIX feeds', page: 'mission' })"
                                >
                                    Free STIX feeds
                                </RouterLink>
                            </div>
                        </VCol>
                        <VCol
                            cols="12"
                            lg="7"
                        >
                            <div class="format-grid reveal-on-scroll">
                                <div
                                    v-for="fmt in openFormats"
                                    :key="fmt.name"
                                    class="format-card"
                                >
                                    <VIcon
                                        size="22"
                                        class="format-card__icon"
                                    >
                                        {{ fmt.icon }}
                                    </VIcon>
                                    <h3 class="format-card__name">
                                        {{ fmt.name }}
                                    </h3>
                                    <p class="format-card__spec">
                                        {{ fmt.spec }}
                                    </p>
                                    <p class="format-card__role">
                                        {{ fmt.role }}
                                    </p>
                                </div>
                            </div>
                        </VCol>
                    </VRow>
                </VContainer>
            </section>

            <!-- 5. One CLI, no licences -->
            <section
                id="one-tool"
                class="band band--dark"
            >
                <VContainer>
                    <VRow justify="center">
                        <VCol
                            cols="12"
                            lg="9"
                            class="text-center"
                        >
                            <p class="eyebrow eyebrow--light reveal-on-scroll">
                                One tool, no licences
                            </p>
                            <h2 class="section-headline-light reveal-on-scroll">
                                Building the tools was never the hard part
                            </h2>
                            <p class="band-copy band-copy--light band-copy--centred reveal-on-scroll">
                                The industry sells {{ marketCategoryCount }} categories of AppSec tool and a licence for
                                each. We ship one binary under AGPL-3.0 that covers most of them. That was never the
                                difficult bit. The difference between a tool that finds things and a tool that only
                                produces false negatives was always the data underneath it, and as CVE quality declines
                                that gap widens every quarter.
                            </p>
                        </VCol>
                    </VRow>

                    <VRow
                        justify="center"
                        class="mt-8"
                    >
                        <VCol
                            cols="12"
                            lg="10"
                        >
                            <div class="compare reveal-on-scroll">
                                <div class="compare__col compare__col--market">
                                    <h3 class="compare__title">
                                        Sold separately elsewhere
                                    </h3>
                                    <p class="compare__note">
                                        {{ marketCategoryCount }} categories, each with its own contract, seat count and renewal date
                                    </p>
                                    <ul class="compare__list">
                                        <li
                                            v-for="cat in marketCategories"
                                            :key="cat.id"
                                        >
                                            {{ cat.label }}
                                        </li>
                                    </ul>
                                </div>
                                <div class="compare__col compare__col--vulnetix">
                                    <h3 class="compare__title">
                                        Our one binary, AGPL-3.0
                                    </h3>
                                    <p class="compare__note">
                                        No seat count, no licence key, no telemetry requirement
                                    </p>
                                    <ul class="compare__list compare__list--cmd">
                                        <li
                                            v-for="row in cliCoverage"
                                            :key="row.command"
                                        >
                                            <code>{{ row.command }}</code>
                                            <span>{{ row.covers }}</span>
                                        </li>
                                    </ul>
                                </div>
                            </div>
                            <p class="compare__footnote reveal-on-scroll">
                                Anyone can run it against anything, today, without talking to us. What we sell is the
                                intelligence it queries and the platform that keeps the answers current.
                            </p>
                        </VCol>
                    </VRow>
                </VContainer>
            </section>

            <!-- 5b. What the corrected data is for: Software Factory -->
            <section
                :id="MISSION_FIX.id"
                class="band band--dark"
            >
                <VContainer>
                    <VRow justify="center">
                        <VCol
                            cols="12"
                            lg="8"
                            class="text-center"
                        >
                            <p class="eyebrow eyebrow--light reveal-on-scroll">
                                {{ MISSION_FIX.eyebrow }}
                            </p>
                            <h2 class="section-headline-light reveal-on-scroll">
                                {{ MISSION_FIX.h2 }}
                            </h2>
                            <p
                                v-for="para in MISSION_FIX.paragraphs"
                                :key="para"
                                class="band-copy band-copy--light band-copy--centred reveal-on-scroll"
                            >
                                {{ para }}
                            </p>
                            <div class="band-actions band-actions--centred reveal-on-scroll">
                                <RouterLink
                                    :to="MISSION_FIX.link.to"
                                    class="btn-outline"
                                    @click="ga4.trackEvent('cta_click', { button_location: 'mission_software_factory', button_text: MISSION_FIX.link.label, page: 'mission' })"
                                >
                                    {{ MISSION_FIX.link.label }}
                                </RouterLink>
                            </div>
                        </VCol>
                    </VRow>
                </VContainer>
            </section>

            <!-- 6. Raising all boats -->
            <section
                id="raising-all-boats"
                class="band band--cream"
            >
                <VContainer>
                    <VRow justify="center">
                        <VCol
                            cols="12"
                            lg="9"
                            class="text-center"
                        >
                            <p class="eyebrow reveal-on-scroll">
                                Raising all boats
                            </p>
                            <h2 class="section-headline reveal-on-scroll">
                                We would rather the whole field improve
                            </h2>
                        </VCol>
                    </VRow>
                    <VRow
                        justify="center"
                        class="mt-6"
                    >
                        <VCol
                            cols="12"
                            lg="10"
                        >
                            <div class="boats-grid">
                                <div class="boats-card reveal-on-scroll">
                                    <VIcon
                                        size="22"
                                        class="boats-card__icon"
                                    >
                                        mdi-account-group-outline
                                    </VIcon>
                                    <h3 class="boats-card__title">
                                        Free means free
                                    </h3>
                                    <p class="boats-card__copy">
                                        The <RouterLink to="/features/community" class="free-tier-link">Community tier</RouterLink> is rate-limited, not trial-limited. It does not expire, and it
                                        does not ask for a card. The code scanner is AGPL-3.0, the SSVC SDKs are MIT, the
                                        agent plugin is Apache-2.0, and the malware STIX feeds are public files with
                                        checksums beside them.
                                    </p>
                                </div>
                                <div class="boats-card reveal-on-scroll">
                                    <VIcon
                                        size="22"
                                        class="boats-card__icon"
                                    >
                                        mdi-handshake-outline
                                    </VIcon>
                                    <h3 class="boats-card__title">
                                        Better data as a component
                                    </h3>
                                    <p class="boats-card__copy">
                                        Most security vendors are downstream of the same broken feeds we are. Rather than
                                        compete on who cleans them privately, we license the corrected data as a drop-in
                                        component. A scanner that ships better answers because it consumes better data is
                                        a win we are happy to fund.
                                    </p>
                                </div>
                                <div class="boats-card reveal-on-scroll">
                                    <VIcon
                                        size="22"
                                        class="boats-card__icon"
                                    >
                                        mdi-file-document-multiple-outline
                                    </VIcon>
                                    <h3 class="boats-card__title">
                                        Specifications, not moats
                                    </h3>
                                    <p class="boats-card__copy">
                                        CRIT went to the IETF rather than into our schema. Our rule packs are OPA and
                                        Rego, readable by anything that speaks them. When we needed a format that did not
                                        exist, we wrote it down in public so the next tool can implement it too.
                                    </p>
                                </div>
                            </div>
                        </VCol>
                    </VRow>
                </VContainer>
            </section>

            <!-- 7. Closing -->
            <section
                id="close"
                class="band band--dark close-band"
            >
                <VContainer>
                    <VRow justify="center">
                        <VCol
                            cols="12"
                            lg="8"
                            class="text-center"
                        >
                            <h2 class="close-headline reveal-on-scroll">
                                The goal is a field where this argument stops happening
                            </h2>
                            <p class="band-copy band-copy--light band-copy--centred reveal-on-scroll">
                                Where an affected-version range is correct because correct is the default, not because
                                someone paid for it. Vulnesis intends to be the reference other tools check against, and
                                then intends for that to be unremarkable.
                            </p>
                            <div class="band-actions band-actions--centred reveal-on-scroll">
                                <RouterLink
                                    to="/resolve/register"
                                    class="btn-primary btn-primary--lg"
                                    @click="ga4.trackEvent('cta_click', { button_location: 'mission_close', button_text: 'Get a free API key', page: 'mission' })"
                                >
                                    Get a free API key
                                </RouterLink>
                                <RouterLink
                                    to="/request-a-demo"
                                    class="btn-outline"
                                    @click="ga4.trackEvent('cta_click', { button_location: 'mission_close', button_text: 'Request a demo', page: 'mission' })"
                                >
                                    Request a demo
                                </RouterLink>
                            </div>
                            <p class="close-crosslink reveal-on-scroll">
                                Curious who is behind it?
                                <RouterLink
                                    to="/about"
                                    @click="ga4.trackEvent('cta_click', { button_location: 'mission_close', button_text: 'About Vulnesis', page: 'mission' })"
                                >
                                    Meet the team
                                </RouterLink>.
                            </p>
                        </VCol>
                    </VRow>
                </VContainer>
            </section>
        </div>
    </SeoPageLayout>
</template>

<style lang="scss" scoped>
@use "@styles/marketing" as mk;

$dark-bg: var(--vx-ink-2);
$cyan: var(--vx-mint);
$cyan-btn: mk.$mint-on-light;
$cream: var(--vx-cream);
$serif: mk.$display;
$sans: mk.$sans;
$mono: mk.$mono;

.mission-page {
    overflow-x: hidden;
    font-family: $sans;
}

.reveal-on-scroll {
    opacity: 0;
    transform: translateY(30px);
    transition: opacity 0.7s ease, transform 0.7s ease;
    &.revealed { opacity: 1; transform: translateY(0); }
}

// ─── Shared type ─────────────────────────────────────────────────────────────
.eyebrow {
    font-size: 0.75rem;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.08em;
    color: $cyan-btn;
    margin: 0 0 0.75rem;
    &--light { color: $cyan; }
}

.section-headline {
    font-family: $serif;
    font-size: clamp(1.8rem, 3vw, 2.5rem);
    font-weight: 400;
    color: $dark-bg;
    line-height: 1.2;
    margin-bottom: 1.25rem;
}

.section-headline-light {
    font-family: $serif;
    font-size: clamp(1.8rem, 3vw, 2.5rem);
    font-weight: 400;
    color: var(--vx-white);
    line-height: 1.2;
    margin-bottom: 1.25rem;
}

.band-copy {
    font-size: 1.05rem;
    line-height: 1.72;
    color: rgba(0, 0, 0, 0.62);
    max-width: 62ch;
    margin: 0 0 1.1rem;

    &--light { color: rgba(255, 255, 255, 0.68); }
    &--centred { margin-left: auto; margin-right: auto; }
    &:last-of-type { margin-bottom: 0; }
}

.inline-code {
    font-family: $mono;
    font-size: 0.85em;
    background: rgba(0, 0, 0, 0.07);
    padding: 0.1em 0.4em;
    border-radius: 4px;
    color: $dark-bg;
}

.btn-primary {
    display: inline-block;
    padding: 14px 32px;
    border-radius: 8px;
    font-size: 1rem;
    font-weight: 700;
    text-decoration: none;
    background: $cyan;
    color: $dark-bg;
    transition: opacity 0.2s, transform 0.15s;

    &:hover { opacity: 0.88; transform: translateY(-1px); }
    &--lg { padding: 16px 40px; font-size: 1.1rem; }
}

.btn-outline {
    display: inline-block;
    padding: 14px 32px;
    border-radius: 8px;
    font-size: 1rem;
    font-weight: 600;
    text-decoration: none;
    border: 1px solid mk.mint(50%);
    color: $cyan-btn;
    transition: border-color 0.2s, transform 0.15s;

    &:hover { border-color: $cyan; transform: translateY(-1px); }
}

.band--dark .btn-outline {
    color: $cyan;
}

.band-actions {
    display: flex;
    flex-wrap: wrap;
    gap: 0.85rem;
    margin-top: 2rem;

    &--centred { justify-content: center; }
}

// ─── Bands ───────────────────────────────────────────────────────────────────
.band {
    padding: 5.5rem 0;

    @media (max-width: 767px) { padding: 3.5rem 0; }
}

.band--cream {
    background: $cream;
}

.band--dark {
    background: $dark-bg;
}

.band-row {
    row-gap: 3rem;
}

// On desktop the terminal leads; on mobile the copy must come first, so the visual
// column is ordered after the prose regardless of source order.
.band-row--reverse {
    @media (max-width: 1279px) {
        flex-direction: column-reverse;
    }
}

// ─── Hero ────────────────────────────────────────────────────────────────────
.hero-section {
    position: relative;
    background: $dark-bg;
    padding: 5rem 0 5.5rem;
    overflow: hidden;
}

.hero-mesh {
    position: absolute;
    inset: 0;
    background:
        radial-gradient(ellipse 80% 60% at 15% 40%, mk.mint(12%) 0%, transparent 60%),
        radial-gradient(ellipse 60% 50% at 85% 65%, mk.mint(7%) 0%, transparent 50%);
}

.hero-content { position: relative; z-index: 1; }

.hero-headline {
    font-family: $serif;
    font-size: clamp(2.4rem, 5vw, 4rem);
    font-weight: 400;
    line-height: 1.1;
    color: var(--vx-white);
    margin-bottom: 1.5rem;

    .text-accent { color: mk.$on-dark-faint; }
}

.hero-sub {
    font-size: clamp(1rem, 1.6vw, 1.15rem);
    color: rgba(255, 255, 255, 0.65);
    line-height: 1.7;
    max-width: 62ch;
    margin: 0;
}

// ─── Terminal (markup shared with the feature pages) ─────────────────────────
.terminal-window {
    border-radius: 12px;
    overflow: hidden;
    background: var(--vx-ink-3);
    border: 1px solid rgba(255, 255, 255, 0.08);
    box-shadow: 0 24px 70px rgba(5, 8, 13, 0.22);
    font-family: $mono;
    font-size: 0.8rem;
    line-height: 1.75;
}

.terminal-bar {
    display: flex;
    align-items: center;
    gap: 6px;
    padding: 10px 16px;
    background: rgba(255, 255, 255, 0.04);
    border-bottom: 1px solid rgba(255, 255, 255, 0.06);
}

.dot {
    width: 10px;
    height: 10px;
    border-radius: 50%;

    &.red { background: var(--vx-coral); }
    &.yellow { background: var(--vx-mint); }
    &.green { background: var(--vx-mint-light); }
}

.terminal-url {
    margin-left: 10px;
    font-size: 0.72rem;
    color: rgba(255, 255, 255, 0.35);
}

.terminal-body {
    padding: 20px 24px;
    margin: 0;
    color: var(--vx-bone);
    overflow-x: auto;
    white-space: pre;

    code {
        color: inherit;
        background: transparent;
        padding: 0;
        border-radius: 0;
        font-size: inherit;
    }
}

.t-prompt { color: var(--vx-mint-light); }
.t-cmd    { color: $cyan; font-weight: 600; }
.t-dim    { color: mk.$on-dark-faint; }
.t-ok     { color: var(--vx-mint-light); }
.t-err    { color: var(--vx-coral); }
.t-warn   { color: var(--vx-sand-amber); }
.t-key    { color: var(--vx-sand); }
.t-str    { color: var(--vx-mint-light); }
.t-num    { color: var(--vx-violet); }

// ─── Open format cards ───────────────────────────────────────────────────────
.format-grid {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 1rem;

    @media (max-width: 959px) { grid-template-columns: repeat(2, 1fr); }
    @media (max-width: 599px) { grid-template-columns: 1fr; }
}

.format-card {
    padding: 1.35rem 1.25rem;
    background: var(--vx-white);
    border: 1px solid color-mix(in srgb, var(--vx-mint-strong) 22%, transparent);
    border-radius: 12px;
    transition: transform 0.2s ease, box-shadow 0.2s ease;

    &:hover {
        transform: translateY(-3px);
        box-shadow: 0 12px 32px rgba(11, 17, 26, 0.09);
    }
}

.format-card__icon {
    color: $cyan-btn;
    margin-bottom: 0.65rem;
}

.format-card__name {
    margin: 0 0 0.15rem;
    color: $dark-bg;
    font-size: 1rem;
    font-weight: 700;
}

.format-card__spec {
    margin: 0 0 0.6rem;
    color: $cyan-btn;
    font-family: $mono;
    font-size: 0.72rem;
}

.format-card__role {
    margin: 0;
    color: rgba(0, 0, 0, 0.58);
    font-size: 0.85rem;
    line-height: 1.55;
}

// ─── Sold separately vs one binary ───────────────────────────────────────────
.compare {
    display: grid;
    grid-template-columns: 1fr 1.35fr;
    gap: 1.25rem;

    @media (max-width: 959px) { grid-template-columns: 1fr; }
}

.compare__col {
    padding: 1.75rem 1.6rem;
    border-radius: 14px;
}

.compare__col--market {
    background: rgba(255, 255, 255, 0.03);
    border: 1px solid rgba(255, 255, 255, 0.09);
}

.compare__col--vulnetix {
    background: mk.mint(6%);
    border: 1px solid mk.mint(28%);
}

.compare__title {
    margin: 0 0 0.35rem;
    color: var(--vx-white);
    font-size: 1.05rem;
    font-weight: 700;
}

.compare__note {
    margin: 0 0 1.25rem;
    color: rgba(255, 255, 255, 0.45);
    font-size: 0.82rem;
    line-height: 1.5;
}

.compare__list {
    list-style: none;
    padding: 0;
    margin: 0;
    display: grid;
    gap: 0.5rem;

    li {
        color: rgba(255, 255, 255, 0.62);
        font-size: 0.88rem;
        line-height: 1.5;
    }
}

.compare__list--cmd li {
    display: grid;
    grid-template-columns: minmax(0, 15rem) 1fr;
    gap: 0.75rem;
    align-items: baseline;

    @media (max-width: 599px) { grid-template-columns: 1fr; gap: 0.15rem; }

    code {
        color: $cyan;
        background: transparent;
        padding: 0;
        font-family: $mono;
        font-size: 0.82rem;
        white-space: nowrap;
    }

    span { color: rgba(255, 255, 255, 0.55); }
}

.compare__footnote {
    margin: 1.75rem auto 0;
    max-width: 68ch;
    text-align: center;
    color: rgba(255, 255, 255, 0.5);
    font-size: 0.92rem;
    line-height: 1.65;
}

// ─── Raising all boats ───────────────────────────────────────────────────────
.boats-grid {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 1.25rem;

    @media (max-width: 959px) { grid-template-columns: 1fr; }
}

.boats-card {
    padding: 1.75rem 1.6rem;
    background: var(--vx-white);
    border: 1px solid color-mix(in srgb, var(--vx-mint-strong) 20%, transparent);
    border-radius: 14px;
}

.boats-card__icon {
    color: $cyan-btn;
    margin-bottom: 0.75rem;
}

.boats-card__title {
    margin: 0 0 0.6rem;
    color: $dark-bg;
    font-size: 1.05rem;
    font-weight: 700;
}

.boats-card__copy {
    margin: 0;
    color: rgba(0, 0, 0, 0.6);
    font-size: 0.92rem;
    line-height: 1.65;
}

// ─── Close ───────────────────────────────────────────────────────────────────
.close-band {
    padding: 6rem 0;
}

.close-headline {
    font-family: $serif;
    font-size: clamp(2rem, 4vw, 3.2rem);
    font-weight: 400;
    color: var(--vx-white);
    line-height: 1.12;
    margin: 0 auto 1.5rem;
    max-width: 24ch;
}

.close-crosslink {
    margin: 2.25rem 0 0;
    color: rgba(255, 255, 255, 0.45);
    font-size: 0.92rem;

    a {
        color: $cyan;
        text-decoration: none;

        &:hover { text-decoration: underline; }
    }
}
</style>
