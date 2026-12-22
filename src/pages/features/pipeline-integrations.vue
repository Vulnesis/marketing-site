<script setup lang="ts">
// /integrations (also /features/pipeline-integrations): how Vulnesis fits the
// tools a team already runs. Counts, CI/CD links, connector chips and STIX
// guides come from @shared/integrations-page, which the crawler copy in
// src/ssr/pages.ts (pipelineIntegrations) renders from too. The ecosystem chips
// are the iconify marks from @shared/covered-ecosystems.
import MarketingShot from '@/components/marketing/marketing-shot.vue'
import MkCta from '@/components/marketing/mk-cta.vue'
import SeoPageLayout from '@/components/SeoPageLayout.vue'
import { ecosystemGroups, isFeaturedEcosystem } from '@shared/covered-ecosystems'
import { useGA4 } from '@shared/ga4-client'
import {
    ADOPTION_STEPS,
    CICD_LINKS,
    CONNECTOR_CARDS,
    DOCUMENTED_TOOL_COUNT,
    INTEGRATION_STATS,
    STANDARD_FORMATS,
    scannerBars,
} from '@shared/integrations-page'
import { Icon } from '@iconify/vue'
import { onMounted, onUnmounted, ref } from 'vue'
import { DOCS } from '@/shared/docs-links'

const LD_ID = 'integrations-ld'

const ga4 = useGA4()
const bars = scannerBars()

// CI/CD has its own section above, so the wall leaves that row out.
const groups = ecosystemGroups(['CI/CD'])

const trackCrossLink = (target: string): void => {
    ga4.trackInteraction('cross_link_click', 'navigation', target)
}

onMounted(() => {
    ga4.trackPageView('/integrations')

    document.getElementById(LD_ID)?.remove()

    const script = document.createElement('script')

    script.id = LD_ID
    script.type = 'application/ld+json'
    script.textContent = JSON.stringify({
        '@context': 'https://schema.org',
        '@type': 'WebPage',
        '@id': 'https://www.vulnes.is/integrations#webpage',
        name: 'Integrations',
        url: 'https://www.vulnes.is/integrations',
        description: `Scanners, pipelines, repositories, cloud accounts, chat and SOC tools connect to one platform: ${DOCUMENTED_TOOL_COUNT} documented security tools and ${CICD_LINKS.length} CI/CD platforms.`,
        isPartOf: { '@type': 'WebSite', name: 'Vulnesis', url: 'https://www.vulnes.is' },
    })
    document.head.appendChild(script)
})

onUnmounted(() => {
    document.getElementById(LD_ID)?.remove()
})
</script>

