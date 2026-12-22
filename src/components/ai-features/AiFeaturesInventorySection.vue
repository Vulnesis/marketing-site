<script setup lang="ts">
// AI inventory and AI-BOM (#inventory): what the repository declares, read from
// the code, beside what actually ran, read from gateway traffic, with the
// console capture of one repository's inventory.
import MarketingShot from '@/components/marketing/marketing-shot.vue'

interface Source {
    title: string
    body: string
    to: string
    link: string
}

const sources: Source[] = [
    {
        title: 'AI-BOM from the code',
        body: 'Four evidence passes find every coding agent, SDK and model a project uses, including agents that leave only a commit trailer. CycloneDX 1.7, env var values never read.',
        to: '/features/ai-bom',
        link: 'AI-BOM',
    },
    {
        title: 'Inventory from live traffic',
        body: 'Every tool, MCP server, skill and client your agents send through the gateway, including the MCP server someone wired in locally. Free on every plan.',
        to: '/articles/announcing-agent-governance',
        link: 'Agent governance',
    },
]
</script>

<template>
    <section
        id="inventory"
        class="inv mk-section"
        data-band="cream"
    >
        <div class="fr-wrap fr-split">
            <div class="inv__copy">
                <p class="fr-ey fr-ey--teal">
                    AI inventory and AI-BOM
                </p>
                <h2 class="fr-h2">
                    What the repository declares, and what actually ran
                </h2>
                <div class="fr-g2 inv__cards">
                    <div
                        v-for="s in sources"
                        :key="s.to"
                        class="fr-card"
                    >
                        <h3 class="inv__card-title">
                            {{ s.title }}
                        </h3>
                        <p class="fr-mut inv__card-body">
                            {{ s.body }}
                        </p>
                        <RouterLink
                            :to="s.to"
                            class="inv__card-link"
                        >
                            {{ s.link }}
                        </RouterLink>
                    </div>
                </div>
            </div>
            <figure class="fr-frame inv__figure">
                <div
                    class="fr-frame__bar"
                    aria-hidden="true"
                >
                    <i /><i /><i /><span class="fr-frame__url">resolve.vulnes.is/ai-inventory</span>
                </div>
                <MarketingShot
                    name="ai-inventory-detail-spot-v2"
                    theme="light"
                    frame="bare"
                    :width="2400"
                    :height="1688"
                    alt="An AI inventory snapshot for one repository: components, AI agents, SDKs, models and evidence"
                />
            </figure>
        </div>
    </section>
</template>

<style scoped lang="scss">
@use "@styles/feature-redesign" as fr;
@use "@styles/marketing" as mk;

@include mk.section;

.inv {
    @include fr.type;
    @include fr.layout;
    @include fr.frame;
    @include fr.parts;
}

.inv__copy { flex: 1 1 0; }
.inv__figure { flex: 1.1 1 0; }

.inv .inv__cards {
    margin-top: 26px;
    gap: 16px;
}

.inv__card-title {
    font-family: fr.$sans;
    font-size: 16px;
    font-weight: 600;
    margin: 0;
}

.inv__card-body {
    font-size: 14px;
    line-height: 1.55;
    margin: 6px 0 0;
}

.inv__card-link {
    display: inline-block;
    margin-top: 10px;
    font-weight: 600;
    font-size: 14px;
}
</style>
