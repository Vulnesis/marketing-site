<script setup lang="ts">
/**
 * One container image seen from the four places a container scan reads it:
 * the build file, the deployment manifests, the root filesystem and the
 * binaries. Picking a reader lights what it sees and sweeps a scan beam over
 * it. The beam starts on scroll-in and is off under reduced motion.
 *
 * Copy and rules: src/shared/container-scanning-readers.ts.
 */
import { computed, ref } from 'vue'
import { useInView } from '@/composables/useRevealOnScroll'
import {
    CONTAINER_READERS,
    readerByKey,
    readerHighlight,
    readerImageLabel,
    type ContainerReader,
    type ReaderKey,
    type ReaderState,
} from '@shared/container-scanning-readers'

const emit = defineEmits<{
    select: [key: ReaderKey]
}>()

const root = ref<HTMLElement | null>(null)
const { live } = useInView(root, 0.2)

const selected = ref<ReaderKey>('a')

const reader = computed<ContainerReader>(() => readerByKey(selected.value))
const hl = computed<Record<ReaderKey, ReaderState>>(() => readerHighlight(selected.value))
const label = computed<string>(() => readerImageLabel(selected.value))

const pick = (key: ReaderKey): void => {
    selected.value = key
    emit('select', key)
}
</script>

<template>
    <div
        ref="root"
        class="crd"
        :class="{ 'is-live': live }"
    >
        <div
            class="crd__pick"
            role="group"
            aria-label="Vantage point"
        >
            <button
                v-for="r in CONTAINER_READERS"
                :key="r.key"
                type="button"
                class="crd__btn"
                :class="{ 'is-on': selected === r.key }"
                :aria-pressed="selected === r.key"
                @click="pick(r.key)"
            >
                <small>{{ r.letter }} · {{ r.cap }}</small>
                <b>{{ r.title }}</b>
            </button>
        </div>

        <svg
            class="crd__img"
            viewBox="0 0 1200 520"
            role="img"
            :aria-label="label"
        >
            <defs>
                <linearGradient
                    id="crd-beam"
                    x1="0"
                    y1="0"
                    x2="0"
                    y2="1"
                >
                    <stop
                        offset="0"
                        class="crd__beam-stop"
                        stop-opacity="0"
                    />
                    <stop
                        offset=".5"
                        class="crd__beam-stop"
                        stop-opacity=".55"
                    />
                    <stop
                        offset="1"
                        class="crd__beam-stop"
                        stop-opacity="0"
                    />
                </linearGradient>
            </defs>

            <!-- A: the build file -->
            <g
                class="grp"
                :class="hl.a"
            >
                <path
                    class="ray"
                    d="M 180 92 L 180 118"
                />
                <g class="eye">
                    <circle
                        cx="180"
                        cy="74"
                        r="18"
                    />
                    <text
                        x="180"
                        y="79"
                        text-anchor="middle"
                    >A</text>
                </g>
                <rect
                    class="pg"
                    x="40"
                    y="120"
                    width="280"
                    height="300"
                    rx="10"
                />
                <text
                    class="m b"
                    x="58"
                    y="150"
                >Dockerfile</text>
                <text
                    class="m mu"
                    x="58"
                    y="184"
                >1</text>
                <text
                    class="m"
                    x="82"
                    y="184"
                >FROM …</text>
                <circle
                    class="flag"
                    cx="298"
                    cy="180"
                    r="5"
                />
                <text
                    class="fl"
                    x="82"
                    y="202"
                >base image is not pinned to a digest</text>
                <text
                    class="m mu"
                    x="58"
                    y="236"
                >…</text>
                <text
                    class="m mu"
                    x="58"
                    y="270"
                >14</text>
                <text
                    class="m"
                    x="82"
                    y="270"
                >… --privileged</text>
                <circle
                    class="flag"
                    cx="298"
                    cy="266"
                    r="5"
                />
                <text
                    class="fl"
                    x="82"
                    y="288"
                >container started with --privileged</text>
                <text
                    class="m mu sm"
                    x="58"
                    y="330"
                >USER, ADD, HEALTHCHECK, :latest</text>
                <text
                    class="m mu sm"
                    x="58"
                    y="350"
                >same Rego engine as SAST and IaC</text>
                <text
                    class="m acc sm"
                    x="58"
                    y="398"
                >→ containers.sarif</text>
                <rect
                    class="beam"
                    x="40"
                    y="120"
                    width="280"
                    height="40"
                    style="--h: 260px"
                />
            </g>

            <!-- B: what is declared -->
            <g
                class="grp"
                :class="hl.b"
            >
                <path
                    class="ray"
                    d="M 1020 92 L 1020 118"
                />
                <g class="eye">
                    <circle
                        cx="1020"
                        cy="74"
                        r="18"
                    />
                    <text
                        x="1020"
                        y="79"
                        text-anchor="middle"
                    >B</text>
                </g>
                <rect
                    class="pg"
                    x="880"
                    y="120"
                    width="280"
                    height="84"
                    rx="10"
                />
                <text
                    class="m b"
                    x="898"
                    y="152"
                >compose.yaml</text>
                <text
                    class="m mu sm"
                    x="898"
                    y="176"
                >services, build context form</text>
                <rect
                    class="pg"
                    x="880"
                    y="218"
                    width="280"
                    height="84"
                    rx="10"
                />
                <text
                    class="m b"
                    x="898"
                    y="250"
                >k8s/deployment.yaml</text>
                <text
                    class="m mu sm"
                    x="898"
                    y="274"
                >init and ephemeral containers too</text>
                <rect
                    class="pg"
                    x="880"
                    y="316"
                    width="280"
                    height="84"
                    rx="10"
                />
                <text
                    class="m b"
                    x="898"
                    y="348"
                >charts/api/Chart.yaml</text>
                <text
                    class="m mu sm"
                    x="898"
                    y="372"
                >dependencies plus values.yaml</text>
                <text
                    class="m acc sm"
                    x="898"
                    y="430"
                >→ 7 images, each a real purl</text>
                <rect
                    class="beam"
                    x="880"
                    y="120"
                    width="280"
                    height="40"
                    style="--h: 240px"
                />
            </g>

            <!-- C: inside the image -->
            <g
                class="grp"
                :class="hl.c"
            >
                <path
                    class="ray"
                    d="M 400 438 C 420 420, 440 410, 460 400"
                />
                <g class="eye">
                    <circle
                        cx="390"
                        cy="456"
                        r="18"
                    />
                    <text
                        x="390"
                        y="461"
                        text-anchor="middle"
                    >C</text>
                </g>
                <polygon
                    class="side"
                    points="450,392 600,432 600,446 450,406"
                />
                <polygon
                    class="side"
                    points="750,392 600,432 600,446 750,406"
                />
                <polygon
                    class="tile"
                    points="450,392 600,352 750,392 600,432"
                />
                <text
                    class="m"
                    x="600"
                    y="390"
                    text-anchor="middle"
                >FROM debian</text>
                <text
                    class="m mu xs"
                    x="600"
                    y="406"
                    text-anchor="middle"
                >base layer</text>
                <polygon
                    class="side"
                    points="450,332 600,372 600,386 450,346"
                />
                <polygon
                    class="side"
                    points="750,332 600,372 600,386 750,346"
                />
                <polygon
                    class="tile"
                    points="450,332 600,292 750,332 600,372"
                />
                <text
                    class="m"
                    x="600"
                    y="330"
                    text-anchor="middle"
                >/var/lib/dpkg</text>
                <text
                    class="m mu xs"
                    x="600"
                    y="346"
                    text-anchor="middle"
                >412 packages</text>
                <polygon
                    class="side"
                    points="450,272 600,312 600,326 450,286"
                />
                <polygon
                    class="side"
                    points="750,272 600,312 600,326 750,286"
                />
                <polygon
                    class="tile"
                    points="450,272 600,232 750,272 600,312"
                />
                <text
                    class="m"
                    x="600"
                    y="270"
                    text-anchor="middle"
                >RUN apt-get install</text>
                <text
                    class="m mu xs"
                    x="600"
                    y="286"
                    text-anchor="middle"
                >18 packages</text>
                <rect
                    class="beam"
                    x="450"
                    y="232"
                    width="300"
                    height="30"
                    style="--h: 170px"
                />
            </g>

            <!-- D: the binaries -->
            <g
                class="grp"
                :class="hl.d"
            >
                <path
                    class="ray"
                    d="M 790 150 C 770 165, 755 180, 740 196"
                />
                <g class="eye">
                    <circle
                        cx="806"
                        cy="134"
                        r="18"
                    />
                    <text
                        x="806"
                        y="139"
                        text-anchor="middle"
                    >D</text>
                </g>
                <polygon
                    class="side"
                    points="450,212 600,252 600,266 450,226"
                />
                <polygon
                    class="side"
                    points="750,212 600,252 600,266 750,226"
                />
                <polygon
                    class="tile"
                    points="450,212 600,172 750,212 600,252"
                />
                <text
                    class="m"
                    x="600"
                    y="208"
                    text-anchor="middle"
                >/usr/local/bin/agent</text>
                <text
                    class="m mu xs"
                    x="600"
                    y="224"
                    text-anchor="middle"
                >96 ELF · 3 unclaimed</text>
                <rect
                    class="beam"
                    x="450"
                    y="172"
                    width="300"
                    height="24"
                    style="--h: 56px"
                />
            </g>

            <text
                class="m mu sm"
                x="600"
                y="500"
                text-anchor="middle"
            >one saved image or rootfs on disk · no registry pull · no Docker or Podman daemon</text>
        </svg>

        <div
            class="crd__detail"
            aria-live="polite"
        >
            <div>
                <small>{{ reader.letter }} · {{ reader.cap }}</small>
                <h3>{{ reader.title }}</h3>
                <p>{{ reader.desc }}</p>
            </div>
            <ul>
                <li
                    v-for="point in reader.points"
                    :key="point"
                >
                    {{ point }}
                </li>
            </ul>
        </div>
    </div>
