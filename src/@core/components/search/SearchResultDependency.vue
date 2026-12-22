<script setup lang="ts">
import { highlightText } from './highlight-text'

interface Props {
    dependency: {
        uuid: string
        name: string
        version: string
        packageEcosystem: string
        license?: string
    }
    searchTerm: string
}

const props = defineProps<Props>()

const emit = defineEmits<{
    select: [dependency: Props['dependency']]
}>()

const getEcosystemIcon = (ecosystem: string): string => {
    switch (ecosystem.toLowerCase()) {
    case 'npm': return 'mdi-nodejs'
    case 'pypi': return 'mdi-language-python'
    case 'maven': return 'mdi-language-java'
    case 'nuget': return 'mdi-dot-net'
    case 'go': return 'mdi-language-go'
    case 'cargo': return 'mdi-language-rust'
    case 'composer': return 'mdi-language-php'
    case 'rubygems': return 'mdi-language-ruby'
    default: return 'mdi-package'
    }
}

const getEcosystemColor = (ecosystem: string): string => {
    switch (ecosystem.toLowerCase()) {
    case 'npm': return 'success'
    case 'pypi': return 'warning'
    case 'maven': return 'error'
    case 'nuget': return 'secondary'
    case 'go': return 'info'
    case 'cargo': return 'primary'
    case 'composer': return 'secondary'
    case 'rubygems': return 'error'
    default: return 'surface-variant'
    }
}

const handleClick = () => {
    emit('select', props.dependency)
}
</script>

<template>
    <VListItem
        :key="dependency.uuid"
        @click="handleClick"
        class="search-result-dependency"
    >
        <template #prepend>
            <VAvatar
                size="32"
                :color="getEcosystemColor(dependency.packageEcosystem)"
                variant="tonal"
            >
                <VIcon
                    :icon="getEcosystemIcon(dependency.packageEcosystem)"
                    size="18"
                />
            </VAvatar>
        </template>

        <VListItemTitle class="font-weight-medium">
            <span v-html="highlightText(dependency.name, searchTerm)" />
            <VChip
                size="x-small"
                color="primary"
                variant="outlined"
                class="ms-2"
            >
                {{ dependency.version }}
            </VChip>
        </VListItemTitle>

        <VListItemSubtitle class="d-flex align-center">
            <VChip
                size="x-small"
                :color="getEcosystemColor(dependency.packageEcosystem)"
                variant="tonal"
                class="me-2"
            >
                {{ dependency.packageEcosystem }}
            </VChip>
            <span v-if="dependency.license" class="text-caption text-medium-emphasis">
                {{ dependency.license }}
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
.search-result-dependency {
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