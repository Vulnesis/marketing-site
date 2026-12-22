<script setup lang="ts">
// Four exit codes, played rather than listed. The five rules from the page's
// capture grade one sample repository through the same jail lens /resolve/jail
// previews with (simulateJail in src/shared/jail-simulator.ts). Change the policy
// and the evidence and the exit code and `jail explain` output follow.
import { computed, ref } from 'vue'
import type { JailOnStale } from '@/composables/useJail'
import {
    AFTER_DEADLINE,
    BEFORE_DEADLINE,
    DEFAULT_SIM_SETTINGS,
    RULE_SENTENCES,
    STALENESS_WINDOW_DAYS,
    STATUS_GLYPH,
    describeCell,
    simulateJail,
} from '@/shared/jail-simulator'
import type { JailCellStatus } from '@/shared/jail-lens'
import { useGA4 } from '@shared/ga4-client'

const ga4 = useGA4()

const enforcement = ref<'enforce' | 'warn'>(DEFAULT_SIM_SETTINGS.enforcement)
const onStale = ref<JailOnStale>(DEFAULT_SIM_SETTINGS.onStale)
const secretsAgeDays = ref<number>(DEFAULT_SIM_SETTINGS.secretsAgeDays)
const afterDeadline = ref<boolean>(true)
const exempt = ref<boolean>(false)
const noFail = ref<boolean>(false)

const result = computed(() => simulateJail({
    enforcement: enforcement.value,
    onStale: onStale.value,
    secretsAgeDays: secretsAgeDays.value,
    now: afterDeadline.value ? AFTER_DEADLINE : BEFORE_DEADLINE,
    exemptKnownExploited: exempt.value,
    noFail: noFail.value,
}))

const STATE_LABEL: Record<JailCellStatus, string> = {
    clear: 'pass',
    warn: 'breach, warn',
    block: 'breach, block',
    exempt: 'exempt',
    stale: 'indeterminate',
    skipped: 'skipped',
    off: 'off',
    unpreviewed: 'not graded',
}

const why = computed<string>(() => {
    const r = result.value
    const parts: string[] = []

    if (r.verdictCode === 1) parts.push(`headline: ${r.headline?.label.toLowerCase() ?? 'a rule breached'}`)
    if (r.verdictCode === 3) parts.push('evidence a rule needs is stale or missing')
    if (r.verdictCode === 0) parts.push(r.rules.some(x => x.cell.status === 'warn' || x.cell.status === 'exempt') ? 'warnings and exemptions only' : 'every rule evaluated, none breached')
    if (r.verdictCode === 1 && r.rules.some(x => x.cell.status === 'stale')) parts.push('one rule also indeterminate, and a proven breach wins')
    if (noFail.value && r.verdictCode !== 0) parts.unshift(`would have exited ${r.verdictCode}`)

    return parts.join('; ')
})

const lineClass = (line: string): string => {
    if (line.startsWith('$') || line.startsWith('exit')) return 'jvs__ln--cmd'
    if (line.startsWith(STATUS_GLYPH.block)) return 'jvs__ln--block'
    if (line.startsWith(STATUS_GLYPH.warn)) return 'jvs__ln--warn'
    if (line.startsWith(STATUS_GLYPH.exempt) || line.includes('exemption:')) return 'jvs__ln--exempt'
    if (line.startsWith(STATUS_GLYPH.clear)) return 'jvs__ln--ok'

    return 'jvs__ln--dim'
}

const track = (control: string, value: string): void => {
    ga4.trackEvent('feature_interaction', { feature_name: 'jails_verdict_simulator', control, value })
}

const setEnforcement = (v: 'enforce' | 'warn'): void => { enforcement.value = v; track('enforcement', v) }
const setStale = (v: JailOnStale): void => { onStale.value = v; track('on_stale', v) }
const setDate = (after: boolean): void => { afterDeadline.value = after; track('date', after ? 'after' : 'before') }

