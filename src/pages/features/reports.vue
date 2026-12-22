<script setup lang="ts">
import SeoPageLayout from '@/components/SeoPageLayout.vue'
import { useGA4 } from '@shared/ga4-client'
import { nextTick, onMounted, onUnmounted } from 'vue'
import MarketingShowcase, { type ShowcaseShot } from '@/components/marketing/marketing-showcase.vue'
import GetDemoButton from '@/components/marketing/GetDemoButton.vue'
import MkBand from '@/components/marketing/mk-band.vue'
import MkCta from '@/components/marketing/mk-cta.vue'
import MkHero from '@/components/marketing/mk-hero.vue'
import { DOCS } from '@/shared/docs-links'

const queueShots: ShowcaseShot[] = [
    { name: 'eu-ai-act-inspector-spot', theme: 'light', width: 2400, height: 1688, alt: 'The EU AI Act report in the light theme. A readiness figure and status filter sit above a list of obligations, with the first obligation open in the inspector showing its requirement, why it has its status, the evidence found and the gaps to close.' },
    { name: 'eu-ai-act-inspector-spot', theme: 'dark', width: 2400, height: 1688, alt: 'The same EU AI Act report in the dark theme, with the first obligation open in the inspector beside the list of obligations.' },
]
const ga4 = useGA4()

const observeReveal = (): void => {
    const observer = new IntersectionObserver(entries => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.classList.add('revealed')
                observer.unobserve(entry.target)
            }
        })
    }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' })

    document.querySelectorAll('.reveal-on-scroll').forEach(el => observer.observe(el))
}

onMounted(() => {
    ga4.trackPageView('/features/reports')
    nextTick(() => observeReveal())

    const script = document.createElement('script')

    script.type = 'application/ld+json'
    script.textContent = JSON.stringify({
        '@context': 'https://schema.org',
        '@type': 'WebPage',
        '@id': 'https://www.vulnes.is/features/reports#webpage',
        name: 'Reports',
        description:
            'Ten exec-ready reports built from the daily security work: EU AI Act, NIST AI RMF, ISO 42001, ISO 27001, OWASP Top 10, OWASP DSOMM, PCI DSS, Scan Coverage, Exposure and Remediation Performance, and the EU Cyber Resilience Act.',
        url: 'https://www.vulnes.is/features/reports',
        isPartOf: { '@id': 'https://www.vulnes.is/#website' },
        about: ['Compliance reporting', 'Security posture reporting', 'GRC evidence', 'CTEM'],
    })
    document.head.appendChild(script)
})

onUnmounted(() => {
    const script = document.head.querySelector('script[type="application/ld+json"]')

    if (script) script.remove()
})

const trackCta = (action: string): void => {
    ga4.trackEvent('cta_click', { button_location: 'reports', action })
}

const trackCrossLink = (target: string): void => {
    ga4.trackInteraction('cross_link_click', 'navigation', target)
}

const trackReveal = (report: string): void => {
    ga4.trackInteraction('report_deep_dive_opened', 'engagement', report)
}

// The three things every report shares, surfaced as overview cards.
const principles = [
    {
        icon: 'mdi-calendar-sync-outline',
        eyebrow: 'Continuous',
        title: 'Evidence, not a quarterly scramble',
        blurb: 'Every report is period-scoped and built from the findings, SBOMs, firewall telemetry and triage decisions your teams already produce day to day. Audit season stops being an archaeology dig.',
    },
    {
        icon: 'mdi-source-repository-multiple',
        eyebrow: 'Scoped',
        title: 'Org-wide, or the repositories that matter',
        blurb: 'Keep a report estate-wide for a board read, or narrow it to the repositories in scope for a specific assessment. The same machine-derived signals fill in either way.',
    },
    {
        icon: 'mdi-file-export-outline',
        eyebrow: 'Portable',
        title: 'Exportable, machine and human',
        blurb: 'Take the report as a rendered PDF for leadership, framework-agnostic OSCAL JSON for a GRC tool, or an evidence bundle (SBOM, VEX, CVE data) for an assessor. One workspace, many audiences.',
    },
]

