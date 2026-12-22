<script setup lang="ts">
import { getSastToolBySlug } from '@/components/sast-tools/tools'
import SastToolPage from '@/components/sast-tools/SastToolPage.vue'

const tool = getSastToolBySlug('github-secret-scanning')!
</script>

<template>
    <SastToolPage :tool="tool" />
</template>
