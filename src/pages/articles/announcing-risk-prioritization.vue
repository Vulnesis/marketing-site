<script setup lang="ts">
const riskStrategyScreenshot = 'https://vulnes.is/marketing/images/risk-strategy-spot-v2-light.webp'
const riskStrategyManagerScreenshot = 'https://vulnes.is/marketing/images/risk-strategy-manage-light.webp'
import MkBand from '@/components/marketing/mk-band.vue'
import MkCta from '@/components/marketing/mk-cta.vue'
import MkHero from '@/components/marketing/mk-hero.vue'
import SeoPageLayout from '@/components/SeoPageLayout.vue'
import { useGA4 } from '@shared/ga4-client'
import { useRouter } from 'vue-router'
import { VDB_SOURCES } from '@shared/marketing-counts'

const ga4 = useGA4()
const router = useRouter()

const openDemo = () => {
    ga4.trackInteraction('demo_dialog_opened', 'engagement', 'article_risk_prioritization_launch')
    router.push('/request-a-demo')
}

const trackCta = (target: string) => {
    ga4.trackInteraction('cross_link_click', 'navigation', target)
}

const audienceWins = [
    {
        icon: 'mdi-sort-variant-remove',
        eyebrow: 'The problem with severity',
        title: 'A 7.5 is an opinion about the world',
        body: 'CVSS is scored once, by someone who has never seen your deployment. Sort a backlog by it and a malicious package with a KEV listing lands underneath a wall of vendor sevens that nobody has ever attacked.',
    },
    {
        icon: 'mdi-account-cog-outline',
        eyebrow: 'For the risk manager',
        title: 'The order is a decision you can point at',
        body: 'A strategy is an ordered list of rules stored against your organisation. When someone asks why that CVE was worked before this one, the answer is a row in the list with a threshold on it, not a number nobody can take apart.',
    },
    {
        icon: 'mdi-format-list-numbered',
        eyebrow: 'For engineers',
        title: 'Work the top of the queue',
        body: 'What to fix first opens in priority order by default. Nobody has to hold EPSS against KEV against the vendor CVSS in their head, because the queue already arrived in the order your organisation agreed on.',
    },
]

const steps = [
    {
        num: 1,
        title: 'Start from the shipped default',
        standard: '23 rules, read only',
        body: 'Every organisation gets a system default: exploitation evidence at the top, org-owned scores next, prediction and vendor impact underneath. It is read only, so clone it when you want it to be yours.',
    },
    {
        num: 2,
        title: 'Drag the rules into your order',
        standard: 'First match wins',
        body: 'Priority is the row position, and 0 is highest. A finding takes the tier of the first rule it matches, so the list reads top to bottom exactly the way a triage conversation does.',
    },
    {
        num: 3,
        title: 'Set the signal and the threshold',
        standard: 'metric + operator',
        body: 'Each rule is one signal plus an operator. Evidence signals such as malware, KEV and weaponized exploits match on presence. Scores take >=, >, <=, < or a range, so "CWSS between 4 and 7" is a single row.',
    },
    {
        num: 4,
        title: 'Save, and the Resolve Platform re-ranks',
        standard: 'sort=priority',
        body: 'Activate the strategy and every priority view picks it up: What to fix first, the priority widget on the dashboard, and the findings API. One rule stays pinned at the bottom, All remaining, which sweeps up whatever the rules above did not catch, oldest first.',
    },
]

