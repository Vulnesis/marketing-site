<script setup lang="ts">
import { computed } from 'vue'
import { stixTools } from './stix-tools'

interface Props {
    currentSlug: string
}

const props = defineProps<Props>()

const others = computed(() => stixTools.filter(t => t.slug !== props.currentSlug))
</script>

<template>
    <section class="stix-related">
        <VContainer>
            <p class="stix-related__eyebrow">Same feeds, other tools</p>
            <h2 class="stix-related__heading">Integration guides for the rest of your stack</h2>
            <div class="stix-related__grid">
                <RouterLink
                    v-for="t in others"
                    :key="t.slug"
                    :to="`/integrations/stix/${t.slug}`"
                    class="stix-related__tile"
                >
                    <VIcon :icon="t.icon" size="20" class="stix-related__tile-icon" />
                    <div>
                        <span class="stix-related__tile-name">{{ t.name }}</span>
                        <span class="stix-related__tile-cat">{{ t.category }}</span>
                    </div>
                </RouterLink>
            </div>
            <p class="stix-related__hub">
                <RouterLink to="/integrations/stix" class="stix-related__hub-link">All STIX feed integrations →</RouterLink>
            </p>
        </VContainer>
    </section>
</template>

<style scoped lang="scss">
@use "@styles/marketing" as mk;

.stix-related {
    padding: 64px 0;
}

.stix-related__eyebrow {
    font-family: mk.$mono;
    font-size: 0.7rem;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.14em;
    color: mk.$mint-on-light;
    margin: 0 0 12px;
}

.stix-related__heading {
    font-family: mk.$display;
    font-size: clamp(1.7rem, 3.5vw, 2.3rem);
    font-weight: 400;
    color: var(--vx-ink);
    margin: 0 0 28px;
}

.stix-related__grid {
    display: grid;
    grid-template-columns: repeat(4, 1fr);
    gap: 0.9rem;

    @media (max-width: 1080px) { grid-template-columns: repeat(3, 1fr); }
    @media (max-width: 860px) { grid-template-columns: repeat(2, 1fr); }
    @media (max-width: 560px) { grid-template-columns: 1fr; }
}

.stix-related__tile {
    display: flex;
    align-items: flex-start;
    gap: 12px;
    background: var(--vx-white);
    border: 1px solid mk.ink(10%);
    border-radius: 12px;
    padding: 16px 18px;
    text-decoration: none;
    transition: border-color 0.2s, transform 0.2s, box-shadow 0.2s;

    &:hover {
        border-color: color-mix(in srgb, mk.$mint-on-light 50%, transparent);
        transform: translateY(-2px);
        box-shadow: 0 8px 24px mk.ink(8%);
    }
}

.stix-related__tile-icon {
    color: mk.$mint-on-light;
    flex-shrink: 0;
    margin-top: 2px;
}

.stix-related__tile-name {
    display: block;
    font-size: 0.92rem;
    font-weight: 700;
    color: var(--vx-ink);
}

.stix-related__tile-cat {
    display: block;
    font-size: 0.7rem;
    text-transform: uppercase;
    letter-spacing: 0.08em;
    color: mk.ink(45%);
    margin-top: 2px;
}

.stix-related__hub {
    margin: 24px 0 0;
}

.stix-related__hub-link {
    color: mk.$mint-on-light;
    font-weight: 600;
    font-size: 0.95rem;
    text-decoration: none;
    border-bottom: 1px solid color-mix(in srgb, mk.$mint-on-light 35%, transparent);

    &:hover { opacity: 0.85; }
}
</style>
