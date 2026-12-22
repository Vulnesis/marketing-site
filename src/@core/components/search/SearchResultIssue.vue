<script setup lang="ts">
import { highlightText } from './highlight-text'

interface Props {
    issue: {
        uuid: string
        detectionTitle: string
        aliases?: string | string[]
        confidenceLevel?: string
        customCvssScore?: string
        repoName?: string
    }
    searchTerm: string
}

const props = defineProps<Props>()

const emit = defineEmits<{
    select: [issue: Props['issue']]
}>()

const getSeverityColor = (level: string): string => {
    switch (level?.toLowerCase()) {
    case 'critical': return 'error'
    case 'high': return 'warning'
    case 'medium': return 'orange'
    case 'low': return 'success'
    default: return 'secondary'
    }
}

const getSeverityFromCvss = (score: string): string => {
    const numScore = parseFloat(score)
    if (numScore >= 9.0) return 'critical'
    if (numScore >= 7.0) return 'high'
    if (numScore >= 4.0) return 'medium'
    if (numScore > 0) return 'low'
    
    return 'info'
}

const parsedAliases = computed(() => {
    if (!props.issue.aliases) return []

    try {
        if (Array.isArray(props.issue.aliases)) {
            return props.issue.aliases.filter(alias => alias && alias.trim())
        }

        if (typeof props.issue.aliases === 'string') {
            const parsed = JSON.parse(props.issue.aliases)
            
            return Array.isArray(parsed) ? parsed.filter(alias => alias && alias.trim()) : []
        }

        return []
    } catch (error) {
        return []
    }
})

const getAliasColor = (alias: string): string => {
    if (alias.startsWith('CVE-')) return 'error'
    if (alias.startsWith('GHSA-')) return 'warning'
    if (alias.startsWith('MAL-')) return 'purple'
    if (alias.startsWith('SNYK-')) return 'orange'
    if (alias.startsWith('VULNDB-')) return 'teal'
    
    return 'info'
}

const handleClick = () => {
    emit('select', props.issue)
}
</script>

<template>
    <VListItem
        :key="issue.uuid"
        @click="handleClick"
        class="search-result-issue"
    >
        <template #prepend>
            <VAvatar
                size="32"
                color="error"
                variant="tonal"
            >
                <VIcon
                    icon="mdi-shield-alert"
                    size="18"
                />
            </VAvatar>
        </template>

        <VListItemTitle class="font-weight-medium">
            <span v-html="highlightText(issue.detectionTitle, searchTerm)" />
        </VListItemTitle>

        <VListItemSubtitle class="d-flex align-center flex-wrap">
            <!-- Severity/CVSS Score -->
            <VChip
                v-if="issue.customCvssScore"
                size="x-small"
                :color="getSeverityColor(getSeverityFromCvss(issue.customCvssScore))"
                variant="tonal"
                class="me-1 mb-1"
            >
                CVSS {{ issue.customCvssScore }}
            </VChip>

            <!-- Confidence Level -->
            <VChip
                v-if="issue.confidenceLevel"
                size="x-small"
                :color="getSeverityColor(issue.confidenceLevel)"
                variant="tonal"
                class="me-1 mb-1"
            >
                {{ issue.confidenceLevel }}
            </VChip>

            <!-- Repository -->
            <VChip
                v-if="issue.repoName"
                size="x-small"
                color="primary"
                variant="outlined"
                class="me-1 mb-1"
            >
                <VIcon icon="mdi-source-repository" size="10" class="me-1" />
                <span v-html="highlightText(issue.repoName, searchTerm)" />
            </VChip>

            <!-- First CVE/Alias -->
            <VChip
                v-if="parsedAliases.length > 0"
                size="x-small"
                :color="getAliasColor(parsedAliases[0])"
                variant="outlined"
                class="me-1 mb-1"
            >
                {{ parsedAliases[0] }}
            </VChip>

            <!-- Additional aliases indicator -->
            <VChip
                v-if="parsedAliases.length > 1"
                size="x-small"
                color="secondary"
                variant="text"
                class="me-1 mb-1"
            >
                +{{ parsedAliases.length - 1 }} more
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
.search-result-issue {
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