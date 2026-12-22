<script setup lang="ts">
// AI compliance (#compliance): the three AI reports the inventory, firewall
// telemetry and triage decisions feed. The page's closing CTA follows it in ai-features.vue.

interface Framework {
    label: string
    standard: string
    route: string
}

const frameworks: Framework[] = [
    { label: 'EU AI Act', standard: 'Regulation (EU) 2024/1689', route: '/resolve/eu-ai-act' },
    { label: 'NIST AI RMF', standard: 'NIST AI RMF 1.0', route: '/resolve/nist-ai-rmf' },
    { label: 'ISO/IEC 42001', standard: 'ISO/IEC 42001:2023', route: '/resolve/iso-42001' },
]
</script>

<template>
    <section
        id="compliance"
        class="cmp mk-section mk-section--short-top"
        data-band="cream"
    >
        <div class="fr-wrap">
            <p class="fr-ey fr-ey--teal">
                AI compliance
            </p>
            <h2 class="fr-h2">
                Your AI inventory is already the evidence
            </h2>
            <p class="fr-mut cmp__lede">
                The same inventory, firewall telemetry and triage decisions feed three AI reports, period-scoped and exportable as PDF, OSCAL and an evidence bundle.
            </p>
            <ul class="fr-g3 cmp__list">
                <li
                    v-for="f in frameworks"
                    :key="f.route"
                >
                    <RouterLink
                        :to="f.route"
                        class="fr-card cmp__card"
                    >
                        <span class="fr-ey fr-ey--teal cmp__std">{{ f.standard }}</span>
                        <h3 class="fr-h3 cmp__name">
                            {{ f.label }}
                        </h3>
                    </RouterLink>
                </li>
            </ul>
        </div>
    </section>
</template>

<style scoped lang="scss">
@use "@styles/feature-redesign" as fr;
@use "@styles/marketing" as mk;

@include mk.section;

.cmp {
    @include fr.type;
    @include fr.layout;
    @include fr.parts;
}

.cmp__lede {
    font-size: 17px;
    line-height: 1.65;
    margin: 16px 0 0;
    max-width: 820px;
}

.cmp__list {
    margin: 28px 0 0;
    padding: 0;
    list-style: none;
}

.cmp__card { height: 100%; }

.cmp .cmp__std { font-size: 11px; }

.cmp .cmp__name {
    font-size: 30px;
    margin-top: 10px;
}
</style>
