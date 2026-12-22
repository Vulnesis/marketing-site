<script setup lang="ts">
// A short strategy written in the editor's terms, applied to the ten findings in
// the ranking capture. Move a rule or switch one off and the queue re-ranks: the
// first rule a finding matches is its tier. Ranking is rankFindings() in
// src/shared/risk-strategy-demo.ts; this component only draws it.
import { computed, ref } from 'vue'
import {
    DEMO_DEFAULT_ORDER,
    DEMO_FINDINGS,
    DEMO_RULES,
    type DemoRule,
    firstMatchCounts,
    moveRule,
    rankFindings,
    ruleOperatorLabel,
} from '@/shared/risk-strategy-demo'
import { useGA4 } from '@shared/ga4-client'

const ga4 = useGA4()

const order = ref<string[]>([...DEMO_DEFAULT_ORDER])
const off = ref<Set<string>>(new Set())

const rulesById = new Map<string, DemoRule>(DEMO_RULES.map(r => [r.id, r]))

const ranked = computed(() => rankFindings(DEMO_FINDINGS, DEMO_RULES, { order: order.value, off: off.value }))
const hits = computed<Record<string, number>>(() => firstMatchCounts(ranked.value))
const onCount = computed<number>(() => order.value.filter(id => !off.value.has(id)).length)

interface EditorRow {
    id: string
    position: number
    rule: DemoRule
    off: boolean
    hits: number
}

const rows = computed<EditorRow[]>(() => order.value.map((id, position) => ({
    id,
    position,
    rule: rulesById.get(id) as DemoRule,
    off: off.value.has(id),
    hits: hits.value[id] ?? 0,
})))

const SLOT = 50

interface QueueRow {
    id: string
    y: number
    place: number
    tierLabel: string
    why: string
    moved: number
}

const queue = computed<QueueRow[]>(() => {
    const byId = new Map(ranked.value.map(r => [r.finding.id, r]))

    // Rendered in a fixed order so each finding keeps its element and slides.
    return DEMO_FINDINGS.map(f => {
        const r = byId.get(f.id)
        const place = r?.place ?? 0
        const tier = r?.tier ?? null

        return {
            id: f.id,
            y: place * SLOT,
            place,
            tierLabel: tier === null ? 'rest' : `tier ${tier}`,
            why: `${f.summary} · ${r?.rule ? `${r.rule.label} ${ruleOperatorLabel(r.rule)}` : 'all remaining'}`,
            moved: r?.moved ?? 0,
        }
    })
})

const queueLabel = computed<string>(() =>
    `Resulting queue: ${ranked.value.map(r => `${r.place + 1}. ${r.finding.id}, ${r.tier === null ? 'all remaining' : `tier ${r.tier}`}`).join('; ')}`)

const track = (action: string, rule: string): void => {
    ga4.trackEvent('feature_interaction', { feature_name: 'risk_strategy_playground', action, rule })
}

const toggle = (id: string): void => {
    const next = new Set(off.value)

    if (next.has(id)) next.delete(id)
    else next.add(id)
    off.value = next
    track('toggle', id)
}

const move = (index: number, delta: -1 | 1): void => {
    order.value = moveRule(order.value, index, delta)
    track(delta < 0 ? 'move_up' : 'move_down', order.value[index + delta] ?? '')
}

const reset = (): void => {
    order.value = [...DEMO_DEFAULT_ORDER]
    off.value = new Set()
    track('reset', '')
}

const movedLabel = (n: number): string => (n > 0 ? `↑${n}` : n < 0 ? `↓${-n}` : '')
</script>