<template>
    <SeoPageLayout
        :title="`Integrations: ${DOCUMENTED_TOOL_COUNT} security tools, ${CICD_LINKS.length} CI/CD platforms`"
        :description="`Keep every tool you already run. Scanners, pipelines, repositories, cloud, chat and SOC tools connect to Vulnesis: ${DOCUMENTED_TOOL_COUNT} documented tools, ${CICD_LINKS.length} CI/CD platforms, SARIF, CycloneDX and SPDX.`"
        keywords="security integrations, SARIF, SPDX, CycloneDX, SBOM, CI/CD security, GitHub Actions, GitLab CI, Jenkins, GitHub App, GitLab, Wiz, AWS Security Hub, Slack, Jira, STIX 2.1, OpenCTI, MISP, Microsoft Sentinel, Splunk, scan coverage, vulnerability management"
    >
        <div class="int">
            <!-- Hero -->
            <section
                class="fr-hero"
                data-band="hero"
            >
                <div class="fr-wrap">
                    <p class="fr-ey fr-ey--mint">
                        Resolve Platform · Integrations
                    </p>
                    <h1 class="fr-h1 int__title">
                        Keep every tool you already run. <em>Vulnesis meets them where they are.</em>
                    </h1>
                    <p class="fr-lede fr-mutd">
                        Your scanners, pipelines, repositories, cloud accounts, chat and SOC tools connect to one platform without a change programme. What they already produce becomes one prioritised, evidenced queue.
                    </p>
                    <dl class="fr-g6 int__stats">
                        <div
                            v-for="s in INTEGRATION_STATS"
                            :key="s.label"
                        >
                            <dt
                                class="int__stat-n"
                                :class="{ 'int__stat-n--accent': s.accent }"
                            >
                                {{ s.n }}
                            </dt>
                            <dd class="fr-mutd int__stat-label">
                                {{ s.label }}
                            </dd>
                        </div>
                    </dl>
                    <div class="fr-hero__actions">
                        <a
                            :href="DOCS.ciCd"
                            target="_blank"
                            rel="noopener noreferrer"
                            @click="trackCrossLink('docs_pipeline_integrations')"
                        >CI/CD docs</a>
                        <a
                            :href="DOCS.integrations"
                            target="_blank"
                            rel="noopener noreferrer"
                            @click="trackCrossLink('docs_integrations')"
                        >Integrations docs</a>
                    </div>
                </div>
            </section>

            <!-- Change management -->
            <section
                id="change-management"
                class="mk-section"
                data-band="cream"
            >
                <div class="fr-wrap fr-split">
                    <div class="int__col">
                        <p class="fr-ey fr-ey--teal">
                            Change management
                        </p>
                        <h2 class="fr-h2">
                            Slots into the workflows you already run.
                        </h2>
                        <p class="fr-mut fr-body int__p18">
                            Each source connects with one click, and the coverage report shows which are active, stale or missing. Teams keep working the way they do today, so the evidence Vulnesis collects is a side effect of practices already in place rather than a new process to roll out or a business intelligence project to staff.
                        </p>
                        <ol class="int__steps">
                            <li
                                v-for="(step, i) in ADOPTION_STEPS"
                                :key="step.title"
                            >
                                <span
                                    class="int__step-n"
                                    aria-hidden="true"
                                >{{ i + 1 }}</span>
                                <p><b>{{ step.title }}</b> <span class="fr-mut">{{ step.body }}</span></p>
                            </li>
                        </ol>
                    </div>
                    <figure class="fr-frame int__figure">
                        <div
                            class="fr-frame__bar"
                            aria-hidden="true"
                        >
                            <i /><i /><i /><span class="fr-frame__url">resolve.vulnes.is/reports/coverage</span>
                        </div>
                        <MarketingShot
                            name="coverage-overview-spot"
                            theme="light"
                            frame="bare"
                            :width="2400"
                            :height="1688"
                            alt="The scan coverage report with a heatmap of volume, reach and recency for each scanner category, each with an active, stale or no coverage status"
                        />
                    </figure>
                </div>
            </section>

            <!-- Scanners -->
            <section
                id="scanners"
                class="mk-section mk-section--short-top"
                data-band="cream"
            >
                <div class="fr-wrap fr-split fr-split--top">
                    <div class="int__scan-copy">
                        <p class="fr-ey fr-ey--teal">
                            Bring your scanners
                        </p>
                        <h2 class="fr-h2">
                            {{ DOCUMENTED_TOOL_COUNT }} tools, each with its own page.
                        </h2>
                        <p class="fr-mut int__p16">
                            Vulnesis ships no scanner you have to replace. It reads whatever you run, normalises it against one schema and collapses overlapping results into a single decision with one owner. Every tool page shows the exact format it emits and how Vulnesis reads it.
                        </p>
                        <div class="int__tiers">
                            <span class="fr-pill fr-pill--free">Open source CLI tools: free</span>
                            <span class="fr-pill fr-pill--pro">Vendor platforms: Pro</span>
                        </div>
                        <RouterLink
                            to="/tools/semgrep"
                            class="fr-link"
                            @click="trackCrossLink('integrations_tools')"
                        >
                            Browse every tool
                        </RouterLink>
                    </div>
                    <ul
                        class="int__bars"
                        aria-label="Documented tools by category"
                    >
                        <li
                            v-for="b in bars"
                            :key="b.id"
                            class="int__bar"
                        >
                            <span>{{ b.label }}</span>
                            <span
                                class="int__bar-track"
                                aria-hidden="true"
                            ><span
                                class="int__bar-fill"
                                :style="{ width: `${b.pct}%` }"
                            /></span>
                            <span class="fr-mut">{{ b.count }}</span>
                        </li>
                    </ul>
                </div>
            </section>

            <!-- CI/CD -->
            <section
                id="cicd"
                class="mk-section mk-section--ink"
                data-band="ink"
            >
                <div class="fr-wrap">
                    <div class="fr-split int__cicd-head">
                        <div class="int__col">
                            <p class="fr-ey fr-ey--mint">
                                CI/CD
                            </p>
                            <h2 class="fr-h2 fr-h2--light">
                                Runs wherever you build.
                            </h2>
                            <p class="fr-mutd int__p16">
                                One Go binary, SARIF, CycloneDX and SPDX out, one exit code, and the same organisation policy on every platform. Free on the Community tier.
                            </p>
                        </div>
                        <div class="fr-term int__install">
                            uses: Vulnesis/cli@v0.0.1
                            <div class="fr-mutd int__install-alt">
                                or curl -fsSL https://cli.vulnes.is/install.sh | sh
                            </div>
                        </div>
                    </div>
                    <ul class="fr-g6 int__cicd-grid">
                        <li
                            v-for="p in CICD_LINKS"
                            :key="p.to"
                        >
                            <RouterLink
                                :to="p.to"
                                class="int__cicd-link"
                            >
                                {{ p.name }}
                            </RouterLink>
                        </li>
                    </ul>
                </div>
            </section>

            <!-- Connectors -->
            <section
                id="connectors"
                class="mk-section"
                data-band="cream"
            >
                <div class="fr-wrap">
                    <p class="fr-ey fr-ey--teal">
                        Connectors
                    </p>
                    <h2 class="fr-h2">
                        Repositories, cloud, chat and the SOC
                    </h2>
                    <div class="fr-g3 int__cards">
                        <div
                            v-for="c in CONNECTOR_CARDS"
                            :key="c.title"
                            class="fr-card"
                            :class="{ 'fr-card--ink': c.dark }"
                        >
                            <div class="int__card-head">
                                <h3
                                    class="fr-h3"
                                    :class="{ 'fr-h3--light': c.dark }"
                                >
                                    {{ c.title }}
                                </h3>
                                <span
                                    class="fr-pill"
                                    :class="`fr-pill--${c.tierTone}`"
                                >{{ c.tier }}</span>
                            </div>
                            <p
                                class="int__card-body"
                                :class="c.dark ? 'fr-mutd' : 'fr-mut'"
                            >
                                {{ c.body }}
                            </p>
                            <ul class="fr-chips">
                                <li
                                    v-for="chip in c.chips"
                                    :key="chip.label"
                                >
                                    <RouterLink
                                        v-if="chip.to"
                                        :to="chip.to"
                                        class="fr-chip"
                                        :class="{ 'fr-chip--dark': c.dark }"
                                    >
                                        {{ chip.label }}
                                    </RouterLink>
                                    <span
                                        v-else
                                        class="fr-chip"
                                        :class="{ 'fr-chip--featured': chip.featured }"
                                    >{{ chip.label }}</span>
                                </li>
                            </ul>
                        </div>
                    </div>
                </div>
            </section>

            <!-- Ecosystem -->
            <section
                id="ecosystem"
                class="mk-section mk-section--short-top"
                data-band="cream"
            >
                <div class="fr-wrap">
                    <h2 class="fr-h2">
                        Unify your entire ecosystem
                    </h2>
                    <p class="fr-mut int__eco-lede">
                        Keep every tool you already run. Vulnesis meets them where they are.
                    </p>
                    <div
                        v-for="g in groups"
                        :key="g.category"
                        class="int__cat"
                    >
                        <h3 class="fr-ey fr-ey--teal int__cat-label">
                            {{ g.label }}
                        </h3>
                        <ul class="fr-chips">
                            <li
                                v-for="eco in g.items"
                                :key="eco.name"
                                class="fr-chip"
                                :class="{ 'fr-chip--featured': isFeaturedEcosystem(eco) }"
                            >
                                <Icon
                                    :icon="eco.icon"
                                    class="int__eco-icon"
                                    aria-hidden="true"
                                />
                                <span>{{ eco.name }}</span>
                            </li>
                        </ul>
                    </div>
                </div>
            </section>

            <!-- Standards and the demo -->
            <MkCta
                eyebrow="Three standards, total coverage"
                location="integrations_footer"
                :docs-href="DOCS.ciCd"
                docs-label="CI/CD documentation"
                docs-track="docs_pipeline_integrations_footer"
            >
                <template #title>
                    If it speaks SARIF, CycloneDX or SPDX, it already works with <em>Vulnesis</em>.
                </template>
                <ul class="fr-chips int__formats">
                    <li
                        v-for="f in STANDARD_FORMATS"
                        :key="f"
                        class="fr-chip fr-chip--dark"
                    >
                        {{ f }}
                    </li>
                </ul>
            </MkCta>
        </div>
    </SeoPageLayout>
