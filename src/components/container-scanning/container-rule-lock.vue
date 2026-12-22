<script setup lang="ts">
/**
 * The rule-kind lock: built-in rules and an imported rule pack both pass
 * through it, and only container rule kinds come out the other side. The flow
 * pulses start on scroll-in and are off under reduced motion.
 */
import { computed, ref } from 'vue'
import { useInView } from '@/composables/useRevealOnScroll'
import { CONTAINER_RULE_KINDS, HELD_RULE_KINDS, lockRuleKinds } from '@shared/container-scanning-readers'

const root = ref<HTMLElement | null>(null)
const { live } = useInView(root, 0.2)

const lock = computed(() => lockRuleKinds([...HELD_RULE_KINDS, ...CONTAINER_RULE_KINDS]))

const heldX = (i: number): number => 404 + i * 141
const runX = (i: number): number => 474 + i * 142
</script>

<template>
    <figure
        ref="root"
        class="crl"
        :class="{ 'is-live': live }"
    >
        <svg
            viewBox="0 0 1200 300"
            role="img"
            aria-label="Built-in rules and an imported rule pack both pass through the lock. Only the oci and container rule kinds are let through; SAST, secrets and IaC rules are held back. The result is containers.sarif."
        >
            <rect
                class="box"
                x="20"
                y="40"
                width="250"
                height="80"
                rx="10"
            />
            <text
                class="t"
                x="40"
                y="74"
            >Built-in rules</text>
            <text
                class="m mu"
                x="40"
                y="98"
            >one Rego engine</text>
            <rect
                class="box"
                x="20"
                y="180"
                width="250"
                height="80"
                rx="10"
            />
            <text
                class="t"
                x="40"
                y="214"
            >Your rule pack</text>
            <text
                class="m mu"
                x="40"
                y="238"
            >--rule org/repo</text>

            <path
                class="wire"
                d="M 270 80 C 320 80, 330 150, 380 150"
            />
            <path
                class="wire"
                d="M 270 220 C 320 220, 330 150, 380 150"
            />
            <path
                class="flow"
                d="M 270 80 C 320 80, 330 150, 380 150"
                pathLength="600"
            />
            <path
                class="flow"
                d="M 270 220 C 320 220, 330 150, 380 150"
                pathLength="600"
                style="animation-delay: 1.4s"
            />

            <rect
                class="frame"
                x="380"
                y="20"
                width="460"
                height="260"
                rx="14"
            />
            <g transform="translate(398,34)">
                <rect
                    class="padlock"
                    x="0"
                    y="8"
                    width="20"
                    height="16"
                    rx="3"
                />
                <path
                    class="padlock"
                    d="M 4 8 V 4 a 6 6 0 0 1 12 0 V 8"
                />
            </g>
            <text
                class="m acc"
                x="430"
                y="54"
            >rule kinds, locked</text>

            <g
                v-for="(kind, i) in lock.held"
                :key="kind"
                class="kind off"
            >
                <rect
                    :x="heldX(i)"
                    y="78"
                    width="130"
                    height="44"
                    rx="8"
                />
                <text
                    class="m"
                    :x="heldX(i) + 65"
                    y="105"
                    text-anchor="middle"
                >{{ kind }}</text>
            </g>
            <g
                v-for="(kind, i) in lock.run"
                :key="kind"
                class="kind on"
            >
                <rect
                    :x="runX(i)"
                    y="160"
                    width="130"
                    height="44"
                    rx="8"
                />
                <text
                    class="m"
                    :x="runX(i) + 65"
                    y="187"
                    text-anchor="middle"
                >{{ kind }}</text>
            </g>
            <text
                class="m mu"
                x="610"
                y="248"
                text-anchor="middle"
            >held back: never run by this command</text>

            <path
                class="wire"
                d="M 840 182 L 930 182"
            />
            <path
                class="flow"
                d="M 840 182 L 930 182"
                pathLength="600"
                style="animation-delay: 0.6s"
            />
            <rect
                class="boxc"
                x="930"
                y="146"
                width="250"
                height="72"
                rx="10"
            />
            <text
                class="m acc b"
                x="950"
                y="176"
            >containers.sarif</text>
            <text
                class="m mu"
                x="950"
                y="200"
            >container findings only</text>
        </svg>
    </figure>
</template>

<style scoped lang="scss">
@use "@styles/marketing" as mk;

.crl {
    margin: 44px 0 0;

    svg { width: 100%; height: auto; display: block; overflow: visible; }

    text { font-family: mk.$sans; fill: var(--vx-cream); font-size: 13px; }
    .t { font-size: 15px; font-weight: 600; }
    .m { font-family: mk.$mono; font-size: 11px; }
    .kind .m { font-size: 13px; }
    .b { font-size: 13px; font-weight: 600; }
    .mu { fill: mk.bone(55%); }
    .acc { fill: var(--vx-mint); }
    .box { fill: mk.bone(5%); stroke: mk.bone(22%); }
    .boxc { fill: mk.mint(10%); stroke: mk.mint(60%); }
    .frame { fill: mk.mint(4%); stroke: mk.mint(50%); }
    .padlock { fill: none; stroke: var(--vx-mint); stroke-width: 2; }
    .wire { fill: none; stroke: mk.bone(22%); stroke-width: 1.4; }
    .flow { fill: none; stroke: var(--vx-mint); stroke-width: 2.2; stroke-linecap: round; stroke-dasharray: 14 586; stroke-dashoffset: 600; opacity: 0; }
    .kind.off rect { fill: mk.bone(2%); stroke: mk.bone(14%); stroke-dasharray: 4 4; }
    .kind.off text { fill: mk.bone(35%); }
    .kind.on rect { fill: mk.mint(16%); stroke: var(--vx-mint); }
    .kind.on text { fill: var(--vx-mint); font-weight: 600; }
}

.crl.is-live .flow { opacity: 1; animation: crl-flow 3s linear infinite; }

@keyframes crl-flow {
    from { stroke-dashoffset: 600; }
    to { stroke-dashoffset: 0; }
}

@media (prefers-reduced-motion: reduce) {
    .crl.is-live .flow { animation: none; opacity: 0; }
}
</style>
