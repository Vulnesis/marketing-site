<script setup lang="ts">
import { highlightText } from './highlight-text'

interface Props {
    policy: {
        uuid: string
        name: string
        description?: string
        enabled: boolean
        isSystem: boolean
    }
    searchTerm: string
}

const props = defineProps<Props>()

const emit = defineEmits<{
    select: [policy: Props['policy']]
}>()

const handleClick = () => {
    emit('select', props.policy)
}
</script>

<template>
    <VListItem
        :key="policy.uuid"
        @click="handleClick"
        class="search-result-policy"
    >
        <template #prepend>
            <VAvatar
                size="32"
                color="secondary"
                variant="tonal"
            >
                <VIcon
                    icon="mdi-file-certificate"
                    size="18"
                />
            </VAvatar>
        </template>

        <VListItemTitle class="font-weight-medium">
            <span v-html="highlightText(policy.name, searchTerm)" />
        </VListItemTitle>

        <VListItemSubtitle class="d-flex align-center flex-wrap">
            <!-- Policy Type -->
            <VChip
                size="x-small"
                :color="policy.isSystem ? 'primary' : 'success'"
                variant="tonal"
                class="me-2 mb-1"
            >
                {{ policy.isSystem ? 'Built-in Policy' : 'Custom Policy' }}
            </VChip>

            <!-- Status -->
            <VChip
                size="x-small"
                :color="policy.enabled ? 'success' : 'error'"
                variant="tonal"
                class="me-2 mb-1"
            >
                <VIcon
                    :icon="policy.enabled ? 'mdi-check-circle' : 'mdi-cancel'"
                    size="10"
                    class="me-1"
                />
                {{ policy.enabled ? 'Active' : 'Disabled' }}
            </VChip>

            <!-- Description (truncated) -->
            <span
                v-if="policy.description"
                class="text-caption text-medium-emphasis"
                style="max-width: 300px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;"
            >
                <span v-html="highlightText(policy.description, searchTerm)" />
            </span>
        </VListItemSubtitle>

        <template #append>
            <VIcon
                icon="mdi-chevron-right"
                size="small"
                class="text-medium-emphasis"
            />
        </template>
    </VListItem>
</template>

<style lang="scss" scoped>
.search-result-policy {
    :deep(.search-highlight) {
        background-color: rgba(var(--v-theme-primary), 0.2);
        padding: 1px 2px;
        border-radius: 2px;
        font-weight: 600;
    }

    &:hover {
        background-color: rgba(var(--v-theme-primary), 0.04);
    }
}
</style>