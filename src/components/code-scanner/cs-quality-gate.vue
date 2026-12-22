<script setup lang="ts">
// The quality-gate simulator: the hero terminal's seven findings against the
// flags the reader picks. The verdict comes from `@shared/code-scanner-gate`.
import { computed, ref } from 'vue'
import { evaluateGate, gateCommand, GATE_SEVERITIES, HERO_FINDINGS, type GateCategory, type GateOutcome, type GateResult, type GateSeverity } from '@shared/code-scanner-gate'

const emit = defineEmits<{ (e: 'change', detail: string): void }>()

const severity = ref<GateSeverity>('high')
const blockMalware = ref<boolean>(true)
const disableSast = ref<boolean>(false)

const result = computed<GateResult>(() => evaluateGate(HERO_FINDINGS, {
    severity: severity.value,
    blockMalware: blockMalware.value,
    disableSast: disableSast.value,
}))

const command = computed<string>(() => `$ ${gateCommand({ severity: severity.value, blockMalware: blockMalware.value, disableSast: disableSast.value })}`)

const KIND_TONE: Record<GateCategory, string> = { malware: 'crit', sca: 'sev', secret: 'crit', sast: 'sev' }

const kindTone = (category: GateCategory, sev: GateSeverity | undefined): string => {
    if (KIND_TONE[category] === 'crit' || sev === 'critical') return 'crit'

    return sev === 'medium' || sev === 'low' ? 'med' : 'high'
}

const OUTCOME_LABEL: Record<GateOutcome, string> = { fail: '✕ fails', pass: '✓ passes', skipped: '○ not run' }

const setSeverity = (s: GateSeverity): void => {
    severity.value = s
    emit('change', `severity_${s}`)
}
</script>

<template>
    <div class="cs-gate">
        <div class="cs-gate__ctl">
            <div>
                <p class="cs-gate__lb">
                    Severity threshold
                </p>
                <div
                    class="cs-gate__seg"
                    role="group"
                    aria-label="Severity threshold"
                >
                    <button
                        v-for="s in GATE_SEVERITIES"
                        :key="s"
                        type="button"
                        :aria-pressed="severity === s"
                        @click="setSeverity(s)"
                    >
                        {{ s }}
                    </button>
                </div>
            </div>
            <div>
                <p class="cs-gate__lb">
                    Supply chain and SAST
                </p>
                <label class="cs-gate__tg">
                    <input
                        v-model="blockMalware"
                        type="checkbox"
                        @change="emit('change', 'block_malware')"
                    > Block known malware <code>--block-malware</code>
                </label>
                <label class="cs-gate__tg">
                    <input
                        v-model="disableSast"
                        type="checkbox"
                        @change="emit('change', 'disable_sast')"
                    > Opt out of SAST <code>--disable-sast</code>
                </label>
            </div>
            <div>
                <p class="cs-gate__lb">
                    Command
                </p>
                <p class="cs-gate__cmd">
                    {{ command }}
                </p>
            </div>
            <p class="cs-gate__more">
                More flags: <code>--block-unpinned</code>, <code>--version-lag &lt;n&gt;</code>, <code>--cooldown &lt;days&gt;</code>, <code>--block-eol</code>, <code>--exploits weaponized|active|poc</code>, <code>--rule &lt;org/repo&gt;</code>.
            </p>
        </div>
        <div>
            <ul
                class="cs-gate__rows"
                aria-live="polite"
            >
                <li
                    v-for="r in result.rows"
                    :key="r.finding.id"
                    :class="r.outcome"
                >
                    <span
                        class="k"
                        :class="kindTone(r.finding.category, r.finding.severity)"
                    >{{ r.finding.kind }}</span>
                    <span class="t">{{ r.finding.text }}</span>
                    <span class="r">{{ OUTCOME_LABEL[r.outcome] }}</span>
                </li>
            </ul>
            <div
                class="cs-gate__exit"
                :class="`e${result.exitCode}`"
            >
                <b>exit {{ result.exitCode }}</b>
                <span>{{ result.reasons.length ? result.reasons.join(', ') : 'nothing breaches the gate' }}</span>
            </div>
        </div>
    </div>
