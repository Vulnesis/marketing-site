<script setup lang="ts">
import MkBand from '@/components/marketing/mk-band.vue'
import MkCta from '@/components/marketing/mk-cta.vue'
import MkHero from '@/components/marketing/mk-hero.vue'
import SeoPageLayout from '@/components/SeoPageLayout.vue'
import { articles } from '@shared/articles'
import { useGA4 } from '@shared/ga4-client'
import { useRouter } from 'vue-router'
import MarketingShowcase, { type ShowcaseShot } from '@/components/marketing/marketing-showcase.vue'

const article = articles.find(a => a.slug === `announcing-reports`)

const reportShots: ShowcaseShot[] = [
    { name: 'eu-cra-overview-spot', width: 2400, height: 1688, alt: 'The EU Cyber Resilience Act report in the Resolve Platform. A statutory countdown runs from entry into force to full application, readiness bars show each annex section, and a queue of requirements sits below with the first one open in the inspector.' },
    { name: 'iso-42001-overview-spot', width: 2400, height: 1688, alt: 'The ISO 42001 report in the Resolve Platform. A management system cycle chart sits above the controls queue, with a readiness figure and status filter at the top.' },
]

const ga4 = useGA4()
const router = useRouter()

const openDemo = () => {
    ga4.trackInteraction('demo_dialog_opened', 'engagement', 'article_reports_launch')
    router.push('/request-a-demo')
}

const trackCta = (target: string) => {
    ga4.trackInteraction('cross_link_click', 'navigation', target)
}

const audienceWins = [
    {
        icon: 'mdi-account-tie-outline',
        eyebrow: 'For CISOs and the board',
        title: 'A live read, not a slide deck',
        body: 'Every report is period-scoped and fills from the day-to-day work, so leadership can see AppSec and AI-governance posture whenever they ask, instead of waiting for someone to reconstruct it into a quarterly deck.',
    },
    {
        icon: 'mdi-clipboard-check-outline',
        eyebrow: 'For GRC and assessors',
        title: 'Evidence that assembles itself',
        body: 'Findings, SBOMs, VEX, firewall telemetry and triage decisions map onto the framework controls continuously. What only a human can attest stays visible and ready, so the report never overstates what the machine actually proved.',
    },
    {
        icon: 'mdi-source-branch-check',
        eyebrow: 'For security engineering',
        title: 'One source, eight outputs',
        body: 'The same data driving scanning, prioritisation and remediation is what fills the reports. No parallel spreadsheet estate, no export-and-reconcile ritual, and adding the next framework is a mapping, not a new product.',
    },
]

const regulatory = [
    {
        num: 1,
        title: 'EU AI Act',
        standard: 'Regulation (EU) 2024/1689',
        to: '/resolve/eu-ai-act',
        body: 'AI-BOM discovery and scanner findings mapped onto system inventory, risk monitoring, logging, human oversight and post-market obligations. Controls that need a human decision stay open for a note rather than being auto-satisfied.',
    },
    {
        num: 2,
        title: 'NIST AI RMF',
        standard: 'NIST AI Risk Management Framework 1.0',
        to: '/resolve/nist-ai-rmf',
        body: 'AI inventory, risk signals and AI Firewall telemetry mapped onto the four functions (Govern, Map, Measure, Manage) so review gaps surface early instead of at the deadline.',
    },
    {
        num: 3,
        title: 'ISO/IEC 42001',
        standard: 'ISO/IEC 42001:2023',
        to: '/resolve/iso-42001',
        body: 'AI asset data, controls evidence and manual attachments assembled into an exportable AI management system report, aligned to the Annex A controls, built for the run-up to an assurance review or certification audit.',
    },
    {
        num: 4,
        title: 'OWASP Top 10',
        standard: 'OWASP Top 10:2025',
        to: '/resolve/owasp-top-10',
        body: 'Findings grouped by OWASP category through a CWE map, with unmapped issues left visible for follow-up. Status is gap-oriented: an open finding is a gap in that category, so the report reads as live posture.',
    },
    {
        num: 5,
        title: 'PCI DSS',
        standard: 'PCI DSS v4.0.1, Report on Compliance',
        to: '/resolve/pci-dss',
        body: 'A ROC-style workspace with the requirements pre-seeded and the provable telemetry linked (scanning cadence, malware and firewall controls, severity buckets). An assessor sets the finding and method per requirement; prefilled controls carry a marker until a human replaces them.',
    },
    {
        num: 6,
        title: 'EU Cyber Resilience Act',
        standard: 'Regulation (EU) 2024/2847',
        to: '/resolve/eu-cra',
        body: 'Vulnerability handling and remediation cadence, SBOM coverage, CBOM-driven quantum posture, and the 24-hour reporting exposure for open exploited vulnerabilities. Disclosure and distribution evidence stays flagged for manual proof.',
    },
]