// The 10 reports (the ComplianceFramework set). label/standard mirror
// ComplianceReportFrame.vue FRAMEWORK_EMPTY_STATES; each deep-links to its
// live report page under /resolve/*.
const regulatoryReports = [
    {
        key: 'eu_ai_act',
        icon: 'mdi-gavel',
        label: 'EU AI Act',
        standard: 'Regulation (EU) 2024/1689',
        to: '/resolve/eu-ai-act',
        shot: 'https://vulnes.is/marketing/images/eu-ai-act-overview-spot-light.webp',
        proves: 'That AI systems in your estate are inventoried, risk-monitored, and carry post-market evidence.',
        body: 'Starts from AI-BOM discovery (every AI SDK, model and coding agent touching a project) and scanner findings, then maps them onto the Act\'s articles: system inventory, risk monitoring, logging, human oversight and post-market obligations. Where an article needs a human decision, the control stays visible and ready for a manual note rather than being silently marked satisfied.',
        niche: 'One control card per Article, each stamped "evidence input, not a legal determination". The AI-BOM feeding it anchors on the SDK call itself (model=, deployment_name=) instead of a fixed model list, so tomorrow\'s models are still inventoried, and it reads environment-variable names, never their values.',
    },
    {
        key: 'nist_ai_rmf',
        icon: 'mdi-shield-search',
        label: 'NIST AI RMF',
        standard: 'NIST AI Risk Management Framework 1.0',
        to: '/resolve/nist-ai-rmf',
        shot: 'https://vulnes.is/marketing/images/nist-ai-rmf-overview-spot-light.webp',
        proves: 'That AI risk is being governed, mapped, measured and managed in one period-scoped workspace.',
        body: 'Maps AI inventory, risk signals and uploaded evidence onto the four RMF functions (Govern, Map, Measure, Manage) so review gaps surface early instead of at the deadline. AI Firewall telemetry (guardrails, model policy, request and block counts) feeds the Govern and Measure functions where a live control exists to point at.',
        niche: 'Each subcategory renders as an outcome statement filed under its RMF function header, with status derived from the evidence found for the period. The AI Firewall is an OpenAI-compatible gateway with bring-your-own-key, so its guardrail and block counts become Govern and Measure evidence without the provider key ever leaving the server.',
    },
    {
        key: 'iso_42001',
        icon: 'mdi-certificate-outline',
        label: 'ISO/IEC 42001',
        standard: 'ISO/IEC 42001:2023',
        to: '/resolve/iso-42001',
        shot: 'https://vulnes.is/marketing/images/iso-42001-overview-spot-light.webp',
        proves: 'That your AI management system has collected evidence before policy review or audit prep.',
        body: 'Combines AI asset data, controls evidence and manual attachments into an exportable report aligned to the 42001 Annex A controls. Built for the run-up to an internal assurance review or a certification audit, so the evidence is assembled continuously rather than reconstructed in a rush.',
        niche: 'Cards are organised by Annex A control category, and the report deliberately shows only the artifact-backed controls: it calls out that management-system clauses 4-10 are process-based and cannot be evidenced by inventory alone, so it never overstates its own coverage.',
    },
    {
        key: 'owasp_top_10',
        icon: 'mdi-format-list-numbered',
        label: 'OWASP Top 10',
        standard: 'OWASP Top 10:2025',
        to: '/resolve/owasp-top-10',
        shot: 'https://vulnes.is/marketing/images/owasp-top-ten-2025-screenshot.png',
        proves: 'A repeatable weakness-posture read across your findings, grouped the way developers think.',
        body: 'Groups relevant findings by OWASP category using a CWE-to-category map, and leaves unmapped issues visible for follow-up rather than dropping them. Status semantics are gap-oriented: an open finding is a gap in that category, so the report reads as a live posture, not a one-time snapshot.',
        niche: 'Findings map through CWE and its descendants, each category carries a severity chip row and a collapsible attack-scenarios panel, and a dedicated "Unmapped weaknesses" panel counts every finding with no CWE and deep-links the stray CWEs into findings search, so nothing is silently dropped.',
    },
    {
        key: 'pci_dss',
        icon: 'mdi-credit-card-check-outline',
        label: 'PCI DSS',
        standard: 'PCI DSS v4.0.1, Report on Compliance',
        to: '/resolve/pci-dss',
        shot: 'https://vulnes.is/marketing/images/pci-dss-v4.0.1-screenshot.png',
        proves: 'A ROC-style workspace for control assessment, evidence collection and assessor notes.',
        body: 'Pre-seeds the PCI DSS requirements and links the telemetry Vulnesis can prove automatically (scanning cadence, malware and firewall controls, severity buckets), while leaving manual controls ready for evidence upload. An assessor sets the finding and method per requirement; prefilled controls carry a marker until a human replaces them, so nothing reads as assessed when it was only seeded.',
        niche: 'The full v4.0.1 catalogue is seeded as accordion families with an assessed/total count, per-requirement finding and method selects, compensating-control and customized-approach tracking, and verbatim reporting-instruction fields. A "Prefilled from telemetry" robot chip marks every auto-seeded requirement and clears the instant a human edits it.',
    },
    {
        key: 'eu_cra',
        icon: 'mdi-shield-lock-outline',
        label: 'EU Cyber Resilience Act',
        standard: 'Regulation (EU) 2024/2847',
        to: '/resolve/eu-cra',
        shot: 'https://vulnes.is/marketing/images/eu-cra-overview-spot-light.webp',
        proves: 'CRA readiness across vulnerability handling, SBOM coverage, disclosure and lifecycle controls.',
        body: 'Maps machine-derived signals onto the CRA controls where they exist: vulnerability handling and remediation cadence, SBOM coverage, CBOM-driven quantum posture, and the 24-hour reporting exposure for open exploited vulnerabilities. Disclosure and distribution evidence that only a human can attest stays flagged for manual proof.',
        niche: 'Opens on the live CRA deadline clock and renders a dedicated SBOM evidence table per product. Its CBOM feed classifies each algorithm\'s post-quantum posture on the NIST 0-6 quantum-security scale and carries a per-jurisdiction approval matrix (NIST, CNSA 2.0, BSI, ACSC and more), reading certificate and key metadata only, never key bytes.',
    },
    {
        key: 'iso_27001',
        icon: 'mdi-certificate-outline',
        label: 'ISO 27001',
        standard: 'ISO/IEC 27001:2022',
        to: '/resolve/iso-27001',
        shot: 'https://vulnes.is/marketing/images/iso-27001-overview-spot-light.webp',
        proves: 'A Statement of Applicability where every Annex A control carries a decision, a justification and its evidence.',
        body: 'Covers all 93 Annex A controls across the four themes plus the clause 4 to 10 management-system requirements. Vulnesis prefills the controls its telemetry genuinely evidences (A.8.8 technical vulnerabilities, A.8.7 malware, A.8.9 configuration, A.8.24 cryptography, A.8.28 secure coding and more) and leaves the physical and people controls ready for manual evidence or an exclusion justification.',
        niche: 'Leads with a completion tracker rather than a status pie: how many controls are decided, how many of those are actually justified, and the two audit blockers (exclusions without a reason, prefills nobody reviewed). Each control lists the OWASP DSOMM activities mapped to it, and the controls the DSOMM mapping never reaches are named rather than implied.',
    },
    {
        key: 'owasp_dsomm',
        icon: 'mdi-stairs-up',
        label: 'OWASP DSOMM',
        standard: 'OWASP DevSecOps Maturity Model',
        to: '/resolve/owasp-dsomm',
        shot: 'https://vulnes.is/marketing/images/owasp-dsomm-overview-spot-light.webp',
        proves: 'DevSecOps maturity per dimension against the target level your team actually committed to.',
        body: 'Scores 193 activities across 5 dimensions and 19 areas at maturity levels 1 to 5. Targets are configurable per dimension and per area, so a gap means "below the level we committed to" rather than "below level 5". Vulnesis prefills the activities its telemetry proves (SBOM, SCA, SAST, secrets, malware, MTTR, SLA attainment, fix rate) and leaves culture, process and training activities to the assessor.',
        niche: 'A maturity radar plots attained score against target ring by dimension, or by all 19 areas, over a dimension-by-level heatmap. Every activity carries its ISO 27001:2022 Annex A anchor from the upstream mapping, its OWASP SAMM reference and its prerequisite activities, and the 15 activities with no ISO anchor are listed with the upstream reason.',
    },
]