const signals = [
    {
        title: 'Known malware',
        kind: 'Evidence',
        sources: 'OpenSSF Malicious Packages (OSV MAL), OpenSourceMalware, Vulnesis Malscan, VDB malware advisories',
        body: 'The dependency itself is hostile. The shipped default puts this above everything else, and most teams leave it there.',
    },
    {
        title: 'CISA, ENISA EU, Vulnesis and VulnCheck KEV',
        kind: 'Evidence',
        sources: 'CISA KEV, ENISA EU KEV, Vulnesis KEV, VulnCheck KEV',
        body: 'Four catalogues, four separate rules, so you decide whether an ENISA EU listing carries the same weight as a CISA one. The shipped default reads them in that order, and Vulnesis KEV is our own evidence-driven catalogue for exploitation the authority lists have not reached yet.',
    },
    {
        title: 'Weaponized exploit',
        kind: 'Evidence',
        sources: 'Metasploit modules, Nuclei templates, Snort rules, Nmap NSE scripts',
        body: 'Somebody has already packaged this into a tool that runs. No skill required, no research phase, just a target list.',
    },
    {
        title: 'Active exploitation (sightings)',
        kind: 'Evidence',
        sources: 'CrowdSec honeypots, Shadowserver Foundation, CIRCL and MISP sightings',
        body: 'Attack traffic observed against real sensors, with the first-seen date kept on the signal. This is the rule that separates "could be attacked" from "is being attacked".',
    },
    {
        title: 'PoC exploit',
        kind: 'Evidence',
        sources: 'Exploit-DB, VulnCheck XDB, GitHub PoCs, 0day.today, HackerOne and Bugcrowd disclosures, Project Zero 0day in the wild',
        body: 'Public proof the vulnerability is reachable in practice. Weaker than a packaged module, much stronger than a CVSS vector.',
    },
    {
        title: 'EPSS and Coalition ESS',
        kind: 'Prediction',
        sources: 'EPSS (FIRST), Coalition ESS',
        body: 'Two models answering two different questions, which is why they get separate rules. EPSS asks whether an exploit for this CVE will surface publicly in the next 30 days, so it is a forecast about the future supply of exploits. Coalition ESS asks whether attackers are using it now. A CVE can score low on one and high on the other, and the rule you put first decides which of those worries you more.',
    },
    {
        title: 'CVSS, CWSS, and your own scores',
        kind: 'Impact',
        sources: 'NVD and CNA CVSS, CWSS, Custom CVSS, Custom CWSS',
        body: 'CVSS rates the vulnerability, scored once by the vendor or CNA and identical for everyone who receives it. CWSS rates the underlying weakness and is built to be tailored, so it can carry your environment instead of a generic one. Both measure impact. Custom CVSS and Custom CWSS are those same scales after your analysts re-score them: drop a critical that is not reachable in your deployment, raise a medium sitting in a payment path. They get their own rules, so you decide whether your scoring outranks the vendor number. The shipped default says it does.',
    },
    {
        title: 'All remaining',
        kind: 'Catch all',
        sources: 'Ordered oldest first',
        body: 'Everything the rules above did not match. Exactly one of these, always at the bottom, so nothing quietly falls out of the queue.',
    },
]

const vdbLayers = [
    {
        source: 'Vulnerabilities',
        body: `${VDB_SOURCES} upstream authorities normalised into one model: CVE, GHSA, OSV, PYSEC, RUSTSEC, GCVE, national CERTs, vendor and product PSIRTs. CVE is one source among many now, and no longer the largest.`,
    },
    {
        source: 'Exploits',
        body: 'Exploit intelligence graded by maturity, from a social mention through a public PoC to a packaged module and a live honeypot sighting, with the source and the first-seen date kept on every signal.',
    },
    {
        source: 'Patches',
        body: 'Patch reality in each vendor dialect: Microsoft Patch Tuesday, Red Hat RHSA, Canonical USN, Amazon Linux ALAS, Broadcom VMSA, Cisco cisco-sa and more, with CSAF and VEX wherever upstream publishes it.',
    },
    {
        source: 'Malware',
        body: 'Malicious package advisories and live indicators across ten ecosystems, plus the campaigns and threat actors behind them, refreshed continuously rather than at release time.',
    },
    {
        source: 'End of life',
        body: 'Release and support cycles for runtimes, frameworks, distributions and base images, so an unsupported dependency shows up as a finding instead of as a surprise during an incident.',
    },
]
</script>

