<script setup lang="ts">
// The persona pills are toggle buttons (aria-pressed), one pressed at a time; the
// recommendation they choose is drawn by the page under them.
import { personas, personaById } from '@shared/pricing-catalogue'
import { PRICING_PERSONAS } from '@shared/pricing-faq'
import { computed } from 'vue'

interface Props {
    modelValue: string
}
const props = defineProps<Props>()

const emit = defineEmits<{
    (e: 'update:modelValue', value: string): void
}>()

const active = computed(() => personaById(props.modelValue) ?? personas[0])

function select(id: string) {
    emit('update:modelValue', id)
}
</script>

<template>
    <div
        class="personas"
        role="group"
        aria-labelledby="pricing-personas-heading"
    >
        <p class="personas__label">
            {{ PRICING_PERSONAS.label }}
        </p>
        <h2
            id="pricing-personas-heading"
            class="personas__heading"
        >
            {{ PRICING_PERSONAS.h2 }}
        </h2>

        <div class="personas__pills">
            <button
                v-for="p in personas"
                :key="p.id"
                type="button"
                class="personas__pill"
                :class="{ 'personas__pill--active': p.id === modelValue }"
                :aria-pressed="p.id === modelValue"
                @click="select(p.id)"
            >
                <VIcon
                    :icon="p.icon"
                    size="18"
                    class="personas__pill-icon"
                    aria-hidden="true"
                />
                {{ p.label }}
            </button>
        </div>

        <p
            v-if="active"
            class="personas__blurb"
            aria-live="polite"
        >
            {{ active.blurb }}
        </p>
    </div>
</template>

<style scoped lang="scss">
@use "@styles/marketing" as mk;


.personas {
    margin-top: 64px;
}

.personas__label {
    font-family: mk.$mono;
    font-size: 0.72rem;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.14em;
    color: mk.$mint-on-light;
    margin: 0 0 16px;
}

.personas__heading {
    font-family: mk.$display;
    font-size: clamp(1.6rem, 3vw, 2.2rem);
    font-weight: 400;
    color: var(--vx-ink);
    line-height: 1.15;
    margin: 0 0 24px;
    max-width: 720px;
}

.personas__pills {
    display: flex;
    flex-wrap: wrap;
    gap: 10px;
    margin-bottom: 24px;
}

.personas__pill {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    padding: 10px 18px;
    border: 1px solid mk.ink(12%);
    border-radius: 999px;
    background: var(--vx-white);
    color: mk.ink(78%);
    font-size: 0.88rem;
    font-weight: 600;
    cursor: pointer;
    transition: all 0.18s ease;

    &:hover {
        border-color: mk.$mint-on-light;
        color: var(--vx-ink);
    }

    &:focus-visible {
        outline: 2px solid mk.$mint-on-light;
        outline-offset: 2px;
    }

    &--active {
        background: var(--vx-ink-2);
        border-color: var(--vx-ink);
        color: var(--vx-white);
    }
}

.personas__pill-icon {
    flex-shrink: 0;
}

.personas__blurb {
    font-size: 1rem;
    color: var(--vx-fg-muted);
    line-height: 1.7;
    margin: 0 0 24px;
    max-width: 760px;
}
</style>