const staleOptions: { key: JailOnStale; label: string }[] = [
    { key: 'fail', label: 'Fail: exit 3' },
    { key: 'warn', label: 'Warn and grade' },
    { key: 'pass', label: 'Skip' },
]
</script>

<template>
    <div class="jvs">
        <div class="jvs__panel">
            <div class="jvs__ph">
                <span>Organisation default, rules</span><span>every enabled rule runs</span>
            </div>
            <ul class="jvs__rules">
                <li
                    v-for="r in result.rules"
                    :key="r.rule.uuid"
                    class="jvs__rule"
                >
                    <span :class="`jvs__kind jvs__kind--${r.rule.kind}`">{{ r.rule.kind }}</span>
                    <div>
                        <h3>
                            {{ r.rule.label }}
                            <span
                                v-if="r.rule.ratchet"
                                class="jvs__rat"
                            >Ratcheted</span>
                        </h3>
                        <p>{{ RULE_SENTENCES[r.rule.uuid] }}</p>
                    </div>
                    <div :class="`jvs__out jvs__out--${r.cell.status}`">
                        <span>{{ STATUS_GLYPH[r.cell.status] }} {{ STATE_LABEL[r.cell.status] }}</span>
                        <small>{{ describeCell(r.rule, r.cell) }}</small>
                    </div>
                </li>
            </ul>
            <div class="jvs__knobs">
                <div class="jvs__knob">
                    <span>Enforcement<small>warn downgrades every rule at once</small></span>
                    <div
                        class="jvs__seg"
                        role="group"
                        aria-label="Enforcement"
                    >
                        <button
                            v-for="o in (['enforce', 'warn'] as const)"
                            :key="o"
                            type="button"
                            :class="{ 'jvs__seg--on': enforcement === o }"
                            :aria-pressed="enforcement === o"
                            @click="setEnforcement(o)"
                        >
                            {{ o === 'enforce' ? 'Enforce' : 'Warn only' }}
                        </button>
                    </div>
                </div>
                <div class="jvs__knob">
                    <span>When evidence is stale<small>or missing</small></span>
                    <div
                        class="jvs__seg"
                        role="group"
                        aria-label="When evidence is stale"
                    >
                        <button
                            v-for="o in staleOptions"
                            :key="o.key"
                            type="button"
                            :class="{ 'jvs__seg--on': onStale === o.key }"
                            :aria-pressed="onStale === o.key"
                            @click="setStale(o.key)"
                        >
                            {{ o.label }}
                        </button>
                    </div>
                </div>
                <div class="jvs__knob">
                    <label for="jvs-age">Newest secrets scan: {{ secretsAgeDays }} days old<small>staleness window {{ STALENESS_WINDOW_DAYS }} days</small></label>
                    <input
                        id="jvs-age"
                        v-model.number="secretsAgeDays"
                        type="range"
                        min="0"
                        max="14"
                        step="1"
                        @change="track('secrets_age', String(secretsAgeDays))"
                    >
                </div>
                <div class="jvs__knob">
                    <span>Today<small>goal deadline 2026-10-07</small></span>
                    <div
                        class="jvs__seg"
                        role="group"
                        aria-label="Today's date"
                    >
                        <button
                            type="button"
                            :class="{ 'jvs__seg--on': !afterDeadline }"
                            :aria-pressed="!afterDeadline"
                            @click="setDate(false)"
                        >
                            2026-10-01
                        </button>
                        <button
                            type="button"
                            :class="{ 'jvs__seg--on': afterDeadline }"
                            :aria-pressed="afterDeadline"
                            @click="setDate(true)"
                        >
                            2026-10-12
                        </button>
                    </div>
                </div>
                <div class="jvs__knob">
                    <span>On the record</span>
                    <div class="jvs__checks">
                        <label class="jvs__chk">
                            <input
                                v-model="exempt"
                                type="checkbox"
                                @change="track('exempt', String(exempt))"
                            >
                            Exempt the known exploited rule for 30 days
                        </label>
                        <label class="jvs__chk">
                            <input
                                v-model="noFail"
                                type="checkbox"
                                @change="track('no_fail', String(noFail))"
                            >
                            Run with --no-fail
                        </label>
                    </div>
                </div>
            </div>
        </div>

        <div
            class="jvs__term"
            aria-live="polite"
        >
            <div
                class="jvs__bar"
                aria-hidden="true"
            >
                <i /><i /><i /><span>vulnesis jail explain</span>
            </div>
            <div class="jvs__code">
                <b :class="`jvs__c${result.exitCode}`">{{ result.exitCode }}</b>
                <span>
                    {{ noFail && result.verdictCode !== 0 ? `${result.verdict}, reported only` : result.verdict }}
                    <small>{{ why }}</small>
                </span>
            </div>
            <pre><span
                v-for="(l, i) in result.explain"
                :key="i"
                class="jvs__ln"
                :class="lineClass(l)"
            >{{ l || ' ' }}</span></pre>
        </div>
    </div>
