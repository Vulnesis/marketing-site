<script setup lang="ts">
// Why line-number suppressions fail on the second run. An import is added above
// the flagged line: the suppression anchored to line 142 now waives nothing, while
// the one anchored to the snippet moves with the code. Loops; static under
// reduced motion.
interface Pane {
    key: string
    x: number
    title: string
    tag: string
    tagMoves: boolean
    good: boolean
    verdict: string
    detail: string
}

const panes: Pane[] = [
    { key: 'line', x: 20, title: 'Anchored to a line number', tag: 'ignore L142', tagMoves: false, good: false, verdict: 'Line 142 is now a different line', detail: 'the finding comes back on 143, the old waiver hides nothing' },
    { key: 'snip', x: 640, title: 'Anchored to the snippet', tag: 'ignore snippet', tagMoves: true, good: true, verdict: 'The suppression moved with the code', detail: 'snippet gone? it deactivates, and drift is reported' },
]

const codeBars: { dy: number, w: number }[] = [
    { dy: 0, w: 380 },
    { dy: 30, w: 300 },
    { dy: 94, w: 340 },
    { dy: 124, w: 260 },
]
</script>

<template>
    <svg
        class="cs-drift"
        viewBox="0 0 1200 380"
        role="img"
        aria-label="Someone adds an import above the flagged line. A suppression anchored to line 142 now points at the wrong line and the finding reappears. A suppression anchored to the snippet moves to line 143 with the code and still holds."
    >
        <g
            v-for="p in panes"
            :key="p.key"
        >
            <text
                :x="p.x"
                y="24"
                font-size="15"
                font-weight="700"
            >{{ p.title }}</text>
            <rect
                :x="p.x"
                y="40"
                width="540"
                height="300"
                rx="10"
                class="pane"
            />
            <g class="ins">
                <rect
                    :x="p.x + 40"
                    y="80"
                    width="300"
                    height="20"
                    rx="4"
                    class="add"
                />
                <text
                    class="m add-t"
                    :x="p.x + 50"
                    y="95"
                    font-size="11"
                >+ import "context"</text>
            </g>
            <g class="mov">
                <rect
                    v-for="b in codeBars"
                    :key="b.dy"
                    class="codel"
                    :x="p.x + 40"
                    :y="80 + b.dy"
                    :width="b.w"
                    height="14"
                    rx="3"
                />
                <rect
                    class="snip"
                    :x="p.x + 40"
                    y="140"
                    width="380"
                    height="20"
                    rx="3"
                />
                <text
                    class="m snip-t"
                    :x="p.x + 50"
                    y="155"
                    font-size="11"
                >q := "SELECT ... " + id</text>
            </g>
            <g :class="{ mov: p.tagMoves }">
                <rect
                    :x="p.x + 436"
                    y="142"
                    width="96"
                    height="18"
                    rx="9"
                    class="tag"
                />
                <text
                    class="m tag-t"
                    :x="p.x + 484"
                    y="155"
                    font-size="10"
                    text-anchor="middle"
                >{{ p.tag }}</text>
            </g>
            <g
                class="verdict"
                :class="p.good ? 'good' : 'bad'"
            >
                <rect
                    :x="p.x + 40"
                    y="250"
                    width="480"
                    height="70"
                    rx="8"
                />
                <text
                    :x="p.x + 56"
                    y="278"
                    font-size="13.5"
                    font-weight="700"
                >{{ p.verdict }}</text>
                <text
                    class="m"
                    :x="p.x + 56"
                    y="302"
                    font-size="11"
                >{{ p.detail }}</text>
            </g>
        </g>
    </svg>
</template>

<style scoped lang="scss">
@use "@styles/marketing" as mk;
@use "cs-svg" as cs;

// Severity words on cream: the coral and amber tokens darkened toward ink so they read.
$coral-text: color-mix(in srgb, var(--vx-coral) 70%, var(--vx-ink));
$amber-text: color-mix(in srgb, var(--vx-sand-amber) 45%, var(--vx-ink));

.cs-drift {
    @include cs.svg-light;

    margin-top: 44px;

    .pane { fill: var(--vx-white); stroke: cs.$stroke-light; }
    .codel { fill: var(--vx-ink-08); }
    .snip { fill: var(--vx-sand-amber-15); stroke: var(--vx-sand-amber); }
    .snip-t { fill: $amber-text; }
    .add { fill: var(--vx-mint-12); stroke: var(--vx-mint-strong); }
    .add-t { fill: mk.$mint-on-light; }
    .tag { fill: var(--vx-ink); }
    .tag-t { fill: var(--vx-cream); }
    .verdict.bad rect { fill: var(--vx-coral-15); stroke: var(--vx-coral); }
    .verdict.bad text { fill: $coral-text; }
    .verdict.good rect { fill: var(--vx-mint-12); stroke: var(--vx-mint-strong); }
    .verdict.good text { fill: mk.$mint-on-light; }

    .mov { animation: cs-push 8s ease-in-out infinite; }
    .ins { opacity: 0; animation: cs-ins 8s ease-in-out infinite; }
    .verdict { opacity: 0; animation: cs-fadein 8s ease-in-out infinite; }

    @media (prefers-reduced-motion: reduce) {
        .mov, .ins, .verdict { animation: none; }
        .mov { transform: translateY(30px); }
        .ins, .verdict { opacity: 1; }
    }
}

@keyframes cs-push {
    0%, 25% { transform: translateY(0); }
    38%, 88% { transform: translateY(30px); }
    100% { transform: translateY(0); }
}

@keyframes cs-ins {
    0%, 25% { opacity: 0; }
    38%, 88% { opacity: 1; }
    100% { opacity: 0; }
}

@keyframes cs-fadein {
    0%, 40% { opacity: 0; }
    48%, 88% { opacity: 1; }
    100% { opacity: 0; }
}
</style>
