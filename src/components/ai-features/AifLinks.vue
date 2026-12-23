<script setup lang="ts">
// Text links under a section. A site path is a RouterLink; anything else opens
// in a new tab. Every click is counted against its target.
import { inject } from 'vue'
import { useGA4 } from '@shared/ga4-client'
import { MK_TONE_KEY } from '@shared/marketing-bands'

defineProps<{ links: { text: string, to: string }[] }>()

const ga4 = useGA4()
const onInk = inject(MK_TONE_KEY, 'cream') === 'ink'

const track = (to: string): void => {
    ga4.trackInteraction('cross_link_click', 'navigation', `ai_features:${to}`)
}
</script>

<template>
    <div
        class="links"
        :class="{ 'links--ink': onInk }"
    >
        <template
            v-for="l in links"
            :key="l.to"
        >
            <RouterLink
                v-if="l.to.startsWith('/')"
                :to="l.to"
                class="links__a"
                @click="track(l.to)"
            >
                {{ l.text }}
            </RouterLink>
            <a
                v-else
                :href="l.to"
                target="_blank"
                rel="noopener noreferrer"
                class="links__a"
                @click="track(l.to)"
            >{{ l.text }}</a>
        </template>
    </div>
</template>

<style scoped lang="scss">
@use "@styles/marketing" as mk;

.links {
    display: flex;
    flex-wrap: wrap;
    gap: 4px 28px;
}

.links__a {
    display: inline-flex;
    align-items: center;
    min-height: 44px;
    font-size: 15px;
    font-weight: 600;
    color: mk.$mint-on-light;
    text-decoration: underline;
    text-underline-offset: 4px;

    &:hover { color: var(--vx-ink); }
    &:focus-visible { outline: 2px solid var(--vx-mint-strong); outline-offset: 3px; }
}

.links--ink .links__a {
    color: var(--vx-mint);

    &:hover { color: var(--vx-sand); }
    &:focus-visible { outline-color: var(--vx-mint); }
}
</style>