<template>
    <SeoPageLayout
        title="Risk prioritization is live"
        description="Vulnesis now ranks your open findings against an ordered rule strategy your organisation owns: malware first, then the KEV catalogues, then weaponized exploits, then your analysts' own scores."
        keywords="risk prioritization, vulnerability prioritization, KEV, EPSS, Coalition ESS, CVSS, CWSS, rule strategy, what to fix first, Vulnesis"
    >
        <MkHero
            eyebrow="Product announcement"
            meta="21 July 2026"
            lede="Vulnesis now ranks your open findings against an ordered rule strategy your organisation owns. Malware first, then the KEV catalogues, then weaponized exploits, then your analysts' own scores, or whatever order your risk manager decides. Drag the rules, save, and What to fix first re-ranks against them."
        >
            <template #title>
                Risk prioritization is live.<br><em>You set the order, not the scores.</em>
            </template>
            <template #actions>
                <RouterLink
                    to="/features/risk-prioritization"
                    class="mk-hero-btn mk-hero-btn--mint"
                    @click="trackCta('/features/risk-prioritization')"
                >
                    Read the feature page
                </RouterLink>
                <button
                    type="button"
                    class="mk-hero-btn mk-hero-btn--sand"
                    @click="openDemo"
                >
                    Request a demo
                </button>
            </template>
        </MkHero>

        <!-- ─── Product showcase ──────────────────────────────────────────── -->
        <MkBand
            class="showcase"
            aria-labelledby="showcase-caption"
        >
            <div class="stats">
                <div class="stats__item">
                    <span class="mk-stat">15</span>
                    <span class="stats__label">Signals you can rank</span>
                </div>
                <div class="stats__item">
                    <span class="mk-stat">23</span>
                    <span class="stats__label">Rules in the shipped default</span>
                </div>
                <div class="stats__item">
                    <span class="mk-stat">{{ VDB_SOURCES }}</span>
                    <span class="stats__label">VDB sources feeding them</span>
                </div>
            </div>
            <figure class="fig">
                <div class="mk-frame fig__frame">
                    <img
                        v-zoom-image
                        :src="riskStrategyScreenshot"
                        alt="The Risk Prioritization page in the Resolve Platform, marked as sample data. The same findings are ranked three ways side by side: by vendor CVSS, by EPSS, and by the organisation's own Exploit driven strategy, with lines joining each finding across the three columns"
                        class="fig__img"
                        width="2400"
                        height="1688"
                        loading="eager"
                    >
                    <span class="fig__zoom">
                        <VIcon
                            icon="mdi-magnify-plus-outline"
                            size="15"
                        />
                        Click to enlarge
                    </span>
                </div>
                <figcaption
                    id="showcase-caption"
                    class="fig__caption"
                >
                    The same findings under three lenses: vendor CVSS, EPSS and the organisation's own Exploit driven
                    order, with a line joining each finding across the columns. The page marks it as sample data
                    until your own scans fill it in.
                </figcaption>
            </figure>
        </MkBand>

        <!-- ─── Why this matters ──────────────────────────────────────────── -->
        <MkBand flush>
            <div class="mk-head">
                <p class="mk-ey">
                    Why this matters
                </p>
                <h2 class="mk-h2 mk-h2--narrow">
                    Sorting by severity ranks your backlog for somebody else.
                </h2>
                <p class="mk-lede">
                    Most tools hand you a queue sorted by a score that was assigned before anyone knew your stack
                    existed. That ordering is fine as a starting point and useless as a policy. Risk prioritization
                    makes the ordering an artefact you own: a list of rules, stored per organisation, applied to every
                    finding as it lands.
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

        <!-- ─── How it works ──────────────────────────────────────────────── -->
        <MkBand tone="ink">
            <div class="mk-head">
                <p class="mk-ey mk-ey--mint">
                    How it works
                </p>
                <h2 class="mk-h2 mk-h2--on-dark mk-h2--narrow">
                    An ordered list, read top to bottom.
                </h2>
            </div>
            <div class="mk-g2">
                <div
                    v-for="s in steps"
                    :key="s.num"
                    class="mk-card mk-card--dark"
                >
                    <div class="step-num">
                        {{ s.num }}
                    </div>
                    <h3 class="mk-card__title">
                        {{ s.title }}
                    </h3>
                    <span class="step-standard">{{ s.standard }}</span>
                    <p class="mk-card__desc">
                        {{ s.body }}
                    </p>
                </div>
            </div>

            <figure class="fig fig--spaced">
                <div class="mk-frame mk-frame--dark">
                    <img
                        v-zoom-image
                        :src="riskStrategyManagerScreenshot"
                        alt="The strategy editor open on an organisation's own Exploit driven strategy: numbered rules with drag handles, each a signal, an operator and a threshold, with Clone and Delete on the strategy itself"
                        class="fig__img"
                        width="2880"
                        height="1800"
                        loading="lazy"
                    >
                </div>
                <figcaption class="fig__caption fig__caption--on-dark">
                    Managing your own strategy. This organisation has moved Vulnesis KEV above CISA KEV, which is
                    the whole point: the order is theirs, and the rule list says so out loud.
                </figcaption>
            </figure>
        </MkBand>

        <!-- ─── The signals, and the data behind them ─────────────────────── -->
        <MkBand>
            <div class="mk-head">
                <p class="mk-ey">
                    The signals you can rank
                </p>
                <h2 class="mk-h2 mk-h2--narrow">
                    Every rule is a question the VDB can already answer.
                </h2>
                <p class="mk-lede">
                    A rule is only worth dragging if the data behind it is there for every finding, every day. These
                    are the signals available to a strategy today, with examples of the feeds that supply them.
                </p>
            </div>
            <div class="mk-g2">
                <div
                    v-for="s in signals"
                    :key="s.title"
                    class="mk-card"
                >
                    <span class="mk-card__ey">{{ s.kind }}</span>
                    <h3 class="mk-card__title">
                        {{ s.title }}
                    </h3>
                    <p class="signals__sources">
                        {{ s.sources }}
                    </p>
                    <p class="mk-card__desc">
                        {{ s.body }}
                    </p>
                </div>
            </div>
            <p class="note">
                Scores your analysts set are marked as org scored wherever they appear, so a queue position that
                came from your own judgement is visible as such. See
                <RouterLink
                    to="/articles/vulnetix-kev"
                    @click="trackCta('/articles/vulnetix-kev')"
                >
                    Vulnesis KEV
                </RouterLink>
                for how the exploitation catalogue is built, and
                <RouterLink
                    to="/articles/exploit-intelligence-signals"
                    @click="trackCta('/articles/exploit-intelligence-signals')"
                >
                    Exploit intelligence signals
                </RouterLink>
                for how the maturity tiers are graded.
            </p>
        </MkBand>

        <!-- ─── The VDB behind it ─────────────────────────────────────────── -->
        <MkBand tone="sand">
            <div class="mk-head">
                <p class="mk-ey">
                    The database underneath
                </p>
                <h2 class="mk-h2 mk-h2--narrow">
                    Those feeds are samples, not the list.
                </h2>
                <p class="mk-lede">
                    Naming a handful of sources per rule keeps the explanation readable. The actual inputs run much
                    wider, because prioritisation is only as good as the enrichment sitting behind each finding.
                </p>
            </div>
            <div class="rows">
                <div
                    v-for="l in vdbLayers"
                    :key="l.source"
                    class="rows__row"
                >
                    <span class="rows__source">{{ l.source }}</span>
                    <p class="mk-body">
                        {{ l.body }}
                    </p>
                </div>
            </div>
            <p class="mk-lede">
                Every rule you drag is a query into the Vulnesis VDB, the largest global collection of
                vulnerability and patch data: {{ VDB_SOURCES }} upstream authorities, aggregated, normalised and
                cross-referenced. <em>You are not ranking on what one vendor happened to publish.</em>
            </p>
            <div class="mk-actions">
                <RouterLink
                    to="/vdb"
                    class="mk-btn mk-btn--ink"
                    @click="trackCta('/vdb')"
                >
                    Explore the VDB
                </RouterLink>
                <a
                    href="https://docs.vulnes.is/vdb-api/sources/overview/"
                    target="_blank"
                    rel="noopener noreferrer"
                    class="mk-lk"
                    @click="trackCta('vdb-sources')"
                >See all {{ VDB_SOURCES }} sources →</a>
            </div>
        </MkBand>

        <MkCta
            eyebrow="Get started"
            lede="Clone the default, drag four rules, and watch What to fix first rearrange itself around the risk your organisation actually cares about."
            location="article_risk_prioritization_launch"
            secondary-text="Read the feature page"
            secondary-to="/features/risk-prioritization"
        >
            <template #title>
                Put the queue in <em>your order.</em>
            </template>
        </MkCta>
    </SeoPageLayout>
