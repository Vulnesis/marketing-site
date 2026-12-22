<script setup lang="ts">
import CodingAgentPage from '@/components/agents/CodingAgentPage.vue'
import { getCodingAgentBySlug } from '@shared/coding-agents'

const agent = getCodingAgentBySlug('claude-code')!
</script>

<template>
    <CodingAgentPage :agent="agent" />
</template>
