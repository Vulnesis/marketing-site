<script setup lang="ts">
// The foot of a stepped archive list: how many are left, and the next step.
defineProps<{ next: number; left: number; total: number }>()
defineEmits<{ more: [] }>()
</script>

<template>
    <div
        v-if="left"
        class="archive-more"
    >
        <VBtn
            variant="outlined"
            @click="$emit('more')"
        >
            Show {{ next }} more
        </VBtn>
        <span>{{ left.toLocaleString('en') }} of {{ total.toLocaleString('en') }} advisories not shown yet</span>
    </div>
</template>

<style scoped lang="scss">
.archive-more {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: center;
    gap: .75rem 1rem;
    color: var(--vx-fg-muted);
}
</style>
