<script setup lang="ts">
import type { PricingProduct } from '@shared/pricing-catalogue'

interface Props {
    product: PricingProduct
    loading?: boolean
    featured?: boolean
}
defineProps<Props>()
defineEmits<{ (e: 'cta', product: PricingProduct): void }>()
</script>

<template>
    <article
        class="pcard"
        :class="[`pcard--${product.style}`, { 'pcard--featured': featured }]"
    >
        <span
            v-if="product.badge"
            class="pcard__badge"
        >{{ product.badge }}</span>
        <div
            v-if="product.highlight"
            class="pcard__highlight"
            role="note"
        >
            <VIcon
                icon="mdi-shield-check-outline"
                size="16"
            />
            {{ product.highlight }}
        </div>
        <div class="pcard__inner">
            <p class="pcard__name">
                {{ product.name }}
            </p>
            <p
                v-if="product.pricePrefix"
                class="pcard__prefix"
            >
                {{ product.pricePrefix }}
            </p>
            <div class="pcard__price">
                <span class="pcard__amount">{{ product.price }}</span>
                <span
                    v-if="product.period"
                    class="pcard__period"
                >{{ product.period }}</span>
            </div>
            <p
                v-if="product.priceDetail"
                class="pcard__detail"
            >
                {{ product.priceDetail }}
            </p>
            <p class="pcard__desc">
                {{ product.desc }}
            </p>
            <ul
                v-if="product.features.length"
                class="pcard__features"
            >
                <li
                    v-for="f in product.features"
                    :key="f"
                    class="pcard__feature"
                >
                    <VIcon
                        icon="mdi-check"
                        size="17"
                        class="pcard__check"
                    />
                    {{ f }}
                </li>
            </ul>
            <p
                v-if="product.note"
                class="pcard__note"
            >
                {{ product.note }}
            </p>
            <div class="pcard__cta-wrap">
                <button
                    class="pcard__cta"
                    :disabled="loading"
                    @click="$emit('cta', product)"
                >
                    <VProgressCircular
                        v-if="loading"
                        indeterminate
                        size="17"
                        width="2"
                        class="me-2"
                    />
                    <template v-if="loading">
                        Redirecting…
                    </template>
                    <template v-else>
                        {{ product.cta }}
                    </template>
                </button>
                <a
                    v-if="product.learnMore && /^https?:/.test(product.learnMore)"
                    :href="product.learnMore"
                    target="_blank"
                    rel="noopener noreferrer"
                    class="pcard__more"
                >
                    {{ product.learnMoreLabel ?? 'What it is and how it works' }}
                </a>
                <RouterLink
                    v-else-if="product.learnMore"
                    :to="product.learnMore"
                    class="pcard__more"
                >
                    {{ product.learnMoreLabel ?? 'What it is and how it works' }}
                </RouterLink>
            </div>
        </div>
    </article>
</template>

<style scoped lang="scss">
@use "@styles/marketing" as mk;

$card-border: mk.ink(8%);

.pcard {
    position: relative;
    background: var(--vx-white);
    border: 1px solid $card-border;
    border-radius: 16px;
    transition: box-shadow 0.3s ease, transform 0.3s ease;

    &:hover {
        box-shadow: 0 8px 32px mk.ink(8%);
    }
}

.pcard--featured {
    box-shadow: 0 12px 40px mk.ink(10%);
}

.pcard__highlight {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 6px;
    padding: 8px 14px;
    background: var(--vx-mint);
    color: var(--vx-ink);
    font-size: 0.78rem;
    font-weight: 700;
    letter-spacing: 0.02em;
    border-radius: 15px 15px 0 0;
}

.pcard__more {
    display: block;
    margin-top: 10px;
    text-align: center;
    font-size: 0.8rem;
    color: var(--vx-ink);
    text-decoration: underline;
    text-underline-offset: 3px;
}

.pcard--pro {
    border-color: var(--vx-ink);
    border-width: 2px;
}

