<script setup lang="ts">
import { highlightText } from './highlight-text'

import { timeAgo } from '@shared/utils'

interface Props {
    artifact: {
        uuid: string
        type: string
        source?: string
        repoName?: string
        version?: string
        createdAt: number
    }
    searchTerm: string
}

const props = defineProps<Props>()

const emit = defineEmits<{
    select: [artifact: Props['artifact']]
}>()

const getArtifactTypeColor = (type: string): string => {
    switch (type.toLowerCase()) {
    case 'spdx': return 'info'
    case 'cyclonedx': return 'success'
    case 'sarif': return 'warning'
    default: return 'secondary'
    }
}

const getArtifactTypeIcon = (type: string): string => {
    switch (type.toLowerCase()) {
    case 'spdx': return 'mdi-package-variant'
    case 'cyclonedx': return 'mdi-package-variant-closed'
    case 'sarif': return 'mdi-shield-search'
    default: return 'mdi-file-document'
    }
}

const getArtifactTypeName = (type: string): string => {
    switch (type.toLowerCase()) {
    case 'spdx': return 'SPDX SBOM'
    case 'cyclonedx': return 'CycloneDX SBOM'
    case 'sarif': return 'SARIF Report'
    default: return type.toUpperCase()
    }
}

const handleClick = () => {
    emit('select', props.artifact)
}
</script>

<template>
    <VListItem
        :key="artifact.uuid"
        @click="handleClick"
        class="search-result-artifact"
    >
        <template #prepend>
            <VAvatar
                size="32"
                :color="getArtifactTypeColor(artifact.type)"
                variant="tonal"
            >
                <VIcon
                    :icon="getArtifactTypeIcon(artifact.type)"
                    size="18"
                />
            </VAvatar>
        </template>

        <VListItemTitle class="font-weight-medium">
            {{ getArtifactTypeName(artifact.type) }}
        </VListItemTitle>

        <VListItemSubtitle class="d-flex align-center flex-wrap">
            <!-- Repository -->
            <VChip
                v-if="artifact.repoName"
                size="x-small"
                color="primary"
                variant="outlined"
                class="me-2 mb-1"
            >
                <VIcon icon="mdi-source-repository" size="10" class="me-1" />
                <span v-html="highlightText(artifact.repoName, searchTerm)" />
            </VChip>

            <!-- Version -->
            <VChip
                v-if="artifact.version"
                size="x-small"
                color="secondary"
                variant="outlined"
                class="me-2 mb-1"
            >
                <VIcon icon="mdi-tag" size="10" class="me-1" />
                <span v-html="highlightText(artifact.version, searchTerm)" />
            </VChip>

            <!-- Source -->
            <VChip
                v-if="artifact.source"
                size="x-small"
                color="info"
                variant="tonal"
                class="me-2 mb-1"
            >
                <span v-html="highlightText(artifact.source, searchTerm)" />
            </VChip>

            <!-- Created time -->
            <span class="text-caption text-medium-emphasis">
                {{ timeAgo(artifact.createdAt) }}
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
.search-result-artifact {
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