</template>

<style scoped lang="scss">
@use "@styles/feature-redesign" as fr;
@use "@styles/marketing" as mk;

.int {
    @include fr.root;
    @include fr.type;
    @include fr.hero;
    @include fr.layout;
    @include fr.frame;
    @include fr.parts;
    @include mk.section;
}

.int__title { max-width: 940px; }

.int__stats {
    margin: 48px 0 0;
    gap: 24px;

    dd { margin: 0; }
}

.int__stat-n {
    font-family: fr.$serif;
    font-size: 44px;
    color: var(--vx-cream);
    line-height: 1;

    &--accent { color: var(--vx-mint); }
}

.int__stat-label { font-size: 13px; }

.int__col { flex: 1 1 0; }
.int__figure { flex: 1.2 1 0; }

.int__p18 { margin-top: 18px; }

.int__p16 {
    font-size: 16px;
    line-height: 1.65;
    margin: 16px 0 0;
}

.int__steps {
    display: flex;
    flex-direction: column;
    gap: 14px;
    margin: 26px 0 0;
    padding: 0;
    list-style: none;

    li {
        display: flex;
        gap: 14px;
        align-items: baseline;
    }

    p { margin: 0; }
}

.int__step-n {
    font-family: fr.$serif;
    font-size: 30px;
    color: var(--vx-mint-strong);
    flex: 0 0 34px;
}

