<script setup lang="ts">
import { getSastToolBySlug } from '@/components/sast-tools/tools'
import SastToolPage from '@/components/sast-tools/SastToolPage.vue'

const tool = getSastToolBySlug('owasp-dependency-check')!
</script>

<template>
    <SastToolPage :tool="tool" />
</template>