const operational = [
    {
        title: 'Scan Coverage',
        standard: 'Vulnesis Scan Coverage',
        to: '/resolve/coverage',
        body: 'Every input (repository scans, uploads, ingestion snapshots) classified into a coverage taxonomy, with unclassified runs kept visible instead of hidden. The answer to "are we even scanning that?" is a report, and the gaps are the point.',
    },
    {
        title: 'Exposure and Remediation Performance',
        standard: 'CTEM-aligned',
        to: '/resolve/exposure',
        body: 'Open exposure, triage progress, mean time to remediate against your SLA policy, KEV and aging pressure, exploitation velocity and supply-chain signal, with MITRE ATT&CK technique context joined in. A read on whether the program is actually reducing risk.',
    },
]

const mechanics = [
    { source: 'Period and scope', body: 'Set the reporting window and choose org-wide or a specific set of repositories. Every control, finding and evidence item inherits that boundary.' },
    { source: 'Pre-seeded controls', body: 'Fixed-catalogue frameworks start from the real requirement list. Seeded controls carry a marker until a human assesses them, so the report never overstates its own maturity.' },
    { source: 'Live telemetry', body: 'Package Firewall and AI Firewall activity, scanner cadence and finding severity feed the controls that have a machine signal. Presence never auto-upgrades a status to satisfied on its own.' },
    { source: 'Export any way', body: 'A rendered PDF for the board, framework-agnostic OSCAL JSON for a GRC tool, and an evidence bundle (SBOM, VEX, CVE list, assessment notes) with SHA-256 sums for an assessor.' },
]
</script>