</template>

<style scoped lang="scss">
@use "@styles/marketing" as mk;

// The controls sit on a cream band as a white panel; the explain output is a
// recessed ink terminal. Every state is a glyph and a word as well as a colour.
.jvs {
    display: grid;
    grid-template-columns: minmax(0, 1.25fr) minmax(0, 1fr);
    gap: 20px;
    align-items: start;
    margin-top: 40px;
}

.jvs__panel { overflow: hidden; border: 1px solid mk.$hair-soft; border-radius: 14px; background: var(--vx-white); }

.jvs__ph {
    display: flex;
    justify-content: space-between;
    gap: 12px;
    padding: 12px 16px;
    border-bottom: 1px solid mk.$hair-soft;
    background: var(--vx-ink-05);
    font-family: mk.$mono;
    font-size: 11px;
    letter-spacing: 0.12em;
    text-transform: uppercase;
    color: var(--vx-fg-muted);
}

.jvs__rules { margin: 0; padding: 0; list-style: none; }

.jvs__rule {
    display: grid;
    grid-template-columns: 76px minmax(0, 1fr) 180px;
    gap: 12px;
    align-items: center;
    padding: 12px 16px;
    border-bottom: 1px solid mk.$hair-soft;

    h3 { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; margin: 0; font-size: 15px; font-weight: 600; color: var(--vx-ink); }
    p { margin: 2px 0 0; font-size: 13px; color: var(--vx-fg-muted); }
}

.jvs__kind {
    justify-self: start;
    padding: 3px 7px;
    border-radius: 6px;
    font-family: mk.$mono;
    font-size: 10.5px;
    letter-spacing: 0.08em;
    color: var(--vx-ink);

    &--VULN { background: var(--vx-coral-30); }
    &--EOL { background: color-mix(in srgb, var(--vx-sand-amber) 35%, transparent); }
    &--GOAL { background: var(--vx-sand); }
    &--HYGIENE { background: var(--vx-mint-40); }
}

.jvs__rat {
    padding: 2px 7px;
    border-radius: 999px;
    background: var(--vx-ink);
    color: var(--vx-mint);
    font-family: mk.$mono;
    font-size: 10px;
    letter-spacing: 0.12em;
    text-transform: uppercase;
}

.jvs__out {
    font-family: mk.$mono;
    font-size: 12px;
    font-weight: 500;
    text-align: right;
    color: var(--vx-ink);

    small { display: block; margin-top: 2px; font-weight: 400; font-size: 10.5px; color: var(--vx-fg-muted); }

    // Coral and amber are too light for text on white, so the glyph and word carry the
    // state and a short underline carries the colour.
    span { padding-bottom: 2px; border-bottom: 2px solid transparent; }
    &--block span { border-color: var(--vx-coral); }
    &--warn span { border-color: var(--vx-sand-amber); }
    &--clear span { color: mk.$mint-on-light; }
    &--exempt span { border-color: var(--vx-ink-30); }
    &--stale, &--skipped, &--off, &--unpreviewed { color: var(--vx-fg-muted); }
}

