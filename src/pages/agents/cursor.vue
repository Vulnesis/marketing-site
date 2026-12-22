<script setup lang="ts">
import CodingAgentPage from '@/components/agents/CodingAgentPage.vue'
import { getCodingAgentBySlug } from '@shared/coding-agents'

const agent = getCodingAgentBySlug('cursor')!
</script>

<template>
    <CodingAgentPage :agent="agent" />
</template>
