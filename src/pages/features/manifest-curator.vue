<script setup lang="ts">
// /features/manifest-curator: choosing versions across a whole manifest, the four
// policies, what waits for a yes, problems deep in the resolved tree, generated
// lockfiles, the three views and shipping as a pull request or a download. The
// lists are in @shared/manifest-curator-page, which the crawler copy in
// src/ssr/pages.ts (SCANNER_FEATURE_PAGES, slug `manifest-curator`) renders from too.
import CuratorFigure from '@/components/curator/CuratorFigure.vue'
import GetDemoButton from '@/components/marketing/GetDemoButton.vue'
import MkCta from '@/components/marketing/mk-cta.vue'
import SeoPageLayout from '@/components/SeoPageLayout.vue'
import { useGA4 } from '@shared/ga4-client'
import {
    MC_COVERAGE,
    MC_HELD_BACK,
    MC_LOCK_ECOSYSTEMS,
    MC_OVERRIDES,
    MC_POLICIES,
    MC_SHIP,
    MC_VIEWS,
    SAFEST_LATEST_NOTE,
} from '@shared/manifest-curator-page'
import { onMounted, onUnmounted, ref } from 'vue'
import { DOCS } from '@/shared/docs-links'

const LD_ID = 'manifest-curator-ld'

const ga4 = useGA4()
const trackCrossLink = (target: string): void => {
    ga4.trackInteraction('cross_link_click', 'navigation', target)
}

