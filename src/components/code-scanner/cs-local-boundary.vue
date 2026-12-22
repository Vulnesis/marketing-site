<script setup lang="ts">

// What leaves the machine: only package names and versions cross to the VDB.
</script>

<template>
    <svg
        class="cs-bound"
        viewBox="0 0 650 320"
        role="img"
        aria-label="A dashed boundary around your machine holds the source, the manifests and the rule engine. Only package names and versions cross the boundary to the Vulnesis VDB, which answers with vulnerability, exploit and malware data."
    >
        <rect
            class="edge"
            x="10"
            y="20"
            width="370"
            height="280"
            rx="14"
        />
        <text
            class="m edge-t"
            x="30"
            y="46"
            font-size="11"
        >YOUR MACHINE OR RUNNER</text>
        <rect
            class="box"
            x="30"
            y="66"
            width="150"
            height="50"
            rx="8"
        />
        <text
            x="46"
            y="96"
            font-size="13"
            font-weight="600"
        >Source files</text>
        <rect
            class="box"
            x="30"
            y="132"
            width="150"
            height="50"
            rx="8"
        />
        <text
            x="46"
            y="162"
            font-size="13"
            font-weight="600"
        >Manifests</text>
        <rect
            class="box"
            x="210"
            y="66"
            width="150"
            height="70"
            rx="8"
        />
        <text
            x="226"
            y="96"
            font-size="13"
            font-weight="600"
        >OPA rules</text>
        <text
            class="m mu"
            x="226"
            y="116"
            font-size="10.5"
        >SAST, secrets</text>
        <path
            class="wire"
            d="M 180 91 L 210 99"
        />
        <rect
            class="box"
            x="30"
            y="214"
            width="330"
            height="60"
            rx="8"
        />
        <text
            x="46"
            y="242"
            font-size="13"
            font-weight="600"
        >Local memory</text>
        <text
            class="m mu"
            x="46"
            y="261"
            font-size="10.5"
        >triage history, flags regressions</text>
        <path
            class="out"
            d="M 180 157 L 470 157"
        />
        <path
            class="flow"
            d="M 180 157 L 470 157"
            pathLength="600"
        />
        <text
            class="m out-t"
            x="285"
            y="150"
            font-size="10.5"
            text-anchor="middle"
        >names + versions</text>
        <rect
            class="vdb"
            x="470"
            y="117"
            width="170"
            height="80"
            rx="10"
        />
        <text
            class="vdb-t"
            x="555"
            y="152"
            font-size="13.5"
            font-weight="700"
            text-anchor="middle"
        >Vulnesis VDB</text>
        <text
            class="m vdb-s"
            x="555"
            y="172"
            font-size="10.5"
            text-anchor="middle"
        >CVEs, exploits, malware</text>
    </svg>
</template>

<style scoped lang="scss">
@use "@styles/marketing" as mk;
@use "cs-svg" as cs;


.cs-bound {
    @include cs.svg-light;

    .edge { fill: var(--vx-white); stroke: var(--vx-mint-strong); stroke-width: 2; stroke-dasharray: 8 6; }
    .edge-t, .out-t { fill: mk.$mint-on-light; }
    .out { fill: none; stroke: var(--vx-mint-strong); stroke-width: 2; }
    .flow { @include cs.flow; }
    .vdb { fill: var(--vx-ink); }
    .vdb-t { fill: var(--vx-cream); }
    .vdb-s { fill: var(--vx-mint); }
}
</style>
