<script setup lang="ts">
/**
 * /compare/sbom-cbom-aibom: SBOM, CBOM and AI-BOM capabilities compared across
 * Prisma Cloud, GitLab, Snyk and Vulnesis.
 *
 * Deliberately not linked from the footer or the nav: it is a search-entry page,
 * discovered through the sitemap. All content comes from src/shared/bom-comparisons.ts
 * so this page and the SSR render in src/ssr/pages.ts cannot drift apart.
 */
import SeoPageLayout from '@/components/SeoPageLayout.vue'
import MkBand from '@/components/marketing/mk-band.vue'
import MkCta from '@/components/marketing/mk-cta.vue'
import MkHero from '@/components/marketing/mk-hero.vue'
import {
    BOM_DIMENSIONS,
    BOM_GROUPS,
    BOM_VENDORS,
    BOM_VERDICT_LABEL,
    PAN_QUESTIONNAIRE,
    bomDimensionsByGroup,
    type BomVerdict,
} from '@/shared/bom-comparisons'
import { useGA4 } from '@shared/ga4-client'
import { onMounted, onUnmounted } from 'vue'
import MarketingShowcase, { type ShowcaseShot } from '@/components/marketing/marketing-showcase.vue'

const bomShots: ShowcaseShot[] = [
    { name: 'ai-inventory-snapshot-spot-v2', width: 2400, height: 1688, alt: 'An AI Bill of Materials page in the Resolve Platform for one repository. A strip of snapshots sits above tiles counting components, AI agents, SDKs, models and evidence, with the AI coding agents found listed below.' },
    { name: 'crypto-inventory-snapshot-spot-v2', width: 2400, height: 1688, alt: 'A Cryptography Bill of Materials page in the Resolve Platform for one repository. A strip of snapshots sits above tiles counting components, algorithms, certificates, libraries and evidence, with a post-quantum readiness bar.' },
]
const ga4 = useGA4()

const VERIFIED_ON = '30 July 2026'

// Counted from the data rather than written down, so the hero cannot claim a
// cleaner record than the matrix below it shows.
const vulnetixPartialCount = BOM_DIMENSIONS.filter(d => d.vulnetix.v !== 'yes').length

const glyph = (v: BomVerdict): string => (v === 'yes' ? '✓' : v === 'partial' ? '~' : '✗')

onMounted(() => {
    ga4.trackPageView('/compare/sbom-cbom-aibom')

    const script = document.createElement('script')

    script.type = 'application/ld+json'
    script.textContent = JSON.stringify({
        '@context': 'https://schema.org',
        '@graph': [
            {
                '@type': 'Article',
                '@id': 'https://www.vulnes.is/compare/sbom-cbom-aibom#article',
                headline: 'SBOM, CBOM and AI-BOM: what four scanners build, and what each leaves out',
                description: 'A sourced, feature-by-feature comparison of software, cryptography and AI bills of materials across four code scanners.',
                author: { '@id': 'https://www.vulnes.is/#organization' },
                publisher: { '@id': 'https://www.vulnes.is/#organization' },
                dateModified: '2026-07-30',
            },
        ],
    })
    document.head.appendChild(script)
})

onUnmounted(() => {
    const script = document.head.querySelector('script[type="application/ld+json"]')

    if (script) script.remove()
})
</script>

