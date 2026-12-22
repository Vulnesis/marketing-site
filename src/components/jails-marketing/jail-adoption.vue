<script setup lang="ts">
// Turning jails on, and off: four steps along one line, with the loop back from
// "disarm" to "see the verdict first" that setting enforcement to warn gives you
// without touching a pipeline.
export interface AdoptionStep {
    n: string
    title: string
    body: string
}

defineProps<{ steps: readonly AdoptionStep[] }>()
</script>

<template>
    <div class="jad">
        <svg
            class="jad__line"
            viewBox="0 0 1200 120"
            aria-hidden="true"
        >
            <line
                x1="60"
                y1="40"
                x2="1140"
                y2="40"
            />
            <circle
                v-for="(x, i) in [90, 440, 790, 1110]"
                :key="x"
                :cx="x"
                cy="40"
                r="26"
                :class="{ 'jad__dot--on': i === 2 }"
            />
            <text
                v-for="(x, i) in [90, 440, 790, 1110]"
                :key="`t${x}`"
                :x="x"
                y="46"
                text-anchor="middle"
                :class="{ 'jad__n--on': i === 2 }"
            >{{ String(i + 1).padStart(2, '0') }}</text>
            <path
                class="jad__back"
                d="M 790 72 C 790 112, 440 112, 440 72"
            />
            <text
                class="jad__backlabel"
                x="615"
                y="116"
                text-anchor="middle"
            >warn takes you back a step without touching a pipeline</text>
        </svg>
        <ol class="jad__steps">
            <li
                v-for="s in steps"
                :key="s.n"
            >
                <span>{{ s.n }}</span>
                <h3>{{ s.title }}</h3>
                <p>{{ s.body }}</p>
            </li>
        </ol>
    </div>
</template>

<style scoped lang="scss">
@use "@styles/marketing" as mk;

// Drawn for a cream band.
.jad { margin-top: 36px; }

.jad__line {
    display: block;
    width: 100%;
    height: auto;

    line { stroke: mk.$hair; stroke-width: 3; }
    circle { fill: var(--vx-white); stroke: var(--vx-mint-strong); stroke-width: 2; }
    .jad__dot--on { fill: var(--vx-ink); stroke: var(--vx-ink); }
    text { font-family: mk.$mono; font-size: 14px; font-weight: 500; fill: var(--vx-ink); }
    .jad__n--on { fill: var(--vx-mint); }
}

// Amber marks the warn path: the word "warn" in the label carries the meaning too.
.jad__back { fill: none; stroke: var(--vx-sand-amber); stroke-width: 1.6; stroke-dasharray: 5 5; }
.jad__backlabel { font-size: 11px !important; font-weight: 400 !important; fill: var(--vx-fg-muted) !important; }

.jad__steps {
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
    gap: 20px;
    margin: 12px 0 0;
    padding: 0;
    list-style: none;

    span { font-family: mk.$mono; font-size: 12px; letter-spacing: 0.12em; color: mk.$mint-on-light; }
    h3 { margin: 6px 0; font-size: 16px; font-weight: 600; color: var(--vx-ink); }
    p { margin: 0; font-size: 14px; line-height: 1.6; color: var(--vx-fg-muted); }
}

@media (max-width: mk.$bp-md) {
    .jad__line { display: none; }
    .jad__steps { grid-template-columns: repeat(2, minmax(0, 1fr)); }
}

@media (max-width: mk.$bp-sm) {
    .jad__steps { grid-template-columns: minmax(0, 1fr); }
}
</style>
