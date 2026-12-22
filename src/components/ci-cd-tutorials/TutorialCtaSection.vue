<script setup lang="ts">
import { useGA4 } from '@shared/ga4-client'
import MarketingShowcase, { type ShowcaseShot } from '@/components/marketing/marketing-showcase.vue'
import MkCta from '@/components/marketing/mk-cta.vue'

const resultShots: ShowcaseShot[] = [
    { name: 'scanner-results-spot', width: 2400, height: 1688, alt: 'The Scanner Results page in the Resolve Platform. Filter chips for each scan category sit above a weekly chart of scans recorded and a list of scans grouped by repository, with the tool, the number of findings and when each scan ran.' },
]

const ga4 = useGA4()
const onCta = (e: Event): void => ga4.trackCtaClick('integration_tutorial_cta', e)
</script>

<template>
    <MarketingShowcase
        :shots="resultShots"
    />
    <MkCta
        class="tut-cta"
        @click="onCta"
        location="integration_tutorial_cta"
        lede="Connect your CI/CD pipeline to Vulnesis and start managing vulnerabilities across every tool, team, and repository."
    >
        <template #title>
            Ready to centralize your security <em>findings</em>?
        </template>
        <template #actions>
            <RouterLink to="/request-a-demo" class="tut-cta__btn tut-cta__btn--primary mk-cta__btn mk-cta__btn--sand get-demo">
                Request a demo &rarr;
            </RouterLink>
            <a
                href="https://discord.gg/AjRacqqNWX"
                target="_blank"
                rel="noopener noreferrer"
                class="tut-cta__btn tut-cta__btn--secondary mk-cta__btn mk-cta__btn--ghost"
            >
                Join Discord &rarr;
            </a>
        </template>
    </MkCta>
</template>