<template>
    <SeoPageLayout
        title="SBOM vs CBOM vs AI-BOM: Prisma Cloud, GitLab, Snyk and Vulnesis compared"
        description="A sourced, feature-by-feature comparison of software, cryptography and AI bills of materials across four code scanners: Palo Alto Networks Prisma Cloud, GitLab Ultimate, Snyk and Vulnesis. Every verdict traces to vendor documentation, an open issue in the vendor's tracker, or written vendor answers."
        keywords="SBOM comparison, CBOM comparison, AI-BOM comparison, software bill of materials tools, cryptography bill of materials, AI bill of materials, CycloneDX 1.6, CycloneDX 1.7, SPDX 2.3, Prisma Cloud SBOM, GitLab dependency scanning SBOM, Snyk SBOM, snyk aibom, post-quantum cryptography inventory, PQC migration, VEX, OpenVEX, dependency scanning comparison, SCA comparison, supply chain security, EO 14412, ECMA-424, shadow AI inventory, MCP server inventory"
    >
        <div class="bom-page">
            <!-- 1. Masthead: the front matter of an analysis, text only -->
            <MkHero
                eyebrow="Comparative analysis"
                :meta="`Verified ${VERIFIED_ON}`"
            >
                <template #title>
                    SBOM, CBOM and AI-BOM: what four scanners build, and what each leaves out
                </template>
                <template #lede>
                    <p class="mk-hero__lede bom-standfirst">
                        Software, cryptography and AI bills of materials across
                        <strong>Palo Alto Networks Prisma Cloud</strong>, <strong>GitLab Ultimate</strong>,
                        <strong>Snyk</strong> and <strong>Vulnesis</strong>. The comparison covers how each
                        inventory is built rather than which export formats appear in a feature list, because
                        what a scanner resolves decides what the document omits.
                    </p>
                    <p class="mk-hero__lede bom-standfirst">
                        Each competitor verdict traces to that vendor's documentation, an open issue in its own
                        tracker, or, for Prisma Cloud, written answers from Palo Alto Networks, reproduced in
                        full at the end. Verdicts carry a qualifier, and the qualifier holds the claim: a
                        capability with a documented exception is recorded as partial, with the exception named.
                        On that basis Vulnesis is partial on
                        {{ vulnetixPartialCount }} of {{ BOM_DIMENSIONS.length }} rows and behind Snyk on two.
                    </p>
                    <dl class="bom-meta">
                        <div>
                            <dt>Scope</dt>
                            <dd>{{ BOM_VENDORS.length + 1 }} tools · {{ BOM_DIMENSIONS.length }} capabilities · {{ BOM_GROUPS.length }} BOM types</dd>
                        </div>
                        <div>
                            <dt>Evidence</dt>
                            <dd>Vendor documentation, vendor issue trackers, written vendor answers</dd>
                        </div>
                    </dl>
                </template>
            </MkHero>

            <!-- 2. Method -->
            <MkBand id="method">
                <span class="mk-ey">Method</span>
                <h2 class="mk-h2">
                    How these verdicts were reached
                </h2>
                <div class="mk-g4 method-grid">
                    <div class="mk-card method-card">
                        <h3 class="mk-card__title">
                            Sourced, not asserted
                        </h3>
                        <p class="mk-card__desc">
                            Every competitor cell traces to vendor documentation, a vendor issue tracker, or a written vendor answer. Sources are listed under each write-up.
                        </p>
                    </div>
                    <div class="mk-card method-card">
                        <h3 class="mk-card__title">
                            Partial beats no
                        </h3>
                        <p class="mk-card__desc">
                            Where a vendor covers part of a capability the verdict is <strong>partial</strong> and never <strong>no</strong>. <strong>No</strong> appears only where the vendor documents the absence, states it in writing, or publishes nothing on the capability, and the note says which.
                        </p>
                    </div>
                    <div class="mk-card method-card">
                        <h3 class="mk-card__title">
                            Our own column is not spared
                        </h3>
                        <p class="mk-card__desc">
                            Vulnesis is marked <strong>partial</strong> on lockfile-free resolution, vendored source, private registry auth and container images. Snyk beats us on vendored C/C++ and on CycloneDX XML. Both are said plainly below.
                        </p>
                    </div>
                    <div class="mk-card method-card">
                        <h3 class="mk-card__title">
                            Capability, not price
                        </h3>
                        <p class="mk-card__desc">
                            Tier gating gets its own row rather than colouring the capability rows. A feature that exists but costs more is still a feature that exists.
                        </p>
                    </div>
                </div>
            </MkBand>

            <!-- 3. Matrix -->
            <MkBand
                id="matrix"
                flush
            >
                <span class="mk-ey">Side by side</span>
                <h2 class="mk-h2">
                    The comparison
                </h2>
                <p class="mk-lede">
                    Hover or read the note under each mark: the qualifier is the point, the glyph is only a summary.
                </p>

                <div
                    v-for="group in BOM_GROUPS"
                    :key="group.id"
                    class="matrix-group"
                >
                    <h3 class="mk-h3">
                        {{ group.label }}
                    </h3>
                    <p class="mk-body matrix-group__blurb">
                        {{ group.blurb }}
                    </p>

                    <div class="matrix-scroll">
                        <table class="matrix">
                            <thead>
                                <tr>
                                    <th
                                        scope="col"
                                        class="matrix__cap"
                                    >
                                        Capability
                                    </th>
                                    <th
                                        scope="col"
                                        class="matrix__vx"
                                    >
                                        Vulnesis
                                    </th>
                                    <th
                                        v-for="vendor in BOM_VENDORS"
                                        :key="vendor.id"
                                        scope="col"
                                    >
                                        {{ vendor.shortName }}
                                    </th>
                                </tr>
                            </thead>
                            <tbody>
                                <tr
                                    v-for="dim in bomDimensionsByGroup(group.id)"
                                    :key="dim.key"
                                >
                                    <th
                                        scope="row"
                                        class="matrix__cap"
                                    >
                                        <span class="matrix__cap-label">{{ dim.label }}</span>
                                        <span class="matrix__cap-why">{{ dim.why }}</span>
                                    </th>
                                    <td class="matrix__vx">
                                        <span
                                            class="verdict"
                                            :class="`verdict--${dim.vulnetix.v}`"
                                        >
                                            <span
                                                class="verdict__glyph"
                                                aria-hidden="true"
                                            >{{ glyph(dim.vulnetix.v) }}</span>
                                            <span class="verdict__label">{{ BOM_VERDICT_LABEL[dim.vulnetix.v] }}</span>
                                        </span>
                                        <span class="matrix__note">{{ dim.vulnetix.note }}</span>
                                    </td>
                                    <td
                                        v-for="vendor in BOM_VENDORS"
                                        :key="vendor.id"
                                    >
                                        <span
                                            class="verdict"
                                            :class="`verdict--${vendor.cells[dim.key].v}`"
                                        >
                                            <span
                                                class="verdict__glyph"
                                                aria-hidden="true"
                                            >{{ glyph(vendor.cells[dim.key].v) }}</span>
                                            <span class="verdict__label">{{ BOM_VERDICT_LABEL[vendor.cells[dim.key].v] }}</span>
                                        </span>
                                        <span class="matrix__note">{{ vendor.cells[dim.key].note }}</span>
                                    </td>
                                </tr>
                            </tbody>
                        </table>
                    </div>
                </div>
            </MkBand>

            <!-- Product screenshots: the one ink band -->
            <MarketingShowcase
                id="in-the-console"
                :shots="bomShots"
                eyebrow="In the Resolve Platform"
                headline="The AI and cryptography inventories, per scan"
                lede="Each scan produces its own inventory: the AI components, tools and models found, and the algorithms, certificates and libraries with their post-quantum posture."
                tone="ink"
            />

            <!-- 4. Per-vendor write-ups -->
            <MkBand
                v-for="vendor in BOM_VENDORS"
                :id="vendor.id"
                :key="vendor.id"
                class="vendor-section"
            >
                <div class="vendor">
                    <span class="mk-ey">{{ vendor.name }}</span>
                    <h2 class="mk-h2">
                        {{ vendor.product }}
                    </h2>
                    <p class="mk-lede">
                        {{ vendor.positioning }}
                    </p>

                    <div class="mk-card evidence-note">
                        <span class="mk-card__ey">Evidence</span>
                        <p class="mk-body">
                            {{ vendor.evidenceBasis }}
                        </p>
                    </div>

                    <div class="mk-g2 prosecons">
                        <div class="mk-card prosecons__col prosecons__col--pro">
                            <h3 class="mk-card__title">
                                What {{ vendor.shortName }} does well
                            </h3>
                            <ul>
                                <li
                                    v-for="s in vendor.strengths"
                                    :key="s"
                                >
                                    {{ s }}
                                </li>
                            </ul>
                        </div>
                        <div class="mk-card prosecons__col prosecons__col--con">
                            <h3 class="mk-card__title">
                                Documented gaps
                            </h3>
                            <ul>
                                <li
                                    v-for="g in vendor.gaps"
                                    :key="g"
                                >
                                    {{ g }}
                                </li>
                            </ul>
                        </div>
                    </div>

                    <div
                        v-for="sec in vendor.writeup"
                        :key="sec.heading"
                        class="writeup"
                    >
                        <h3 class="mk-h3 writeup__heading">
                            {{ sec.heading }}
                        </h3>
                        <p
                            v-for="(para, pi) in sec.body"
                            :key="pi"
                            class="writeup__body"
                        >
                            {{ para }}
                        </p>
                    </div>

                    <div class="mk-panel mk-panel--ink verdict-box">
                        <span class="mk-ey mk-ey--mint">Verdict against Vulnesis</span>
                        <p>{{ vendor.verdict }}</p>
                    </div>

                    <div class="sources">
                        <span class="mk-ey sources__label">Sources</span>
                        <ul>
                            <li
                                v-for="src in vendor.sources"
                                :key="src.url"
                            >
                                <a
                                    v-if="!src.url.startsWith('#')"
                                    :href="src.url"
                                    target="_blank"
                                    rel="noopener noreferrer nofollow"
                                >{{ src.label }}</a>
                                <a
                                    v-else
                                    :href="src.url"
                                >{{ src.label }}</a>
                            </li>
                        </ul>
                    </div>
                </div>
            </MkBand>

            <!-- 5. PAN questionnaire: a sand pause for the primary source -->
            <MkBand
                id="pan-questionnaire"
                tone="sand"
            >
                <div class="vendor">
                    <span class="mk-ey">Primary source</span>
                    <h2 class="mk-h2">
                        What Palo Alto Networks told us, in writing
                    </h2>
                    <p class="mk-lede">
                        Prisma Cloud publishes less SBOM implementation detail than the other two vendors, so rather
                        than infer, we asked. These are the ten questions we sent and the substance of the answers
                        Palo Alto Networks returned. Their answers were candid, and most of the gaps in the Prisma
                        Cloud column are ones they named themselves.
                    </p>
                    <div class="qa-list">
                        <div
                            v-for="(qa, qi) in PAN_QUESTIONNAIRE"
                            :key="qi"
                            class="mk-card qa"
                        >
                            <h3 class="qa__q">
                                <span class="qa__num">{{ qi + 1 }}</span>{{ qa.q }}
                            </h3>
                            <p class="qa__a">
                                {{ qa.a }}
                            </p>
                        </div>
                    </div>
                </div>
            </MkBand>

            <!-- 6. CTA -->
            <MkCta
                id="get-started"
                eyebrow="Vulnesis CLI"
                lede="SBOM, CBOM and AI-BOM in CycloneDX 1.6 or 1.7, SPDX 2.3 for licences, OpenVEX beside each one. Runs on your machine or your CI runner; no repository clone into anyone's cloud, and no source content uploaded."
                location="compare_bom_footer"
                secondary-text="Get started free"
                secondary-to="/resolve/register"
            >
                <template #title>
                    Generate <em>all three</em> from one CLI
                </template>
                <div class="cta-install">
                    <code>vulnesis scan &nbsp;·&nbsp; vulnesis cbom &nbsp;·&nbsp; vulnesis aibom</code>
                </div>
                <p class="cta-link">
                    <RouterLink to="/features/code-scanner">
                        See the code scanner
                    </RouterLink>
                </p>
            </MkCta>
        </div>
    </SeoPageLayout>
