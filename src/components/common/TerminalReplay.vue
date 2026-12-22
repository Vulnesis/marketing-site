<script setup lang="ts">
// A recorded terminal session, replayed when it scrolls into view.
//
// Three things the codebase already had, composed rather than reinvented:
// the sf-terminal chrome and token palette from src/styles/_scanner-feature.scss,
// the setTimeout typewriter from VdbFeaturesSection.vue, and the
// single-element scroll trigger from HomeFirewallDiagram.vue.
//
// The point of recording rather than writing: the hand-written terminals on the
// feature pages carry numbers nobody re-checks. These frames come out of real
// non-interactive runs, so the copy cannot drift from the product without the
// recording changing too.
//
// Two rules the animation follows:
//   - Under prefers-reduced-motion, or with no IntersectionObserver, every line
//     renders immediately. The finished state is the un-animated state, so the
//     layout never reflows and nothing is ever hidden from a reader.
//   - Before it plays, the lines are already in the DOM at full height. The
//     content is the point; the typing is decoration.
import { computed, onBeforeUnmount, ref, watch } from 'vue'

import { useInView } from '@/composables/useRevealOnScroll'
import type { ReplayLine } from '@shared/coding-agents'

const props = withDefaults(defineProps<{
    lines: ReplayLine[]
    /** Caption shown in the title bar. */
    title?: string
    /** Milliseconds per character. Real typing is uneven, so this jitters. */
    charMs?: number
    /** Cap on any recorded gap, so a replay stays watchable. */
    maxDelayMs?: number
}>(), {
    title: '',
    charMs: 12,
    maxDelayMs: 900,
})

const root = ref<HTMLElement | null>(null)
const { live, reduced } = useInView(root, 0.2)

/** Index of the line currently being typed; every earlier line is complete. */
const cursorLine = ref(0)
/** How much of the current line has been typed. */
const typed = ref(0)
const blink = ref(true)

let charTimer: ReturnType<typeof setTimeout> | null = null
let blinkTimer: ReturnType<typeof setInterval> | null = null

const finished = computed(() => cursorLine.value >= props.lines.length)

/** Under reduced motion the whole transcript is present from the first paint. */
const showAll = computed(() => reduced.value || finished.value)

function clearTimers() {
    if (charTimer) { clearTimeout(charTimer); charTimer = null }
    if (blinkTimer) { clearInterval(blinkTimer); blinkTimer = null }
}

function step() {
    const line = props.lines[cursorLine.value]
    if (!line) return

    if (typed.value < line.text.length) {
        typed.value += 1
        // Jitter is what makes it read as typing rather than as a progress bar.
        charTimer = setTimeout(step, props.charMs + Math.random() * props.charMs)

        return
    }

    cursorLine.value += 1
    typed.value = 0

    const next = props.lines[cursorLine.value]
    if (!next) return

    charTimer = setTimeout(step, Math.min(next.delay ?? 120, props.maxDelayMs))
}

watch(live, on => {
    if (!on || reduced.value) return
    blinkTimer = setInterval(() => { blink.value = !blink.value }, 530)
    charTimer = setTimeout(step, 250)
}, { immediate: true })

onBeforeUnmount(clearTimers)

function tokenClass(line: ReplayLine): string {
    return line.kind && line.kind !== 'text' ? `t-${line.kind}` : ''
}
</script>

<template>
    <div ref="root" class="sf-terminal terminal-replay">
        <div class="sf-terminal__bar">
            <span class="dot red" /><span class="dot yellow" /><span class="dot green" />
            <span v-if="title" class="terminal-replay__title">{{ title }}</span>
        </div>

        <!--
          Rendered as one <pre> so a crawler and a reader with no JavaScript
          get the whole transcript as text. The animation only controls how
          much of it is visible.
        -->
        <pre class="sf-terminal__body"><code><template
            v-for="(line, i) in lines"
            :key="i"
        ><span
            v-if="showAll || i < cursorLine"
            :class="tokenClass(line)"
        >{{ line.text }}</span><span
            v-else-if="i === cursorLine"
            :class="tokenClass(line)"
        >{{ line.text.slice(0, typed) }}<span
            v-if="!showAll"
            class="terminal-replay__cursor"
            :class="{ 'is-off': !blink }"
        >▌</span></span><span v-else class="terminal-replay__pending">{{ line.text }}</span>
