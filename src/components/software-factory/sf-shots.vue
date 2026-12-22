<script setup lang="ts">
// A slot for Software Factory console captures (`.repo/software-factory.md`, Marketing
// screenshots). The files live in the marketing bucket as `<stem>-<theme>.webp`, and each
// spec in SF_SHOTS lists the themes that have a real capture. The component still asks the
// browser whether a listed file loads, and only then draws the shot, so it draws the default
// slot (a diagram from this page) or nothing at all: never a broken image and never an empty
// frame. A stem with one theme is pinned to it on every page theme (a dark capture is never
// inverted into a light one) and has no Light and Dark switch; the switch appears only when
// both captures load.
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import MarketingShot from '@/components/marketing/marketing-shot.vue'
import { SF_SHOTS, shotUrl, type SfShotSpec } from '@shared/software-factory'

type ShotTheme = SfShotSpec['themes'][number]

const props = withDefaults(defineProps<{

    /** Stems from the catalogue, in the order to draw them. */
    stems: string[]

    /** The specs to look the stems up in. Safe Harbour passes SH_SHOTS (`@shared/safe-harbour-marketing`). */
    catalog?: SfShotSpec[]
    eager?: boolean
}>(), { eager: false, catalog: () => SF_SHOTS })

const emit = defineEmits<{ shown: [stems: string[]] }>()

const specs = computed<SfShotSpec[]>(() => props.stems.map(stem => props.catalog.find(s => s.stem === stem)).filter((s): s is SfShotSpec => !!s))
const loaded = ref<Record<string, ShotTheme[]>>({})
let alive = true

const probe = (url: string): Promise<boolean> => new Promise<boolean>(resolve => {
    if (typeof Image === `undefined`) {
        resolve(false)

        return
    }

    const img = new Image()

    img.onload = (): void => resolve(true)
    img.onerror = (): void => resolve(false)
    img.src = url
})

onMounted(async () => {
    await Promise.all(specs.value.map(async s => {
        const found: ShotTheme[] = []

        for (const theme of s.themes) {
            if (!alive) return
            if (await probe(shotUrl(s.stem, theme))) found.push(theme)
        }

        if (alive && found.length) loaded.value = { ...loaded.value, [s.stem]: found }
    }))

    if (alive && Object.keys(loaded.value).length) emit(`shown`, Object.keys(loaded.value))
})

onBeforeUnmount(() => {
    alive = false
})

const shown = computed<SfShotSpec[]>(() => specs.value.filter(s => loaded.value[s.stem]?.length))
const themesOf = (s: SfShotSpec): ShotTheme[] => loaded.value[s.stem] ?? []
</script>

<template>
    <div
        v-if="shown.length"
        class="sfsh"
        data-sf-shots
    >
        <div
            v-for="s in shown"
            :key="s.stem"
            class="sfsh__item"
            :class="{ 'sfsh__item--portrait': s.height > s.width }"
        >
            <MarketingShot
                :name="s.stem"
                :alt="s.alt"
                :width="s.width"
                :height="s.height"
                :frame="s.frame ?? 'window'"
                :switchable="themesOf(s).length > 1"
                :theme="themesOf(s).length > 1 ? 'auto' : themesOf(s)[0]"
                :eager="eager"
            />
        </div>
    </div>
    <slot v-else />
</template>

<style scoped lang="scss">
.sfsh {
    display: grid;
    gap: 24px;
    grid-template-columns: minmax(0, 1fr);
}

// A phone capture is taller than it is wide, so it keeps a phone's width instead of filling the column.
.sfsh__item--portrait {
    width: 100%;
    max-width: 340px;
    margin-inline: auto;
}
</style>
