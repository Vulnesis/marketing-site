<script setup lang="ts">
/**
 * Installed files ride a belt under the four detector families. Picking a
 * detector lights its head and shows what it looks for. Below the belt, the
 * fifth detector's multi-step chains. The belt moves only once on screen and
 * stands still under reduced motion.
 *
 * Copy: MALSCAN_DETECTORS in src/shared/malscan-verdict.ts.
 */
import { computed, ref } from 'vue'
import { useInView } from '@/composables/useRevealOnScroll'
import { MALSCAN_DETECTORS, type Detector } from '@shared/malscan-verdict'

const emit = defineEmits<{
    select: [cap: string]
}>()

const root = ref<HTMLElement | null>(null)
const { live } = useInView(root, 0.2)

const selected = ref<number>(1)
const current = computed<Detector>(() => MALSCAN_DETECTORS[selected.value])

const HEAD_HINTS: string[] = [
    'known bad domains, addresses, URLs',
    'install scripts and obfuscation',
    'indicators pulled out as evidence',
    'declared checksums vs the bad set',
]

const heads = computed(() => MALSCAN_DETECTORS.map((d, i) => ({
    cap: d.cap,
    hint: HEAD_HINTS[i],
    x: 40 + i * 290,
    on: i === selected.value,
})))

const PACKETS: string[] = ['install.sh', 'package.json', 'index.js', 'agent.so']

const pick = (i: number): void => {
    selected.value = i
    emit('select', MALSCAN_DETECTORS[i].cap)
}
</script>

<template>
    <div
        ref="root"
        class="mdb"
        :class="{ 'is-live': live }"
    >
        <svg
            class="mdb__belt"
            viewBox="0 0 1200 270"
            role="img"
            :aria-label="`Installed files travel along a belt under four detectors: iocscan, detect, ioc and badhash. Selected: ${current.cap}.`"
        >
            <g
                v-for="h in heads"
                :key="h.cap"
                class="head"
                :class="{ on: h.on }"
            >
                <rect
                    :x="h.x"
                    y="20"
                    width="250"
                    height="84"
                    rx="10"
                />
                <text
                    class="n"
                    :x="h.x + 20"
                    y="52"
                >{{ h.cap }}</text>
                <text
                    class="mu"
                    :x="h.x + 20"
                    y="76"
                >{{ h.hint }}</text>
                <path
                    class="drop"
                    :d="`M ${h.x + 125} 104 L ${h.x + 125} 150`"
                />
            </g>
            <rect
                class="belt"
                x="20"
                y="150"
                width="1160"
                height="70"
                rx="12"
            />
            <g
                v-for="(p, i) in PACKETS"
                :key="p"
                class="pkt"
                :style="{ animationDelay: `${-i * 2}s` }"
            >
                <rect
                    :x="live ? -120 : 120 + i * 260"
                    y="164"
                    width="120"
                    height="42"
                    rx="6"
                />
                <text
                    :x="(live ? -120 : 120 + i * 260) + 60"
                    y="190"
                    text-anchor="middle"
                >{{ p }}</text>
            </g>
            <text
                class="m mu sm"
                x="600"
                y="252"
                text-anchor="middle"
            >text files, and the printable strings pulled out of binaries</text>
        </svg>

        <div
            class="mdb__pick"
            role="group"
            aria-label="Detector"
        >
            <button
                v-for="(d, i) in MALSCAN_DETECTORS"
                :key="d.cap"
                type="button"
                :class="{ 'is-on': selected === i }"
                :aria-pressed="selected === i"
                @click="pick(i)"
            >
                {{ d.cap }}
            </button>
        </div>

        <div
            class="mdb__detail"
            aria-live="polite"
        >
            <div>
                <small>{{ current.cap }}</small>
                <h3>{{ current.title }}</h3>
            </div>
            <p>{{ current.desc }}</p>
        </div>

        <svg
            class="mdb__fifth"
            viewBox="0 0 1200 110"
            role="img"
            aria-label="A fifth detector follows multi-step patterns, for example a lifecycle script that decodes and then sends, and reflective loading followed by egress."
        >
            <text
                class="m cap"
                x="20"
                y="22"
            >A FIFTH DETECTOR: PATTERNS NO SINGLE LINE SHOWS</text>
            <rect
                class="box"
                x="20"
                y="44"
                width="170"
                height="44"
                rx="8"
            />
            <text
                class="m"
                x="105"
                y="71"
                text-anchor="middle"
            >lifecycle script</text>
            <path
                class="wire"
                d="M 190 66 L 250 66"
            />
            <path
                class="flow"
                d="M 190 66 L 250 66"
                pathLength="600"
            />
            <rect
                class="box"
                x="250"
                y="44"
                width="130"
                height="44"
                rx="8"
            />
            <text
                class="m"
                x="315"
                y="71"
                text-anchor="middle"
            >decode</text>
            <path
                class="wire"
                d="M 380 66 L 440 66"
            />
            <path
                class="flow"
                d="M 380 66 L 440 66"
                pathLength="600"
                style="animation-delay: 0.5s"
            />
            <rect
                class="boxr"
                x="440"
                y="44"
                width="130"
                height="44"
                rx="8"
            />
            <text
                class="m"
                x="505"
                y="71"
                text-anchor="middle"
            >send</text>
            <rect
                class="box"
                x="640"
                y="44"
                width="190"
                height="44"
                rx="8"
            />
            <text
                class="m"
                x="735"
                y="71"
                text-anchor="middle"
            >reflective loading</text>
            <path
                class="wire"
                d="M 830 66 L 890 66"
            />
            <path
                class="flow"
                d="M 830 66 L 890 66"
                pathLength="600"
                style="animation-delay: 1s"
            />
            <rect
                class="boxr"
                x="890"
                y="44"
                width="130"
                height="44"
                rx="8"
            />
            <text
                class="m"
                x="955"
                y="71"
                text-anchor="middle"
            >egress</text>
        </svg>
        <p class="mdb__fifth-copy">
            A fifth detector covers the multi step patterns a single line rule cannot see: global install hook
            persistence, startup auto import persistence, lifecycle scripts that decode and then send, credential
            exfiltration from a setup script, build script persistence into the toolchain configuration, and
            reflective loading followed by egress.
        </p>
    </div>