</template>

<style lang="scss" scoped>
@use "@styles/marketing" as mk;

@include mk.all;

.card-icon {
    color: var(--vx-mint-strong);
    margin-bottom: 12px;
}

// ── Stats (moved out of the hero) ─────────────────────
.stats {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 20px;
    margin-bottom: 56px;

    @media (max-width: mk.$bp-sm) { grid-template-columns: minmax(0, 1fr); }
}

.stats__item {
    padding-top: 18px;
    border-top: 1px solid mk.$hair;
}

.stats__label {
    display: block;
    margin-top: 10px;
    font-size: 14px;
    line-height: 1.5;
    color: var(--vx-fg-muted);
}

// ── Figures ───────────────────────────────────────────
.fig {
    margin: 0;

    &--spaced { margin-top: 56px; }
}

.fig__frame {
    position: relative;
    cursor: zoom-in;
}

.fig__img {
    display: block;
    width: 100%;
    height: auto;
}

.fig__zoom {
    position: absolute;
    right: 12px;
    bottom: 12px;
    display: inline-flex;
    align-items: center;
    gap: 6px;
    padding: 4px 10px;
    border-radius: 999px;
    font-family: mk.$mono;
    font-size: 11px;
    color: var(--vx-cream);
    background: mk.ink(70%);
    pointer-events: none;
}