</template></code></pre>
    </div>
</template>

<style scoped lang="scss">
// Self-contained, deliberately.
//
// This started out relying on the .sf-terminal rules from the
// scanner-feature mixin, which an ancestor page includes. That does not reach
// here: a parent's scoped styles apply to a child component's root element but
// not to anything inside it, so the dark background landed on the root while
// the text colour never arrived, and every replay rendered dark ink on a
// near-black panel. A component that carries its own surface has to carry its
// own foreground.
//
// Values mirror _scanner-feature.scss so the two terminals stay visually
// identical.
$replay-ink: var(--vx-ink);
$replay-mint: var(--vx-mint);
$replay-mono: var(--font-mono);

.terminal-replay {
    background: $replay-ink;
    border: 1px solid rgba(255, 255, 255, 0.1);
    border-radius: 10px;
    overflow: hidden;
    text-align: left;
    max-width: 780px;
    margin: 0 auto;

    :deep(.sf-terminal__bar),
    .sf-terminal__bar {
        display: flex;
        align-items: center;
        gap: 0.4rem;
        padding: 0.6rem 0.9rem;
        background: rgba(255, 255, 255, 0.04);
        border-bottom: 1px solid rgba(255, 255, 255, 0.08);

        .dot { width: 10px; height: 10px; border-radius: 50%; background: color-mix(in srgb, var(--vx-bone) 25%, transparent); }
    }

    .sf-terminal__body {
        margin: 0;
        padding: 1.1rem 1.2rem;
        font-family: $replay-mono;
        font-size: 0.82rem;
        line-height: 1.75;
        // The one that matters: without an explicit light foreground the panel
        // is a dark background with the page's dark body colour on it.
        color: rgba(255, 255, 255, 0.86);
        overflow-x: auto;
        white-space: pre-wrap;
        word-break: break-word;

        // The global `code` rule in @core/scss/base/_misc.scss sets a colour,
        // and any rule on the element beats the colour this <pre> would
        // otherwise pass down. In the light theme these pages force, that
        // colour is dark ink on a near-black terminal.
        code {
            font-family: $replay-mono;
            color: inherit;
            background: transparent;
            padding: 0;
            border-radius: 0;
            font-size: inherit;
        }

        .t-prompt { color: rgba(255, 255, 255, 0.45); }
        .t-cmd { color: var(--vx-cream); }
        .t-flag { color: $replay-mint; }
        .t-dim { color: rgba(255, 255, 255, 0.4); }
        .t-ok { color: var(--vx-mint-light); }
        .t-warn { color: var(--vx-mint); }
        .t-crit { color: var(--vx-coral); }
        .t-high { color: var(--vx-sand-amber); }
        .t-file { color: var(--vx-sand); }
        .t-num { color: $replay-mint; }
    }
}

.terminal-replay__title {
    color: rgba(255, 255, 255, 0.62);
    margin-left: 0.75rem;
    font-size: 0.72rem;
}

.terminal-replay__cursor {
    opacity: 1;
    transition: opacity 0.1s linear;

    &.is-off {
        opacity: 0;
    }
}

// Lines not yet typed hold their space so the block never reflows, but stay
// invisible. Height is reserved by the same text that will appear.
.terminal-replay__pending {
    visibility: hidden;
}

@media (prefers-reduced-motion: reduce) {
    .terminal-replay__cursor {
        display: none;
    }

    .terminal-replay__pending {
        visibility: visible;
    }
}
</style>