<template>
    <div class="rsp">
        <div class="rsp__ed">
            <div class="rsp__edh">
                <b>Exploit driven, sample</b>
                <span>{{ onCount }} of {{ order.length }} rules on</span>
            </div>
            <ol class="rsp__rules">
                <li
                    v-for="(r, i) in rows"
                    :key="r.id"
                    class="rsp__rule"
                    :class="{ 'rsp__rule--hit': !r.off && r.hits > 0, 'rsp__rule--off': r.off }"
                >
                    <span class="rsp__pos">{{ r.position }}</span>
                    <div>
                        <div class="rsp__name">
                            {{ r.rule.label }}
                        </div>
                        <div class="rsp__op">
                            {{ ruleOperatorLabel(r.rule) }}
                        </div>
                        <div class="rsp__hits">
                            {{ r.off ? 'switched off' : `${r.hits} first ${r.hits === 1 ? 'match' : 'matches'}` }}
                        </div>
                    </div>
                    <div class="rsp__ctl">
                        <button
                            type="button"
                            :aria-pressed="!r.off"
                            :aria-label="`${r.off ? 'Switch on' : 'Switch off'} ${r.rule.label} ${ruleOperatorLabel(r.rule)}`"
                            @click="toggle(r.id)"
                        >
                            <VIcon
                                :icon="r.off ? 'mdi-toggle-switch-off-outline' : 'mdi-toggle-switch'"
                                size="20"
                            />
                        </button>
                        <button
                            type="button"
                            :disabled="i === 0"
                            :aria-label="`Move ${r.rule.label} ${ruleOperatorLabel(r.rule)} up`"
                            @click="move(i, -1)"
                        >
                            <VIcon
                                icon="mdi-arrow-up"
                                size="18"
                            />
                        </button>
                        <button
                            type="button"
                            :disabled="i === rows.length - 1"
                            :aria-label="`Move ${r.rule.label} ${ruleOperatorLabel(r.rule)} down`"
                            @click="move(i, 1)"
                        >
                            <VIcon
                                icon="mdi-arrow-down"
                                size="18"
                            />
                        </button>
                    </div>
                </li>
            </ol>
            <div class="rsp__rest">
                <span class="rsp__pos">end</span>
                <div>
                    <b>All remaining</b>
                    <span>always last, oldest first</span>
                </div>
            </div>
            <div class="rsp__foot">
                <button
                    type="button"
                    class="rsp__reset"
                    @click="reset"
                >
                    Reset to the sample
                </button>
            </div>
        </div>

        <div class="rsp__q">
            <p class="rsp__lb">
                Resulting queue
            </p>
            <svg
                class="rsp__svg"
                viewBox="0 0 640 494"
                role="img"
                :aria-label="queueLabel"
            >
                <g
                    v-for="q in queue"
                    :key="q.id"
                    class="rsp__slot"
                    :class="{ 'rsp__slot--moved': Math.abs(q.moved) >= 3 }"
                    :style="{ transform: `translateY(${q.y}px)` }"
                >
                    <rect
                        x="0"
                        y="0"
                        width="640"
                        height="44"
                        rx="6"
                    />
                    <text
                        class="rsp__rank"
                        x="14"
                        y="27"
                    >{{ q.place + 1 }}</text>
                    <text
                        class="rsp__tier"
                        x="48"
                        y="27"
                    >{{ q.tierLabel }}</text>
                    <text
                        class="rsp__fid"
                        x="128"
                        y="20"
                    >{{ q.id }}</text>
                    <text
                        class="rsp__why"
                        x="128"
                        y="36"
                    >{{ q.why }}</text>
                    <text
                        class="rsp__mv"
                        :class="q.moved < 0 ? 'rsp__mv--down' : ''"
                        x="626"
                        y="27"
                        text-anchor="end"
                    >{{ movedLabel(q.moved) }}</text>
                </g>
            </svg>
            <p class="rsp__cap">
                Arrows show places gained or lost against the vendor CVSS order. A sample strategy over the ten findings
                above; the shipped system default has 23 rules.
            </p>
        </div>
    </div>
</template>

<style scoped lang="scss">
@use "@styles/marketing" as mk;

.rsp {
    display: grid;
    grid-template-columns: minmax(0, 420px) minmax(0, 1fr);
    gap: 32px;
    align-items: start;
}

.rsp__ed {
    border: 1px solid mk.$hair;
    border-radius: 12px;
    background: var(--vx-white);
    overflow: hidden;
}

.rsp__edh {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 10px;
    padding: 14px 16px;
    background: var(--vx-ink-05);
    border-bottom: 1px solid mk.$hair;

    b { font-size: 0.92rem; }
    span { font-family: var(--font-mono); font-size: 11px; color: var(--vx-fg-muted); }
}

