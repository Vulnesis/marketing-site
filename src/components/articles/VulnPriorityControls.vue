<script setup lang="ts">
// The ordering control for a month of vendor advisories.
//
// Four lenses, presented as cards rather than tabs: each one states the rule it
// ranks by, because the point of the band is that the order is an argument, not
// a setting. The Vulnesis lens is the page's stance, so it is filled rather than
// outlined and leads the row.
//
// Everything is client-side, the parent already holds every advisory and the
// signals to rank them (see src/shared/vendor-risk-ordering.ts), so switching
// lenses re-sorts in place and never refetches.
import {
    STRATEGY_BUTTONS,
    unrankedCount,
    type OrderableAdvisory,
    type OrderingStrategy,
} from '@/shared/vendor-risk-ordering'
import { computed } from 'vue'

const props = defineProps<{

    /** The advisories being ordered, used only for the coverage line. */
    items: readonly unknown[]

    /** Same accessor the parent passes to orderAdvisories. */
    accessor: (item: never) => OrderableAdvisory
}>()

const strategy = defineModel<OrderingStrategy>('strategy', { required: true })

const LEARN_MORE_URL = 'https://www.vulnes.is/features/risk-prioritization'

// What the active lens cannot place. Saying so is more useful than letting a
// reader discover a silent block of unsorted rows at the bottom.
const unplaceable = computed(() =>
    unrankedCount(props.items, props.accessor as (item: unknown) => OrderableAdvisory, strategy.value))

const coverageNote = computed(() => {
    const n = unplaceable.value
    if (!n) return ''
    const total = props.items.length

    const noun = strategy.value === 'epss'
        ? 'have no EPSS'
        : strategy.value === 'cvss'
            ? 'have no CVSS score'
            : strategy.value === 'severity'
                ? 'carry no vendor rating'
                : 'have no signals yet'

    return `${n} of ${total} ${noun}, shown last.`
})

function select(value: OrderingStrategy): void {
    strategy.value = value
}

// Roving arrow-key selection across the row, the expected behaviour for a radio
// group. Home/End jump to the ends.
function onKeydown(event: KeyboardEvent, index: number): void {
    const last = STRATEGY_BUTTONS.length - 1
    let next = -1
    switch (event.key) {
    case 'ArrowRight':
    case 'ArrowDown':
        next = index === last ? 0 : index + 1
        break
    case 'ArrowLeft':
    case 'ArrowUp':
        next = index === 0 ? last : index - 1
        break
    case 'Home':
        next = 0
        break
    case 'End':
        next = last
        break
    default:
        return
    }
    event.preventDefault()
    select(STRATEGY_BUTTONS[next].value)

    const row = (event.currentTarget as HTMLElement).parentElement
    const target = row?.children[next] as HTMLElement | undefined

    target?.focus()
}
</script>

<template>
    <section class="vpc">
        <header class="vpc__head">
            <div class="vpc__intro">
                <span class="vpc__eyebrow">Order this month by</span>
                <h3 class="vpc__headline">
                    What would you <span class="vpc__accent">fix first?</span>
                </h3>
            </div>
            <div class="vpc__ctas">
                <a
                    :href="LEARN_MORE_URL"
                    class="vpc__cta vpc__cta--ghost"
                >
                    How Vulnesis ranks risk
                    <VIcon
                        size="15"
                        icon="mdi-arrow-right"
                    />
                </a>
                <a
                    href="/resolve/register"
                    class="vpc__cta vpc__cta--solid"
                >
                    Get a free API key
                </a>
            </div>
        </header>

        <div
            class="vpc__lenses"
            role="radiogroup"
            aria-label="Advisory ordering"
        >
            <button
                v-for="(btn, i) in STRATEGY_BUTTONS"
                :key="btn.value"
                type="button"
                role="radio"
                class="vpc__lens"
                :class="{
                    'vpc__lens--active': strategy === btn.value,
                    'vpc__lens--default': btn.value === 'vulnetix',
                }"
                :aria-checked="strategy === btn.value"
                :tabindex="strategy === btn.value ? 0 : -1"
                :title="btn.blurb"
                @click="select(btn.value)"
                @keydown="onKeydown($event, i)"
            >
                <span class="vpc__lens-top">
                    <VIcon
                        :icon="btn.icon"
                        size="17"
                    />
                    <span class="vpc__lens-label">{{ btn.label }}</span>
                    <span
                        v-if="btn.value === 'vulnetix'"
                        class="vpc__badge"
                    >default</span>
                </span>
                <span class="vpc__lens-rule">{{ btn.rule }}</span>
            </button>
        </div>

        <p
            v-if="coverageNote"
            class="vpc__coverage"
        >
            <VIcon
                size="14"
                icon="mdi-information-outline"
            />
            {{ coverageNote }}
        </p>
    </section>
