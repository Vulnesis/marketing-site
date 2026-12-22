<script setup lang="ts">
// Public marketing page for risk prioritization: an ordered rule strategy the
// organisation owns, where the first rule a finding matches decides its tier.
//
// The page shows the mechanism rather than describing it. The hero is the ranking
// capture redrawn (ten findings, three orderings), the strategy section is a
// working editor over the same ten findings (rankFindings in
// src/shared/risk-strategy-demo.ts, built on the archive pages' rule matcher),
// and the signals come from src/shared/risk-signals.ts, which the bot-SSR copy in
// src/ssr/pages.ts reads too. Docs: .repo/risk-prioritization-marketing.md.
import GetDemoButton from '@/components/marketing/GetDemoButton.vue'
import MarketingShowcase, { type ShowcaseShot } from '@/components/marketing/marketing-showcase.vue'
import MkBand from '@/components/marketing/mk-band.vue'
import MkCta from '@/components/marketing/mk-cta.vue'
import MkHero from '@/components/marketing/mk-hero.vue'
import RiskSignalExplorer from '@/components/risk-prioritization/risk-signal-explorer.vue'
import RiskStrategyLifecycle from '@/components/risk-prioritization/risk-strategy-lifecycle.vue'
import RiskStrategyPlayground from '@/components/risk-prioritization/risk-strategy-playground.vue'
import RiskThreeWayRanking from '@/components/risk-prioritization/risk-three-way-ranking.vue'
import RiskVdbRings from '@/components/risk-prioritization/risk-vdb-rings.vue'
import SeoPageLayout from '@/components/SeoPageLayout.vue'
import { useGA4 } from '@shared/ga4-client'
import { onMounted, onUnmounted } from 'vue'
import { DOCS } from '@/shared/docs-links'
import { VDB_SOURCES } from '@shared/marketing-counts'

const riskShots: ShowcaseShot[] = [
    { name: 'risk-strategy-spot-v2', width: 2400, height: 1688, alt: 'The Risk Prioritization page in the Resolve Platform, marked as sample data. The same findings are ranked three ways side by side: by vendor CVSS, by EPSS, and by the organisation\'s own Exploit driven strategy, with lines joining each finding across the three columns.' },
]

// Marketing routes always render light (src/shared/app-theme.ts), so this page
// does not set the theme itself.
const riskStrategyManagerScreenshot = 'https://vulnes.is/marketing/images/risk-strategy-manage-light.webp'

const ga4 = useGA4()

onMounted(() => {
    ga4.trackPageView('/features/risk-prioritization')

    const script = document.createElement('script')

    script.type = 'application/ld+json'
    script.dataset.page = 'risk-prioritization'
    script.textContent = JSON.stringify({
        '@context': 'https://schema.org',
        '@graph': [
            {
                '@type': 'WebPage',
                '@id': 'https://www.vulnes.is/features/risk-prioritization#webpage',
                name: 'Risk Prioritization',
                description:
                    'Rank open findings by an ordered rule strategy your organisation owns: malware, four KEV catalogues, weaponized and observed exploitation, reachability, traceability, chained attack paths across CVSS vectors and MITRE ATT&CK, EPSS and Coalition ESS prediction, CVSS and CWSS impact, and your analysts\' own scores.',
                url: 'https://www.vulnes.is/features/risk-prioritization',
                isPartOf: { '@id': 'https://www.vulnes.is/#website' },
                about: ['Vulnerability prioritisation', 'Risk-based vulnerability management', 'Exploit intelligence', 'Threat intelligence', 'Reachability analysis', 'MITRE ATT&CK', 'Attack path analysis'],
            },
            {
                '@type': 'SoftwareApplication',
                '@id': 'https://www.vulnes.is/features/risk-prioritization#software',
                name: 'Vulnesis Risk Prioritization',
                applicationCategory: 'SecurityApplication',
                operatingSystem: 'Web',
                url: 'https://www.vulnes.is/features/risk-prioritization',
                provider: { '@type': 'Organization', name: 'Vulnesis', url: 'https://www.vulnes.is' },
            },
        ],
    })
    document.head.appendChild(script)
})

onUnmounted(() => {
    document.head.querySelector('script[data-page="risk-prioritization"]')?.remove()
})

const trackCta = (action: string): void => {
    ga4.trackEvent('cta_click', { button_location: 'risk_prioritization', action })
}

const trackCrossLink = (target: string): void => {
    ga4.trackInteraction('cross_link_click', 'navigation', target)
}