.rsp__rules { list-style: none; margin: 0; padding: 0; }

.rsp__rule {
    display: grid;
    grid-template-columns: 34px minmax(0, 1fr) auto;
    gap: 10px;
    align-items: center;
    padding: 10px 12px 10px 14px;
    border-bottom: 1px solid mk.$hair;

    &--hit { background: mk.mint(16%); }
    &--off .rsp__name, &--off .rsp__op { color: var(--vx-fg-muted); text-decoration: line-through; }
}

.rsp__pos { font-family: var(--font-mono); font-size: 13px; color: var(--vx-fg-muted); text-align: right; }
.rsp__name { font-size: 0.92rem; font-weight: 600; }
.rsp__op { margin-top: 2px; font-family: var(--font-mono); font-size: 11px; color: var(--vx-fg-muted); }
.rsp__hits { margin-top: 2px; font-family: var(--font-mono); font-size: 11px; color: mk.$mint-on-light; }

.rsp__ctl {
    display: flex;
    gap: 4px;

    button {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        width: 40px;
        height: 40px;
        border: 1px solid mk.$hair;
        border-radius: 6px;
        background: var(--vx-white);
        color: var(--vx-ink);
        cursor: pointer;

        &:hover:not(:disabled) { background: mk.mint(16%); }
        &:disabled { opacity: 0.3; cursor: default; }
        &:focus-visible { outline: 2px solid mk.$mint-on-light; outline-offset: 2px; }
    }
}

.rsp__rest {
    display: grid;
    grid-template-columns: 34px minmax(0, 1fr);
    gap: 10px;
    padding: 12px 14px;
    background: var(--vx-ink-05);
    font-size: 0.9rem;

    span:last-child { display: block; font-family: var(--font-mono); font-size: 11px; color: var(--vx-fg-muted); }
}

.rsp__foot { padding: 10px 14px; border-top: 1px solid mk.$hair; }

.rsp__reset {
    min-height: 36px;
    padding: 0 12px;
    border: 1px solid mk.ink(24%);
    border-radius: 6px;
    background: var(--vx-white);
    color: var(--vx-ink);
    font-size: 0.84rem;
    cursor: pointer;

    &:hover { background: mk.mint(16%); }
    &:focus-visible { outline: 2px solid mk.$mint-on-light; outline-offset: 2px; }
}

.rsp__q {
    border: 1px solid mk.$hair;
    border-radius: 12px;
    padding: 18px 20px;
    background: var(--vx-white);
}

.rsp__lb {
    margin: 0 0 10px;
    font-family: var(--font-mono);
    font-size: 11px;
    letter-spacing: 0.08em;
    text-transform: uppercase;
    color: var(--vx-fg-muted);
}

.rsp__svg { display: block; width: 100%; height: auto; }

.rsp__slot {
    transition: transform 0.55s cubic-bezier(0.3, 0.7, 0.3, 1);

    rect { fill: var(--vx-white); stroke: mk.$hair; }
    text { font-family: var(--font-mono); font-size: 13px; fill: var(--vx-ink); }

    &--moved rect { stroke: mk.$mint-on-light; stroke-width: 2; }
}

.rsp__rank { fill: var(--vx-fg-muted) !important; }
.rsp__tier { font-weight: 700; fill: mk.$mint-on-light !important; }
.rsp__why { font-family: var(--font-sans) !important; font-size: 11px !important; fill: var(--vx-fg-muted) !important; }
.rsp__mv { font-weight: 700; fill: mk.$mint-on-light !important; }
.rsp__mv--down { fill: color-mix(in srgb, var(--vx-coral) 70%, var(--vx-ink)) !important; }

.rsp__cap { margin: 6px 0 0; font-size: 0.86rem; line-height: 1.6; color: var(--vx-fg-muted); }

@media (prefers-reduced-motion: reduce) {
    .rsp__slot { transition: none; }
}

@media (max-width: 1000px) {
    .rsp { grid-template-columns: 1fr; }
}
</style>