</template>

<style lang="scss" scoped>
@use "@styles/marketing" as mk;

.bom-page {
    @include mk.root;
    @include mk.type;
    @include mk.card;
    @include mk.layout;
}

// ─── Masthead ────────────────────────────────────────────────────────────────
.bom-standfirst {
    margin-bottom: 18px;

    strong { color: var(--vx-cream); font-weight: 500; }
}

.bom-meta {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(210px, 1fr));
    gap: 20px 32px;
    max-width: 760px;
    margin: 28px 0 32px;
    padding-top: 20px;
    border-top: 1px solid var(--vx-hairline-on-dark);

    dt {
        margin-bottom: 6px;
        font-family: mk.$mono;
        font-size: 12px;
        letter-spacing: 0.12em;
        text-transform: uppercase;
        color: mk.$on-dark-faint;
    }

    dd {
        margin: 0;
        font-size: 14px;
        line-height: 1.55;
        color: mk.$on-dark-body;
    }
}

// ─── Method ──────────────────────────────────────────────────────────────────
.method-grid { margin-top: 40px; }

.method-card {
    .mk-card__title { margin-top: 0; }
    .mk-card__desc { font-size: 14px; line-height: 1.6; }

    strong { color: var(--vx-ink); }
}

// ─── Matrix ──────────────────────────────────────────────────────────────────
.matrix-group { margin-top: 56px; }

