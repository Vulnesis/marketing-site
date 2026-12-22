<script setup lang="ts">
import SeoPageLayout from '@/components/SeoPageLayout.vue'
import SastToolCompareSection from './SastToolCompareSection.vue'
import SastToolContent from './SastToolContent.vue'
import SastToolCtaSection from './SastToolCtaSection.vue'
import SastToolHero from './SastToolHero.vue'
import SastToolRelatedTools from './SastToolRelatedTools.vue'
import type { SastToolMeta } from './tools'
import MarketingShowcase, { type ShowcaseShot } from '@/components/marketing/marketing-showcase.vue'

interface Props {
    tool: SastToolMeta
}

defineProps<Props>()

const resultShots: ShowcaseShot[] = [
    { name: 'scanner-results-spot', width: 2400, height: 1688, alt: 'The Scanner Results page in the Resolve Platform. Filter chips for each scan category sit above a weekly chart of scans recorded and a list of scans grouped by repository, with the tool, the number of findings and when each scan ran.' },
]
</script>

<template>
    <SeoPageLayout
        :title="`${tool.name} integration guide`"
        :description="tool.description"
        :keywords="tool.keywords"
    >
        <SastToolHero :tool="tool" />
        <SastToolContent :tool="tool" />
        <!-- Bands: ink hero, cream guide (flush), cream showcase (flush), ink compare, cream related, ink CTA. -->
        <MarketingShowcase
            :shots="resultShots"
            tone="cream"
            flush
        />
        <SastToolCompareSection :tool="tool" />
        <SastToolRelatedTools :current-slug="tool.slug" />
        <SastToolCtaSection />
    </SeoPageLayout>
</template>