const operationalReports = [
    {
        key: 'coverage',
        icon: 'mdi-radar',
        label: 'Scan Coverage',
        standard: 'Vulnesis Scan Coverage',
        to: '/resolve/coverage',
        shot: 'https://vulnes.is/marketing/images/coverage-overview-spot-light.webp',
        proves: 'What scanner and subsystem coverage actually exists across repositories and uploads.',
        body: 'Classifies every input (repository scans, uploads, ingestion snapshots) into a coverage taxonomy and, critically, keeps unclassified runs visible instead of hiding them. The answer to "are we even scanning that?" is a report, not a guess, and the gaps are the point.',
        niche: 'An enabled scanner that finds nothing still submits an empty run, so the report tells "clean, zero findings" apart from "never scanned": a scanner only goes silent when you explicitly disable it. Unclassified runs stay on screen with their run UUID and reason rather than vanishing.',
    },
    {
        key: 'exposure',
        icon: 'mdi-chart-timeline-variant',
        label: 'Exposure and Remediation Performance',
        standard: 'CTEM-aligned',
        to: '/resolve/exposure',
        shot: 'https://vulnes.is/marketing/images/exposure-report-screenshot.png',
        proves: 'Open exposure, triage progress, remediation pace and backlog pressure for a period.',
        body: 'Derives the report from finding state, SLA signals, package firewall activity and remediation metrics: mean time to remediate against your triage policy, KEV and aging pressure, exploitation velocity and supply-chain signal, with MITRE ATT&CK technique context joined in. A CTEM-aligned operational view of whether the program is actually reducing risk.',
        niche: 'Time-series charts and KPI tiles (open KEV, critical MTTR in days, firewall blocks, triaged) sit beside a MITRE ATT&CK panel that maps open findings to techniques and tactics, each linking out to the ATT&CK entry. Every finding behind it carries EPSS percentile, SSVC decision and tree-sitter reachability, and its open→resolved trail is timestamped by auto-reconciliation.',
    },
]

