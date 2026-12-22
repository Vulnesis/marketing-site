<script setup lang="ts">
// The audit ledger as a strip of hash-chained entries. Edit an entry, then press Verify:
// the first entry that no longer matches is marked, and verification stops there. Edit
// with "recompute that hash" and the entry itself looks fine while the next one stops
// pointing at it, which is why hiding a change means rewriting every entry after it. The
// chain and the checks are LEDGER_SEED, buildLedger, tamperEntry, forgeEntry and
// verifyLedger in @shared/software-factory. The digests are a small illustration (FNV-1a);
// the real ledger uses its own. The links draw in on scroll-in and are static under
// prefers-reduced-motion.
import { computed, ref } from 'vue'
import { LEDGER_SEED, buildLedger, forgeEntry, tamperEntry, verifyLedger, type LedgerEntry, type LedgerVerdict } from '@shared/software-factory'
import { useSfMotion } from './use-sf-motion'

const emit = defineEmits<{ interact: [name: string, detail: string] }>()

const root = ref<HTMLElement | null>(null)
const { animate } = useSfMotion(root)

const original = buildLedger(LEDGER_SEED)
const ledger = ref<LedgerEntry[]>(original)
const edited = ref<Set<number>>(new Set())
const verdict = ref<LedgerVerdict | null>(null)
const recompute = ref<boolean>(false)

const W = 150
const GAP = 20
const EDIT = `edited after the fact`

const wrap = (text: string, max = 18): string[] => {
    const lines: string[] = []
    let line = ``

    for (const word of text.split(` `)) {
        if (line && `${line} ${word}`.length > max) {
            lines.push(line)
            line = word
        } else {
            line = line ? `${line} ${word}` : word
        }
    }

    if (line) lines.push(line)

    return lines.slice(0, 3)
}

const blocks = computed(() => ledger.value.map((e, i) => {
    const broken = verdict.value?.brokenAt ?? null
    const state = !verdict.value ? `idle` : broken === null ? `ok` : e.seq < broken ? `ok` : e.seq === broken ? `bad` : `unreached`

    return { ...e, x: 10 + i * (W + GAP), lines: wrap(e.subject), state, edited: edited.value.has(e.seq) }
}))

const toggleEdit = (seq: number): void => {
    const next = new Set(edited.value)

    if (next.has(seq)) {
        next.delete(seq)
        ledger.value = ledger.value.map(e => (e.seq === seq ? original[seq - 1] : e))
    } else {
        next.add(seq)
        ledger.value = (recompute.value ? forgeEntry : tamperEntry)(ledger.value, seq, EDIT)
    }

    edited.value = next
    verdict.value = null
    emit(`interact`, `ledger_edit`, `${seq}:${recompute.value ? `recompute` : `plain`}`)
}

const verify = (): void => {
    verdict.value = verifyLedger(ledger.value)
    emit(`interact`, `ledger_verify`, verdict.value.ok ? `ok` : `broken_at_${verdict.value.brokenAt}`)
}

const reset = (): void => {
    ledger.value = original
    edited.value = new Set()
    verdict.value = null
    emit(`interact`, `ledger_reset`, `reset`)
}

const setMode = (on: boolean): void => {
    recompute.value = on
    emit(`interact`, `ledger_mode`, on ? `recompute` : `plain`)
}

const readout = computed<string>(() => verdict.value?.reason ?? `Not verified yet. Edit an entry, or press Verify on the untouched chain.`)
const ARIA = computed<string>(() => `Audit ledger with ${ledger.value.length} hash-chained entries. ${readout.value}`)
const viewW = ledger.value.length * (W + GAP)
</script>

