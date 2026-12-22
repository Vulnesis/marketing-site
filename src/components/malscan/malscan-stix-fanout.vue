<script setup lang="ts">
/**
 * Where the STIX feeds go: one feed per ecosystem, in DNS and URL forms, read
 * by your own controls and by malscan locally. Sits beside
 * MalscanStixDownloads, which serves the real feed links and counts.
 */
import { ref } from 'vue'
import { useInView } from '@/composables/useRevealOnScroll'
import { STIX_ECOSYSTEMS } from '@shared/malscan-verdict'

const root = ref<HTMLElement | null>(null)
const { live } = useInView(root, 0.2)

const TARGETS: string[] = ['SIEM', 'Firewall', 'EDR', 'CTI platform']
</script>

<template>
    <figure
        ref="root"
        class="msf"
        :class="{ 'is-live': live }"
    >
        <svg
            viewBox="0 0 560 330"
            role="img"
            :aria-label="`One STIX feed per ecosystem, ${STIX_ECOSYSTEMS.length} in all, in DNS and URL forms, read by your SIEM, firewall, EDR or CTI platform, and by malscan locally.`"
        >
            <rect
                class="boxc"
                x="20"
                y="120"
                width="190"
                height="80"
                rx="12"
            />
            <text
                class="t"
                x="115"
                y="154"
                text-anchor="middle"
            >STIX feeds</text>
            <text
                class="m mu"
                x="115"
                y="178"
                text-anchor="middle"
            >{{ STIX_ECOSYSTEMS.length }} ecosystems · dns + urls</text>
            <path
                v-for="(t, i) in [...TARGETS, 'malscan']"
                :key="`w-${t}`"
                class="wire"
                :d="`M 210 160 C 280 160, 280 ${40 + i * 66}, 340 ${40 + i * 66}`"
            />
            <path
                v-for="(t, i) in [...TARGETS, 'malscan']"
                :key="`f-${t}`"
                class="flow"
                :d="`M 210 160 C 280 160, 280 ${40 + i * 66}, 340 ${40 + i * 66}`"
                pathLength="600"
                :style="{ animationDelay: `${i * 0.6}s` }"
            />
            <g
                v-for="(t, i) in TARGETS"
                :key="t"
            >
                <rect
                    class="box"
                    x="340"
                    :y="20 + i * 66"
                    width="200"
                    height="40"
                    rx="8"
                />
                <text
                    x="360"
                    :y="45 + i * 66"
                >{{ t }}</text>
            </g>
            <rect
                class="boxc"
                x="340"
                y="284"
                width="200"
                height="40"
                rx="8"
            />
            <text
                class="m"
                x="360"
                y="309"
            >malscan, locally</text>
        </svg>
    </figure>
</template>

<style scoped lang="scss">
@use "@styles/marketing" as mk;

.msf {
    margin: 0;

    svg { width: 100%; height: auto; display: block; overflow: visible; }

    text { font-family: mk.$sans; fill: var(--vx-ink); font-size: 13px; }
    .t { font-size: 15px; font-weight: 600; }
    .m { font-family: mk.$mono; font-size: 11.5px; }
    .mu { fill: var(--vx-fg-muted); }
    .box { fill: var(--vx-white); stroke: mk.ink(28%); }
    .boxc { fill: color-mix(in srgb, var(--vx-mint) 18%, var(--vx-white)); stroke: mk.$mint-on-light; }
    .wire { fill: none; stroke: mk.ink(28%); stroke-width: 1.4; }
    .flow { fill: none; stroke: mk.$mint-on-light; stroke-width: 2.2; stroke-linecap: round; stroke-dasharray: 14 586; stroke-dashoffset: 600; opacity: 0; }
}

.msf.is-live .flow { opacity: 1; animation: msf-flow 3s linear infinite; }

@keyframes msf-flow {
    from { stroke-dashoffset: 600; }
    to { stroke-dashoffset: 0; }
}

@media (prefers-reduced-motion: reduce) {
    .msf.is-live .flow { animation: none; opacity: 0; }
}
</style>