</template>

<style scoped lang="scss">
@use "@styles/marketing" as mk;

.vpc {
    display: flex;
    flex-direction: column;
    gap: 1rem;
    padding: 22px;
    border: 1px solid mk.$hair-soft;
    border-radius: 14px;
    background: var(--vx-white);
    color: var(--vx-ink);

    &__head {
        display: flex;
        align-items: flex-end;
        justify-content: space-between;
        gap: 1rem;
        flex-wrap: wrap;
    }

    &__eyebrow {
        display: block;
        margin-bottom: .3rem;
        color: mk.$mint-on-light;
        font-family: mk.$mono;
        font-size: 12px;
        letter-spacing: .12em;
        text-transform: uppercase;
    }

    &__headline {
        margin: 0;
        color: var(--vx-ink);
        font-family: mk.$display;
        font-size: 30px;
        font-weight: 400;
        line-height: 1.1;
    }

    &__accent { color: mk.$mint-on-light; }

    &__ctas {
        display: flex;
        gap: .5rem;
        flex-wrap: wrap;
    }

    &__cta {
        display: inline-flex;
        align-items: center;
        gap: .3rem;
        min-height: 40px;
        padding: 0 16px;
        border-radius: 10px;
        font-size: 14px;
        font-weight: 600;
        text-decoration: none;
        white-space: nowrap;
        transition: background .15s ease, border-color .15s ease, color .15s ease;

        &--ghost {
            border: 1px solid mk.$hair;
            color: var(--vx-ink);

            &:hover {
                border-color: var(--vx-mint-strong);
                color: mk.$mint-on-light;
            }
        }

        &--solid {
            border: 1px solid var(--vx-ink);
            background: var(--vx-ink);
            color: var(--vx-cream);

            &:hover { background: var(--vx-ink-2); }
        }
    }

    &__lenses {
        display: grid;
        grid-template-columns: repeat(4, 1fr);
        gap: .6rem;

        @media (max-width: 900px) { grid-template-columns: repeat(2, 1fr); }
        @media (max-width: 520px) { grid-template-columns: 1fr; }
    }

    &__lens {
        display: flex;
        flex-direction: column;
        gap: .4rem;
        padding: .85rem .95rem;
        border: 1px solid mk.$hair-soft;
        border-radius: 12px;
        background: var(--vx-white);
        color: var(--vx-ink);
        cursor: pointer;
        text-align: left;
        transition: border-color .15s ease, background .15s ease, color .15s ease;

        &:hover:not(&--active) {
            border-color: var(--vx-mint-strong);
        }

        &:focus-visible {
            outline: 2px solid var(--vx-mint-strong);
            outline-offset: 2px;
        }

        &--active {
            border-color: var(--vx-ink);
            background: var(--vx-ink);
            color: var(--vx-cream);

            .vpc__lens-rule { color: mk.$on-dark-body; }
            .vpc__badge {
                border-color: mk.mint(50%);
                color: var(--vx-mint);
            }
        }
    }

    &__lens-top {
        display: flex;
        align-items: center;
        gap: .4rem;
        flex-wrap: wrap;
    }

    &__lens-label {
        font-size: 15px;
        font-weight: 600;
        line-height: 1.2;
    }

    &__badge {
        padding: 2px 8px;
        border: 1px solid color-mix(in srgb, var(--vx-mint-strong) 45%, transparent);
        border-radius: 999px;
        color: mk.$mint-on-light;
        font-family: mk.$mono;
        font-size: 11px;
        letter-spacing: .12em;
        text-transform: uppercase;
    }

    &__lens-rule {
        color: var(--vx-fg-muted);
        font-family: mk.$mono;
        font-size: 12px;
        line-height: 1.4;
    }

    &__coverage {
        display: flex;
        align-items: center;
        gap: .35rem;
        margin: 0;
        color: var(--vx-fg-muted);
        font-size: 13px;
    }
}

@media (prefers-reduced-motion: reduce) {
    .vpc__lens,
    .vpc__cta { transition: none; }
}
</style>