.fig__caption {
    max-width: 720px;
    margin: 16px auto 0;
    font-size: 14px;
    line-height: 1.6;
    text-align: center;
    color: var(--vx-fg-muted);

    &--on-dark { color: mk.$on-dark-faint; }
}

// ── Steps (ink band) ──────────────────────────────────
.step-num {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 34px;
    height: 34px;
    border-radius: 999px;
    font-family: mk.$mono;
    font-size: 14px;
    color: var(--vx-ink);
    background: var(--vx-mint);
}

.step-standard {
    display: inline-block;
    margin-top: 8px;
    font-family: mk.$mono;
    font-size: 12px;
    letter-spacing: 0.12em;
    text-transform: uppercase;
    color: var(--vx-mint);
}

// ── Signals ───────────────────────────────────────────
.signals__sources {
    margin: 8px 0 0;
    font-family: mk.$mono;
    font-size: 12px;
    line-height: 1.5;
    color: mk.$mint-on-light;
}

.note {
    max-width: 720px;
    margin: 32px 0 0;
    font-size: 15px;
    line-height: 1.6;
    color: var(--vx-fg-muted);

    a {
        color: mk.$mint-on-light;
        font-weight: 600;
    }
}

// ── VDB layers (sand band) ────────────────────────────
.rows {
    display: flex;
    flex-direction: column;
    gap: 12px;
    margin-bottom: 8px;
}

.rows__row {
    display: grid;
    grid-template-columns: 14rem minmax(0, 1fr);
    gap: 20px;
    align-items: start;
    padding: 18px 22px;
    border-radius: 14px;
    background: var(--vx-white);
    border: 1px solid mk.$hair-soft;

    @media (max-width: mk.$bp-sm) { grid-template-columns: minmax(0, 1fr); gap: 6px; }
}

.rows__source {
    font-family: mk.$mono;
    font-size: 13px;
    color: var(--vx-ink);
    padding-top: 2px;
}

.mk-lede em { font-style: italic; color: var(--vx-ink); }
</style>