.matrix-group__blurb {
    max-width: 780px;
    margin-bottom: 20px;
}

.matrix-scroll {
    overflow-x: auto;
    border: 1px solid mk.$hair-soft;
    border-radius: 14px;
    background: var(--vx-white);
}

.matrix {
    width: 100%;
    min-width: 900px;
    border-collapse: collapse;

    th,
    td {
        text-align: left;
        vertical-align: top;
        padding: 14px 16px;
        border-bottom: 1px solid mk.$hair-soft;
    }

    thead th {
        font-family: mk.$mono;
        font-size: 12px;
        font-weight: 400;
        letter-spacing: 0.12em;
        text-transform: uppercase;
        color: var(--vx-fg-muted);
        background: var(--vx-ink-05);
        white-space: nowrap;
    }

    thead th.matrix__vx { color: var(--vx-ink); }

    tbody tr:last-child th,
    tbody tr:last-child td { border-bottom: 0; }

    tbody td,
    tbody th { width: 19%; }

    .matrix__cap { width: 24%; }
}

.matrix__cap-label {
    display: block;
    margin-bottom: 4px;
    font-size: 15px;
    font-weight: 600;
    color: var(--vx-ink);
}

.matrix__cap-why {
    display: block;
    font-size: 13px;
    font-weight: 400;
    line-height: 1.5;
    color: var(--vx-fg-muted);
}

