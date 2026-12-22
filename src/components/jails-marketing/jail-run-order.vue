<script setup lang="ts">
// The order of one jail run: evaluate every rule, write the evidence (VEX for the
// vulnerability half, SARIF for end-of-life, goals and hygiene, history per rule
// and branch), and only then decide the exit code. A red gate is when the
// evidence is needed most, so it is written first.
</script>

<template>
    <svg
        class="jro"
        viewBox="0 0 620 430"
        role="img"
        aria-label="Order of a run: evaluate every rule with no short-circuit, write jail.vex.json for the vulnerability breaches and jail.sarif for end-of-life, goal and hygiene breaches, record history per rule and branch, and only then decide the exit code."
    >
        <rect
            class="jro__st"
            x="10"
            y="20"
            width="250"
            height="70"
            rx="10"
        />
        <text
            class="jro__t"
            x="26"
            y="50"
        >1 · Evaluate every rule</text>
        <text
            class="jro__m jro__m--mu"
            x="26"
            y="72"
        >no short-circuit</text>
        <path
            class="jro__wire"
            d="M 260 55 C 320 55, 320 140, 360 140 M 260 55 C 320 55, 320 240, 360 240 M 260 55 C 320 55, 320 330, 360 330"
        />
        <path
            class="jro__flow"
            d="M 260 55 C 320 55, 320 140, 360 140"
            pathLength="600"
        />
        <path
            class="jro__flow"
            d="M 260 55 C 320 55, 320 240, 360 240"
            pathLength="600"
            style="animation-delay: 0.8s"
        />
        <path
            class="jro__flow"
            d="M 260 55 C 320 55, 320 330, 360 330"
            pathLength="600"
            style="animation-delay: 1.6s"
        />
        <rect
            class="jro__st jro__st--file"
            x="360"
            y="105"
            width="250"
            height="70"
            rx="10"
        />
        <text
            class="jro__m jro__m--file"
            x="376"
            y="135"
        >.vulnesis/jail.vex.json</text>
        <text
            class="jro__s"
            x="376"
            y="157"
        >OpenVEX or CycloneDX, VULN breaches</text>
        <rect
            class="jro__st jro__st--file"
            x="360"
            y="205"
            width="250"
            height="70"
            rx="10"
        />
        <text
            class="jro__m jro__m--file"
            x="376"
            y="235"
        >.vulnesis/jail.sarif</text>
        <text
            class="jro__s"
            x="376"
            y="257"
        >end-of-life, goal and hygiene breaches</text>
        <rect
            class="jro__st"
            x="360"
            y="300"
            width="250"
            height="60"
            rx="10"
        />
        <text
            class="jro__t jro__t--sm"
            x="376"
            y="327"
        >History</text>
        <text
            class="jro__s"
            x="376"
            y="346"
        >per rule, per branch</text>
        <path
            class="jro__wire"
            d="M 135 90 L 135 372"
        />
        <rect
            class="jro__exit"
            x="10"
            y="372"
            width="250"
            height="46"
            rx="10"
        />
        <text
            class="jro__t"
            x="26"
            y="401"
        >2 · Then the exit code</text>
    </svg>
</template>

<style scoped lang="scss">
@use "@styles/marketing" as mk;

// Drawn for an ink band.
.jro { display: block; width: 100%; height: auto; }
.jro__st { fill: mk.bone(4%); stroke: var(--vx-hairline-on-dark); }
.jro__st--file { fill: var(--vx-mint-08); stroke: var(--vx-mint); }
.jro__exit { fill: var(--vx-coral-15); stroke: var(--vx-coral); }
.jro__t { font-family: mk.$sans; font-size: 14px; font-weight: 600; fill: var(--vx-cream); }
.jro__t--sm { font-size: 13px; }
.jro__s { font-family: mk.$sans; font-size: 12px; fill: mk.$on-dark-body; }
.jro__m { font-family: mk.$mono; font-size: 11px; fill: var(--vx-bone); }
.jro__m--mu { fill: mk.$on-dark-faint; }
.jro__m--file { font-size: 13px; font-weight: 500; fill: var(--vx-mint); }
.jro__wire { fill: none; stroke: mk.bone(25%); stroke-width: 1.4; }

.jro__flow {
    fill: none;
    stroke: var(--vx-mint);
    stroke-width: 2.4;
    stroke-linecap: round;
    stroke-dasharray: 16 584;
    animation: jro-flow 3.2s linear infinite;
}

@keyframes jro-flow {
    from { stroke-dashoffset: 600; }
    to { stroke-dashoffset: 0; }
}

@media (prefers-reduced-motion: reduce) {
    .jro__flow { animation: none; opacity: 0.4; }
}
</style>