.jvs__knobs { display: grid; gap: 14px; padding: 16px; background: var(--vx-ink-05); }

.jvs__knob {
    display: grid;
    grid-template-columns: 210px minmax(0, 1fr);
    gap: 12px;
    align-items: center;

    > span, > label { font-size: 14px; font-weight: 600; color: var(--vx-ink); }
    small { display: block; font-size: 12px; font-weight: 400; color: var(--vx-fg-muted); }
    input[type='range'] { width: 100%; min-height: 40px; accent-color: var(--vx-mint-strong); }
}

.jvs__seg {
    display: inline-flex;
    flex-wrap: wrap;
    overflow: hidden;
    border: 1px solid mk.$hair;
    border-radius: 6px;
    background: var(--vx-white);

    button {
        min-height: 40px;
        padding: 0 12px;
        border: 0;
        border-right: 1px solid mk.$hair-soft;
        background: transparent;
        color: var(--vx-ink);
        font-family: mk.$sans;
        font-size: 13px;
        font-weight: 500;
        cursor: pointer;

        &:last-child { border-right: 0; }
        &:hover { background: var(--vx-mint-12); }
        &:focus-visible { outline: 2px solid var(--vx-mint-strong); outline-offset: -2px; }
    }

    .jvs__seg--on { background: var(--vx-ink); color: var(--vx-cream); }
}

.jvs__checks { display: grid; gap: 4px; }

.jvs__chk {
    display: flex;
    gap: 10px;
    align-items: center;
    min-height: 40px;
    font-size: 14px;
    font-weight: 400 !important;
    color: var(--vx-ink);

    input { width: 20px; height: 20px; accent-color: var(--vx-mint-strong); }
}

.jvs__term {
    position: sticky;
    top: 88px;
    overflow: hidden;
    border: 1px solid var(--vx-mint-30);
    border-radius: 12px;
    background: var(--vx-ink-3);
    color: var(--vx-bone);
    box-shadow: mk.$frame-shadow;
}

.jvs__bar {
    display: flex;
    align-items: center;
    gap: 6px;
    height: 30px;
    padding: 0 12px;
    background: var(--vx-ink-2);

    i { display: block; width: 9px; height: 9px; border-radius: 50%; background: mk.bone(25%); }
    span { margin-left: 8px; font-family: mk.$mono; font-size: 11px; color: mk.bone(65%); }
}

.jvs__code {
    display: flex;
    align-items: baseline;
    gap: 14px;
    padding: 20px 20px 6px;

    b { font-family: mk.$mono; font-size: 56px; font-weight: 500; line-height: 1; }
    span { font-size: 19px; font-weight: 600; color: var(--vx-cream); }
    small { display: block; margin-top: 4px; font-size: 13px; font-weight: 400; color: mk.$on-dark-body; }
}

.jvs__c0 { color: var(--vx-mint-light); }
.jvs__c1 { color: var(--vx-coral); }
.jvs__c3 { color: var(--vx-sand-amber); }

.jvs pre {
    margin: 0;
    padding: 14px 20px 20px;
    font-family: mk.$mono;
    font-size: 12px;
    line-height: 1.75;
    white-space: pre-wrap;
}

.jvs__ln { display: block; }
.jvs__ln--dim { color: mk.$on-dark-faint; }
.jvs__ln--cmd { color: var(--vx-cream); font-weight: 500; }
.jvs__ln--block { color: var(--vx-coral); }
.jvs__ln--warn { color: var(--vx-sand-amber); }
.jvs__ln--exempt { color: var(--vx-sand); }
.jvs__ln--ok { color: var(--vx-mint-light); }

@media (max-width: mk.$bp-md) {
    .jvs { grid-template-columns: minmax(0, 1fr); }
    .jvs__term { position: static; }
    .jvs__knob { grid-template-columns: minmax(0, 1fr); }
    .jvs__rule { grid-template-columns: minmax(0, 1fr); }
    .jvs__out { text-align: left; }
}
</style>
