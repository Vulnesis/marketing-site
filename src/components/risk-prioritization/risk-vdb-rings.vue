<script setup lang="ts">
import { VDB_SOURCES } from '@shared/marketing-counts'
// The Vulnesis VDB at the centre with a sample of the feeds a strategy reads
// around it. Decorative motion only: the ring turns slowly, and stops under
// reduced motion. The labels are the same feeds named in the signal explorer.
interface Feed {
    name: string
    angle: number
    radius: number
}

const CX = 260
const CY = 210

const feed = (name: string, angle: number, radius: number): Feed => ({ name, angle, radius })

const feeds: Feed[] = [
    feed('Metasploit', -90, 150),
    feed('CISA KEV', -40, 150),
    feed('EPSS', 0, 160),
    feed('CrowdSec', 40, 150),
    feed('NVD CVSS', 90, 160),
    feed('Exploit-DB', 140, 150),
    feed('OSV MAL', 180, 165),
    feed('Nuclei', 220, 150),
    feed('Shadowserver', -90, 200),
    feed('Coalition ESS', -20, 205),
    feed('VulnCheck XDB', 30, 205),
    feed('Snort', 150, 205),
    feed('CIRCL MISP', 205, 205),
    feed('Nmap NSE', 90, 200),
]

const pos = (f: Feed): { x: number; y: number } => {
    const rad = (f.angle * Math.PI) / 180

    return { x: CX + Math.cos(rad) * f.radius, y: CY + Math.sin(rad) * f.radius + 4 }
}
</script>

<template>
    <svg
        class="rvr"
        viewBox="0 0 520 430"
        role="img"
        :aria-label="`The Vulnesis VDB at the centre, aggregating ${VDB_SOURCES} authorities, with exploit, KEV, prediction, impact, malware and sighting feeds around it: Metasploit, CISA KEV, EPSS, CrowdSec, NVD CVSS, Exploit-DB, OSV MAL, Nuclei, Shadowserver, Coalition ESS, VulnCheck XDB, Snort, CIRCL MISP and Nmap NSE.`"
    >
        <circle
            v-for="r in [90, 150, 200]"
            :key="r"
            class="rvr__ring"
            :cx="CX"
            :cy="CY"
            :r="r"
        />
        <circle
            class="rvr__core"
            :cx="CX"
            :cy="CY"
            r="64"
        />
        <text
            class="rvr__title"
            :x="CX"
            :y="CY - 4"
            text-anchor="middle"
        >Vulnesis VDB</text>
        <text
            class="rvr__label"
            :x="CX"
            :y="CY + 18"
            text-anchor="middle"
        >{{ VDB_SOURCES }} authorities</text>
        <g class="rvr__spin">
            <text
                v-for="f in feeds"
                :key="f.name"
                class="rvr__label"
                :x="pos(f).x"
                :y="pos(f).y"
                text-anchor="middle"
            >{{ f.name }}</text>
        </g>
    </svg>
</template>

<style scoped lang="scss">
@use "@styles/marketing" as mk;

.rvr { display: block; width: 100%; height: auto; overflow: visible; }
.rvr__ring { fill: none; stroke: mk.mint(25%); }
.rvr__core { fill: mk.mint(14%); stroke: var(--vx-mint); }
.rvr__title { font-family: var(--font-sans); font-size: 16px; font-weight: 600; fill: var(--vx-cream); }
.rvr__label { font-family: var(--font-mono); font-size: 11px; fill: mk.$on-dark-body; }
.rvr__spin { transform-origin: 260px 210px; animation: rvr-spin 90s linear infinite; }

// Each label turns back as the ring turns, so the names stay upright while they orbit.
.rvr__spin .rvr__label { transform-box: fill-box; transform-origin: center; animation: rvr-spin 90s linear infinite reverse; }

@keyframes rvr-spin { to { transform: rotate(360deg); } }

@media (prefers-reduced-motion: reduce) {
    .rvr__spin, .rvr__spin .rvr__label { animation: none; }
}
</style>