<template>
    <SeoPageLayout
        :title="article?.title ?? ``"
        :description="article?.description ?? ``"
        :keywords="article?.keywords"
    >
        <MkHero
            eyebrow="Product announcement"
            meta="20 July 2026"
        >
            <template #title>
                Reports are live.<br><em>Eight exec-ready reports, built from the daily work.</em>
            </template>
            <template #lede>
                <p class="mk-hero__lede">
                    Vulnesis now turns the findings, SBOMs, firewall telemetry and triage decisions your teams
                    already produce into eight period-scoped reports. Six map to the regulations and frameworks your
                    auditors ask about; two are native operational reads on coverage and remediation performance.
                    Org-wide or per-repository, exportable for the board, a GRC tool, or an assessor.
                </p>
            </template>
            <template #actions>
                <RouterLink
                    to="/features/reports"
                    class="mk-hero-btn mk-hero-btn--mint"
                    @click="trackCta('/features/reports')"
                >
                    Read the feature page
                </RouterLink>
                <button
                    type="button"
                    class="mk-hero-btn mk-hero-btn--sand hero-demo"
                    @click="openDemo"
                >
                    Request a demo
                </button>
            </template>
        </MkHero>

        <!-- Product screenshots -->
        <MarketingShowcase
            id="in-the-console"
            :shots="reportShots"
            tone="sand"
        />

        <!-- ─── Why this matters ──────────────────────────────────────────── -->
        <MkBand>
            <div class="stats">
                <div class="stats__item">
                    <span class="mk-stat">8</span>
                    <span class="stats__label">Reports from one harness</span>
                </div>
                <div class="stats__item">
                    <span class="mk-stat">6</span>
                    <span class="stats__label">Regulatory + framework reports</span>
                </div>
                <div class="stats__item">
                    <span class="mk-stat">3</span>
                    <span class="stats__label">Export formats: PDF · OSCAL · evidence</span>
                </div>
            </div>
            <div class="mk-head">
                <p class="mk-ey">
                    Why this matters
                </p>
                <h2 class="mk-h2 mk-h2--narrow">
                    Reporting is the step most tools hand you a CSV for.
                </h2>
                <p class="mk-lede">
                    "Track performance, decisions and compliance" is the fourth step of the Vulnesis loop, and it is
                    where most platforms quietly wish you luck. We treat it as a first-class output: the same data
                    that drives scanning, prioritisation and remediation is what fills the reports, so the board deck
                    and the assessor's evidence come from the work, not a separate quarterly scramble.
                </p>
            </div>
            <div class="mk-g3">
                <div
                    v-for="w in audienceWins"
                    :key="w.title"
                    class="mk-card"
                >
                    <VIcon
                        :icon="w.icon"
                        size="24"
                        class="card-icon"
                    />
                    <span class="mk-card__ey">{{ w.eyebrow }}</span>
                    <h3 class="mk-card__title">
                        {{ w.title }}
                    </h3>
                    <p class="mk-card__desc">
                        {{ w.body }}
                    </p>
                </div>
            </div>
        </MkBand>

        <!-- ─── Regulatory reports ────────────────────────────────────────── -->
        <MkBand tone="ink">
            <div class="mk-head">
                <p class="mk-ey mk-ey--mint">
                    Six regulatory and framework reports
                </p>
                <h2 class="mk-h2 mk-h2--on-dark mk-h2--narrow">
                    Map to the standard your auditors ask about.
                </h2>
            </div>
            <div class="mk-g2">
                <RouterLink
                    v-for="s in regulatory"
                    :key="s.num"
                    :to="s.to"
                    class="mk-card mk-card--dark report"
                    @click="trackCta(s.to)"
                >
                    <span class="report__num">{{ s.num }}</span>
                    <h3 class="mk-card__title">
                        {{ s.title }}
                    </h3>
                    <span class="report__standard report__standard--dark">{{ s.standard }}</span>
                    <p class="mk-card__desc">
                        {{ s.body }}
                    </p>
                    <span class="mk-lk mk-lk--mint">Open the report →</span>
                </RouterLink>
            </div>
        </MkBand>

        <!-- ─── Operational reports ───────────────────────────────────────── -->
        <MkBand>
            <div class="mk-head">
                <p class="mk-ey">
                    Two native operational reports
                </p>
                <h2 class="mk-h2 mk-h2--narrow">
                    The reads no framework gives you.
                </h2>
                <p class="mk-lede">
                    Not every question leadership asks is a regulation. These two answer "are we actually scanning
                    everything?" and "is the program reducing risk?", straight from the same data.
                </p>
            </div>
            <div class="mk-g2">
                <RouterLink
                    v-for="o in operational"
                    :key="o.title"
                    :to="o.to"
                    class="mk-card report"
                    @click="trackCta(o.to)"
                >
                    <h3 class="mk-card__title">
                        {{ o.title }}
                    </h3>
                    <span class="report__standard">{{ o.standard }}</span>
                    <p class="mk-card__desc">
                        {{ o.body }}
                    </p>
                    <span class="mk-lk">Open the report →</span>
                </RouterLink>
            </div>
        </MkBand>

        <!-- ─── How it works ──────────────────────────────────────────────── -->
        <MkBand flush>
            <div class="mk-head">
                <p class="mk-ey">
                    One harness, eight outputs
                </p>
                <h2 class="mk-h2 mk-h2--narrow">
                    Every report works the same way.
                </h2>
                <p class="mk-lede">
                    The reports are not eight bespoke exports bolted on. They share one engine, so these mechanics
                    hold for all of them, and adding the next framework means adding a mapping.
                </p>
            </div>
            <div class="mechanics">
                <div
                    v-for="m in mechanics"
                    :key="m.source"
                    class="mechanics__row"
                >
                    <span class="mechanics__source">{{ m.source }}</span>
                    <p class="mechanics__body">
                        {{ m.body }}
                    </p>
                </div>
            </div>
            <p class="mechanics__bridge">
                A report only ever claims what the evidence supports. Presence of a control does not upgrade a
                status to satisfied on its own, seeded controls are marked until a human assesses them, and the
                human-attested items stay visible. <em>The report is honest about its own maturity.</em>
            </p>
            <div class="mk-actions">
                <RouterLink
                    to="/features/reports"
                    class="mk-btn mk-btn--ink"
                    @click="trackCta('/features/reports')"
                >
                    Explore all eight reports
                </RouterLink>
                <button
                    type="button"
                    class="mk-lk link-button"
                    @click="openDemo"
                >
                    Talk to us about your framework →
                </button>
            </div>
        </MkBand>

        <MkCta
            eyebrow="Get started"
            lede="See all eight reports fill from your own findings, SBOMs and firewall telemetry."
            location="article_reports_launch"
            secondary-text="Read the feature page"
            secondary-to="/features/reports"
        >
            <template #title>
                Give leadership a live read, and <em>the assessor their evidence</em>.
            </template>
        </MkCta>
    </SeoPageLayout>
