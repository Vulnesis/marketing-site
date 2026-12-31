<script setup lang="ts">
// /features/sca: where dependencies come from, what each finding carries,
// reachability, Safe Harbour fixes, the seven build gates and the output. The
// sources, gates and records are in @shared/sca-page, which the crawler copy in
// src/ssr/pages.ts (SCANNER_FEATURE_PAGES, slug `sca`) renders from too.
import GetDemoButton from '@/components/marketing/GetDemoButton.vue'
import MarketingShot from '@/components/marketing/marketing-shot.vue'
import MkCta from '@/components/marketing/mk-cta.vue'
import SeoPageLayout from '@/components/SeoPageLayout.vue'
import { useGA4 } from '@shared/ga4-client'
import {
    SCA_ECOSYSTEMS,
    SCA_ECOSYSTEM_COUNT,
    SCA_GATES,
    SCA_OUTPUT_FORMATS,
    SCA_RECORDS,
    SCA_SOURCES,
} from '@shared/sca-page'
import { onMounted, onUnmounted, ref } from 'vue'
import { DOCS } from '@/shared/docs-links'
import { VDB_SOURCES } from '@shared/marketing-counts'

const LD_ID = 'sca-ld'

const ga4 = useGA4()
const trackCrossLink = (target: string): void => {
    ga4.trackInteraction('cross_link_click', 'navigation', target)
}