onMounted(() => {
    ga4.trackPageView('/features/manifest-curator')

    document.getElementById(LD_ID)?.remove()

    const script = document.createElement('script')

    script.id = LD_ID
    script.type = 'application/ld+json'
    script.textContent = JSON.stringify({
        '@context': 'https://schema.org',
        '@type': 'SoftwareApplication',
        '@id': 'https://www.vulnes.is/features/manifest-curator#software',
        name: 'Vulnesis Dependency Curator',
        applicationCategory: 'SecurityApplication',
        operatingSystem: 'Cross-platform',
        featureList: [
            ...MC_POLICIES.map(p => `${p.label} version policy`),
            'Transitive dependency overrides in the manifest section for each ecosystem',
            'Generated, read-only lockfiles',
            'Workflow, text and diff views',
            'Pull request through the GitHub App, or download',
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
        title="Dependency curator: choose versions across a whole manifest"
        description="Choose Safest, Stable, Latest or Rolling versions for a whole manifest, fix problems deep in the resolved tree, review generated lockfiles and open a pull request."
        keywords="dependency curator, dependency updates, Safe Harbour, safest version, rolling version, transitive dependencies, overrides, lockfile, pull request, package.json, requirements.txt, go.mod, Vulnesis"
    >
        <div class="mc">
            <section
                class="fr-hero"
                data-band="hero"
            >
                <div class="fr-wrap fr-split">
                    <div class="mc__hero-copy">
                        <p class="fr-ey fr-ey--mint">
                            Dependency curator
                        </p>
                        <h1 class="fr-h1">
                            Curate the <em>versions in your manifests</em>
                        </h1>
                        <p class="fr-lede fr-mutd mc__lede">
                            Pick a policy for every package in a manifest, deal with the exceptions one at a time, read the final files, then open or update a pull request. Lockfiles are generated for you and never edited by hand.
                        </p>
                        <div class="fr-hero__actions">
                            <GetDemoButton location="manifest_curator_hero" />
                            <RouterLink
                                to="/features/safe-patching"
                                @click="trackCrossLink('/features/safe-patching')"
                            >
                                Safe patching
                            </RouterLink>
                            <a
                                :href="DOCS.scaAutofix"
                                target="_blank"
                                rel="noopener noreferrer"
                                @click="trackCrossLink('docs_manifest_curator')"
                            >Dependency fix docs</a>
                        </div>
                    </div>
                    <div class="mc__hero-fig">
                        <CuratorFigure
                            kind="workflow"
                            label="The Workflow view of the dependency curator: the express package open to its version history and the problem in its resolved tree, with lodash and path-to-regexp ready to ship."
                        />
                    </div>
                </div>
            </section>

            <section
                id="policies"
                class="mk-section"
                data-band="cream"
            >
                <div class="fr-wrap">
                    <p class="fr-ey fr-ey--teal">
                        Four policies
                    </p>
                    <h2 class="fr-h2 mc__narrow">
                        Each policy shows what it would do before you pick it
                    </h2>
                    <ul class="fr-g4 mc__policies">
                        <li
                            v-for="p in MC_POLICIES"
                            :key="p.id"
                            class="fr-card"
                        >
                            <h3 class="fr-h3 mc__h3">
                                {{ p.label }}
                            </h3>
                            <p class="fr-mut mc__small">
                                {{ p.summary }}
                            </p>
                            <p class="fr-mut mc__small">
                                {{ p.detail }}
                            </p>
                        </li>
                    </ul>
                    <p class="fr-mut mc__note">
                        Every pick comes from versions Safe Harbour clears: no known vulnerability, exploit or malware report. The database works each one out with the ecosystem's own version rules. {{ SAFEST_LATEST_NOTE }}
                    </p>
                </div>
            </section>

            <section
                id="triage"
                class="mk-section mk-section--short-top"
                data-band="cream"
            >
                <div class="fr-wrap">
                    <p class="fr-ey fr-ey--teal">
                        Held back until you accept
                    </p>
                    <h2 class="fr-h2 mc__narrow">
                        Only the packages that need you ask for you
                    </h2>
                    <p class="fr-mut mc__p">
                        Packages fall into three groups: needs your decision, ready to ship, and no change. Fixes and routine updates the policy picked go straight into the change set. Anything riskier waits, and a pull request never includes it until you say so.
                    </p>
                    <ul class="fr-g3 mc__held">
                        <li
                            v-for="h in MC_HELD_BACK"
                            :key="h.title"
                            class="fr-card"
                        >
                            <h3 class="fr-h3 mc__h3">
                                {{ h.title }}
                            </h3>
                            <p class="fr-mut mc__small">
                                {{ h.desc }}
                            </p>
                        </li>
                    </ul>
                </div>
            </section>

            <section
                id="tree"
                class="mk-section mk-section--ink"
                data-band="ink"
            >
                <div class="fr-wrap fr-split">
                    <div class="mc__col">
                        <p class="fr-ey fr-ey--mint">
                            The resolved tree
                        </p>
                        <h2 class="fr-h2 fr-h2--light">
                            Fix a problem where it is cheapest to fix
                        </h2>
                        <p class="fr-mutd mc__p">
                            A vulnerable package three levels down is rarely in your manifest. The curator shows it under the direct dependency that pulls it in, and offers three routes: pin it in the section your package manager uses for overrides, upgrade the parent, or leave it.
                        </p>
                        <p class="fr-mutd mc__p">
                            When accepting a parent brings a clean copy of the child, the child needs no override and drops out of the change set. Pins stay inside the versions the parents accept, so an override cannot break the resolve.
                        </p>
                    </div>
                    <dl class="mc__over">
                        <div
                            v-for="o in MC_OVERRIDES"
                            :key="o.ecosystem"
                            class="mc__over-row"
                        >
                            <dt>{{ o.ecosystem }}</dt>
                            <dd class="fr-mutd">
                                {{ o.where }}
                            </dd>
                        </div>
                    </dl>
                </div>
            </section>

            <section
                id="lockfiles"
                class="mk-section mk-section--sand"
                data-band="sand"
            >
                <div class="fr-wrap">
                    <p class="fr-ey fr-ey--teal">
                        Lockfiles
                    </p>
                    <h2 class="fr-h2 mc__narrow">
                        Lockfiles are generated, never edited
                    </h2>
                    <p class="fr-mut mc__p">
                        The curator edits only your manifests. We generate the lockfile from them on our servers, with install scripts switched off, and show it to you read only with the packages the resolver moved. Generation covers {{ MC_LOCK_ECOSYSTEMS }}. pip and Maven have no lockfile, so there is nothing extra to commit. If the resolver cannot satisfy your choices, it tells you which package conflicts with which, and the pull request waits until the lockfile matches.
                    </p>
                </div>
            </section>

            <section
                id="views"
                class="mk-section"
                data-band="cream"
            >
                <div class="fr-wrap fr-split">
                    <div class="mc__col">
                        <p class="fr-ey fr-ey--teal">
                            Three views
                        </p>
                        <h2 class="fr-h2">
                            The same change, read three ways
                        </h2>
                        <dl class="mc__views">
                            <div
                                v-for="v in MC_VIEWS"
                                :key="v.name"
                            >
                                <dt class="mc__h4">
                                    {{ v.name }}
                                </dt>
                                <dd class="fr-mut mc__small">
                                    {{ v.desc }}
                                </dd>
                            </div>
                        </dl>
                    </div>
                    <div class="mc__fig">
                        <CuratorFigure
                            kind="diff"
                            label="The Diff view of the dependency curator: package.json with the changed dependency versions and a new overrides section, beside the generated package-lock.json, read only."
                        />
                    </div>
                </div>
            </section>

            <section
                id="ship"
                class="mk-section mk-section--short-top"
                data-band="cream"
            >
                <div class="fr-wrap">
                    <p class="fr-ey fr-ey--teal">
                        Ship it
                    </p>
                    <h2 class="fr-h2 mc__narrow">
                        A pull request that carries on from the last one
                    </h2>
                    <ul class="fr-g2 mc__ship">
                        <li
                            v-for="s in MC_SHIP"
                            :key="s.title"
                            class="fr-card"
                        >
                            <h3 class="fr-h3 mc__h3">
                                {{ s.title }}
                            </h3>
                            <p class="fr-mut mc__small">
                                {{ s.desc }}
                            </p>
                        </li>
                    </ul>
                </div>
            </section>

            <section
                id="coverage"
                class="mk-section mk-section--short-top"
                data-band="cream"
            >
                <div class="fr-wrap">
                    <p class="fr-ey fr-ey--teal">
                        What it edits today
                    </p>
                    <h2 class="fr-h2 mc__narrow">
                        Which manifests it writes
                    </h2>
                    <p class="fr-mut mc__p">
                        {{ MC_COVERAGE }}
                    </p>
                </div>
            </section>

            <MkCta
                location="manifest_curator_footer"
                secondary-text="Software composition analysis"
                secondary-to="/features/sca"
                :docs-href="DOCS.scaAutofix"
                docs-label="Dependency fix documentation"
                docs-track="docs_manifest_curator_footer"
            >
                <template #title>
                    Try it on a repository you <em>already scan</em>.
                </template>
            </MkCta>
        </div>
    </SeoPageLayout>
</template>

<style scoped lang="scss">
@use "@styles/feature-redesign" as fr;
@use "@styles/marketing" as mk;

.mc {
    @include fr.root;
    @include fr.type;
    @include fr.hero;
    @include fr.layout;
    @include fr.frame;
    @include fr.parts;
    @include mk.section;
}

.mc__hero-copy { flex: 1 1 0; }
.mc__hero-fig { flex: 1.2 1 0; min-width: 0; }
.mc__lede { max-width: 540px; }
.mc__narrow { max-width: 860px; }
.mc .mc__h3 { font-size: 22px; line-height: 1.15; }
.mc__h4 { font-family: fr.$sans; font-size: 16px; font-weight: 600; margin: 14px 0 0; }
.mc__small { font-size: 14px; line-height: 1.6; margin: 10px 0 0; }
.mc__p { font-size: 17px; line-height: 1.65; max-width: 780px; margin: 18px 0 0; }
.mc__note { font-size: 14px; line-height: 1.6; max-width: 780px; margin: 20px 0 0; }
.mc__policies, .mc__held, .mc__ship { margin: 32px 0 0; padding: 0; list-style: none; }
.mc__col { flex: 1 1 0; }
.mc__fig { flex: 1.2 1 0; min-width: 0; }
.mc__views { margin: 0; }
.mc__over { flex: 1 1 0; margin: 0; }

.mc__over-row {
    display: grid;
    grid-template-columns: 150px minmax(0, 1fr);
    gap: 16px;
    padding: 14px 0;
    border-top: 1px solid fr.mint(18%);

    &:last-child { border-bottom: 1px solid fr.mint(18%); }
    dt { font-size: 14px; color: var(--vx-mint); }
    dd { margin: 0; font-size: 14px; }

    @media (max-width: fr.$bp-sm) { grid-template-columns: minmax(0, 1fr); gap: 4px; }
}
</style>
