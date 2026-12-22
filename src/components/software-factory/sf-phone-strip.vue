<script setup lang="ts">
// A row of phone captures, each with a short caption. Each slot is an SfShots slot, so a
// capture that has not been published draws nothing, and its caption waits for the capture
// to load, so a missing file leaves no orphan caption. The phones sit side by side on a wide
// screen and wrap to two, then one, on a narrow one.
import { ref } from 'vue'
import SfShots from './sf-shots.vue'
import type { PixPhone } from '@shared/pix-pocket'

withDefaults(defineProps<{

    /** Phones in the order to draw them. */
    phones: PixPhone[]

    /** Captions in the light colour, for a dark band. */
    dark?: boolean
}>(), { dark: false })

const shown = ref<string[]>([])

const onShown = (stems: string[]): void => {
    shown.value = [...shown.value, ...stems]
}
</script>

<template>
    <div
        class="sfp"
        :class="[`sfp--${phones.length}`, { 'sfp--dark': dark }]"
    >
        <figure
            v-for="p in phones"
            :key="p.stem"
            class="sfp__phone"
            :class="{ 'is-shown': shown.includes(p.stem) }"
        >
            <SfShots
                :stems="[p.stem]"
                @shown="onShown"
            />
            <figcaption
                v-if="shown.includes(p.stem)"
                class="sfp__cap"
            >
                <strong>{{ p.lead }}</strong> {{ p.caption }}
            </figcaption>
        </figure>
    </div>
</template>

<style scoped lang="scss">
.sfp {
    display: grid;
    grid-template-columns: repeat(var(--sfp-cols, 4), minmax(0, 1fr));
    gap: 28px 22px;
    align-items: start;

    &--1 { --sfp-cols: 1; max-width: 340px; }
    &--2 { --sfp-cols: 2; max-width: 700px; }
    &--3 { --sfp-cols: 3; }

    @media (max-width: 1000px) { --sfp-cols: 2; }
    @media (max-width: 540px) { --sfp-cols: 1; }
}

.sfp--1, .sfp--2 { margin-inline: auto; }

// A figure whose capture never loaded takes no room in the grid.
.sfp__phone {
    margin: 0;

    &:not(.is-shown) { display: none; }
}

.sfp__cap {
    margin: 12px 0 0;
    font-size: 14px;
    line-height: 1.5;
    color: var(--vx-fg-muted);

    strong { color: inherit; font-weight: 600; }
}

.sfp--dark .sfp__cap { color: var(--vx-fg-on-dark-soft); }
</style>