</template>

<style scoped lang="scss">
@use "@styles/marketing" as mk;

.mdb { margin-top: 44px; text-align: left; }

.mdb__belt, .mdb__fifth {
    width: 100%;
    height: auto;
    display: block;
    overflow: visible;

    text { font-family: mk.$sans; fill: var(--vx-cream); font-size: 12px; }
    .m { font-family: mk.$mono; }
    .sm { font-size: 11px; }
    .cap { font-size: 12px; fill: var(--vx-sand-amber); letter-spacing: 0.06em; }
    .mu { fill: mk.bone(55%); }
    .box { fill: mk.bone(5%); stroke: mk.bone(22%); }
    .boxr { fill: color-mix(in srgb, var(--vx-coral) 12%, transparent); stroke: color-mix(in srgb, var(--vx-coral) 70%, transparent); }
    .wire { fill: none; stroke: mk.bone(20%); stroke-width: 1.4; }
    .flow { fill: none; stroke: var(--vx-mint); stroke-width: 2.2; stroke-linecap: round; stroke-dasharray: 14 586; stroke-dashoffset: 600; opacity: 0; }
}

.mdb__belt {
    overflow: hidden;

    .head rect { fill: mk.bone(4%); stroke: mk.bone(18%); transition: fill 0.3s, stroke 0.3s; }
    .head.on rect { fill: mk.mint(12%); stroke: var(--vx-mint); stroke-width: 1.6; }
    .head .n { font-family: mk.$mono; font-size: 14px; font-weight: 600; fill: var(--vx-mint); }
    .drop { stroke: mk.mint(50%); stroke-dasharray: 4 4; }
    .head.on .drop { stroke: var(--vx-mint); stroke-width: 2; }
    .belt { fill: mk.bone(3%); stroke: mk.bone(12%); }
    .pkt rect { fill: mk.bone(8%); stroke: mk.bone(30%); }
    .pkt text { font-family: mk.$mono; font-size: 11px; fill: mk.bone(75%); }
}

.mdb.is-live {
    .mdb__belt .pkt { animation: mdb-belt 8s linear infinite; }
    .flow { opacity: 1; animation: mdb-flow 3s linear infinite; }
}

@keyframes mdb-belt {
    from { transform: translateX(0); }
    to { transform: translateX(1440px); }
}

@keyframes mdb-flow {
    from { stroke-dashoffset: 600; }
    to { stroke-dashoffset: 0; }
}

@media (prefers-reduced-motion: reduce) {
    .mdb.is-live .mdb__belt .pkt, .mdb.is-live .flow { animation: none; }
}

.mdb__pick {
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
    gap: 10px;
    margin-top: 6px;

    button {
        min-height: 48px;
        padding: 0 14px;
        border-radius: 6px;
        border: 1px solid mk.bone(16%);
        background: transparent;
        color: var(--vx-cream);
        font-family: mk.$mono;
        font-size: 13px;
        font-weight: 600;
        cursor: pointer;

        &:hover { background: mk.bone(5%); }
        &:focus-visible { outline: 2px solid var(--vx-mint); outline-offset: 3px; }
        &.is-on { background: var(--vx-mint); color: var(--vx-ink); border-color: var(--vx-mint); }
    }
}

.mdb__detail {
    display: grid;
    grid-template-columns: minmax(0, 0.8fr) minmax(0, 1.2fr);
    gap: 36px;
    margin-top: 22px;
    padding: 24px;
    border-radius: 12px;
    border: 1px solid mk.bone(12%);
    background: mk.bone(3%);

    small { font-family: mk.$mono; font-size: 11px; letter-spacing: 0.12em; text-transform: uppercase; color: var(--vx-mint); }
    h3 { font-family: mk.$display; font-size: 30px; font-weight: 400; margin: 6px 0 0; line-height: 1.15; color: var(--vx-cream); }
    p { font-size: 0.96rem; line-height: 1.7; color: mk.bone(80%); margin: 0; }
}

.mdb__fifth { margin-top: 36px; }

.mdb__fifth-copy {
    margin: 12px 0 0;
    font-size: 0.95rem;
    line-height: 1.7;
    color: mk.bone(72%);
    max-width: 80ch;
}

@media (max-width: mk.$bp-md) {
    .mdb__pick { grid-template-columns: repeat(2, minmax(0, 1fr)); }
    .mdb__detail { grid-template-columns: 1fr; gap: 12px; }
}
</style>
