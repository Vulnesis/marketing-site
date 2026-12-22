<script setup lang="ts">
// The single avatar for a person across the site: Gravatar when the email has a
// registered image, otherwise the initial (or an mdi glyph). Gravatar is asked
// for `404` so a missing image raises a load error we can fall back from,
// never a broken image, never the generic silhouette unless asked for it.
import { computed, ref, watch } from 'vue'
import { useGravatarUrl } from '@/composables/useGravatar'

interface Props {

    /** The person's email, what Gravatar is keyed by. */
    email?: string | null

    /** Preferred label; only its first character is used, for the fallback. */
    displayName?: string | null

    /** Pixel size of the avatar box. */
    size?: number | string

    /** initial: first letter of the name/email · icon: mdi glyph. */
    fallback?: 'initial' | 'icon'

    /** Glyph used when fallback is 'icon' (or the initial is unavailable). */
    fallbackIcon?: string

    /** VAvatar colour, applied to the fallback. */
    color?: string

    /** VAvatar variant, applied to the fallback. */
    variant?: 'flat' | 'text' | 'elevated' | 'tonal' | 'outlined' | 'plain'
}

const props = withDefaults(defineProps<Props>(), {
    email: '',
    displayName: '',
    size: 36,
    fallback: 'initial',
    fallbackIcon: 'mdi-account',
    color: undefined,
    variant: undefined,
})

const failed = ref(false)

// Request at 2x for crisp rendering on high-DPI displays.
const requestSize = computed(() => Math.round(Number(props.size) || 36) * 2)
const gravatarUrl = useGravatarUrl(() => props.email, { size: requestSize.value })

watch(() => props.email, () => { failed.value = false })

const showImage = computed(() => !!gravatarUrl.value && !failed.value)

const initial = computed(() => {
    const source = (props.displayName || props.email || '').trim()

    return source ? source.charAt(0).toUpperCase() : ''
})

const showInitial = computed(() => props.fallback === 'initial' && !!initial.value)
const iconSize = computed(() => Math.round((Number(props.size) || 36) * 0.6))
</script>

<template>
    <VAvatar
        :size="size"
        :color="showImage ? undefined : color"
        :variant="showImage ? undefined : variant"
        class="user-avatar"
    >
        <VImg
            v-if="showImage"
            :src="gravatarUrl"
            :alt="displayName || email || 'Profile avatar'"
            cover
            @error="failed = true"
        />
        <span
            v-else-if="showInitial"
            class="user-avatar__initial"
        >{{ initial }}</span>
        <VIcon
            v-else
            :icon="fallbackIcon"
            :size="iconSize"
        />
    </VAvatar>
</template>

<style scoped>
.user-avatar__initial {
    font-weight: 700;
    line-height: 1;
    font-size: 0.9em;
}
</style>
