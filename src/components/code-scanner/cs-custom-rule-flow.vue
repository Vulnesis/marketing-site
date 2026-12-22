<script setup lang="ts">

// Custom rule repositories flow into the same OPA query as the built-in rules.
</script>

<template>
    <svg
        class="cs-rules"
        viewBox="0 0 1200 300"
        role="img"
        aria-label="vulnesis scan --rule myorg/sast-rules --rule myorg/secrets-rules clones each repository from the rule registry, caches it locally, and evaluates it together with the built-in rules in one OPA query."
    >
        <text
            x="20"
            y="28"
            font-size="11"
            class="m head"
        >--rule org/repo, from --rule-registry</text>
        <rect
            class="box"
            x="20"
            y="40"
            width="240"
            height="50"
            rx="8"
        />
        <text
            class="m"
            x="36"
            y="70"
            font-size="12.5"
        >myorg/sast-rules</text>
        <rect
            class="box"
            x="20"
            y="110"
            width="240"
            height="50"
            rx="8"
        />
        <text
            class="m"
            x="36"
            y="140"
            font-size="12.5"
        >myorg/secrets-rules</text>
        <rect
            class="box dashed"
            x="20"
            y="200"
            width="240"
            height="50"
            rx="8"
        />
        <text
            class="m"
            x="36"
            y="230"
            font-size="12.5"
        >built-in rules</text>
        <path
            class="wire"
            d="M 260 65 C 340 65, 340 135, 420 135"
        />
        <path
            class="wire"
            d="M 260 135 L 420 135"
        />
        <path
            class="flow"
            d="M 260 65 C 340 65, 340 135, 420 135"
            pathLength="600"
        />
        <rect
            class="box"
            x="420"
            y="100"
            width="200"
            height="70"
            rx="10"
        />
        <text
            x="520"
            y="130"
            font-size="14"
            font-weight="600"
            text-anchor="middle"
        >clone and cache</text>
        <text
            class="m mu"
            x="520"
            y="150"
            font-size="11"
            text-anchor="middle"
        >refreshed on each scan</text>
        <path
            class="wire"
            d="M 620 135 C 680 135, 680 175, 740 175"
        />
        <path
            class="wire"
            d="M 260 225 C 500 225, 600 175, 740 175"
        />
        <path
            class="flow"
            d="M 620 135 C 680 135, 680 175, 740 175"
            pathLength="600"
            style="animation-delay: 1s"
        />
        <rect
            class="query"
            x="740"
            y="130"
            width="220"
            height="90"
            rx="12"
        />
        <text
            x="850"
            y="166"
            font-size="15"
            font-weight="700"
            text-anchor="middle"
        >one OPA query</text>
        <text
            class="m mu"
            x="850"
            y="190"
            font-size="11"
            text-anchor="middle"
        >your Rego beside the built-ins</text>
        <path
            class="wire"
            d="M 960 175 L 1040 175"
        />
        <path
            class="flow"
            d="M 960 175 L 1040 175"
            pathLength="600"
            style="animation-delay: 1.8s"
        />
        <rect
            class="box"
            x="1040"
            y="150"
            width="140"
            height="50"
            rx="8"
        />
        <text
            x="1110"
            y="180"
            font-size="13"
            font-weight="600"
            text-anchor="middle"
        >findings</text>
        <text
            class="m mu"
            x="20"
            y="285"
            font-size="11"
        >--disable-default-rules drops the dashed box · --rule-id runs one rule on its own</text>
    </svg>
</template>

<style scoped lang="scss">
@use "cs-svg" as cs;

// Drawn for an ink band.
.cs-rules {
    @include cs.svg-dark;

    margin-top: 56px;

    .head { fill: var(--vx-sand); letter-spacing: 0.08em; }
    .dashed { stroke-dasharray: 4 4; }
    .query { fill: var(--vx-mint-08); stroke: var(--vx-mint); stroke-width: 2; }
    .flow { @include cs.flow; }
}
</style>
