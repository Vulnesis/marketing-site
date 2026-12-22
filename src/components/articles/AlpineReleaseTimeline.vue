<script setup lang="ts">
import { computed } from 'vue'

// Alpine release schedule. EOL dates pulled from
// https://alpinelinux.org/releases/: refresh periodically.
interface Release {
    version: string
    released: string
    eol: string
    notes?: string
}

const props = defineProps<{
    activeVersion?: string | null
    densityByVersion?: Record<string, number>
}>()

const RELEASES: Release[] = [
    { version: '3.17', released: '2022-11-22', eol: '2024-11-22', notes: 'EOL: upgrade target only' },
    { version: '3.18', released: '2023-05-09', eol: '2025-05-09', notes: 'EOL: upgrade target only' },
    { version: '3.19', released: '2023-12-07', eol: '2025-11-01' },
    { version: '3.20', released: '2024-05-22', eol: '2026-04-01' },
    { version: '3.21', released: '2024-12-05', eol: '2026-11-01' },
    { version: 'edge', released: '2014-01-01', eol: '9999-12-31', notes: 'Rolling, for testing only' },
]

const today = new Date()
const earliestMs = new Date('2022-01-01T00:00:00Z').getTime()

// Cap timeline at 18 months from today so EOL markers remain visible.
const latestMs = new Date(today.getFullYear() + 2, today.getMonth(), today.getDate()).getTime()
const spanMs = latestMs - earliestMs

function pct(dateStr: string): number {
    const t = new Date(`${dateStr}T00:00:00Z`).getTime()
    const clamped = Math.max(earliestMs, Math.min(latestMs, t))

    return ((clamped - earliestMs) / spanMs) * 100
}

const todayPct = computed(() => pct(today.toISOString().slice(0, 10)))

const yearTicks = computed(() => {
    const start = new Date(earliestMs).getUTCFullYear()
    const end = new Date(latestMs).getUTCFullYear()
    const out: { year: number, left: number }[] = []
    for (let y = start; y <= end; y++) {
        out.push({ year: y, left: pct(`${y}-01-01`) })
    }

    return out
})

const enriched = computed(() => RELEASES.map(r => {
    const start = pct(r.released)
    const end = pct(r.eol)
    const eolMs = new Date(`${r.eol}T00:00:00Z`).getTime()
    const isEol = eolMs < today.getTime()
    const density = props.densityByVersion?.[r.version] ?? 0

    return {
        ...r,
        startPct: start,
        widthPct: Math.max(2, end - start),
        isEol,
        density,
        isActive: r.version === props.activeVersion,
    }
}))

const maxDensity = computed(() => {
    let max = 0
    for (const e of enriched.value) {
        if (e.density > max) max = e.density
    }

    return Math.max(1, max)
})
</script>

<template>
    <section class="alpine-timeline">
        <header class="alpine-timeline__intro">
            <span class="alpine-timeline__eyebrow">Per-release timeline</span>
            <h3 class="alpine-timeline__headline">
                Alpine releases <span class="alpine-timeline__accent">across their support window</span>
            </h3>
            <p class="alpine-timeline__sub">
                Each row is an Alpine major release. Bar width is the supported window
                (release → EOL); the height of the orange overlay is the relative CVE
                density attributed to that release.
            </p>
        </header>

        <div class="alpine-timeline__chart">
            <div class="alpine-timeline__years">
                <div
                    v-for="t in yearTicks"
                    :key="`tick-${t.year}`"
                    class="alpine-timeline__tick"
                    :style="{ left: `${t.left}%` }"
                >
                    <span class="alpine-timeline__tick-label">{{ t.year }}</span>
                </div>
            </div>

            <ol class="alpine-timeline__rows">
                <li
                    v-for="r in enriched"
                    :key="r.version"
                    class="alpine-timeline__row"
                    :class="{
                        'alpine-timeline__row--eol': r.isEol,
                        'alpine-timeline__row--active': r.isActive,
                    }"
                >
                    <span class="alpine-timeline__row-label">
                        Alpine {{ r.version }}
                        <span
                            v-if="r.notes"
                            class="alpine-timeline__row-note"
                        >{{ r.notes }}</span>
                    </span>
                    <div class="alpine-timeline__track">
                        <div
                            class="alpine-timeline__bar"
                            :style="{ left: `${r.startPct}%`, width: `${r.widthPct}%` }"
                        >
                            <div
                                v-if="r.density > 0"
                                class="alpine-timeline__density"
                                :style="{ height: `${(r.density / maxDensity) * 100}%` }"
                                :title="`${r.density.toLocaleString()} advisories`"
                            />
                        </div>
                        <div
                            class="alpine-timeline__today"
                            :style="{ left: `${todayPct}%` }"
                            title="Today"
                        />
                    </div>
                    <span class="alpine-timeline__row-eol">{{ r.eol === '9999-12-31' ? '—' : r.eol }}</span>
                </li>
            </ol>
        </div>
    </section>
