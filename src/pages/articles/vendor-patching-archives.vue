<script setup lang="ts">
import MkBand from '@/components/marketing/mk-band.vue'
import MkCta from '@/components/marketing/mk-cta.vue'
import MkHero from '@/components/marketing/mk-hero.vue'
import SeoPageLayout from '@/components/SeoPageLayout.vue'
import {
    VENDOR_DISPLAY_NAME,
    VENDOR_MDI_MAP,
    VENDOR_SVG_MAP,
    articlesBySlug,
    vendorArchives,
} from '@shared/articles'
import { computed } from 'vue'

const article = articlesBySlug['vendor-patching-archives']

const vendorList = computed(() =>
    [...vendorArchives()].sort((a, b) => b.publishDate.localeCompare(a.publishDate)),
)

function brand(vendor: string | undefined): { label: string; mdi?: string; svg?: string } {
    const key = vendor ?? ''

    return {
        label: VENDOR_DISPLAY_NAME[key] ?? key,
        mdi: VENDOR_MDI_MAP[key],
        svg: VENDOR_SVG_MAP[key],
    }
}

function formatDate(d: string): string {
    try {
        return new Date(d).toLocaleDateString('en-GB', {
            year: 'numeric', month: 'long', day: 'numeric',
        })
    } catch {
        return d
    }
}
</script>

<template>
    <SeoPageLayout
        :title="article.title"
        :description="article.description"
        :keywords="article.keywords"
    >
        <article class="vpa">
            <MkHero
                eyebrow="Product announcement"
                :meta="formatDate(article.publishDate)"
            >
                <template #title>
                    Vendor Patching Archives are live.
                    <span class="text-accent vpa-title-accent">
                        Twelve vendors. Month by month. Enriched with KEV, EPSS, and exploit maturity.
                    </span>
                </template>
                <template #lede>
                    <p class="mk-hero__lede">
                        We've shipped a dedicated patching archive for every vendor we
                        cover: Microsoft, Red Hat, Google / Chrome, Apple, Canonical,
                        Alpine, SUSE, AWS, Cloudflare, Cisco, Broadcom / VMware, and
                        Alibaba Cloud. Each one speaks the vendor's own advisory dialect
                        (Patch Tuesday, RHSA, USN, VMSA, ALAS, cisco-sa, Project Zero)
                        while sharing one common enrichment layer: live KEV, EPSS, and
                        PoC maturity from the Vulnesis VDB, plus downloadable CSAF / VEX
                        wherever the upstream publishes it. EOL cycles, container-registry
                        variants, and ransomware overlap are surfaced inline.
                    </p>
                </template>
            </MkHero>

            <MkBand id="intro">
                <div class="vpa-intro">
                    <div class="vpa-intro__pills">
                        <span class="mk-pill">EOL cycles</span>
                        <span class="mk-pill">Exploit signals</span>
                        <span class="mk-pill">KEV / EPSS</span>
                        <span class="mk-pill">CSAF / VEX</span>
                        <span class="mk-pill">Container variants</span>
                    </div>
                    <p>
                        The patching landscape isn't one feed. Microsoft ships once a month
                        on Patch Tuesday. Red Hat publishes RHSA errata daily. Canonical
                        fires USN notices per package per LTS. Apple drops simultaneous
                        releases across seven operating systems. Google's Project Zero
                        tracks in-the-wild exploitation independent of Chrome stable.
                        Alpine ships the same package three different ways across Docker
                        Hub, Chainguard, and Wolfi, each with a distinct vulnerability
                        footprint.
                    </p>
                    <p>
                        One generic "vulnerability list" can't honour all of that. So we
                        built twelve. Each archive below speaks the vendor's own dialect
                        while sharing one common layer, Vulnesis VDB enrichment, so the
                        cross-vendor signals (KEV listing, EPSS percentile, exploit
                        maturity, ransomware overlap) line up no matter which feed you
                        started from.
                    </p>
                    <p class="vpa-intro__directive">
                        Read on for what each archive covers, or jump straight in:
                    </p>
                </div>
            </MkBand>

            <MkBand
                id="vendors"
                flush
            >
                <div class="vpa-vendors mk-g2">
                    <section
                        v-for="(v, idx) in vendorList"
                        :key="v.slug"
                        class="vpa-vendor mk-card"
                    >
                        <div class="vpa-vendor__head">
                            <div
                                class="vpa-vendor__brand"
                                aria-hidden="true"
                            >
                                <VIcon
                                    v-if="brand(v.vendor).mdi"
                                    size="24"
                                    class="vpa-vendor__icon"
                                >
                                    {{ brand(v.vendor).mdi }}
                                </VIcon>
                                <svg
                                    v-else-if="brand(v.vendor).svg"
                                    class="vpa-vendor__svg"
                                    viewBox="0 0 24 24"
                                    xmlns="http://www.w3.org/2000/svg"
                                ><path :d="brand(v.vendor).svg" /></svg>
                            </div>
                            <div class="vpa-vendor__head-text">
                                <span class="mk-ey">
                                    {{ String(idx + 1).padStart(2, '0') }}
                                </span>
                                <h2 class="vpa-vendor__title">
                                    {{ brand(v.vendor).label }}
                                </h2>
                                <p class="vpa-vendor__shipped">
                                    Live since {{ formatDate(v.publishDate) }}
                                </p>
                            </div>
                        </div>
                        <p class="vpa-vendor__description">
                            {{ v.description }}
                        </p>
                        <div class="vpa-vendor__tags">
                            <span
                                v-for="t in v.tags"
                                :key="t"
                                class="mk-pill"
                            >{{ t }}</span>
                        </div>
                        <RouterLink
                            :to="v.path"
                            class="mk-lk"
                        >
                            Open the {{ brand(v.vendor).label }} archive
                            <VIcon size="16">
                                mdi-arrow-right
                            </VIcon>
                        </RouterLink>
                    </section>
                </div>
            </MkBand>

            <MkCta
                id="outro"
                eyebrow="Vulnesis VDB"
                location="vendor_patching_archives_cta"
            >
                <template #title>
                    Where this is <em>heading</em>
                </template>
                <div class="vpa-outro">
                    <p>
                        These twelve are the first wave. Every entry uses the same
                        Vulnesis VDB enrichment layer underneath, so when the next vendor
                        lands (IBM, Oracle, Atlassian, Palo Alto, the long tail) it slots
                        in with the same shape: month-by-month, signed advisories where
                        available, KEV / EPSS / exploit-maturity inline, and a downloadable
                        CSAF / VEX where the upstream provides it.
                    </p>
                    <p>
                        If a vendor you depend on isn't in the list yet,
                        <a href="mailto:support@vulnes.is?subject=Vendor%20archive%20request">let us know</a>.
                        Coverage is driven by what's actually breaking real production
                        environments, not by a marketing roadmap.
                    </p>
                </div>
            </MkCta>
        </article>
    </SeoPageLayout>
