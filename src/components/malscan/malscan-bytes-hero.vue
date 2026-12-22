<script setup lang="ts">
/**
 * The page's argument in one picture: on the left the manifest line a package
 * manager reads, on the right the files that actually arrived. The scan sweeps
 * the files and stops on an install script that pipes curl into a shell. The
 * sweep starts on scroll-in and is off under reduced motion, which shows the
 * finished state instead.
 */
import { ref } from 'vue'
import { useInView } from '@/composables/useRevealOnScroll'

const root = ref<HTMLElement | null>(null)
const { live, reduced } = useInView(root, 0.2)
</script>

<template>
    <figure
        ref="root"
        class="mbh"
        :class="{ 'is-live': live && !reduced, 'is-still': reduced }"
    >
        <svg
            viewBox="0 0 1200 380"
            role="img"
            aria-label="On the left, the manifest line a package manager reads: a name and a version range. On the right, the files that arrived on disk. The scan sweeps the files and stops on an install script that pipes curl into a shell, which is evidence: download and execute in an install hook."
        >
            <defs>
                <linearGradient
                    id="mbh-sweep"
                    x1="0"
                    y1="0"
                    x2="0"
                    y2="1"
                >
                    <stop
                        offset="0"
                        class="stop"
                        stop-opacity="0"
                    />
                    <stop
                        offset=".5"
                        class="stop"
                        stop-opacity=".35"
                    />
                    <stop
                        offset="1"
                        class="stop"
                        stop-opacity="0"
                    />
                </linearGradient>
            </defs>
            <text
                class="m mu cap"
                x="150"
                y="40"
                text-anchor="middle"
            >WHAT WAS REQUESTED</text>
            <rect
                class="tag"
                x="30"
                y="70"
                width="240"
                height="64"
                rx="10"
            />
            <text
                class="m b"
                x="50"
                y="100"
            >package.json</text>
            <text
                class="m mu"
                x="50"
                y="122"
            >"some-lib": "^2.4.0"</text>
            <text
                class="m mu sm"
                x="150"
                y="170"
                text-anchor="middle"
            >a name and a version range</text>
            <path
                class="wire"
                d="M 270 102 C 340 102, 360 190, 430 190"
            />
            <path
                class="flow"
                d="M 270 102 C 340 102, 360 190, 430 190"
                pathLength="600"
            />
            <text
                class="m mu sm"
                x="350"
                y="250"
                text-anchor="middle"
            >install resolves it</text>

            <text
                class="m mu cap"
                x="760"
                y="40"
                text-anchor="middle"
            >WHAT ARRIVED ON DISK</text>
            <rect
                class="disk"
                x="430"
                y="60"
                width="660"
                height="300"
                rx="12"
            />
            <g class="file">
                <text
                    x="456"
                    y="96"
                >node_modules/some-lib/</text>
                <text
                    x="476"
                    y="128"
                >package.json</text>
                <text
                    x="476"
                    y="160"
                >index.js</text>
                <text
                    x="476"
                    y="192"
                >lib/encode.js</text>
                <text
                    x="476"
                    y="224"
                >scripts/install.sh</text>
                <text
                    class="bad"
                    x="680"
                    y="224"
                >curl … | sh</text>
                <text
                    x="476"
                    y="256"
                >assets/icon.b64</text>
                <text
                    x="476"
                    y="288"
                >LICENSE</text>
            </g>
            <rect
                class="scan"
                x="440"
                y="70"
                width="640"
                height="40"
            />
            <g class="hit">
                <rect
                    class="hit-box"
                    x="660"
                    y="206"
                    width="400"
                    height="26"
                    rx="5"
                />
                <text
                    class="m b hit-t"
                    x="830"
                    y="252"
                    text-anchor="middle"
                >evidence · download and execute in an install hook</text>
            </g>
            <text
                class="m mu sm"
                x="760"
                y="340"
                text-anchor="middle"
            >project install directories by default · home caches with --include-home</text>
        </svg>
    </figure>
</template>

<style scoped lang="scss">
@use "@styles/marketing" as mk;

// Drawn on a cream band: ink text on white, the scan path in mint-strong, the finding in coral with its label.

.mbh {
    margin: 56px 0 0;

    svg { width: 100%; height: auto; display: block; overflow: visible; }

    text { font-family: mk.$sans; fill: var(--vx-ink); font-size: 12px; }
    .m { font-family: mk.$mono; }
    .b { font-weight: 600; font-size: 13px; }
    .cap { font-size: 12px; letter-spacing: 0.12em; }
    .sm { font-size: 11px; }
    .mu { fill: var(--vx-fg-muted); }
    .tag { fill: var(--vx-white); stroke: mk.$hair; }
    .disk { fill: var(--vx-white); stroke: mk.$hair; }
    .file text { font-family: mk.$mono; font-size: 12.5px; fill: var(--vx-ink); }
    .file .bad { fill: color-mix(in srgb, var(--vx-coral) 62%, var(--vx-ink)); font-weight: 600; }
    .wire { fill: none; stroke: mk.ink(24%); stroke-width: 1.4; }
    .flow { fill: none; stroke: var(--vx-mint-strong); stroke-width: 2.2; stroke-linecap: round; stroke-dasharray: 14 586; stroke-dashoffset: 600; opacity: 0; }
    .stop { stop-color: var(--vx-mint); }
    .scan { fill: url(#mbh-sweep); opacity: 0; }
    .hit { opacity: 0; }
    .hit-box { fill: none; stroke: var(--vx-coral); stroke-width: 2; }
    .hit-t { fill: color-mix(in srgb, var(--vx-coral) 62%, var(--vx-ink)); font-size: 12px; }
}

.mbh.is-live {
    .flow { opacity: 1; animation: mbh-flow 3s linear infinite; }
    .scan { opacity: 1; animation: mbh-scan 4s ease-in-out infinite; }
    .hit { animation: mbh-hit 4s ease-in-out infinite; }
}

// Reduced motion: no sweep, the finding is simply shown.
.mbh.is-still .hit { opacity: 1; }

@keyframes mbh-flow {
    from { stroke-dashoffset: 600; }
    to { stroke-dashoffset: 0; }
}

@keyframes mbh-scan {
    0% { transform: translateY(0); }
    50% { transform: translateY(250px); }
    100% { transform: translateY(0); }
}

@keyframes mbh-hit {
    0%, 40% { opacity: 0; }
    48%, 90% { opacity: 1; }
    100% { opacity: 0; }
}
</style>