</template>

<style scoped lang="scss">
@use "@styles/marketing" as mk;

.alpine-timeline {
    &__intro {
        text-align: center;
        max-width: 720px;
        margin: 0 auto 1.5rem;
    }

    &__eyebrow {
        display: inline-block;
        font-family: mk.$mono;
        font-size: 12px;
        letter-spacing: .12em;
        text-transform: uppercase;
        color: mk.$mint-on-light;
        margin-bottom: .75rem;
    }

    &__headline {
        font-family: mk.$display;
        font-size: 34px;
        font-weight: 400;
        line-height: 1.15;
        color: var(--vx-ink);
        margin-bottom: .75rem;
    }

    &__accent { color: mk.$mint-on-light; }

    &__sub {
        color: var(--vx-fg-muted);
        font-size: 1rem;
        line-height: 1.6;
    }

    &__chart {
        background: var(--vx-white);
        border: 1px solid mk.$hair-soft;
        border-radius: 14px;
        padding: 1.5rem 1.75rem;
    }

    &__years {
        position: relative;
        height: 22px;
        margin-left: 130px;
        margin-right: 88px;
        border-bottom: 1px dashed mk.$hair-soft;
    }

    &__tick {
        position: absolute;
        top: 0;
        bottom: 0;
        transform: translateX(-50%);
    }

    &__tick-label {
        font-family: mk.$mono;
        font-size: .72rem;
        color: var(--vx-fg-muted);
    }

    &__rows {
        list-style: none;
        margin: .75rem 0 0;
        padding: 0;
    }

    &__row {
        display: grid;
        grid-template-columns: 130px 1fr 88px;
        align-items: center;
        gap: 1rem;
        padding: .5rem 0;
        border-bottom: 1px solid mk.$hair-soft;

        &:last-child { border-bottom: none; }
        &--eol { opacity: .55; }
        &--active .alpine-timeline__row-label { color: mk.$mint-on-light; font-weight: 700; }
    }

    &__row-label {
        font-weight: 600;
        color: var(--vx-ink);
        font-size: .92rem;
        display: flex;
        flex-direction: column;
        gap: .15rem;
    }

    &__row-note {
        font-size: .7rem;
        font-weight: 400;
        color: mk.ink(45%);
        text-transform: uppercase;
        letter-spacing: .08em;
    }

    &__track {
        position: relative;
        height: 28px;
        background: var(--vx-cream);
        border-radius: 6px;
        overflow: hidden;
    }

    &__bar {
        position: absolute;
        top: 4px;
        bottom: 4px;
        background: linear-gradient(180deg, var(--vx-mint) 0%, var(--vx-mint-strong) 100%);
        border-radius: 6px;
        display: flex;
        align-items: flex-end;
    }

    &__density {
        width: 100%;
        background: linear-gradient(180deg, color-mix(in srgb, var(--vx-sand-amber) 88%, transparent) 0%, color-mix(in srgb, var(--vx-coral) 92%, transparent) 100%);
        border-bottom-left-radius: 3px;
        border-bottom-right-radius: 3px;
        min-height: 3px;
        transition: height .3s cubic-bezier(.2, .8, .2, 1);
    }

    &__today {
        position: absolute;
        top: -4px;
        bottom: -4px;
        width: 2px;
        background: var(--vx-ink);
        z-index: 2;

        &::after {
            content: '';
            position: absolute;
            top: -4px;
            left: -3px;
            width: 8px;
            height: 8px;
            background: var(--vx-ink);
            border-radius: 50%;
        }
    }

    &__row-eol {
        text-align: right;
        font-family: mk.$mono;
        font-size: .78rem;
        color: var(--vx-fg-muted);
    }
}
</style>