onMounted(() => {
    ga4.trackPageView('/features/sca')

    document.getElementById(LD_ID)?.remove()

    const script = document.createElement('script')

    script.id = LD_ID
    script.type = 'application/ld+json'
    script.textContent = JSON.stringify({
        '@context': 'https://schema.org',
        '@type': 'SoftwareApplication',
        '@id': 'https://www.vulnes.is/features/sca#software',
        name: 'Vulnesis Software Composition Analysis',
        applicationCategory: 'SecurityApplication',
        operatingSystem: 'Cross-platform',
        offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD', description: 'Free tier available' },
        featureList: [
            ...SCA_SOURCES.map(s => s.title),
            'Tree-sitter reachability analysis',
            'Safe Harbour version recommendations',
            'CycloneDX SBOM output',
            `Build gates: ${SCA_GATES.map(g => g.flag).join(', ')}`,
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
        title="Software Composition Analysis: beyond what the lockfile says"
        :description="`Vulnesis SCA reads dependencies from six places, checks each against ${VDB_SOURCES} reconciled sources, shows where your code uses the vulnerable function, and names the closest version that is clean on every axis.`"
        keywords="SCA, software composition analysis, dependency scanning, lockfile analysis, transitive dependencies, reachability analysis, Safe Harbour, safe version, CycloneDX SBOM, quality gate, end of life, malicious packages, KEV, EPSS, vulnesis sca"
    >
        <div class="sca">
            <!-- Hero -->
            <section
                class="fr-hero"
                data-band="hero"
            >
                <div class="fr-wrap fr-split">
                    <div class="sca__hero-copy">
                        <p class="fr-ey fr-ey--mint">
                            Software composition analysis
                        </p>
                        <h1 class="fr-h1">
                            Beyond what <em>the lockfile says</em>
                        </h1>
                        <p class="fr-lede fr-mutd sca__hero-lede">
                            Vulnesis reads dependencies from six places, not one, checks each against {{ VDB_SOURCES }} reconciled sources, shows where your code uses the vulnerable function, and names the closest version that is clean on every axis.
                        </p>
                        <div class="fr-hero__actions">
                            <GetDemoButton location="sca_hero" />
                            <a
                                :href="DOCS.scaFlags"
                                target="_blank"
                                rel="noopener noreferrer"
                                @click="trackCrossLink('docs_sca')"
                            >SCA docs</a>
                        </div>
                    </div>
                    <div class="sca__term sca__hero-term">
                        <div class="fr-mutd sca__term-note">
                            free on the Community tier
                        </div>
                        <div><b>$</b> vulnesis sca --block-malware --exploits active --block-eol</div>
                        <div class="fr-mutd">
                            {{ SCA_ECOSYSTEM_COUNT }} ecosystems · {{ SCA_SOURCES.length }} evidence sources · 1 exit code
                        </div>
                    </div>
                </div>
            </section>

            <!-- Sources -->
            <section
                id="sources"
                class="mk-section"
                data-band="cream"
            >
                <div class="fr-wrap">
                    <p class="fr-ey fr-ey--teal">
                        Six places a dependency comes from
                    </p>
                    <h2 class="fr-h2 sca__narrow">
                        The lockfile is where most scanners stop. It is where Vulnesis starts.
                    </h2>
                    <ol class="fr-g3 sca__sources">
                        <li
                            v-for="(s, i) in SCA_SOURCES"
                            :key="s.title"
                            class="fr-card sca__src"
                        >
                            <span
                                class="sca__src-n"
                                aria-hidden="true"
                            >{{ i + 1 }}</span>
                            <h3 class="fr-h3 sca__h3">
                                {{ s.title }}
                            </h3>
                            <p class="fr-mut sca__src-desc">
                                {{ s.desc }}
                            </p>
                        </li>
                    </ol>
                    <div class="sca__ecos">
                        <h3 class="fr-ey fr-ey--teal sca__ecos-label">
                            {{ SCA_ECOSYSTEM_COUNT }} ecosystems, including
                        </h3>
                        <ul class="fr-chips">
                            <li
                                v-for="e in SCA_ECOSYSTEMS"
                                :key="e"
                                class="fr-chip"
                            >
                                {{ e }}
                            </li>
                        </ul>
                    </div>
                </div>
            </section>

            <!-- Records -->
            <section
                id="records"
                class="mk-section mk-section--short-top"
                data-band="cream"
            >
                <div class="fr-wrap">
                    <p class="fr-ey fr-ey--teal">
                        What every finding carries
                    </p>
                    <h2 class="fr-h2">
                        The records that decide urgency, on every package
                    </h2>
                    <ul class="fr-g4 sca__records">
                        <li
                            v-for="r in SCA_RECORDS"
                            :key="r.title"
                            class="fr-card"
                        >
                            <div class="sca__fig">
                                {{ r.figure }}
                            </div>
                            <h3 class="sca__rec-title">
                                {{ r.title }}
                            </h3>
                            <p class="fr-mut sca__rec-desc">
                                {{ r.desc }}
                            </p>
                        </li>
                    </ul>
                </div>
            </section>

            <!-- Reachability -->
            <section
                id="reachability"
                class="mk-section mk-section--ink"
                data-band="ink"
            >
                <div class="fr-wrap fr-split">
                    <div class="sca__col">
                        <p class="fr-ey fr-ey--mint">
                            Vulnesis CLI · Reachability
                        </p>
                        <h2 class="fr-h2 fr-h2--light">
                            Is the vulnerable function ever called?
                        </h2>
                        <p class="fr-mutd sca__p17">
                            The scanner searches the syntax tree of your code, and of the installed package, for the function that the advisory names. You see the file and line of each match. A match tells you where to look first. No match is a strong signal, not a guarantee: reflection and generated code can hide a call.
                        </p>
                        <p class="fr-mutd sca__p15">
                            It reads 17 languages, and your source never leaves the machine. Included from the Pro plan.
                        </p>
                        <div class="fr-links">
                            <a
                                :href="DOCS.reachabilityOutput"
                                target="_blank"
                                rel="noopener noreferrer"
                                @click="trackCrossLink('docs_reachability')"
                            >How reachability is computed</a>
                            <RouterLink
                                to="/articles/announcing-reachability"
                                @click="trackCrossLink('/articles/announcing-reachability')"
                            >
                                Read the announcement
                            </RouterLink>
                            <RouterLink
                                to="/compare/sca"
                                @click="trackCrossLink('/compare/sca')"
                            >
                                Compare with other SCA products
                            </RouterLink>
                        </div>
                    </div>
                    <figure class="fr-frame fr-frame--dark sca__figure">
                        <div
                            class="fr-frame__bar"
                            aria-hidden="true"
                        >
                            <i /><i /><i /><span class="fr-frame__url">resolve.vulnes.is/sca/finding</span>
                        </div>
                        <MarketingShot
                            name="reachability-finding-spot"
                            theme="light"
                            frame="bare"
                            :width="2400"
                            :height="1688"
                            alt="Reachability evidence for a CVE in Resolve: the affected symbols, the matching calls in your code, and the functions that make those calls"
                        />
                    </figure>
                </div>
            </section>

            <!-- Safe Harbour -->
            <section
                id="fix"
                class="mk-section"
                data-band="cream"
            >
                <div class="fr-wrap fr-split">
                    <figure class="fr-frame sca__figure">
                        <MarketingShot
                            name="safe-harbour-axios-table"
                            theme="light"
                            frame="bare"
                            :width="2200"
                            :height="1000"
                            alt="The version-safety matrix for npm axios with the Safe Harbour version highlighted"
                        />
                    </figure>
                    <div class="sca__col">
                        <p class="fr-ey fr-ey--teal">
                            Safe Harbour
                        </p>
                        <h2 class="fr-h2">
                            Upgrade to the closest clean version
                        </h2>
                        <p class="fr-mut sca__p17">
                            Every published version of a dependency is scored on vulnerabilities, exploits, malware and end of life, and the closest clean version is recommended. Choose the safest, latest, stable or rolling preset, and the Package Firewall applies the same answer at install time.
                        </p>
                        <div class="sca__term sca__fix-term">
                            <b>$</b> vulnesis fix --dry-run
                        </div>
                        <RouterLink
                            to="/features/safe-patching"
                            class="fr-link"
                            @click="trackCrossLink('/features/safe-patching')"
                        >
                            Safe patching
                        </RouterLink>
                    </div>
                </div>
            </section>

            <!-- Gates -->
            <section
                id="gates"
                class="mk-section mk-section--ink"
                data-band="ink"
            >
                <div class="fr-wrap fr-split fr-split--top">
                    <div class="sca__gates-copy">
                        <p class="fr-ey fr-ey--mint">
                            Build gates
                        </p>
                        <h2 class="fr-h2 fr-h2--light">
                            Seven ways to fail a build, and none of them are on by default
                        </h2>
                        <p class="fr-mutd sca__p15">
                            Combine the gates that match your risk appetite. An organisation policy can raise them for everyone, and when it does the organisation value wins even over an explicit flag, so a team cannot quietly opt out of a standard.
                        </p>
                        <RouterLink
                            to="/features/quality-gate"
                            class="fr-link fr-link--mint"
                            @click="trackCrossLink('/features/quality-gate')"
                        >
                            Quality gate
                        </RouterLink>
                    </div>
                    <dl class="sca__gate-list">
                        <div
                            v-for="g in SCA_GATES"
                            :key="g.flag"
                            class="sca__gate"
                        >
                            <dt><code>{{ g.flag }}</code></dt>
                            <dd class="fr-mutd">
                                {{ g.desc }}
                            </dd>
                        </div>
                    </dl>
                </div>
            </section>

            <!-- Output -->
            <section
                id="output"
                class="mk-section"
                data-band="cream"
            >
                <div class="fr-wrap">
                    <div class="fr-g3">
                        <div class="fr-card sca__out">
                            <p class="fr-ey fr-ey--teal">
                                Output
                            </p>
                            <h2 class="fr-h2 fr-h2--sm">
                                One round trip, one document
                            </h2>
                            <p class="fr-mut sca__p16">
                                Parsing happens locally. Package names and versions go out, and a CycloneDX document comes back enriched with advisories, exploit intelligence, end of life records and remediation advice. Existing findings and VEX statements in the document are carried forward rather than overwritten.
                            </p>
                            <ul class="fr-chips sca__formats">
                                <li
                                    v-for="f in SCA_OUTPUT_FORMATS"
                                    :key="f"
                                    class="fr-chip"
                                >
                                    {{ f }}
                                </li>
                            </ul>
                        </div>
                        <div class="fr-card fr-card--ink">
                            <p class="fr-ey fr-ey--mint">
                                Prevention
                            </p>
                            <h3 class="fr-h3 fr-h3--light sca__h3 sca__prev-title">
                                Stop it at install time
                            </h3>
                            <p class="fr-mutd sca__prev-body">
                                The Package Firewall refuses malware and exploitable versions before a byte downloads, and malscan checks the bytes already on disk.
                            </p>
                            <div class="fr-links sca__prev-links">
                                <RouterLink
                                    to="/features/package-firewall"
                                    @click="trackCrossLink('/features/package-firewall')"
                                >
                                    Package Firewall
                                </RouterLink>
                                <RouterLink
                                    to="/features/malscan"
                                    @click="trackCrossLink('/features/malscan')"
                                >
                                    Malscan
                                </RouterLink>
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            <MkCta
                location="sca_footer"
                secondary-text="Free on Community"
                secondary-to="/features/community"
                :docs-href="DOCS.sca"
                docs-label="SCA documentation"
                docs-track="docs_sca_footer"
            >
                <template #title>
                    Find out what you <em>actually ship</em>.
                </template>
            </MkCta>
        </div>
    </SeoPageLayout>
</template>

<style scoped lang="scss">
@use "@styles/feature-redesign" as fr;
@use "@styles/marketing" as mk;

.sca {
    @include fr.root;
    @include fr.type;
    @include fr.hero;
    @include fr.layout;
    @include fr.frame;
    @include fr.parts;
    @include mk.section;
}

.sca__hero-copy { flex: 1.1 1 0; }
.sca__hero-lede { max-width: 580px; }
.sca__hero-term { flex: 1 1 0; }

.sca__term {
    background: var(--vx-ink-3);
    border: 1px solid var(--vx-mint-20);
    border-radius: 12px;
    padding: 14px 16px;
    font-family: fr.$mono;
    font-size: 13px;
    line-height: 1.8;
    color: var(--vx-bone);
    overflow-wrap: anywhere;

    b {
        color: var(--vx-mint);
        font-weight: 400;
    }
}

.sca__term-note { font-size: 11px; }

.sca__narrow { max-width: 860px; }

.sca .sca__h3 { font-size: 26px; line-height: 1.12; }

.sca__sources {
    margin: 36px 0 0;
    padding: 0;
    list-style: none;
}

.sca .sca__src {
    position: relative;
    padding: 24px 24px 24px 64px;
}

.sca__src-n {
    position: absolute;
    left: 22px;
    top: 22px;
    font-family: fr.$serif;
    font-size: 30px;
    line-height: 1;
    color: var(--vx-mint-strong);
}

.sca__src-desc {
    font-size: 14px;
    line-height: 1.6;
    margin: 10px 0 0;
}

.sca__ecos { margin-top: 32px; }

.sca .sca__ecos-label {
    font-weight: 400;
    margin-bottom: 12px;
}

.sca__records {
    margin: 32px 0 0;
    padding: 0;
    list-style: none;
}

.sca__fig {
    font-family: fr.$serif;
    font-size: 40px;
    line-height: 1;
}

.sca__rec-title {
    font-family: fr.$sans;
    font-size: 16px;
    font-weight: 600;
    margin: 6px 0 0;
}

.sca__rec-desc {
    font-size: 13px;
    line-height: 1.5;
    margin: 6px 0 0;
}
.sca__col { flex: 1 1 0; }
.sca__figure { flex: 1.2 1 0; }

.sca__p17 {
    font-size: 17px;
    line-height: 1.65;
    margin: 18px 0 0;
}

.sca__p16 {
    font-size: 16px;
    line-height: 1.65;
    margin: 14px 0 0;
}

.sca__p15 {
    font-size: 15px;
    line-height: 1.6;
    margin: 14px 0 0;
}

.sca .sca__fix-term {
    margin-top: 20px;
    font-size: 12px;
}
.sca__gates-copy { flex: 0 1 400px; }

.sca__gate-list {
    flex: 1 1 0;
    margin: 0;
}

.sca__gate {
    display: grid;
    grid-template-columns: 170px minmax(0, 1fr);
    gap: 16px;
    padding: 14px 0;
    border-top: 1px solid fr.mint(18%);

    &:last-child { border-bottom: 1px solid fr.mint(18%); }

    code {
        font-family: fr.$mono;
        font-size: 13px;
        color: var(--vx-mint);
        background: none;
        padding: 0;
    }

    dd { margin: 0; }

    @media (max-width: fr.$bp-sm) { grid-template-columns: minmax(0, 1fr); gap: 4px; }
}

.sca__out {
    grid-column: span 2;

    @media (max-width: fr.$bp-sm) { grid-column: auto; }
}

.sca .sca__formats { margin-top: 16px; }

.sca .sca__prev-title { margin-top: 10px; }

.sca__prev-body {
    font-size: 14px;
    line-height: 1.6;
    margin: 10px 0 0;
}

.sca__prev-links {
    margin-top: 14px;
    font-size: 14px;
}
</style>