</template>

<style scoped lang="scss">
@use "@styles/marketing" as mk;
@use "cs-svg" as cs;

// Severity words on cream: the coral and amber tokens darkened toward ink so they read.
$coral-text: color-mix(in srgb, var(--vx-coral) 70%, var(--vx-ink));
$amber-text: color-mix(in srgb, var(--vx-sand-amber) 45%, var(--vx-ink));

.cs-gate {
    display: grid;
    grid-template-columns: minmax(0, 0.9fr) minmax(0, 1.1fr);
    border: 1px solid mk.$hair-soft;
    border-radius: 12px;
    overflow: hidden;
    background: var(--vx-white);
    margin-top: 34px;
    color: var(--vx-ink);

    @media (max-width: mk.$bp-md) { grid-template-columns: 1fr; }
}

.cs-gate__ctl {
    padding: 24px;
    border-right: 1px solid mk.$hair-soft;
    display: flex;
    flex-direction: column;
    gap: 18px;

    @media (max-width: mk.$bp-md) { border-right: 0; border-bottom: 1px solid mk.$hair-soft; }
}

.cs-gate__lb { margin: 0 0 8px; font-family: mk.$mono; font-size: 11px; letter-spacing: 0.12em; text-transform: uppercase; color: var(--vx-fg-muted); }
.cs-gate__seg { @include cs.seg(false); }

.cs-gate__tg {
    display: flex;
    align-items: center;
    gap: 12px;
    min-height: 46px;
    border-top: 1px solid var(--vx-ink-08);
    font-size: 0.92rem;
    cursor: pointer;

    input { width: 22px; height: 22px; accent-color: var(--vx-mint-strong); }
    code { margin-left: auto; font-family: mk.$mono; font-size: 0.8rem; color: var(--vx-fg-muted); }
}

.cs-gate__cmd { margin: 0; font-family: mk.$mono; font-size: 0.82rem; background: var(--vx-ink); color: var(--vx-mint); padding: 12px 14px; border-radius: 6px; line-height: 1.5; word-break: break-word; }

.cs-gate__more {
    margin: 0;
    font-size: 0.84rem;
    line-height: 1.7;
    color: var(--vx-fg-muted);

    code { white-space: nowrap; font-family: mk.$mono; font-size: 0.8em; padding: 1px 5px; border-radius: 6px; background: var(--vx-ink-05); color: var(--vx-ink); }
}

.cs-gate__rows {
    list-style: none;
    margin: 0;
    padding: 0;

    li {
        display: grid;
        grid-template-columns: 96px minmax(0, 1fr) 90px;
        gap: 12px;
        align-items: center;
        padding: 12px 20px;
        border-bottom: 1px solid var(--vx-ink-08);
        font-size: 0.88rem;
        transition: background 0.3s;

        &.fail { background: var(--vx-coral-15); }
        @media (prefers-reduced-motion: reduce) { transition: none; }
    }

    .k { font-family: mk.$mono; font-size: 0.76rem; font-weight: 700; }
    .k.crit { color: $coral-text; }
    .k.high { color: $amber-text; }
    .k.med { color: mk.$mint-on-light; }
    .t { font-family: mk.$mono; font-size: 0.8rem; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .r { font-family: mk.$mono; font-size: 0.78rem; font-weight: 700; text-align: right; }
    .fail .r { color: $coral-text; }
    .pass .r { color: mk.$mint-on-light; }
    .skipped .r { color: var(--vx-fg-muted); }
}

.cs-gate__exit {
    display: flex;
    align-items: center;
    gap: 16px;
    padding: 18px 20px;
    background: var(--vx-cream);

    b { flex: none; font-family: mk.$mono; font-size: 1.6rem; white-space: nowrap; }
    span { font-family: mk.$mono; font-size: 0.82rem; color: var(--vx-fg-muted); }
    &.e1 b { color: $coral-text; }
    &.e0 b { color: var(--vx-mint-strong); }
}
</style>
