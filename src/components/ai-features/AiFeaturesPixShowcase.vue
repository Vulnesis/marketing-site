<script setup lang="ts">
// The agent fleet and Strix Call (#triage, the anchor the home and platform pages link to).
// This section used to show the Strix chat drawer and its three modes. The drawer is retired;
// its three personas are three of the built-in agents, so the section now describes the
// whole fleet and the phone. The words come from @shared/ai-fleet-copy, which the crawler
// copy reads too. The board capture is a Software Factory console shot that draws nothing
// until its file loads.
import SfShots from '@/components/software-factory/sf-shots.vue'
import { AI_FLEET } from '@shared/ai-fleet-copy'
import { HOME_AI } from '@shared/home-software-factory'
</script>

<template>
    <section
        id="triage"
        class="pix mk-section"
        data-band="cream"
    >
        <div class="fr-wrap fr-split fr-split--top">
            <div class="pix__copy">
                <p class="fr-ey fr-ey--teal">
                    {{ AI_FLEET.eyebrow }}
                </p>
                <h2 class="fr-h2">
                    {{ AI_FLEET.h2 }}
                </h2>
                <p class="fr-mut pix__lede">
                    {{ AI_FLEET.lede }}
                </p>
                <ul class="pix__points">
                    <li
                        v-for="p in AI_FLEET.points"
                        :key="p.title"
                    >
                        <h3 class="pix__point-title">
                            {{ p.title }}
                        </h3>
                        <p class="fr-mut pix__point-body">
                            {{ p.body }}
                        </p>
                    </li>
                </ul>
            </div>
            <div class="pix__figure">
                <SfShots :stems="HOME_AI.stems" />
                <div class="fr-card pix__call">
                    <h3 class="pix__point-title">
                        {{ AI_FLEET.call.title }}
                    </h3>
                    <p class="fr-mut pix__point-body">
                        {{ AI_FLEET.call.body }}
                    </p>
                    <p class="pix__links">
                        <RouterLink :to="AI_FLEET.call.link.to">
                            {{ AI_FLEET.call.link.text }}
                        </RouterLink>
                        <RouterLink
                            v-for="l in AI_FLEET.links"
                            :key="l.to"
                            :to="l.to"
                        >
                            {{ l.text }}
                        </RouterLink>
                    </p>
                </div>
            </div>
        </div>
    </section>
</template>

<style scoped lang="scss">
@use "@styles/feature-redesign" as fr;
@use "@styles/marketing" as mk;

@include mk.section;

.pix {
    @include fr.type;
    @include fr.layout;
    @include fr.frame;
    @include fr.parts;
}

.pix__copy { flex: 1 1 0; }
.pix__figure { flex: 1.1 1 0; }

.pix__lede {
    font-size: 18px;
    line-height: 1.65;
    margin: 18px 0 0;
}

.pix__points {
    display: flex;
    flex-direction: column;
    gap: 16px;
    margin: 26px 0 0;
    padding: 0;
    list-style: none;
}

.pix__point-title {
    font-family: fr.$sans;
    font-size: 16px;
    font-weight: 600;
    margin: 0;
}

.pix__point-body {
    font-size: 15px;
    line-height: 1.6;
    margin: 4px 0 0;
}

.pix .pix__call { margin: 20px 0 0; padding: 18px; }

.pix__links {
    display: flex;
    flex-wrap: wrap;
    gap: 6px 16px;
    margin: 12px 0 0;
    font-size: 14px;
    font-weight: 600;
}
</style>
