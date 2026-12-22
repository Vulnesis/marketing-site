<script setup lang="ts">
// /features/github-scanning: the gha command family. Four rule layers (org,
// settings, workflows, action references) and 63 VNX-GH rules, an example run,
// seven GitHub Actions workflows with their permissions, provenance through GitHub
// attestations and TEA, and the known ways malware spreads through GitHub with what
// catches each one. Copy and data are in @shared/github-scanning and
// @shared/github-scanning-vectors; the crawler copy in src/ssr/pages.ts renders the
// same modules. .repo/github-scanning-marketing.md describes the page.
import SeoPageLayout from '@/components/SeoPageLayout.vue'
import MkBand from '@/components/marketing/mk-band.vue'
import MkCta from '@/components/marketing/mk-cta.vue'
import MkFaq from '@/components/marketing/mk-faq.vue'
import MkHero from '@/components/marketing/mk-hero.vue'
import GhForkPath from '@/components/github-scanning/gh-fork-path.vue'
import GhLayerStack from '@/components/github-scanning/gh-layer-stack.vue'
import GhUseCases from '@/components/github-scanning/gh-use-cases.vue'
import GhVectorMatrix from '@/components/github-scanning/gh-vector-matrix.vue'
import { useGA4 } from '@shared/ga4-client'
import {
    GH_EXAMPLE_NOTES,
    GH_EXAMPLE_TERMINAL,
    GH_FAMILY,
    GH_FAQ,
    GH_HERO,
    GH_LAYERS,
    GH_PROVENANCE,
    GH_RELEASE_PATH,
    GH_RULE_COUNT,
} from '@shared/github-scanning'
import { GH_TOOLS, GH_VECTORS } from '@shared/github-scanning-vectors'
import { onMounted, onUnmounted } from 'vue'
import { DOCS, type DocsKey } from '@/shared/docs-links'

const LD_ID = 'github-scanning-ld'
const PAGE = '/features/github-scanning'

const ga4 = useGA4()
const trackCrossLink = (target: string): void => {
    ga4.trackInteraction('cross_link_click', 'navigation', target)
}

const docsHref = (key: string): string => DOCS[key as DocsKey]

onMounted(() => {
    ga4.trackPageView(PAGE)

    document.getElementById(LD_ID)?.remove()

    const script = document.createElement('script')

    script.id = LD_ID
    script.type = 'application/ld+json'
    script.textContent = JSON.stringify({
        '@context': 'https://schema.org',
        '@type': 'SoftwareApplication',
        '@id': `https://www.vulnes.is${PAGE}#software`,
        name: 'Vulnesis GitHub Scanning',
        applicationCategory: 'SecurityApplication',
        operatingSystem: 'Cross-platform',
        offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD', description: 'Free tier available' },
        featureList: [
            ...GH_LAYERS.map(l => `${l.name}: ${l.rules.length} rules (${l.command})`),
            'SARIF 2.1.0 output and GitHub code scanning upload',
            'GitHub Actions for every gha command',
            'GitHub attestations and Transparency Exchange API releases',
            `${GH_VECTORS.length} GitHub malware vectors mapped to rules and detectors`,
        ],
    })
    document.head.appendChild(script)
})

onUnmounted(() => {
    document.getElementById(LD_ID)?.remove()
})
</script>

