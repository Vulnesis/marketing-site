<script setup lang="ts">
// The "refreshing behind stale data" cue: a small pulsing dot in a widget's
// header. Decorative, so it is hidden from assistive tech, the frame carries
// aria-busy instead.
defineProps<{
    title?: string
}>()
</script>

<template>
    <span
        class="pulse-dot"
        aria-hidden="true"
        :title="title"
    />
</template>

<style scoped>
.pulse-dot {
    flex: none;
    width: 7px;
    height: 7px;
    border-radius: 50%;
    background: var(--vx-busy-fg);
    animation: dotPulse 2s ease-in-out infinite;
}

@keyframes dotPulse {
    0%, 100% { opacity: 1; }
    50% { opacity: 0.3; }
}

@media (prefers-reduced-motion: reduce) {
    .pulse-dot { animation: none; opacity: 0.75; }
}
</style>