const principles = [
    {
        eyebrow: 'Ordered',
        title: 'A list, not a formula',
        body: 'A strategy is an ordered set of rules stored against your organisation. A finding takes the tier of the first rule it matches, so the ranking reads top to bottom the way a triage conversation does.',
    },
    {
        eyebrow: 'Evidence-backed',
        title: 'Every rule has data behind it',
        body: `Exploitation evidence, prediction models and impact scores come from the Vulnesis VDB, aggregated from ${VDB_SOURCES} upstream authorities, so a rule you drag to the top is answerable for every finding in the estate.`,
    },
    {
        eyebrow: 'Defensible',
        title: 'The order is an artefact',
        body: 'When someone asks why one CVE was worked before another, the answer is a row in a list with a threshold on it. Scores your analysts set are marked as org scored wherever they appear.',
    },
]

const mechanics = [
    {
        title: 'Clone the default, then make it yours',
        body: 'Every organisation starts on a read-only system default of 23 rules: exploitation evidence at the top, org-owned scores next, prediction and vendor impact underneath. Clone it to edit, keep as many strategies as you like, and activate one at a time.',
    },
    {
        title: 'One signal, one operator, one threshold',
        body: 'Most rules are that simple. Evidence signals match on presence. Score signals take >=, >, <=, < or a range, so "CWSS between 4 and 7" is a single row. Thresholds are numeric, and the rule list is validated before it saves.',
    },
    {
        title: 'Or chain up to three segments',
        body: 'An attack-path rule is the exception: two or three conditions that only mean something together, matched only when every link holds. Mix CVSS vector metrics, ATT&CK techniques or tactics, and evidence like reachability. Vector versions are reconciled for you.',
    },
    {
        title: 'Position is priority',
        body: 'Drag a rule and its position becomes its priority, 0 being highest. Findings inherit the tier of the first rule they match, and the tier travels with the finding across the Resolve Platform and the API.',
    },
    {
        title: 'Applied everywhere the queue appears',
        body: 'What to fix first opens in priority order by default, the dashboard priority widget follows the same tiers, and the findings API exposes the ranking directly. Severity and likelihood remain available as alternate lenses.',
    },
]
</script>