<template>
    <SeoPageLayout
        title="GitHub Scanning: workflows, actions, repository settings and org policy"
        :description="`vulnesis gha audits the GitHub around your code with ${GH_RULE_COUNT} rules across workflows, action references, repository settings and organisation policy, gates pull requests in GitHub Actions, and maps each known GitHub malware vector to what catches it.`"
        keywords="GitHub Actions security, GitHub security scanning, workflow security, pwn request, pull_request_target, script injection, action pinning, impostor commit, repository settings audit, branch protection audit, GitHub org security, self-hosted runner security, GitHub malware, tj-actions, Shai-Hulud, GhostAction, zizmor alternative, SARIF, vulnesis gha"
    >
        <div class="ghs">
            <MkHero
                :eyebrow="GH_HERO.eyebrow"
                :docs-href="DOCS.ghaAuditAction"
                docs-label="gha-audit action docs"
                docs-track="docs_gha_audit"
            >
                <template #title>
                    GitHub <em>scanning</em> for workflows, actions, settings and org policy
                </template>
                <template #lede>
                    <p class="mk-hero__lede hero-sub">
                        {{ GH_HERO.lede }}
                    </p>
                    <pre class="hero-cmd"><code><span class="t-prompt">$</span> {{ GH_HERO.command }}</code></pre>
                    <p class="ghs__meta">
                        {{ GH_HERO.meta }}
                    </p>
                </template>
                <template #actions>
                    <a
                        href="#rules"
                        class="mk-hero-btn mk-hero-btn--sand"
                        @click="trackCrossLink('#rules')"
                    >
                        Browse the {{ GH_RULE_COUNT }} rules
                    </a>
                    <a
                        href="#malware"
                        class="mk-hero-btn mk-hero-btn--mint"
                        @click="trackCrossLink('#malware')"
                    >
                        See the malware vectors
                    </a>
                </template>
                <template #visual>
                    <GhForkPath />
                </template>
            </MkHero>

            <!-- Breadth: four layers -->
            <MkBand id="rules">
                <div class="sf-head">
                    <p class="eyebrow">
                        Four layers, {{ GH_RULE_COUNT }} rules
                    </p>
                    <h2 class="section-headline">
                        GitHub posture rules by layer
                    </h2>
                    <p class="section-sub">
                        Each layer has its own command, and <code>gha audit</code> runs all of them. Pick a layer to see what it reads and the rules it raises. Without a GitHub token the workflow rules still run on the files in the checkout; rules that need the API report "not evaluated" instead of passing.
                    </p>
                </div>
                <GhLayerStack @cross-link="trackCrossLink" />
                <h3 class="ghs__h3">
                    Publishing and collecting results
                </h3>
                <div class="ghs__family">
                    <a
                        v-for="f in GH_FAMILY"
                        :key="f.command"
                        :href="docsHref(f.docs)"
                        target="_blank"
                        rel="noopener noreferrer"
                        class="ghs__family-card"
                        @click="trackCrossLink(`docs_${f.docs}`)"
                    >
                        <code>{{ f.command }}</code>
                        <span>{{ f.what }}</span>
                    </a>
                </div>
                <p class="sf-related sf-related--after">
                    The IaC scanner also reads workflow files, as configuration: see
                    <RouterLink
                        to="/features/iac-scanning"
                        class="sf-inline-link"
                        @click="trackCrossLink('/features/iac-scanning')"
                    >
                        infrastructure as code scanning
                    </RouterLink>. Every other scanner category is on the
                    <RouterLink
                        to="/features/code-scanner"
                        class="sf-inline-link"
                        @click="trackCrossLink('/features/code-scanner')"
                    >
                        code scanner page
                    </RouterLink>.
                </p>
            </MkBand>

            <!-- Example run (ink) -->
            <MkBand
                id="example"
                tone="ink"
            >
                <div class="ghs__example">
                    <div class="ghs__example-copy">
                        <p class="eyebrow eyebrow--light">
                            Example run
                        </p>
                        <h2 class="section-headline section-headline--light">
                            Audit output for the fork pull request above
                        </h2>
                        <div
                            v-for="n in GH_EXAMPLE_NOTES"
                            :key="n.title"
                            class="ghs__note"
                        >
                            <h3>{{ n.title }}</h3>
                            <p>{{ n.body }}</p>
                        </div>
                    </div>
                    <figure class="ghs__example-term">
                        <div class="sf-terminal">
                            <div class="sf-terminal__bar">
                                <span class="dot" />
                                <span class="dot" />
                                <span class="dot" />
                            </div>
                            <pre class="sf-terminal__body"><code>{{ GH_EXAMPLE_TERMINAL }}</code></pre>
                        </div>
                        <figcaption>A sample run against a sample repository.</figcaption>
                    </figure>
                </div>
            </MkBand>

            <!-- Workflow examples -->
            <MkBand id="workflows">
                <div class="sf-head">
                    <p class="eyebrow">
                        GitHub Actions
                    </p>
                    <h2 class="section-headline">
                        Example workflows and the permissions they need
                    </h2>
                    <p class="section-sub">
                        Every scanner in the CLI is also a GitHub Action under <code>Vulnesis/cli</code>. The first two gate a merge with no Vulnesis account. The next three upload results with an API key, and the last two need a GitHub App or a scoped token. Each tab lists every permission it asks for and why.
                    </p>
                </div>
                <GhUseCases @cross-link="trackCrossLink" />
                <p class="sf-related sf-related--after">
                    More GitHub Actions setups, including authentication and the full action list, are on the
                    <RouterLink
                        to="/integrations/github-actions"
                        class="sf-inline-link"
                        @click="trackCrossLink('/integrations/github-actions')"
                    >
                        GitHub Actions integration page
                    </RouterLink>, and the gate policies on
                    <RouterLink
                        to="/features/quality-gate"
                        class="sf-inline-link"
                        @click="trackCrossLink('/features/quality-gate')"
                    >
                        quality gate
                    </RouterLink>.
                </p>
            </MkBand>

            <!-- Provenance (sand) -->
            <MkBand
                id="provenance"
                tone="sand"
            >
                <div class="sf-head">
                    <p class="eyebrow">
                        Provenance
                    </p>
                    <h2 class="section-headline">
                        GitHub attestations and TEA releases
                    </h2>
                    <p class="section-sub">
                        GitHub attestations answer "was this built by that workflow". The Transparency Exchange API answers "what is in version 2.4.1 of this product" for anyone holding a package URL. The release workflow above writes both from the same bytes.
                    </p>
                </div>
                <ol
                    class="ghs__path"
                    aria-label="Release path"
                >
                    <li
                        v-for="(s, i) in GH_RELEASE_PATH"
                        :key="s.title"
                    >
                        <span class="ghs__path-n">{{ String(i + 1).padStart(2, '0') }}</span>
                        <span class="ghs__path-title">{{ s.title }}</span>
                        <code>{{ s.code }}</code>
                    </li>
                </ol>
                <div class="ghs__prov">
                    <article
                        v-for="col in GH_PROVENANCE"
                        :key="col.title"
                        class="ghs__prov-card"
                    >
                        <span class="ghs__prov-tag">{{ col.tag }}</span>
                        <h3>{{ col.title }}</h3>
                        <p class="ghs__prov-lede">
                            {{ col.lede }}
                        </p>
                        <ul>
                            <li
                                v-for="pt in col.points"
                                :key="pt"
                            >
                                {{ pt }}
                            </li>
                        </ul>
                        <pre class="ghs__prov-cmd"><code>{{ col.command }}</code></pre>
                        <details
                            v-for="m in col.more"
                            :key="m.q"
                            class="ghs__prov-more"
                        >
                            <summary>{{ m.q }}</summary>
                            <p>{{ m.a }}</p>
                        </details>
                        <p class="ghs__prov-links">
                            <template
                                v-for="l in col.links"
                                :key="l.label"
                            >
                                <RouterLink
                                    v-if="l.to"
                                    :to="l.to"
                                    @click="trackCrossLink(l.to)"
                                >
                                    {{ l.label }}
                                </RouterLink>
                                <a
                                    v-else-if="l.key"
                                    :href="docsHref(l.key)"
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    @click="trackCrossLink(`docs_${l.key}`)"
                                >{{ l.label }}</a>
                            </template>
                        </p>
                    </article>
                </div>
            </MkBand>

            <!-- Malware vectors -->
            <MkBand id="malware">
                <div class="sf-head">
                    <p class="eyebrow eyebrow--red">
                        Malware on GitHub
                    </p>
                    <h2 class="section-headline">
                        Known GitHub malware vectors and Vulnesis coverage
                    </h2>
                    <p class="section-sub">
                        {{ GH_VECTORS.length }} published vectors, each with a named incident or disclosure. Open a row for the mechanism, the sources, and the rule, detector or API call that catches each step. The grey columns mark {{ GH_TOOLS.length }} other tools from their own rule lists and launch posts. Where nothing helps, the row says so.
                    </p>
                </div>
                <GhVectorMatrix @cross-link="trackCrossLink" />
                <p class="sf-related sf-related--after">
                    The detectors behind the Scan column are on the
                    <RouterLink
                        to="/features/malscan"
                        class="sf-inline-link"
                        @click="trackCrossLink('/features/malscan')"
                    >
                        malware scanning page
                    </RouterLink>, the install-time block behind the Gate column on
                    <RouterLink
                        to="/features/package-firewall"
                        class="sf-inline-link"
                        @click="trackCrossLink('/features/package-firewall')"
                    >
                        Package Firewall
                    </RouterLink>, and the GitHub App behind the Factory column on
                    <RouterLink
                        to="/features/software-factory"
                        class="sf-inline-link"
                        @click="trackCrossLink('/features/software-factory')"
                    >
                        Software Factory
                    </RouterLink>.
                </p>
            </MkBand>

            <MkFaq
                :items="GH_FAQ"
                title="Frequently asked questions"
                eyebrow="Questions"
            />

            <MkCta
                eyebrow="GitHub scanning"
                lede="The audit and the gate need no account. Add an API key when you want history, the Software Factory watching every push, and results in the Resolve Platform."
                location="github_scanning_bottom"
                secondary-text="Get a free API key"
                secondary-to="/resolve/register"
                :docs-href="DOCS.githubActions"
                docs-label="GitHub Actions docs"
                docs-track="docs_github_actions_footer"
            >
                <template #title>
                    Try GitHub scanning <em>on one repository</em>
                </template>
                <pre class="hero-cmd ghs__cta-cmd"><code><span class="t-prompt">$</span> vulnesis gha init</code></pre>
            </MkCta>
        </div>
    </SeoPageLayout>
