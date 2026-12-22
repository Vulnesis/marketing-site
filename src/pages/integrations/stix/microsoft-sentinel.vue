<script setup lang="ts">
import SeoPageLayout from '@/components/SeoPageLayout.vue'
import StixCtaSection from '@/components/stix-integrations/StixCtaSection.vue'
import StixFeedEndpointsSection from '@/components/stix-integrations/StixFeedEndpointsSection.vue'
import { getStixToolBySlug } from '@/components/stix-integrations/stix-tools'
import StixToolConfigSection from '@/components/stix-integrations/StixToolConfigSection.vue'
import StixToolHero from '@/components/stix-integrations/StixToolHero.vue'
import StixToolRelated from '@/components/stix-integrations/StixToolRelated.vue'

const tool = getStixToolBySlug('microsoft-sentinel')!
</script>

<template>
    <SeoPageLayout
        :title="`${tool.name} malware STIX feed integration`"
        :description="tool.description"
        :keywords="tool.keywords"
    >
        <StixToolHero :tool="tool" />
        <StixFeedEndpointsSection />
        <StixToolConfigSection :tool="tool" />
        <StixToolRelated :current-slug="tool.slug" />
        <StixCtaSection />
    </SeoPageLayout>
</template>