// Cross-cutting mechanics that apply to all ten.
const mechanics = [
    {
        icon: 'mdi-calendar-range',
        title: 'Period and scope, set once',
        body: 'Choose the reporting window and whether the report is org-wide or narrowed to specific repositories. Every control, finding and evidence item inherits that boundary.',
    },
    {
        icon: 'mdi-seed-outline',
        title: 'Controls pre-seeded, never faked',
        body: 'Frameworks with a fixed control catalogue (PCI DSS especially) are pre-seeded so you start with the real requirement list. Seeded controls carry a marker until a human assesses them, so the report never overstates its own maturity.',
    },
    {
        icon: 'mdi-firewall',
        title: 'Live telemetry feeds the controls',
        body: 'Package Firewall and AI Firewall activity, scanner cadence and finding severity feed the controls that have a machine signal. Presence of a control never auto-upgrades a status to satisfied on its own, it only rescues a gap to partial where the evidence supports it.',
    },
    {
        icon: 'mdi-download-box-outline',
        title: 'Export for every audience',
        body: 'A rendered PDF for the board, framework-agnostic OSCAL assessment-results JSON for a GRC platform, and a streamed evidence .zip for an assessor. That bundle carries the machine documents behind the report: VEX (OpenVEX and triage-derived), SBOM (CycloneDX and SPDX), CBOM, AI-BOM, cvelistv5 records for every referenced CVE, and a STIX 2.1 bundle of the report\'s malware IOCs, each with SHA-256 sums.',
    },
]
</script>