<template>
    <SeoPageLayout
        title="Risk Prioritization: rank findings in your order, not the vendor's"
        :description="`Rank your open findings against an ordered rule strategy your organisation owns. Malware, four KEV catalogues, weaponized exploits and live sightings, reachability and traceability, chained attack paths across CVSS vectors and MITRE ATT&CK, EPSS and Coalition ESS prediction, CVSS and CWSS impact, and the scores your own analysts set. Backed by the Vulnesis VDB across ${VDB_SOURCES} sources.`"
        keywords="risk prioritization, vulnerability prioritisation, risk-based vulnerability management, RBVM, exploit intelligence, reachability analysis, reachable vulnerabilities, traceability, attack path, attack chain, MITRE ATT&CK, CVSS vector, AV:N, PR:N, UI:N, CISA KEV, Vulnesis KEV, VulnCheck KEV, EPSS, CESS, Coalition ESS, CVSS, CWSS, custom scoring, weaponized exploit, Metasploit, Nuclei, CrowdSec, Shadowserver, Exploit-DB, VulnCheck XDB, malware, triage, what to fix first, Vulnesis VDB, Vulnesis"
    >
        <div
            class="rz"
            itemscope
            itemtype="https://schema.org/WebPage"
        >
            <MkHero
                eyebrow="Risk Prioritization"
                lede="Sorting a backlog by severity ranks it for somebody who has never seen your deployment. Vulnesis ranks open findings against an ordered rule strategy your organisation owns: malware, four KEV catalogues, weaponized exploits and live sightings, whether the vulnerable code is reachable, whether a finding traces to a line you can open, chained attack paths across CVSS vectors and MITRE ATT&CK, prediction models, vendor impact, and the scores your own analysts set. Drag the rules into the order your risk manager decides, save, and every priority view re-ranks against them."
                :docs-href="DOCS.risk"
                docs-label="Risk strategy docs"
                docs-track="docs_risk_prioritization"
            >
                <template #title>
                    Your queue, <em>in your order.</em>
                </template>
                <template #actions>
                    <GetDemoButton location="risk_prioritization_hero" />
                    <a
                        href="#signals"
                        class="mk-hero-btn mk-hero-btn--mint"
                        @click="trackCta('hero_signals')"
                    >
                        See the signals
                    </a>
                </template>
            </MkHero>

            <!-- The three-way ranking: too wide for the hero column, so it opens the first band -->
            <MkBand
                id="ranking"
                short
            >
                <div class="mk-panel rz-figure">
                    <RiskThreeWayRanking />
                </div>
            </MkBand>

            <MarketingShowcase
                id="in-the-console"
                :shots="riskShots"
                tone="sand"
            />

            <!-- What the feature is -->
            <MkBand>
                <p class="rz-big-lead">
                    Prioritisation is usually a number the tool hands you and will not explain. Here it is a policy
                    you wrote: an ordered list of rules, stored per organisation, applied to every finding as it
                    lands. The list is the audit trail, and it is editable by the person accountable for the risk.
                </p>
                <ul class="rz-principles">
                    <li
                        v-for="p in principles"
                        :key="p.eyebrow"
                    >
                        <span class="mk-ey">{{ p.eyebrow }}</span>
                        <h2 class="rz-h3">
                            {{ p.title }}
                        </h2>
                        <p class="mk-body">
                            {{ p.body }}
                        </p>
                    </li>
                </ul>
            </MkBand>

            <!-- A working strategy -->
            <MkBand
                id="strategy"
                flush
            >
                <div class="mk-head">
                    <p class="mk-ey">
                        Ordered rules, first match wins
                    </p>
                    <h2 class="mk-h2">
                        Move a rule. Watch the queue follow.
                    </h2>
                    <p class="mk-lede">
                        The same ten findings, against a short strategy written in the editor's own terms. Move a rule
                        up or down, or switch one off. Each finding takes the first rule it matches, and its position is
                        its tier: 0 is highest. The count beside each rule is how many findings it caught first.
                    </p>
                </div>
                <RiskStrategyPlayground />
            </MkBand>

            <!-- Signals -->
            <MkBand id="signals">
                <div class="mk-head">
                    <p class="mk-ey">
                        The signals you can rank
                    </p>
                    <h2 class="mk-h2">
                        Every rule is a question the VDB can already answer
                    </h2>
                    <p class="mk-lede">
                        A rule is only worth dragging if the data behind it exists for every finding, every day. Pick a
                        signal to see the feeds that supply it.
                    </p>
                </div>
                <RiskSignalExplorer />
            </MkBand>

            <!-- The database underneath -->
            <MkBand tone="ink">
                <div class="mk-split">
                    <div class="mk-split__text">
                        <p class="mk-ey mk-ey--mint">
                            The database underneath
                        </p>
                        <h2 class="mk-h2 mk-h2--on-dark">
                            Those feeds are samples, not the list
                        </h2>
                        <p class="mk-lede mk-lede--on-dark">
                            Naming a handful of sources per rule keeps the explanation readable. The real inputs run
                            much wider, because prioritisation is only as good as the enrichment sitting behind each
                            finding. The Vulnesis VDB aggregates, normalises and cross-references {{ VDB_SOURCES }} upstream
                            authorities, covering vulnerabilities, exploits, patch reality, malware and end-of-life
                            across 47+ ecosystems.
                        </p>
                        <p class="mk-lede mk-lede--on-dark">
                            <RouterLink
                                to="/vdb"
                                class="rz-link rz-link--light"
                                @click="trackCrossLink('/vdb')"
                            >Explore the VDB</RouterLink>, or browse
                            <a
                                href="https://docs.vulnes.is/vdb-api/sources/overview/"
                                target="_blank"
                                rel="noopener noreferrer"
                                class="rz-link rz-link--light"
                                @click="trackCrossLink('vdb-sources')"
                            >the full source list</a>.
                        </p>
                    </div>
                    <div class="mk-split__media">
                        <RiskVdbRings />
                    </div>
                </div>
            </MkBand>

            <!-- How a strategy works -->
            <MkBand id="how">
                <div class="mk-head">
                    <p class="mk-ey">
                        How a strategy works
                    </p>
                    <h2 class="mk-h2">
                        Small on purpose, so an auditor can follow it
                    </h2>
                    <p class="mk-lede">
                        Five behaviours cover everything a strategy does, which is what makes the resulting order
                        explainable.
                    </p>
                </div>
                <RiskStrategyLifecycle />
                <ol class="rz-mech">
                    <li
                        v-for="(m, i) in mechanics"
                        :key="m.title"
                    >
                        <span class="rz-mech__n">{{ String(i + 1).padStart(2, '0') }}</span>
                        <h3 class="rz-h3">
                            {{ m.title }}
                        </h3>
                        <p>{{ m.body }}</p>
                    </li>
                </ol>
                <figure class="mk-frame rz-shot">
                    <div
                        class="mk-frame__bar"
                        aria-hidden="true"
                    >
                        <i /><i /><i />
                    </div>
                    <img
                        :src="riskStrategyManagerScreenshot"
                        alt="The strategy editor open on an organisation's own Exploit driven strategy: numbered rules with drag handles, each a signal, an operator and a threshold, with Clone and Delete on the strategy itself"
                        width="2880"
                        height="1800"
                        loading="lazy"
                    >
                </figure>
                <p class="rz-cap">
                    Managing your own strategy. This organisation has moved Vulnesis KEV above CISA KEV, which is the
                    whole point: the order is theirs, and the rule list says so.
                </p>
                <p class="rz-links">
                    Read the launch write-up in the
                    <RouterLink
                        to="/articles/announcing-risk-prioritization"
                        class="rz-link"
                        @click="trackCrossLink('/articles/announcing-risk-prioritization')"
                    >Risk Prioritization announcement</RouterLink>, see how the exploitation catalogue is built in
                    <RouterLink
                        to="/articles/vulnetix-kev"
                        class="rz-link"
                        @click="trackCrossLink('/articles/vulnetix-kev')"
                    >Vulnesis KEV</RouterLink>, or read how the maturity tiers are graded in
                    <RouterLink
                        to="/articles/exploit-intelligence-signals"
                        class="rz-link"
                        @click="trackCrossLink('/articles/exploit-intelligence-signals')"
                    >Exploit intelligence signals</RouterLink>.
                </p>
            </MkBand>

            <MkCta
                eyebrow="Risk Prioritization"
                lede="Clone the default, drag four rules, and watch the backlog rearrange itself around the risk your organisation cares about."
                location="risk_prioritization_footer"
                secondary-text="See pricing"
                secondary-to="/pricing"
                :docs-href="DOCS.risk"
                docs-label="Risk strategy documentation"
                docs-track="docs_risk_prioritization_footer"
            >
                <template #title>
                    Put the queue <em>in your order.</em>
                </template>
            </MkCta>
        </div>
    </SeoPageLayout>