.int__scan-copy { flex: 0 1 400px; }

.int__tiers {
    display: flex;
    gap: 8px;
    flex-wrap: wrap;
    margin-top: 18px;
}

.int__bars {
    flex: 1 1 0;
    margin: 0;
    padding: 0;
    list-style: none;
}

.int__bar {
    display: grid;
    grid-template-columns: 160px minmax(0, 1fr) 40px;
    gap: 14px;
    align-items: center;
    font-size: 14px;
    padding: 6px 0;

    @media (max-width: fr.$bp-sm) { grid-template-columns: 110px minmax(0, 1fr) 32px; }
}

.int__bar-track { display: block; }

.int__bar-fill {
    display: block;
    height: 14px;
    border-radius: 999px;
    background: var(--vx-mint-strong);
}

.int__cicd-head {
    align-items: flex-end;
    gap: 32px;
}

.int .int__install {
    flex: 0 1 380px;
    padding: 16px;
}

.int__install-alt {
    font-size: 12px;
    margin-top: 6px;
}

.int__cicd-grid {
    margin: 32px 0 0;
    padding: 0;
    list-style: none;
}

.int .int__cicd-link {
    display: flex;
    align-items: center;
    justify-content: center;
    min-height: 44px;
    height: 100%;
    font-size: 13px;
    padding: 10px 12px;
    border-radius: 10px;
    background: var(--vx-ink-2);
    border: 1px solid var(--vx-mint-20);
    color: var(--vx-bone);
    text-align: center;
    text-decoration: none;

    &:hover,
    &:focus-visible {
        border-color: var(--vx-mint);
        color: var(--vx-cream);
    }
}

.int__cards { margin-top: 32px; }

.int__card-head {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 12px;
}

.int__card-body {
    font-size: 14px;
    line-height: 1.55;
    margin: 10px 0 12px;
}

.int__eco-lede {
    font-size: 17px;
    line-height: 1.6;
    margin: 12px 0 28px;
}

.int__cat {
    display: grid;
    grid-template-columns: 150px minmax(0, 1fr);
    gap: 16px;
    padding: 14px 0;
    border-top: 1px solid fr.ink(12%);

    &:last-child { border-bottom: 1px solid fr.ink(12%); }

    @media (max-width: fr.$bp-sm) { grid-template-columns: minmax(0, 1fr); }
}

.int .int__cat-label {
    font-weight: 400;
    padding-top: 6px;
}

.int__eco-icon {
    width: 16px;
    height: 16px;
    flex-shrink: 0;
}

.int .int__formats {
    justify-content: center;
    margin-top: 24px;
}
</style>