</template>

<style lang="scss" scoped>
@use "@styles/scanner-feature" as sf;
@use "@styles/marketing" as mk;

.ghs {
    @include sf.scanner-feature-page;
}

.ghs__meta {
    margin: 14px 0 0;
    font-family: mk.$mono;
    font-size: 13px;
    color: mk.$on-dark-faint;
}

.ghs__h3 {
    margin: 48px 0 0;
    font-size: 18px;
    font-weight: 600;
    text-align: left;
}

.ghs__family {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(260px, 1fr));
    gap: 12px;
    margin-top: 16px;
    text-align: left;
}

.ghs__family-card {
    display: flex;
    flex-direction: column;
    gap: 6px;
    padding: 18px;
    border-radius: 12px;
    border: 1px solid var(--vx-border);
    background: var(--vx-white);
    color: var(--vx-ink);
    text-decoration: none;

    code { font-family: mk.$mono; font-size: 13px; color: mk.$mint-on-light; }
    span { font-size: 14px; color: var(--vx-fg-muted); }

    &:hover { border-color: mk.$mint-on-light; }
}

.ghs__example {
    display: flex;
    flex-wrap: wrap;
    gap: 48px;
    align-items: flex-start;
    text-align: left;
}

.ghs__example-copy {
    flex: 4 1 340px;
    min-width: 0;
    display: flex;
    flex-direction: column;
    gap: 18px;
}