<template>
    <figure
        ref="root"
        class="sfa"
        :class="{ 'is-live': animate }"
    >
        <div class="sfa__controls">
            <div>
                <p class="sf-group-label">
                    Edit an entry
                </p>
                <ul
                    class="sf-pills"
                    role="group"
                    aria-label="Edit an entry"
                >
                    <li
                        v-for="b in blocks"
                        :key="b.seq"
                    >
                        <button
                            type="button"
                            class="sf-pill"
                            :aria-pressed="b.edited"
                            @click="toggleEdit(b.seq)"
                        >
                            Entry {{ b.seq }}
                        </button>
                    </li>
                </ul>
            </div>
            <div>
                <p class="sf-group-label">
                    How the edit is made
                </p>
                <ul
                    class="sf-pills"
                    role="group"
                    aria-label="How the edit is made"
                >
                    <li>
                        <button
                            type="button"
                            class="sf-pill"
                            :aria-pressed="!recompute"
                            @click="setMode(false)"
                        >
                            Leave the hashes alone
                        </button>
                    </li>
                    <li>
                        <button
                            type="button"
                            class="sf-pill"
                            :aria-pressed="recompute"
                            @click="setMode(true)"
                        >
                            Recompute that entry's hash
                        </button>
                    </li>
                </ul>
            </div>
        </div>
        <div class="sfa__actions">
            <button
                type="button"
                class="sfa__verify"
                @click="verify"
            >
                Verify the chain
            </button>
            <button
                type="button"
                class="sfa__reset"
                @click="reset"
            >
                Reset
            </button>
        </div>

        <div class="sf-scroll">
            <svg
                :viewBox="`0 0 ${viewW} 210`"
                role="img"
                :aria-label="ARIA"
            >
                <g
                    v-for="(b, i) in blocks"
                    :key="b.seq"
                    class="blk"
                    :class="`blk--${b.state}`"
                >
                    <path
                        v-if="i > 0"
                        class="link"
                        :d="`M ${b.x - GAP + 2} 80 H ${b.x - 2}`"
                    />
                    <rect
                        class="blk__rect"
                        :x="b.x"
                        y="20"
                        :width="W"
                        height="170"
                        rx="14"
                    />
                    <text
                        class="t-mono t-small blk__kind"
                        :x="b.x + 14"
                        y="44"
                    >
                        #{{ b.seq }} {{ b.kind }}
                    </text>
                    <text
                        v-for="(line, li) in b.lines"
                        :key="li"
                        class="t-label t-small"
                        :x="b.x + 14"
                        :y="70 + li * 17"
                    >
                        {{ line }}
                    </text>
                    <text
                        class="t-mono t-small"
                        :x="b.x + 14"
                        y="146"
                    >
                        prev {{ b.prev }}
                    </text>
                    <text
                        class="t-mono t-small blk__hash"
                        :x="b.x + 14"
                        y="166"
                    >
                        hash {{ b.hash }}
                    </text>
                    <text
                        v-if="b.edited"
                        class="t-mono t-small t-amber"
                        :x="b.x + W - 14"
                        y="44"
                        text-anchor="end"
                    >
                        edited
                    </text>
                    <text
                        v-if="b.state === 'ok'"
                        class="t-mono t-small t-mint"
                        :x="b.x + W - 14"
                        y="182"
                        text-anchor="end"
                    >
                        matches
                    </text>
                    <text
                        v-else-if="b.state === 'bad'"
                        class="t-mono t-small t-coral"
                        :x="b.x + W - 14"
                        y="182"
                        text-anchor="end"
                    >
                        fails
                    </text>
                    <text
                        v-else-if="b.state === 'unreached'"
                        class="t-mono t-small"
                        :x="b.x + W - 14"
                        y="182"
                        text-anchor="end"
                    >
                        not reached
                    </text>
                </g>
            </svg>
        </div>

        <div
            class="sf-readout"
            aria-live="polite"
        >
            <h3 :class="{ 'is-bad': verdict && !verdict.ok }">
                {{ verdict ? (verdict.ok ? 'Chain verified' : `Chain fails at entry ${verdict.brokenAt}`) : 'Verify the chain' }}
            </h3>
            <p>{{ readout }}</p>
        </div>
        <p class="sf-caption">
            Sample entries with an illustrative digest. The real ledger chain can be verified in full.
        </p>
    </figure>
</template>

<style scoped lang="scss">
@use './sf-figure' as sf;

.sfa {
    @include sf.panel;
    @include sf.pills;
    @include sf.readout;
    @include sf.scroller(1000px);
    @include sf.svg-text;
}

.sfa__controls {
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
    gap: 4px 32px;

    @media (max-width: 860px) { grid-template-columns: minmax(0, 1fr); }
}

.sfa__actions { display: flex; flex-wrap: wrap; gap: 10px; margin-bottom: 18px; }

.sfa__verify, .sfa__reset {
    min-height: 44px;
    padding: 0 20px;
    border-radius: 6px;
    font: inherit;
    font-weight: 600;
    cursor: pointer;

    &:focus-visible { outline: 2px solid var(--vx-cream); outline-offset: 3px; }
}

.sfa__verify { border: 0; background: var(--vx-mint); color: var(--vx-ink); }
.sfa__reset { border: 1px solid sf.mint(50%); background: transparent; color: var(--vx-bone); }

.blk__rect { fill: var(--vx-ink-3); stroke: sf.mint(40%); stroke-width: 1.5; transition: stroke 0.2s ease, fill 0.2s ease; }
.blk--ok .blk__rect { stroke: var(--vx-mint); }
.blk--bad .blk__rect { stroke: var(--vx-coral); stroke-width: 3; fill: sf.coral(12%); }
.blk--unreached { opacity: 0.55; }
.blk__kind { fill: var(--vx-mint); }
.blk__hash { fill: var(--vx-cream); }
.link { fill: none; stroke: var(--vx-mint); stroke-width: 3; stroke-linecap: round; }
.blk--bad .link { stroke: var(--vx-coral); stroke-dasharray: 3 4; }

.is-live .link { stroke-dasharray: 20; animation: sfa-draw 0.8s ease-out 1 both; }
.is-live .blk--bad .link { animation: none; stroke-dasharray: 3 4; }

.is-bad { color: var(--vx-coral) !important; }

@keyframes sfa-draw { from { stroke-dashoffset: 20; } to { stroke-dashoffset: 0; } }

@media (prefers-reduced-motion: reduce) {
    .is-live .link { animation: none; stroke-dasharray: none; }
    .blk__rect { transition: none; }
}
</style>
