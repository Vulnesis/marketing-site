<script setup lang="ts">
interface Pillar {
    logo: string
    title: string
    description: string
    standards?: { src: string; alt: string }[]
}

const pillars: Pillar[] = [
    {
        logo: '/icons/logo/gcve-icon.png',
        title: 'GCVE Numbering Authority',
        description: 'Vulnesis is a formally recognised Global Numbering Authority, issuing GCVE identifiers as GNA 110 (VVD). Reviewed records are published openly in the Vulnesis/advisory-database repository.',
    },
    {
        logo: '/icons/logo/owasp.png',
        title: 'Standards-first',
        description: 'Native support for CycloneDX VEX, SPDX, SARIF, NVD-compatible formats, and Package URLs. Drop-in compatible with existing toolchains.',
        standards: [
            { src: '/icons/logo/cyclonedx.png', alt: 'CycloneDX' },
            { src: '/icons/logo/spdx.png', alt: 'SPDX' },
            { src: '/icons/logo/sarif.png', alt: 'SARIF' },
            { src: '/icons/logo/openvex.png', alt: 'OpenVEX' },
            { src: '/icons/logo/nvd.png', alt: 'NVD' },
        ],
    },
    {
        logo: '/icons/logo/osi.png',
        title: 'Pass-through licensing',
        description: "Upstream data served under its original licence. We don't wrap public data in proprietary terms. OSI enrichment layers are clearly separated.",
    },
]
</script>

<template>
    <section id="trust" class="trust">
        <VContainer>
            <div class="trust__header">
                <p class="trust__label">TRUST & STANDARDS</p>
                <h2 class="trust__heading">
                    Built on open standards. Formally recognised.
                </h2>
            </div>

            <div class="trust__grid">
                <div
                    v-for="pillar in pillars"
                    :key="pillar.title"
                    class="trust__card"
                >
                    <img :src="pillar.logo" :alt="pillar.title" class="trust__logo" />
                    <h3 class="trust__card-title">{{ pillar.title }}</h3>
                    <p class="trust__card-desc">{{ pillar.description }}</p>
                    <div v-if="pillar.standards" class="trust__standards">
                        <img
                            v-for="s in pillar.standards"
                            :key="s.alt"
                            :src="s.src"
                            :alt="s.alt"
                            :title="s.alt"
                            class="trust__standard-icon"
                        />
                    </div>
                </div>
            </div>
        </VContainer>
    </section>
</template>

<style scoped lang="scss">
@use "@styles/marketing" as mk;

$dark: var(--vx-text);
$teal: var(--vx-accent-fg);

.trust {
    background: var(--vx-lane);
    padding: 80px 0;
}

.trust__header {
    max-width: 620px;
    margin: 0 0 48px;
}

.trust__label {
    font-size: 0.72rem;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.14em;
    color: $teal;
    margin: 0 0 20px;
}

.trust__heading {
    font-family: mk.$display;
    font-size: clamp(2rem, 3.5vw, 2.8rem);
    font-weight: 700;
    color: $dark;
    line-height: 1.15;
    margin: 0;
}

.trust__grid {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 40px;

    @media (max-width: 960px) {
        grid-template-columns: repeat(2, 1fr);
        gap: 32px;
    }

    @media (max-width: 600px) {
        grid-template-columns: 1fr;
        gap: 28px;
    }
}

.trust__card {
    display: flex;
    flex-direction: column;
}

.trust__logo {
    width: 40px;
    height: 40px;
    object-fit: contain;
    margin-bottom: 16px;
    border-radius: 8px;
}

.trust__card-title {
    font-size: 0.95rem;
    font-weight: 700;
    color: $dark;
    margin: 0 0 8px;
}

.trust__card-desc {
    font-size: 0.88rem;
    color: var(--vx-text-muted);
    line-height: 1.65;
    margin: 0;
}

.trust__standards {
    display: flex;
    align-items: center;
    gap: 12px;
    margin-top: 16px;
    flex-wrap: wrap;
}

.trust__standard-icon {
    width: 28px;
    height: 28px;
    object-fit: contain;
    opacity: 0.7;
    transition: opacity 0.2s ease;
    border-radius: 4px;

    &:hover {
        opacity: 1;
    }
}
</style>
