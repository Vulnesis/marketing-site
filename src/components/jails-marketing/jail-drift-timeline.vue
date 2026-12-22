<script setup lang="ts">
// The hero argument of /features/jails as a picture: January to October, every
// build's scan gate passes, while the repository underneath accumulates criticals
// past their window, a runtime that went end of life in April, and a migration
// agreed in January that never moved. The jail reads that state and exits 1.
// Drawn for the hero's right-hand panel on ink, so it is taller than it is wide.
const builds: number[] = Array.from({ length: 10 }, (_, i) => 8 + i * 60)
const months = [['Jan', 0], ['Mar', 120], ['May', 240], ['Jul', 360], ['Sep', 480], ['Oct', 600]] as const
</script>

<template>
    <svg
        class="jdt"
        viewBox="0 0 600 440"
        role="img"
        aria-label="January to October. Every build passes its scan gate. Underneath, criticals past their remediation window climb from March to forty, a runtime goes end of life in April, and the migration agreed in January never moves. The jail reads that accumulated state and exits 1, jailed."
    >
        <text
            class="jdt__cap"
            x="0"
            y="22"
        >EACH BUILD'S SCAN GATE</text>
        <line
            class="jdt__ax"
            x1="0"
            y1="54"
            x2="600"
            y2="54"
        />
        <g
            v-for="(x, i) in builds"
            :key="x"
            class="jdt__pass"
            :style="{ animationDelay: `${0.1 + i * 0.3}s` }"
        >
            <rect
                :x="x"
                y="40"
                width="28"
                height="28"
                rx="6"
            />
            <text
                :x="x + 14"
                y="59"
                text-anchor="middle"
            >✓</text>
        </g>
        <text
            class="jdt__cap"
            x="0"
            y="110"
        >THE REPOSITORY'S ACCUMULATED STATE</text>
        <line
            class="jdt__ax"
            x1="0"
            y1="300"
            x2="600"
            y2="300"
        />
        <path
            class="jdt__area"
            d="M 0 300 L 120 300 L 180 274 L 240 245 L 300 223 L 360 199 L 420 180 L 480 163 L 540 146 L 600 134 L 600 300 Z"
        />
        <text
            class="jdt__m jdt__m--vuln"
            x="600"
            y="126"
            text-anchor="end"
        >40 criticals past their window</text>
        <g
            class="jdt__ev"
            style="animation-delay: 1.1s"
        >
            <line
                x1="180"
                y1="140"
                x2="180"
                y2="300"
                class="jdt__eol"
            />
            <text
                class="jdt__m jdt__m--eol"
                x="186"
                y="152"
            >April: runtime end of life</text>
        </g>
        <g
            class="jdt__ev"
            style="animation-delay: 0.3s"
        >
            <line
                x1="0"
                y1="259"
                x2="600"
                y2="259"
                class="jdt__goal"
            />
            <text
                class="jdt__m jdt__m--goal"
                x="8"
                y="252"
            >January: migration agreed, count unchanged</text>
        </g>
        <text
            v-for="m in months"
            :key="m[0]"
            class="jdt__cap"
            :x="m[1]"
            y="322"
            :text-anchor="m[0] === 'Oct' ? 'end' : 'start'"
        >{{ m[0] }}</text>
        <g class="jdt__verdict">
            <rect
                x="0"
                y="350"
                width="600"
                height="86"
                rx="12"
            />
            <text
                class="jdt__m jdt__m--dim"
                x="24"
                y="399"
            >$ vulnesis jail</text>
            <text
                class="jdt__code"
                x="430"
                y="412"
                text-anchor="middle"
            >1</text>
            <text
                class="jdt__word"
                x="470"
                y="400"
            >Jailed</text>
        </g>
    </svg>
</template>

<style scoped lang="scss">
@use "@styles/marketing" as mk;

// Severity tokens, each named in the drawing: coral is the critical backlog, amber
// the end-of-life runtime, bone the stalled migration and mint-light a passing gate.
.jdt { display: block; width: 100%; height: auto; overflow: visible; }
.jdt text { font-family: mk.$sans; fill: var(--vx-white); }
.jdt__cap { font-family: mk.$mono !important; font-size: 13px; letter-spacing: 0.08em; fill: mk.$on-dark-faint !important; }
.jdt__ax { stroke: var(--vx-hairline-on-dark); }
.jdt__m { font-family: mk.$mono !important; font-size: 14px; }
.jdt__m--vuln { fill: var(--vx-coral) !important; }
.jdt__m--eol { fill: var(--vx-sand-amber) !important; font-size: 13px; }
.jdt__m--goal { fill: var(--vx-sand) !important; font-size: 13px; }
.jdt__m--dim { fill: mk.$on-dark-body !important; font-size: 16px; }
.jdt__eol { stroke: var(--vx-sand-amber); stroke-dasharray: 4 4; }
.jdt__goal { stroke: var(--vx-sand); stroke-dasharray: 2 5; }

.jdt__pass {
    opacity: 0;
    animation: jdt-pop 0.3s ease forwards;

    rect { fill: color-mix(in srgb, var(--vx-mint-light) 15%, transparent); stroke: var(--vx-mint-light); }
    text { fill: var(--vx-mint-light) !important; font-family: mk.$mono; font-size: 13px; }
}

.jdt__area {
    fill: color-mix(in srgb, var(--vx-coral) 22%, transparent);
    stroke: var(--vx-coral);
    stroke-width: 2;
    clip-path: inset(0 100% 0 0);
    animation: jdt-wipe 3.2s 0.4s ease forwards;
}

.jdt__ev { opacity: 0; animation: jdt-pop 0.4s ease forwards; }

.jdt__verdict {
    opacity: 0;
    animation: jdt-pop 0.5s 3.8s ease forwards;

    rect { fill: var(--vx-coral-15); stroke: var(--vx-coral); stroke-width: 2; }
}

.jdt__code { font-family: mk.$mono !important; font-size: 54px; font-weight: 500; fill: var(--vx-coral) !important; }
.jdt__word { font-size: 20px; font-weight: 600; }

@keyframes jdt-pop { to { opacity: 1; } }
@keyframes jdt-wipe { to { clip-path: inset(0 0 0 0); } }

@media (prefers-reduced-motion: reduce) {
    .jdt__pass, .jdt__ev, .jdt__verdict { animation: none; opacity: 1; }
    .jdt__area { animation: none; clip-path: none; }
}
</style>