<template>
    <SeoPageLayout
        title="Reports: ten exec-ready reports, built from the daily work"
        description="Ten exec-ready reports produced continuously from your findings, SBOMs, firewall telemetry and triage decisions: EU AI Act, NIST AI RMF, ISO 42001, ISO 27001, OWASP Top 10, OWASP DSOMM, PCI DSS, Scan Coverage, Exposure and Remediation Performance, and the EU Cyber Resilience Act. Period-scoped, org-wide or per-repository, exportable as PDF, OSCAL and evidence bundles."
        keywords="compliance reports, security reporting, exec-ready reports, board reporting, GRC, EU AI Act, Regulation 2024/1689, NIST AI RMF, ISO 42001, ISO/IEC 42001, OWASP Top 10, OWASP Top 10 2025, PCI DSS, PCI DSS v4.0.1, ROC, Report on Compliance, scan coverage, exposure report, remediation performance, CTEM, EU Cyber Resilience Act, EU CRA, Regulation 2024/2847, OSCAL, evidence bundle, SBOM, VEX, AI governance, AI-BOM, CBOM, compliance evidence, audit readiness, Vulnesis"
    >
        <div class="rp">
            <MkHero
                eyebrow="Reports"
                lede="Ten reports, produced continuously from the findings, SBOMs, firewall telemetry and triage decisions your teams already generate. Six map to the regulations and frameworks your auditors ask about; two are native operational reads on coverage and remediation performance. All of them are period-scoped, org-wide or per-repository, and exportable for the board, a GRC tool, or an assessor."
                :docs-href="DOCS.compliance"
                docs-label="Compliance report docs"
                docs-track="docs_reports"
            >
                <template #title>
                    Exec-ready reports,
                    <em>built from the daily work.</em>
                </template>
                <template #actions>
                    <GetDemoButton location="reports_hero" />
                    <a
                        href="#reports"
                        class="mk-hero-btn mk-hero-btn--mint"
                        @click="trackCta('hero_reports')"
                    >
                        See all ten reports
                    </a>
                </template>
            </MkHero>

            <!-- Overview / principles -->
            <MkBand class="rp-overview">
                <p class="rp-overview__lead mk-lede">
                    "Track performance, decisions and compliance" is the fourth step of the
                    Vulnesis loop, and it is where most tools quietly hand you a CSV and wish
                    you luck. Reporting here is a first-class output: the same data that drives
                    scanning, prioritisation and remediation is what fills the reports, so the
                    board deck and the assessor's evidence come from the work, not a separate
                    quarterly effort.
                </p>

                <div class="mk-g3 rp-overview__cards">
                    <div
                        v-for="p in principles"
                        :key="p.eyebrow"
                        class="rp-principle mk-card reveal-on-scroll"
                    >
                        <VIcon
                            :icon="p.icon"
                            size="24"
                            class="rp-principle__icon"
                        />
                        <span class="mk-card__ey">{{ p.eyebrow }}</span>
                        <h3 class="mk-card__title rp-principle__title">
                            {{ p.title }}
                        </h3>
                        <p class="mk-card__desc rp-principle__blurb">
                            {{ p.blurb }}
                        </p>
                    </div>
                </div>
            </MkBand>

            <!-- Regulatory reports -->
            <MkBand
                id="reports"
                class="rp-group"
            >
                <div class="mk-head">
                    <span class="mk-ey">Six regulatory and framework reports</span>
                    <h2 class="mk-h2">
                        Map to the standard your auditors ask about.
                    </h2>
                    <p class="mk-lede">
                        Each one is a period-scoped workspace that pulls in the machine-derived
                        evidence Vulnesis can prove and leaves the human-attested controls visible
                        and ready. Open any report to see it live.
                    </p>
                </div>

                <div class="mk-g2 rp-cards">
                    <RouterLink
                        v-for="r in regulatoryReports"
                        :key="r.key"
                        :to="r.to"
                        class="rp-report reveal-on-scroll"
                        @click="trackReveal(r.key); trackCrossLink(r.to)"
                    >
                        <div class="rp-shot mk-frame">
                            <div class="mk-frame__bar">
                                <i />
                                <i />
                                <i />
                            </div>
                            <img
                                :src="r.shot"
                                :alt="`${r.label} report in the Resolve Platform, with its chart panel open above the queue and inspector`"
                                class="rp-shot__img"
                                loading="lazy"
                                :width="r.shot.endsWith('.png') ? 1908 : 2400"
                                :height="r.shot.endsWith('.png') ? 1094 : 1688"
                            >
                        </div>
                        <div class="rp-report__head">
                            <VIcon
                                :icon="r.icon"
                                size="22"
                                class="rp-report__icon"
                            />
                            <div>
                                <h3 class="rp-report__title">
                                    {{ r.label }}
                                </h3>
                                <span class="rp-report__standard">{{ r.standard }}</span>
                            </div>
                        </div>
                        <p class="rp-report__proves">
                            <span>Proves</span> {{ r.proves }}
                        </p>
                        <p class="rp-report__body">
                            {{ r.body }}
                        </p>
                        <p class="rp-report__niche">
                            <VIcon
                                size="15"
                                class="rp-report__niche-icon"
                            >
                                mdi-magnify-scan
                            </VIcon>
                            <span>{{ r.niche }}</span>
                        </p>
                        <span class="rp-report__more">
                            Open the report <VIcon
                                size="15"
                                class="ms-1"
                            >mdi-arrow-right</VIcon>
                        </span>
                    </RouterLink>
                </div>
            </MkBand>

            <!-- Operational reports -->
            <MkBand
                tone="ink"
                class="rp-group rp-group--alt"
            >
                <div class="mk-head">
                    <span class="mk-ey mk-ey--mint">Two native operational reports</span>
                    <h2 class="mk-h2 mk-h2--on-dark">
                        The reads no framework gives you.
                    </h2>
                    <p class="mk-lede mk-lede--on-dark">
                        Not every question leadership asks is a regulation. These two answer "are we
                        actually scanning everything?" and "is the program reducing risk?", straight
                        from the same data.
                    </p>
                </div>

                <div class="mk-g2 rp-cards">
                    <RouterLink
                        v-for="r in operationalReports"
                        :key="r.key"
                        :to="r.to"
                        class="rp-report rp-report--dark reveal-on-scroll"
                        @click="trackReveal(r.key); trackCrossLink(r.to)"
                    >
                        <div class="rp-shot mk-frame mk-frame--dark">
                            <div class="mk-frame__bar">
                                <i />
                                <i />
                                <i />
                            </div>
                            <img
                                :src="r.shot"
                                :alt="`${r.label} report in the Resolve Platform, with its chart panel open above the queue and inspector`"
                                class="rp-shot__img"
                                loading="lazy"
                                :width="r.shot.endsWith('.png') ? 1908 : 2400"
                                :height="r.shot.endsWith('.png') ? 1094 : 1688"
                            >
                        </div>
                        <div class="rp-report__head">
                            <VIcon
                                :icon="r.icon"
                                size="22"
                                class="rp-report__icon"
                            />
                            <div>
                                <h3 class="rp-report__title">
                                    {{ r.label }}
                                </h3>
                                <span class="rp-report__standard">{{ r.standard }}</span>
                            </div>
                        </div>
                        <p class="rp-report__proves">
                            <span>Proves</span> {{ r.proves }}
                        </p>
                        <p class="rp-report__body">
                            {{ r.body }}
                        </p>
                        <p class="rp-report__niche">
                            <VIcon
                                size="15"
                                class="rp-report__niche-icon"
                            >
                                mdi-magnify-scan
                            </VIcon>
                            <span>{{ r.niche }}</span>
                        </p>
                        <span class="rp-report__more">
                            Open the report <VIcon
                                size="15"
                                class="ms-1"
                            >mdi-arrow-right</VIcon>
                        </span>
                    </RouterLink>
                </div>
            </MkBand>

            <!-- Work the queue: one report, both themes -->
            <MarketingShowcase
                id="work-the-queue"
                :shots="queueShots"
                tone="sand"
            />

            <!-- Cross-cutting mechanics -->
            <MkBand class="rp-mechanics">
                <div class="mk-head">
                    <span class="mk-ey">How every report works</span>
                    <h2 class="mk-h2">
                        One harness, ten outputs.
                    </h2>
                    <p class="mk-lede">
                        The reports are not ten bespoke exports bolted on. They share one engine, so
                        the mechanics below hold for all of them, and adding the next framework means
                        adding a mapping, not a product.
                    </p>
                </div>

                <div class="mk-g2 rp-mech-grid">
                    <div
                        v-for="m in mechanics"
                        :key="m.title"
                        class="rp-mech mk-card reveal-on-scroll"
                    >
                        <VIcon
                            :icon="m.icon"
                            size="22"
                            class="rp-mech__icon"
                        />
                        <div>
                            <h3 class="rp-mech__title">
                                {{ m.title }}
                            </h3>
                            <p class="rp-mech__body">
                                {{ m.body }}
                            </p>
                        </div>
                    </div>
                </div>

                <p class="rp-mechanics__note mk-body mk-body--lead">
                    Read the launch write-up in the
                    <RouterLink
                        to="/articles/announcing-reports"
                        class="rp-inline-link"
                        @click="trackCrossLink('/articles/announcing-reports')"
                    >
                        Reports announcement
                    </RouterLink>, or see how the evidence gets there via the
                    <RouterLink
                        to="/features/code-scanner"
                        class="rp-inline-link"
                        @click="trackCrossLink('/features/code-scanner')"
                    >
                        Code Scanner
                    </RouterLink>.
                </p>
            </MkBand>

            <MkCta
                eyebrow="Reports"
                lede="See all ten reports fill from your own findings, SBOMs and firewall telemetry."
                location="reports_bottom"
                secondary-text="See pricing"
                secondary-to="/pricing"
                :docs-href="DOCS.compliance"
                docs-label="Compliance report documentation"
                docs-track="docs_reports_footer"
            >
                <template #title>
                    Give leadership a live read, and the assessor <em>their evidence.</em>
                </template>
            </MkCta>
        </div>
    </SeoPageLayout>