</template>

<style lang="scss" scoped>
@use "@styles/marketing" as mk;

@include mk.type;
@include mk.card;
@include mk.pill;
@include mk.layout;

.vpa {
    background: var(--vx-cream);
    color: var(--vx-ink);
}

.vpa-title-accent {
    display: block;
}

.vpa-intro {
    max-width: 720px;
    font-size: 17px;
    line-height: 1.7;
    color: var(--vx-fg-muted);

    p {
        margin: 0 0 18px;
    }

    &__pills {
        display: flex;
        flex-wrap: wrap;
        gap: 8px;
        margin-bottom: 28px;
    }

    &__directive {
        font-weight: 600;
        color: var(--vx-ink);
    }
}

.vpa-vendor {
    display: flex;
    flex-direction: column;

    &__head {
        display: flex;
        align-items: center;
        gap: 16px;
        margin-bottom: 16px;
    }

    &__brand {
        width: 48px;
        height: 48px;
        flex-shrink: 0;
        border-radius: 12px;
        background: var(--vx-ink);
        display: flex;
        align-items: center;
        justify-content: center;
    }

    &__icon {
        color: var(--vx-mint);
    }

    &__svg {
        width: 24px;
        height: 24px;
        fill: var(--vx-mint);
        display: block;
    }

    &__head-text {
        display: flex;
        flex-direction: column;
        gap: 4px;
        min-width: 0;
    }

    &__title {
        font-family: mk.$display;
        font-weight: 400;
        font-size: 30px;
        line-height: 1.1;
        color: var(--vx-ink);
        margin: 0;
    }

    &__shipped {
        font-size: 13px;
        color: var(--vx-fg-muted);
        margin: 0;
    }

    &__description {
        font-size: 15px;
        line-height: 1.6;
        color: var(--vx-fg-muted);
        margin: 0 0 16px;
    }

    &__tags {
        display: flex;
        flex-wrap: wrap;
        gap: 6px;
        margin-bottom: 20px;
    }

    .mk-lk {
        margin-top: auto;
    }
}

.vpa-outro {
    max-width: 640px;
    margin: 18px auto 0;
    font-size: 16px;
    line-height: 1.65;
    color: mk.$on-dark-body;

    p {
        margin: 0 0 14px;
    }

    a {
        color: var(--vx-mint);
        font-weight: 600;
    }
}
</style>
