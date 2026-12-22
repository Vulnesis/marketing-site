<script setup lang="ts">
import CodingAgentPage from '@/components/agents/CodingAgentPage.vue'
import { getCodingAgentBySlug } from '@shared/coding-agents'

const agent = getCodingAgentBySlug('github-copilot')!
</script>

<template>
    <CodingAgentPage :agent="agent" />
</template>