td.matrix__vx { background: mk.mint(8%); }

.verdict {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    margin-bottom: 8px;
    padding: 2px 10px;
    border-radius: 999px;
    font-family: mk.$mono;
    font-size: 12px;
    letter-spacing: 0.12em;
    text-transform: uppercase;
    color: var(--vx-ink);

    &--yes { background: mk.mint(18%); .verdict__glyph { color: var(--vx-mint-strong); } }
    &--partial { background: var(--vx-sand-amber-15); .verdict__glyph { color: var(--vx-sand-amber); } }
    &--no { background: var(--vx-coral-15); .verdict__glyph { color: var(--vx-coral); } }
}

.verdict__glyph {
    font-size: 14px;
    font-weight: 700;
    line-height: 1;
}

.matrix__note {
    display: block;
    font-size: 13px;
    line-height: 1.55;
    color: var(--vx-fg-muted);
}

// ─── Vendor write-ups ────────────────────────────────────────────────────────
.vendor { max-width: 980px; }

.evidence-note {
    margin-top: 32px;

    .mk-body { margin-top: 8px; }
}

.prosecons {
    margin-top: 24px;

    .mk-card__title { margin: 0 0 12px; }

    ul { list-style: none; padding: 0; margin: 0; }

    li {
        position: relative;
        padding-left: 24px;
        margin-bottom: 12px;
        font-size: 15px;
        line-height: 1.6;
        color: var(--vx-fg-muted);

        &:last-child { margin-bottom: 0; }

        &::before {
            position: absolute;
            left: 0;
            top: 0;
            font-weight: 700;
        }
    }
}

.prosecons__col--pro li::before { content: '✓'; color: var(--vx-mint-strong); }
.prosecons__col--con li::before { content: '✗'; color: var(--vx-coral); }

.writeup { margin-top: 40px; }

.writeup__heading { margin-top: 0; }

.writeup__body {
    max-width: 820px;
    margin: 0 0 16px;
    font-size: 16px;
    line-height: 1.7;
    color: var(--vx-fg-muted);
}

.verdict-box {
    margin-top: 32px;
    padding: 28px 32px;

    p {
        margin: 12px 0 0;
        font-size: 16px;
        line-height: 1.7;
        color: mk.$on-dark-body;
    }
}

.sources {
    margin-top: 32px;

    .sources__label { margin-bottom: 10px; color: var(--vx-fg-muted); }

    ul { list-style: none; padding: 0; margin: 0; }
    li { margin-bottom: 6px; font-size: 14px; line-height: 1.6; }

    a {
        color: mk.$mint-on-light;
        text-decoration: underline;
        text-decoration-color: mk.mint(50%);
        text-underline-offset: 3px;

        &:hover { color: var(--vx-ink); }
    }
}

// ─── Questionnaire ───────────────────────────────────────────────────────────
.qa-list {
    display: flex;
    flex-direction: column;
    gap: 16px;
    margin-top: 36px;
}

.qa__q {
    display: flex;
    align-items: baseline;
    gap: 12px;
    margin: 0 0 10px;
    font-size: 17px;
    font-weight: 600;
    line-height: 1.5;
    color: var(--vx-ink);
}

.qa__num {
    flex-shrink: 0;
    font-family: mk.$mono;
    font-size: 13px;
    color: mk.$mint-on-light;
}

.qa__a {
    margin: 0;
    font-size: 15px;
    line-height: 1.7;
    color: var(--vx-fg-muted);
}

// ─── CTA ─────────────────────────────────────────────────────────────────────
.cta-install {
    display: inline-block;
    max-width: 100%;
    margin-top: 28px;
    padding: 14px 20px;
    overflow-x: auto;
    border: 1px solid mk.mint(20%);
    border-radius: 12px;
    background: var(--vx-ink-3);

    code {
        font-family: mk.$mono;
        font-size: 14px;
        white-space: nowrap;
        color: var(--vx-mint);
    }
}

.cta-link {
    margin: 16px 0 0;

    a {
        font-weight: 600;
        font-size: 15px;
        text-decoration: none;
        color: var(--vx-mint);

        &:hover { color: var(--vx-cream); }
    }
}
</style>
