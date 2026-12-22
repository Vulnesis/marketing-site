<script setup lang="ts">
// What crosses the wire. Package names, versions and advisory identifiers
// travel to the server; file contents hit the boundary and stay. The prompts
// that need your files run on your side. Motion stops under reduced motion.
import { MCP_SURFACE } from '@shared/agent-surface'

const label = `Your machine on the left holds source files, the package manager and scanners, and runs the ${MCP_SURFACE.prompts} prompts. The server on the right runs ${MCP_SURFACE.tools} tools. Only a package name, a version or an advisory identifier crosses the boundary. File contents stay on your side.`

const crossing = [
    { text: 'lodash@4.17.20', y: 170, delay: '0s' },
    { text: 'CVE-2021-44228', y: 216, delay: '1.5s' },
    { text: 'pypi: requests', y: 262, delay: '3s' },
]
</script>

<template>
    <svg
        class="lb"
        viewBox="0 0 1150 330"
        role="img"
        :aria-label="label"
    >
        <rect
            class="lb__side lb__side--me"
            x="0"
            y="20"
            width="520"
            height="290"
            rx="14"
        />
        <text
            class="lb__title"
            x="24"
            y="54"
        >Your machine</text>
        <text
            class="lb__mono lb__muted"
            x="24"
            y="76"
        >{{ MCP_SURFACE.prompts }} prompts run here</text>
        <g
            v-for="(item, i) in ['src/  source files', 'package manager', 'SAST, SBOM, VEX']"
            :key="item"
        >
            <rect
                class="lb__file"
                x="24"
                :y="100 + i * 52"
                width="200"
                height="40"
                rx="8"
            />
            <text
                class="lb__mono lb__dark"
                x="38"
                :y="125 + i * 52"
            >{{ item }}</text>
        </g>
        <g class="lb__stuck">
            <rect
                x="250"
                y="100"
                width="150"
                height="40"
                rx="8"
            />
            <text
                class="lb__mono"
                x="264"
                y="125"
            >file contents</text>
        </g>

        <line
            class="lb__wall"
            x1="575"
            y1="20"
            x2="575"
            y2="310"
        />
        <text
            class="lb__mono lb__wall-label"
            x="575"
            y="14"
            text-anchor="middle"
        >the boundary</text>

        <rect
            class="lb__side lb__side--server"
            x="630"
            y="20"
            width="520"
            height="290"
            rx="14"
        />
        <text
            class="lb__title lb__title--light"
            x="654"
            y="54"
        >mcp.vulnes.is</text>
        <text
            class="lb__mono lb__mint"
            x="654"
            y="76"
        >{{ MCP_SURFACE.tools }} tools · stateless · no per-user storage</text>
        <g
            v-for="p in crossing"
            :key="p.text"
            class="lb__pk"
            :style="{ animationDelay: p.delay }"
        >
            <rect
                x="250"
                :y="p.y"
                width="190"
                height="32"
                rx="16"
            />
            <text
                class="lb__mono"
                x="345"
                :y="p.y + 21"
                text-anchor="middle"
            >{{ p.text }}</text>
        </g>
        <text
            class="lb__end"
            x="654"
            y="300"
        >There is no tool that accepts file content.</text>
    </svg>
</template>

<style scoped lang="scss">
@use "@styles/marketing" as mk;

.lb { display: block; width: 100%; height: auto; overflow: visible; margin-top: 8px; }
.lb__side--me { fill: mk.ink(4%); stroke: mk.ink(20%); }
.lb__side--server { fill: var(--vx-ink); stroke: var(--vx-ink); }
.lb__title { font-family: mk.$sans; font-size: 16px; font-weight: 600; fill: var(--vx-ink); }
.lb__title--light { fill: var(--vx-cream); }
.lb__mono { font-family: mk.$mono; font-size: 12px; }
.lb__muted { font-size: 11.5px; fill: var(--vx-fg-muted); }
.lb__mint { font-size: 11.5px; fill: var(--vx-mint); }
.lb__dark { fill: var(--vx-ink); }
.lb__file { fill: var(--vx-white); stroke: mk.ink(20%); }
.lb__wall { stroke: var(--vx-sand-amber); stroke-width: 3; stroke-dasharray: 10 8; }
.lb__wall-label { font-size: 11px; fill: var(--vx-ink); }
.lb__end { font-family: mk.$sans; font-size: 12px; fill: mk.$on-dark-body; }

.lb__stuck {
    animation: lb-bump 4.5s ease-in-out infinite;

    rect { fill: var(--vx-coral-15); stroke: var(--vx-coral); }
    text { fill: var(--vx-ink); }
}

.lb__pk {
    opacity: 0;
    animation: lb-cross 4.5s ease-in-out infinite;

    rect { fill: var(--vx-mint); }
    text { font-weight: 500; fill: var(--vx-ink); }
}

@keyframes lb-cross {
    0% { transform: translateX(0); opacity: 0; }
    10% { opacity: 1; }
    55% { transform: translateX(440px); opacity: 1; }
    65%, 100% { transform: translateX(440px); opacity: 0; }
}

@keyframes lb-bump {
    0%, 100% { transform: translateX(0); }
    40% { transform: translateX(118px); }
    48% { transform: translateX(100px); }
}

@media (prefers-reduced-motion: reduce) {
    .lb__stuck { animation: none; }
    .lb__pk { animation: none; opacity: 1; transform: translateX(440px); }
}

@media (max-width: mk.$bp-md) {
    .lb { min-width: 720px; }
}
</style>