</template>

<style scoped lang="scss">
@use "@styles/marketing" as mk;

.rp {
    @include mk.root;
    @include mk.all;
    @include mk.reveal;
}

.rp-overview__lead { margin: 0 0 40px; }

.rp-principle {
    display: flex;
    flex-direction: column;

    &__icon { color: var(--vx-mint-strong); margin-bottom: 14px; }
    &__title { margin: 8px 0 0; }
    &__blurb { margin: 6px 0 0; font-size: 14px; }
}

// A report card: a framed capture above its title, what it proves and the detail.
.rp-report {
    display: flex;
    flex-direction: column;
    gap: 14px;
    height: 100%;
    padding: 22px;
    border-radius: 14px;
    background: var(--vx-white);
    border: 1px solid mk.$hair-soft;
    color: var(--vx-ink);
    text-decoration: none;
    transition: transform 0.2s ease, box-shadow 0.2s ease;

    &:hover { transform: translateY(-2px); box-shadow: var(--shadow-pop); }
    &:focus-visible { outline: 2px solid var(--vx-mint-strong); outline-offset: 3px; }

    @media (prefers-reduced-motion: reduce) {
        transition: none;

        &:hover { transform: none; }
    }

    &__head {
        display: flex;
        align-items: flex-start;
        gap: 12px;
    }

    &__icon { color: var(--vx-mint-strong); margin-top: 6px; flex-shrink: 0; }

    &__title {
        font-family: mk.$display;
        font-weight: 400;
        font-size: 30px;
        line-height: 1.1;
        margin: 0;
        color: var(--vx-ink);
    }

    &__standard {
        display: block;
        margin-top: 4px;
        font-family: mk.$mono;
        font-size: 12px;
        letter-spacing: 0.04em;
        color: var(--vx-fg-muted);
    }

    &__proves {
        margin: 0;
        font-size: 15px;
        line-height: 1.55;
        font-weight: 600;
        color: var(--vx-ink);

        span {
            margin-right: 6px;
            font-family: mk.$mono;
            font-size: 11px;
            font-weight: 400;
            letter-spacing: 0.12em;
            text-transform: uppercase;
            color: mk.$mint-on-light;
        }
    }

    &__body {
        margin: 0;
        font-size: 15px;
        line-height: 1.6;
        color: var(--vx-fg-muted);
    }

    &__niche {
        display: flex;
        gap: 8px;
        margin: 0;
        padding: 12px 14px;
        border-radius: 10px;
        background: var(--vx-ink-05);
        font-size: 13px;
        line-height: 1.55;
        color: var(--vx-fg-muted);
    }

    &__niche-icon { color: var(--vx-mint-strong); flex-shrink: 0; margin-top: 2px; }

    &__more {
        display: inline-flex;
        align-items: center;
        margin-top: auto;
        font-weight: 600;
        font-size: 15px;
        color: mk.$mint-on-light;
    }

    &--dark {
        background: var(--vx-ink-2);
        border-color: var(--vx-hairline-on-dark);
        color: var(--vx-bone);

        .rp-report__title { color: var(--vx-cream); }
        .rp-report__standard { color: mk.$on-dark-faint; }
        .rp-report__proves { color: var(--vx-cream); }
        .rp-report__proves span { color: var(--vx-mint); }
        .rp-report__body { color: mk.$on-dark-body; }
        .rp-report__icon, .rp-report__niche-icon { color: var(--vx-mint); }
        .rp-report__more { color: var(--vx-mint); }

        .rp-report__niche {
            background: var(--vx-ink-3);
            color: var(--vx-fg-on-dark-soft);
        }

        &:focus-visible { outline-color: var(--vx-mint); }
    }
}

.rp-shot__img {
    display: block;
    width: 100%;
    height: auto;
}

.rp-mech {
    display: flex;
    gap: 14px;
    align-items: flex-start;

    &__icon { color: var(--vx-mint-strong); flex-shrink: 0; margin-top: 2px; }

    &__title {
        margin: 0 0 6px;
        font-size: 16px;
        font-weight: 600;
        color: var(--vx-ink);
    }

    &__body {
        margin: 0;
        font-size: 14px;
        line-height: 1.6;
        color: var(--vx-fg-muted);
    }
}

.rp-mechanics__note { margin-top: 32px; max-width: 64ch; }

.rp-inline-link {
    font-weight: 600;
    color: mk.$mint-on-light;
    text-decoration: none;

    &:hover { text-decoration: underline; }
}
</style>
