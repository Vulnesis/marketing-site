<script setup lang="ts">
import { highlightText } from './highlight-text'

interface Props {
    repository: {
        fullName: string
        orgId: string
        defaultBranch?: string
        source?: string
        licenseName?: string
        createdAt: number
    }
    searchTerm: string
}

const props = defineProps<Props>()

const emit = defineEmits<{
    select: [repository: Props['repository']]
}>()

const orgName = computed(() => {
    return props.repository.fullName.split('/')[0] || ''
})

const repoName = computed(() => {
    return props.repository.fullName.split('/')[1] || props.repository.fullName
})

const handleClick = () => {
    emit('select', props.repository)
}
</script>

<template>
    <VListItem
        :key="repository.fullName"
        @click="handleClick"
        class="search-result-repository"
    >
        <template #prepend>
            <VAvatar
                size="32"
                color="info"
                variant="tonal"
            >
                <VIcon
                    icon="mdi-source-repository"
                    size="18"
                />
            </VAvatar>
        </template>

        <VListItemTitle class="font-weight-medium">
            <span v-html="highlightText(repository.fullName, searchTerm)" />
        </VListItemTitle>

        <VListItemSubtitle class="d-flex align-center flex-wrap">
            <!-- Organization -->
            <VChip
                size="x-small"
                color="secondary"
                variant="outlined"
                class="me-2 mb-1"
            >
                <VIcon icon="mdi-account" size="10" class="me-1" />
                <span v-html="highlightText(orgName, searchTerm)" />
            </VChip>

            <!-- Default Branch -->
            <VChip
                v-if="repository.defaultBranch"
                size="x-small"
                color="success"
                variant="tonal"
                class="me-2 mb-1"
            >
                <VIcon icon="mdi-source-branch" size="10" class="me-1" />
                {{ repository.defaultBranch }}
            </VChip>

            <!-- License -->
            <VChip
                v-if="repository.licenseName"
                size="x-small"
                color="warning"
                variant="tonal"
                class="me-2 mb-1"
            >
                <VIcon icon="mdi-license" size="10" class="me-1" />
                <span v-html="highlightText(repository.licenseName, searchTerm)" />
            </VChip>

            <!-- Source -->
            <VChip
                v-if="repository.source"
                size="x-small"
                color="info"
                variant="outlined"
                class="me-2 mb-1"
            >
                <VIcon icon="mdi-source-repository" size="10" class="me-1" />
                <span v-html="highlightText(repository.source, searchTerm)" />
            </VChip>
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
.search-result-repository {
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