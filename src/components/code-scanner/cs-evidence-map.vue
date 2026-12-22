<script setup lang="ts">
// Developer decisions become VEX statements and join the CycloneDX SBOM.
interface Decision {
    did: string
    wrote: string
    tone: 'ok' | 'wait' | 'info'
}

const decisions: Decision[] = [
    { did: 'Upgraded the package, CVE gone', wrote: 'VEX: resolved', tone: 'ok' },
    { did: 'Opened the finding to investigate', wrote: 'VEX: in triage', tone: 'wait' },
    { did: 'Marked it a false positive', wrote: 'VEX: decision + justification', tone: 'info' },
]

const y = (i: number): number => 50 + i * 76
</script>

<template>
    <svg
        class="cs-ev"
        viewBox="0 0 1200 300"
        role="img"
        aria-label="Three developer decisions become VEX statements: fixing a CVE is recorded as resolved, investigating a finding as in triage, and marking a false positive keeps the decision with its justification. All three join the CycloneDX SBOM with purls and tool attribution."
    >
        <text
            class="m head"
            x="20"
            y="28"
            font-size="11"
        >WHAT THE DEVELOPER DID</text>
        <text
            class="m head"
            x="470"
            y="28"
            font-size="11"
        >WHAT THE SCANNER WROTE</text>
        <text
            class="m head"
            x="900"
            y="28"
            font-size="11"
        >WHERE IT LANDS</text>
        <g
            v-for="(d, i) in decisions"
            :key="d.wrote"
        >
            <rect
                class="box"
                x="20"
                :y="y(i)"
                width="300"
                height="56"
                rx="8"
            />
            <text
                x="36"
                :y="y(i) + 34"
                font-size="13.5"
                font-weight="600"
            >{{ d.did }}</text>
            <path
                class="wire"
                :d="`M 320 ${y(i) + 28} L 470 ${y(i) + 28}`"
            />
            <path
                class="flow"
                :d="`M 320 ${y(i) + 28} L 470 ${y(i) + 28}`"
                pathLength="600"
                :style="{ animationDelay: `${i * 0.7}s` }"
            />
            <rect
                class="vex"
                :class="d.tone"
                x="470"
                :y="y(i)"
                width="300"
                height="56"
                rx="8"
            />
            <text
                class="m vex-t"
                :class="d.tone"
                x="486"
                :y="y(i) + 34"
                font-size="13"
            >{{ d.wrote }}</text>
            <path
                class="wire"
                :d="`M 770 ${y(i) + 28} C 840 ${y(i) + 28}, 840 154, 900 154`"
            />
        </g>
        <rect
            class="sbom"
            x="900"
            y="96"
            width="280"
            height="116"
            rx="12"
        />
        <text
            x="920"
            y="128"
            font-size="14"
            font-weight="700"
        >CycloneDX SBOM</text>
        <text
            class="m mu"
            x="920"
            y="152"
            font-size="11"
        >versions 1.2 through 1.7</text>
        <text
            class="m mu"
            x="920"
            y="172"
            font-size="11"
        >purl for every component</text>
        <text
            class="m mu"
            x="920"
            y="192"
            font-size="11"
        >SPDX 2.3 import and merge</text>
    </svg>
</template>

<style scoped lang="scss">
@use "cs-svg" as cs;

// Drawn for an ink band. VEX states are a word plus a colour: mint-light for
// resolved, sand-amber for in triage, sand for information.
.cs-ev {
    @include cs.svg-dark;

    margin-top: 44px;

    .head { fill: var(--vx-sand); }
    .flow { @include cs.flow; }
    .vex.ok { fill: color-mix(in srgb, var(--vx-mint-light) 10%, transparent); stroke: var(--vx-mint-light); }
    .vex-t.ok { fill: var(--vx-mint-light); }
    .vex.wait { fill: var(--vx-sand-amber-15); stroke: var(--vx-sand-amber); }
    .vex-t.wait { fill: var(--vx-sand-amber); }
    .vex.info { fill: color-mix(in srgb, var(--vx-sand) 10%, transparent); stroke: var(--vx-sand); }
    .vex-t.info { fill: var(--vx-sand); }
    .sbom { fill: var(--vx-mint-08); stroke: var(--vx-mint); }
}
</style>