.pcard--teams,
.pcard--feed {
    border-color: mk.$mint-on-light;
    border-width: 2px;
}

.pcard--enterprise {
    background: var(--vx-ink-2);

    .pcard__name,
    .pcard__period { color: rgba(255, 255, 255, 0.5); }
    .pcard__amount { color: var(--vx-white); }
    .pcard__desc { color: rgba(255, 255, 255, 0.55); }
    .pcard__feature { color: rgba(255, 255, 255, 0.72); }
    .pcard__check { color: var(--vx-mint); }

    &:hover { box-shadow: 0 12px 40px mk.ink(30%); }
}

.pcard__inner {
    padding: 30px 26px 26px;
    display: flex;
    flex-direction: column;
    height: 100%;
}

.pcard--featured .pcard__inner {
    padding: 40px 34px 34px;
}

.pcard__badge {
    position: absolute;
    top: -1px;
    right: 20px;
    background: var(--vx-ink-2);
    color: var(--vx-white);
    font-size: 0.56rem;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.08em;
    padding: 6px 12px;
    border-radius: 0 0 8px 8px;

    .pcard--teams &,
    .pcard--feed & { background: var(--vx-mint); color: var(--vx-ink); }
}

.pcard__name {
    font-size: 0.72rem;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.1em;
    color: mk.ink(52%);
    margin: 0 0 14px;
}

.pcard__prefix {
    font-size: 0.78rem;
    color: mk.ink(52%);
    margin: 0 0 4px;

    .pcard--enterprise & { color: rgba(255, 255, 255, 0.5); }
}

.pcard__price {
    display: flex;
    align-items: baseline;
    gap: 4px;
    margin-bottom: 8px;
}

.pcard__amount {
    font-family: mk.$display;
    font-size: 2.4rem;
    font-weight: 400;
    color: var(--vx-ink);
    line-height: 1;
}

.pcard--featured .pcard__amount {
    font-size: 3rem;
}

.pcard__period {
    font-size: 0.85rem;
    color: mk.ink(52%);
}

.pcard__detail {
    font-size: 0.76rem;
    color: mk.$mint-on-light;
    font-weight: 600;
    margin: 0 0 12px;
}

.pcard__desc {
    font-size: 0.85rem;
    color: mk.ink(52%);
    line-height: 1.6;
    margin: 0 0 20px;
}

.pcard__features {
    list-style: none;
    padding: 0;
    margin: 0 0 24px;
    flex: 1;
}

.pcard__note {
    font-size: 0.74rem;
    color: var(--vx-fg-muted);
    line-height: 1.5;
    margin: -12px 0 20px;
}

.pcard__feature {
    display: flex;
    align-items: flex-start;
    gap: 8px;
    font-size: 0.82rem;
    color: mk.ink(78%);
    line-height: 1.5;
    padding: 5px 0;
}

.pcard__check {
    flex-shrink: 0;
    margin-top: 2px;
    color: mk.$mint-on-light;
}

.pcard__cta-wrap {
    margin-top: auto;
}

.pcard__cta {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 100%;
    padding: 12px 18px;
    border: none;
    border-radius: 10px;
    font-size: 0.86rem;
    font-weight: 600;
    color: var(--vx-ink);
    background: var(--vx-mint);
    cursor: pointer;
    transition: opacity 0.2s ease, transform 0.2s ease;

    &:hover:not(:disabled) {
        opacity: 0.92;
        transform: translateY(-1px);
    }

    &:disabled {
        opacity: 0.7;
        cursor: wait;
    }

    .pcard--community & { background: var(--vx-ink-2); color: var(--vx-white); }

    .pcard--enterprise & {
        color: var(--vx-white);
        background: rgba(255, 255, 255, 0.1);
        border: 1px solid rgba(255, 255, 255, 0.22);

        &:hover:not(:disabled) { background: rgba(255, 255, 255, 0.16); }
    }
}
</style>
