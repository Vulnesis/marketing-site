<script setup>
import { useTheme } from 'vuetify'

const props = defineProps({
    themes: {
        type: Array,
        required: true,
    },
})

const {
    name: themeName,
    global: globalTheme,
} = useTheme()

const {
    state: currentThemeName,
    next: getNextThemeName,
    index: currentThemeIndex,
} = useCycleList(props.themes.map(t => t.name), { initialValue: themeName })

const changeTheme = () => {
    globalTheme.name.value = getNextThemeName()
}

// Update icon if theme is changed from other sources
watch(() => globalTheme.name.value, val => {
    currentThemeName.value = val
})
</script>

<template>
    <IconBtn
        @click="changeTheme"
        :aria-label="`Switch theme, current theme is ${currentThemeName}`"
        role="button"
    >
        <VIcon
            :icon="props.themes[currentThemeIndex].icon"
            aria-hidden="true"
        />
        <VTooltip
            activator="parent"
            open-delay="1000"
            scroll-strategy="close"
        >
            <span class="text-capitalize">{{ currentThemeName }} theme</span>
        </VTooltip>
        <span class="sr-only">Current theme: {{ currentThemeName }}</span>
    </IconBtn>
</template>