</template>

<style lang="scss" scoped>
@use "@styles/marketing" as mk;

@include mk.all;

.hero-demo {
    font: inherit;
    font-size: 20px;
    font-weight: 500;
    cursor: pointer;
}

// ── Figures, moved out of the hero ─────────────────────
.stats {
    display: flex;
    flex-wrap: wrap;
    gap: 24px 56px;
    margin-bottom: 72px;
    padding-bottom: 40px;
    border-bottom: 1px solid mk.$hair-soft;
}

.stats__item {
    display: flex;
    flex-direction: column;
    gap: 8px;
}

.stats__label {
    font-size: 14px;
    color: var(--vx-fg-muted);
}

// ── Cards ─────────────────────────────────────────────
.card-icon {
    display: block;
    margin-bottom: 14px;
    color: var(--vx-mint-strong);
}

.mk-card__desc {
    font-size: 14px;
    line-height: 1.6;
}

.report {
    display: flex;
    flex-direction: column;
    align-items: flex-start;

    .mk-card__title { margin-top: 0; }
    .mk-card__desc { flex: 1; margin-bottom: 14px; }
    .mk-lk { font-size: 14px; }
}

.report__num {
    margin-bottom: 12px;
    font-family: mk.$display;
    font-size: 34px;
    line-height: 1;
    color: var(--vx-mint);
}

.report__standard {
    display: block;
    margin-top: 4px;
    font-family: mk.$mono;
    font-size: 12px;
    color: mk.$mint-on-light;

    &--dark { color: var(--vx-mint); }
}

// ── Mechanics ─────────────────────────────────────────
.mechanics {
    display: flex;
    flex-direction: column;
    gap: 12px;
    margin-bottom: 32px;
}

.mechanics__row {
    display: grid;
    grid-template-columns: 12rem 1fr;
    gap: 20px;
    align-items: start;
    padding: 18px 22px;
    border-radius: 14px;
    background: var(--vx-white);
    border: 1px solid mk.$hair-soft;

    @media (max-width: mk.$bp-sm) { grid-template-columns: 1fr; gap: 6px; }
}

.mechanics__source {
    padding-top: 2px;
    font-family: mk.$mono;
    font-size: 12px;
    letter-spacing: 0.12em;
    text-transform: uppercase;
    color: mk.$mint-on-light;
}

.mechanics__body {
    margin: 0;
    font-size: 15px;
    line-height: 1.6;
    color: var(--vx-fg-muted);
}

.mechanics__bridge {
    max-width: 720px;
    margin: 0;
    font-size: 17px;
    line-height: 1.7;
    color: var(--vx-ink);

    em { font-style: italic; color: mk.$mint-on-light; }
}

.link-button {
    padding: 0;
    border: 0;
    background: none;
    font: inherit;
    font-weight: 600;
    cursor: pointer;
}
</style>