.ghs__note {
    padding-top: 14px;
    border-top: 1px solid mk.bone(16%);

    h3 { margin: 0; font-size: 16px; font-weight: 600; color: var(--vx-white); }
    p { margin: 4px 0 0; font-size: 15px; color: mk.$on-dark-body; }
}

.ghs__example-term {
    flex: 7 1 560px;
    min-width: 0;
    margin: 0;

    .sf-terminal { margin: 0; }

    figcaption { margin-top: 10px; font-size: 13px; color: mk.$on-dark-faint; }
}

.ghs__path {
    list-style: none;
    margin: 40px 0 0;
    padding: 0;
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
    gap: 12px;
    text-align: left;

    li {
        display: flex;
        flex-direction: column;
        gap: 6px;
        padding: 18px 12px 18px 0;
        border-top: 2px solid var(--vx-ink);
    }

    code { font-family: mk.$mono; font-size: 12px; color: var(--vx-fg-muted); }
}

.ghs__path-n { font-family: mk.$mono; font-size: 12px; color: mk.$mint-on-light; }
.ghs__path-title { font-weight: 600; }

.ghs__prov {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(min(100%, 420px), 1fr));
    gap: 24px;
    margin-top: 32px;
    text-align: left;
}

.ghs__prov-card {
    background: var(--vx-white);
    border-radius: 16px;
    padding: 32px;
    display: flex;
    flex-direction: column;
    gap: 16px;
    min-width: 0;

    h3 { margin: 0; font-family: mk.$display; font-weight: 400; font-size: 32px; }

    ul {
        margin: 0;
        padding-left: 18px;
        display: flex;
        flex-direction: column;
        gap: 8px;
    }
}

.ghs__prov-tag {
    font-family: mk.$mono;
    font-size: 12px;
    letter-spacing: 0.08em;
    text-transform: uppercase;
    color: mk.$mint-on-light;
}

.ghs__prov-lede { margin: 0; color: var(--vx-fg-muted); }

.ghs__prov-cmd {
    margin: 0;
    background: var(--vx-ink);
    color: var(--vx-bone);
    border-radius: 10px;
    padding: 14px 16px;
    font-family: mk.$mono;
    font-size: 12.5px;
    line-height: 1.6;
    overflow-x: auto;

    code { color: inherit; background: none; padding: 0; font: inherit; }
}

.ghs__prov-more {
    border-top: 1px solid var(--vx-border);
    padding-top: 12px;

    summary { cursor: pointer; font-weight: 500; min-height: 28px; }
    p { margin: 8px 0 0; font-size: 15px; color: var(--vx-fg-muted); }
}

.ghs__prov-links {
    margin: 0;
    display: flex;
    gap: 18px;
    flex-wrap: wrap;
    font-size: 14px;

    a { color: mk.$mint-on-light; }
}

.ghs__cta-cmd { margin: 20px auto 0; max-width: 420px; }
</style>
