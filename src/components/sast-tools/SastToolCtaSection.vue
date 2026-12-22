<script setup lang="ts">
import { useGA4 } from '@shared/ga4-client'
import MkCta from '@/components/marketing/mk-cta.vue'

const ga4 = useGA4()
const onCta = (e: Event): void => ga4.trackCtaClick('tool_guide_cta', e)
</script>

<template>
    <MkCta
        class="sast-cta"
        @click="onCta"
        location="tool_guide_cta"
        lede="Connect your security tools to Vulnesis and manage vulnerabilities across every scanner, team, and repository from a single dashboard."
    >
        <template #title>
            Centralize your SAST <em>findings</em>
        </template>
        <template #actions>
            <RouterLink to="/request-a-demo" class="sast-cta__btn sast-cta__btn--primary mk-cta__btn mk-cta__btn--sand get-demo">
                Request a demo &rarr;
            </RouterLink>
            <a
                href="https://discord.gg/AjRacqqNWX"
                target="_blank"
                rel="noopener noreferrer"
                class="sast-cta__btn sast-cta__btn--secondary mk-cta__btn mk-cta__btn--ghost"
            >
                Join Discord &rarr;
            </a>
        </template>
    </MkCta>
</template>
