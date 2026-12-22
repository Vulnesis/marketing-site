<script setup lang="ts">
import { highlightText } from './highlight-text'

interface Props {
    campaign: {
        uuid: string
        name: string
        description?: string
        deadline?: number
        ownerEmail?: string
    }
    searchTerm: string
}

const props = defineProps<Props>()

const emit = defineEmits<{
    select: [campaign: Props['campaign']]
}>()

const isDeadlineClose = computed(() => {
    if (!props.campaign.deadline) return false
    const deadlineDate = new Date(props.campaign.deadline)
    const now = new Date()
    const daysUntilDeadline = Math.ceil((deadlineDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24))
    
    return daysUntilDeadline <= 7 && daysUntilDeadline >= 0
})

const isOverdue = computed(() => {
    if (!props.campaign.deadline) return false
    const deadlineDate = new Date(props.campaign.deadline)
    const now = new Date()
    
    return deadlineDate < now
})

const formatDeadline = (timestamp: number): string => {
    return new Date(timestamp).toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
    })
}

const getDeadlineColor = (): string => {
    if (isOverdue.value) return 'error'
    if (isDeadlineClose.value) return 'warning'
    
    return 'success'
}

const handleClick = () => {
    emit('select', props.campaign)
}
</script>

<template>
    <VListItem
        :key="campaign.uuid"
        @click="handleClick"
        class="search-result-campaign"
    >
        <template #prepend>
            <VAvatar
                size="32"
                color="warning"
                variant="tonal"
            >
                <VIcon
                    icon="mdi-bullhorn"
                    size="18"
                />
            </VAvatar>
        </template>

        <VListItemTitle class="font-weight-medium">
            <span v-html="highlightText(campaign.name, searchTerm)" />
        </VListItemTitle>

        <VListItemSubtitle class="d-flex align-center flex-wrap">
            <!-- Owner -->
            <VChip
                v-if="campaign.ownerEmail"
                size="x-small"
                color="primary"
                variant="outlined"
                class="me-2 mb-1"
            >
                <VIcon icon="mdi-account-supervisor" size="10" class="me-1" />
                <span v-html="highlightText(campaign.ownerEmail, searchTerm)" />
            </VChip>

            <!-- Deadline -->
            <VChip
                v-if="campaign.deadline"
                size="x-small"
                :color="getDeadlineColor()"
                variant="tonal"
                class="me-2 mb-1"
            >
                <VIcon
                    :icon="isOverdue ? 'mdi-calendar-alert' : 'mdi-calendar-end'"
                    size="10"
                    class="me-1"
                />
                {{ formatDeadline(campaign.deadline) }}
                <span v-if="isOverdue" class="ms-1">(Overdue)</span>
                <span v-else-if="isDeadlineClose" class="ms-1">(Due Soon)</span>
            </VChip>

            <!-- Description (truncated) -->
            <span
                v-if="campaign.description"
                class="text-caption text-medium-emphasis"
                style="max-width: 250px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;"
            >
                <span v-html="highlightText(campaign.description, searchTerm)" />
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
.search-result-campaign {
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