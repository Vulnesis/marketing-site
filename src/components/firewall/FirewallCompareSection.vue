<script setup lang="ts">
// Human-facing "how the Vulnesis Package Firewall compares" section, as one cream band.
// Driven by the same src/shared/firewall-competitors.ts data the SSR pages use
// (src/ssr/pages.ts → renderFirewallCompare), so crawlers and people see the same
// comparison: serving one a comparison the other can't see would be cloaking.
import MkBand from '@/components/marketing/mk-band.vue'
import { FIREWALL_COMPETITORS, FIREWALL_DIFFERENTIATORS } from '@shared/firewall-competitors'

withDefaults(defineProps<{
    heading?: string

    /** Drop the top padding when the band above is cream and continues the topic. */
    flush?: boolean
}>(), {
    heading: `How the Vulnesis Package Firewall compares`,
    flush: false,
})
</script>

<template>
    <MkBand
        tone="cream"
        :flush="flush"
        class="fw-compare"
    >
        <span class="mk-ey">Package firewall alternatives</span>
        <h2 class="mk-h2 mk-h2--narrow">
            {{ heading }}
        </h2>
        <p class="mk-lede">
            Evaluating <strong>Aikido SafeChain</strong>, <strong>Socket</strong>,
            <strong>JFrog Artifactory</strong> or <strong>DevGuard</strong>? Each is a capable
            supply-chain tool. Here is where the Vulnesis Package Firewall is different,
            and where it wins.
        </p>

        <div class="mk-g3 fw-compare__pillars">
            <div
                v-for="d in FIREWALL_DIFFERENTIATORS"
                :key="d.label"
                class="mk-card fw-pillar"
            >
                <span class="mk-card__ey">{{ d.label }}</span>
                <h3 class="mk-card__title">
                    {{ d.title }}
                </h3>
                <p class="mk-card__desc fw-pillar__body">
                    {{ d.body }}
                </p>
            </div>
        </div>

        <h3 class="mk-h3 fw-compare__subhead">
            Vulnesis Package Firewall vs Aikido SafeChain, Socket, JFrog &amp; DevGuard
        </h3>
        <div class="mk-g4 fw-compare__grid">
            <div
                v-for="c in FIREWALL_COMPETITORS"
                :key="c.name"
                class="mk-card fw-card"
            >
                <h4 class="mk-card__title fw-card__name">
                    {{ c.name }}
                </h4>
                <p class="mk-card__desc">
                    {{ c.product }}
                </p>
                <p class="fw-card__row">
                    <span class="fw-card__tag">They focus on</span> {{ c.theyFocus }}
                </p>
                <p class="fw-card__row">
                    <span class="fw-card__tag fw-card__tag--edge">Vulnesis edge</span> {{ c.vulnetixEdge }}
                </p>
                <RouterLink
                    :to="`/compare/package-firewall-vs-${c.slug}`"
                    class="mk-lk fw-card__cta"
                >
                    Vulnesis vs {{ c.name }} &rarr;
                </RouterLink>
            </div>
        </div>
        <p class="fw-compare__hub">
            <RouterLink
                to="/compare/package-firewall-alternatives"
                class="mk-lk"
            >
                See all package firewall alternatives compared &rarr;
            </RouterLink>
        </p>
    </MkBand>
</template>

<style scoped lang="scss">
@use "@styles/marketing" as mk;

@include mk.type;
@include mk.card;
@include mk.layout;

.fw-compare {
    .mk-lede strong { color: var(--vx-ink); font-weight: 600; }
}

.fw-compare__pillars { margin-top: 40px; }

.fw-pillar__body { font-size: 14px; line-height: 1.6; }

.fw-compare__subhead { margin-top: 64px; margin-bottom: 24px; }

.fw-card {
    display: flex;
    flex-direction: column;
}

.fw-card__row {
    margin: 12px 0 0;
    font-size: 14px;
    line-height: 1.55;
    color: var(--vx-fg-muted);
}

.fw-card__tag {
    display: block;
    margin-bottom: 2px;
    font-family: mk.$mono;
    font-size: 11px;
    letter-spacing: 0.12em;
    text-transform: uppercase;
    color: var(--vx-fg-muted);

    &--edge { color: mk.$mint-on-light; }
}

.fw-card__cta {
    margin-top: auto;
    padding-top: 16px;
    font-size: 14px;
}

.fw-compare__hub { margin: 32px 0 0; }
</style>