</template>

<style scoped lang="scss">
@use "@styles/marketing" as mk;

// Drawn on a cream band: ink lines on white tiles, the reader that is on in mint-strong,
// the readers that are off in sand-amber, and the flagged lines in coral with a word.
$on: var(--vx-mint-strong);

.crd { margin-top: 40px; text-align: left; }

.crd__pick {
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
    gap: 10px;
    margin-bottom: 18px;
}

.crd__btn {
    display: flex;
    flex-direction: column;
    gap: 4px;
    min-height: 72px;
    padding: 14px 16px;
    border-radius: 10px;
    border: 1px solid mk.$hair;
    background: var(--vx-white);
    color: var(--vx-ink);
    text-align: left;
    cursor: pointer;
    font-family: mk.$sans;

    small { font-family: mk.$mono; font-size: 11px; letter-spacing: 0.12em; text-transform: uppercase; color: var(--vx-fg-muted); }
    b { font-size: 16px; font-weight: 600; }

    &:hover { box-shadow: var(--shadow-pop); }
    &:focus-visible { outline: 2px solid var(--vx-mint-strong); outline-offset: 3px; }

    &.is-on {
        background: color-mix(in srgb, var(--vx-mint) 16%, var(--vx-white));
        border-color: $on;

        small { color: mk.$mint-on-light; }
    }
}