</template>

<style scoped lang="scss">
@use "@styles/marketing" as mk;

.rz {
    @include mk.root;
    @include mk.all;
}

.rz :where(h2, h3) { margin: 0; }
.rz :where(p, ol, ul, figure) { margin: 0; }

// The three-way ranking needs the whole column, so it sits in a panel under the hero.
.rz-figure { padding: 28px 28px 20px; }

.rz-big-lead { max-width: 72ch; font-size: 18px; line-height: 1.65; color: var(--vx-ink); }

.rz-principles {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 32px;
    margin-top: 40px;
    padding: 28px 0 0;
    border-top: 1px solid mk.$hair;
    list-style: none;
}

.rz-h3 {
    margin: 10px 0 8px;
    font-family: mk.$display;
    font-size: 26px;
    font-weight: 400;
    line-height: 1.15;
    color: var(--vx-ink);
}

.rz-mech {
    display: grid;
    grid-template-columns: repeat(5, minmax(0, 1fr));
    gap: 20px;
    margin-top: 32px;
    padding: 0;
    list-style: none;

    li { padding-top: 14px; border-top: 2px solid var(--vx-ink); }
    .rz-h3 { font-size: 22px; }
    p { font-size: 14px; line-height: 1.6; color: var(--vx-fg-muted); }
}

.rz-mech__n { font-family: mk.$mono; font-size: 12px; color: mk.$mint-on-light; }

.rz-shot { margin-top: 48px; }

.rz-cap { max-width: 80ch; margin-top: 12px; font-size: 14px; line-height: 1.6; color: var(--vx-fg-muted); }
.rz-links { margin-top: 28px; font-size: 15px; line-height: 1.7; color: var(--vx-fg-muted); }

.mk-lede--on-dark + .mk-lede--on-dark { margin-top: 16px; }

.rz-link {
    color: mk.$mint-on-light;
    text-decoration: underline;
    text-underline-offset: 2px;

    &:hover { color: var(--vx-ink); }

    &--light {
        color: var(--vx-mint);

        &:hover { color: var(--vx-cream); }
    }
}

@media (max-width: mk.$bp-md) {
    .rz-principles { grid-template-columns: minmax(0, 1fr); }
    .rz-mech { grid-template-columns: repeat(2, minmax(0, 1fr)); }
    .rz-figure { padding: 18px 14px 14px; }
}

@media (max-width: mk.$bp-sm) {
    .rz-mech { grid-template-columns: minmax(0, 1fr); }
}
</style>
