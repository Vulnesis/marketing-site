<script setup lang="ts">
import { comparisonRows, tierKeyOf, type ComparisonRow, type PricingProduct, type TierKey } from '@shared/pricing-catalogue'

interface Props {

    /** The four console tiers, already decorated with live prices, in order. */
    tiers: PricingProduct[]

    /** Slug currently loading a checkout, if any. */
    loadingSlug?: string | null

    /** The rows, with live prices (comparisonRowsFor); the catalogue's by default. */
    rows?: ComparisonRow[]
}
withDefaults(defineProps<Props>(), { loadingSlug: null, rows: () => comparisonRows })
defineEmits<{ (e: 'cta', product: PricingProduct): void }>()

function valueFor(values: Record<TierKey, string | boolean>, slug: string) {
    return values[tierKeyOf(slug)]
}
</script>

<template>
    <div class="ptable-wrap">
        <table class="ptable">
            <thead>
                <tr>
                    <th class="ptable__corner">
                        <span class="ptable__corner-label">Compare Vulnesis plans</span>
                    </th>
                    <th
                        v-for="t in tiers"
                        :key="t.slug"
                        class="ptable__head"
                        :class="`ptable__head--${t.style}`"
                    >
                        <span
                            v-if="t.badge"
                            class="ptable__badge"
                        >{{ t.badge }}</span>
                        <p class="ptable__tier-name">
                            {{ t.name }}
                        </p>
                        <div class="ptable__price">
                            <span class="ptable__amount">{{ t.price }}</span>
                            <span
                                v-if="t.period"
                                class="ptable__period"
                            >{{ t.period }}</span>
                        </div>
                        <p
                            v-if="t.priceDetail"
                            class="ptable__detail"
                        >
                            {{ t.priceDetail }}
                        </p>
                        <button
                            class="ptable__cta"
                            :class="`ptable__cta--${t.style}`"
                            :disabled="loadingSlug === t.slug"
                            @click="$emit('cta', t)"
                        >
                            <VProgressCircular
                                v-if="loadingSlug === t.slug"
                                indeterminate
                                size="16"
                                width="2"
                                class="me-2"
                            />
                            {{ loadingSlug === t.slug ? 'Redirecting…' : t.cta }}
                        </button>
                        <RouterLink
                            v-if="t.learnMore"
                            :to="t.learnMore"
                            class="ptable__more"
                        >
                            {{ t.learnMoreLabel ?? 'What it is and how it works' }}
                        </RouterLink>
                    </th>
                </tr>
            </thead>
            <tbody>
                <tr
                    v-for="row in rows"
                    :key="row.label"
                >
                    <th class="ptable__row-label">
                        {{ row.label }}
                        <span
                            v-if="row.note"
                            class="ptable__note"
                        >{{ row.note }}</span>
                    </th>
                    <td
                        v-for="t in tiers"
                        :key="t.slug"
                        class="ptable__cell"
                    >
                        <template v-if="typeof valueFor(row.values, t.slug) === 'boolean'">
                            <VIcon
                                v-if="valueFor(row.values, t.slug)"
                                icon="mdi-check"
                                size="18"
                                class="ptable__yes"
                                role="img"
                                aria-label="Included"
                            />
                            <VIcon
                                v-else
                                icon="mdi-minus"
                                size="18"
                                class="ptable__no"
                                role="img"
                                aria-label="Not included"
                            />
                        </template>
                        <span v-else>{{ valueFor(row.values, t.slug) }}</span>
                    </td>
                </tr>
            </tbody>
        </table>
    </div>
</template>

<style scoped lang="scss">
@use "@styles/marketing" as mk;

$card-border: mk.ink(10%);

.ptable-wrap {
    overflow-x: auto;
    border: 1px solid $card-border;
    border-radius: 16px;
    background: var(--vx-white);
}

.ptable {
    width: 100%;
    min-width: 760px;
    border-collapse: collapse;
}

.ptable__corner {
    width: 30%;
    text-align: left;
    vertical-align: bottom;
    padding: 24px 24px 28px;
}

.ptable__corner-label {
    font-family: mk.$display;
    font-size: 1.3rem;
    font-weight: 400;
    color: var(--vx-ink);
}

.ptable__head {
    position: relative;
    text-align: center;
    padding: 28px 18px 24px;
    border-left: 1px solid $card-border;
    vertical-align: top;

    &--pro { background: mk.ink(3%); }
    &--teams { background: mk.mint(6%); }
}

.ptable__badge {
    position: absolute;
    top: 0;
    left: 50%;
    transform: translateX(-50%);
    background: var(--vx-ink-2);
    color: var(--vx-white);
    font-size: 0.54rem;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.08em;
    padding: 4px 12px;
    border-radius: 0 0 7px 7px;

    .ptable__head--teams & { background: var(--vx-mint); color: var(--vx-ink); }
}

.ptable__tier-name {
    font-size: 0.72rem;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.1em;
    color: mk.ink(52%);
    margin: 6px 0 10px;
}

.ptable__price {
    display: flex;
    align-items: baseline;
    justify-content: center;
    gap: 4px;
}

.ptable__amount {
    font-family: mk.$display;
    font-size: 1.9rem;
    font-weight: 400;
    color: var(--vx-ink);
    line-height: 1;
}

.ptable__period {
    font-size: 0.7rem;
    color: mk.ink(45%);
}

.ptable__detail {
    font-size: 0.7rem;
    color: mk.$mint-on-light;
    font-weight: 600;
    margin: 4px 0 14px;
    min-height: 1em;
}

.ptable__cta {
    width: 100%;
    padding: 9px 12px;
    border: none;
    border-radius: 8px;
    font-size: 0.78rem;
    font-weight: 600;
    cursor: pointer;
    background: var(--vx-white);
    color: var(--vx-ink);
    border: 1px solid $card-border;
    transition: all 0.2s ease;

    &:hover:not(:disabled) {
        border-color: var(--vx-ink);
    }

    &:disabled { opacity: 0.7; cursor: wait; }

    &--pro { background: var(--vx-ink-2); color: var(--vx-white); border-color: var(--vx-ink); }
    &--teams { background: var(--vx-mint); color: var(--vx-ink); border-color: var(--vx-mint); }
}

.ptable__more {
    display: block;
    margin-top: 8px;
    font-size: 0.74rem;
    font-weight: 500;
    color: var(--vx-ink);
    text-decoration: underline;
    text-underline-offset: 3px;
}

.ptable__row-label {
    text-align: left;
    font-weight: 500;
    font-size: 0.83rem;
    color: mk.ink(78%);
    padding: 14px 24px;
    border-top: 1px solid $card-border;
}

.ptable__note {
    display: block;
    margin-top: 2px;
    font-weight: 400;
    font-size: 0.74rem;
    color: var(--vx-fg-muted);
}

.ptable__cell {
    text-align: center;
    font-size: 0.82rem;
    color: var(--vx-ink-80);
    padding: 14px 18px;
    border-top: 1px solid $card-border;
    border-left: 1px solid $card-border;

    tr:hover & { background: mk.mint(3%); }
}

.ptable__yes { color: mk.$mint-on-light; }
.ptable__no { color: mk.ink(22%); }
</style>