.crd__img {
    width: 100%;
    height: auto;
    display: block;
    overflow: visible;

    text { font-family: mk.$sans; fill: var(--vx-ink); font-size: 12px; }
    .m { font-family: mk.$mono; }
    .b { font-size: 13px; font-weight: 600; }
    .sm { font-size: 11px; }
    .xs { font-size: 10.5px; }
    .mu { fill: var(--vx-fg-muted); }
    .acc { fill: mk.$mint-on-light; }
    .pg { fill: var(--vx-white); stroke: mk.$hair; }
    .tile { fill: var(--vx-white); stroke: mk.ink(24%); }
    .side { fill: var(--vx-ink-05); stroke: mk.$hair; }
    .flag { fill: var(--vx-coral); }
    .fl { font-family: mk.$mono; font-size: 10px; fill: color-mix(in srgb, var(--vx-coral) 62%, var(--vx-ink)); }
    .grp { transition: opacity 0.35s; }
    .grp.off { opacity: 0.32; }
    .grp.on .tile, .grp.on .pg { fill: color-mix(in srgb, var(--vx-mint) 12%, var(--vx-white)); stroke: $on; stroke-width: 1.6; }
    .beam { fill: url(#crd-beam); opacity: 0; }
    .eye circle { fill: var(--vx-white); stroke: var(--vx-sand-amber); stroke-width: 1.6; }
    .eye text { font-family: mk.$mono; font-size: 12px; font-weight: 500; fill: var(--vx-ink); }
    .grp.on .eye circle { stroke: var(--vx-ink); fill: var(--vx-ink); }
    .grp.on .eye text { fill: var(--vx-mint); }
    .ray { stroke: var(--vx-sand-amber); stroke-width: 1.4; stroke-dasharray: 4 5; fill: none; opacity: 0.7; }
    .grp.on .ray { stroke: $on; opacity: 1; }
}

.crd__beam-stop { stop-color: var(--vx-mint); }

.crd.is-live .crd__img {
    .grp.on .beam { opacity: 1; animation: crd-sweep 2.4s ease-in-out infinite; }
    .grp.on .ray { animation: crd-dash 1s linear infinite; }
}

@keyframes crd-sweep {
    0% { transform: translateY(0); }
    50% { transform: translateY(var(--h)); }
    100% { transform: translateY(0); }
}

@keyframes crd-dash { to { stroke-dashoffset: -18; } }

@media (prefers-reduced-motion: reduce) {
    .crd.is-live .crd__img .grp.on .beam,
    .crd.is-live .crd__img .grp.on .ray { animation: none; }
}

.crd__detail {
    display: grid;
    grid-template-columns: minmax(0, 0.9fr) minmax(0, 1.1fr);
    gap: 40px;
    margin-top: 28px;
    padding: 28px;
    border-radius: 14px;
    border: 1px solid mk.$hair-soft;
    background: var(--vx-white);

    small { font-family: mk.$mono; font-size: 11px; letter-spacing: 0.12em; text-transform: uppercase; color: mk.$mint-on-light; }
    h3 { font-family: mk.$display; font-size: 34px; font-weight: 400; line-height: 1.1; margin: 8px 0 12px; color: var(--vx-ink); }
    p { font-size: 15px; line-height: 1.6; color: var(--vx-fg-muted); margin: 0; }
    ul { list-style: none; padding: 0; margin: 0; }

    li {
        position: relative;
        padding: 8px 0 8px 22px;
        border-top: 1px solid mk.$hair-soft;
        font-size: 15px;
        line-height: 1.55;
        color: var(--vx-ink);

        &:first-child { border-top: 0; }

        &::before {
            content: "";
            position: absolute;
            left: 2px;
            top: 15px;
            width: 8px;
            height: 8px;
            border-radius: 999px;
            background: var(--vx-mint-strong);
        }
    }
}

@media (max-width: mk.$bp-md) {
    .crd__pick { grid-template-columns: repeat(2, minmax(0, 1fr)); }
    .crd__detail { grid-template-columns: 1fr; gap: 20px; }
}
</style>
