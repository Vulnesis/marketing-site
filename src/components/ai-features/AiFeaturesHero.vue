<script setup lang="ts">
// The /features/ai hero: the promise, the demo button, and four jump cards that
// double as the page's table of contents (Remediate, Build, Govern, Prove).
import GetDemoButton from '@/components/marketing/GetDemoButton.vue'
import { AI_PAGE } from '@shared/ai-fleet-copy'
import { useGA4 } from '@shared/ga4-client'
import { DOCS } from '@/shared/docs-links'

interface JumpCard {
    href: string
    stage: string
    title: string
    detail: string
}

const ga4 = useGA4()

const jumps: JumpCard[] = [
    { href: '#triage', ...AI_PAGE.jump },
    { href: '#agents', stage: 'Build', title: 'Coding agents', detail: 'MCP, skills, hooks, Belai' },
    { href: '#ai-firewall', stage: 'Govern', title: 'AI Firewall', detail: '13 providers, one policy' },
    { href: '#inventory', stage: 'Prove', title: 'Inventory and compliance', detail: 'AI-BOM, EU AI Act, ISO 42001' },
]

const trackJump = (stage: string): void => {
    ga4.trackInteraction('feature_interaction', 'navigation', `ai_features_jump_${stage.toLowerCase()}`)
}
</script>

<template>
    <section
        class="aih"
        data-band="hero"
    >
        <div class="fr-hero">
        <div class="fr-wrap">
            <p class="fr-ey fr-ey--mint">
                AI features
            </p>
            <h1 class="fr-h1 aih__title">
                AI that works from today's evidence, <em>inside the guardrails you set.</em>
            </h1>
            <p class="fr-lede fr-mutd">
                {{ AI_PAGE.heroLede }}
            </p>
            <div class="fr-hero__actions">
                <GetDemoButton location="ai_features_hero" />
                <RouterLink
                    to="/features/community"
                    @click="ga4.trackInteraction('cross_link_click', 'navigation', 'ai_features_hero_community')"
                >
                    Gateway, MCP and skills are free
                </RouterLink>
                <a
                    :href="DOCS.pix"
                    target="_blank"
                    rel="noopener noreferrer"
                    @click="ga4.trackInteraction('cross_link_click', 'navigation', 'docs_ai_features')"
                >Strix docs</a>
            </div>
        </div>
        <nav
            class="fr-wrap fr-g4 aih__jumps"
            aria-label="On this page"
        >
            <a
                v-for="j in jumps"
                :key="j.href"
                :href="j.href"
                class="aih__jump"
                @click="trackJump(j.stage)"
            >
                <span class="fr-ey fr-ey--mint aih__stage">{{ j.stage }}</span>
                <span class="aih__jump-title">{{ j.title }}</span>
                <span class="fr-mutd aih__jump-detail">{{ j.detail }}</span>
            </a>
        </nav>
        </div>
    </section>
</template>

<style scoped lang="scss">
@use "@styles/feature-redesign" as fr;

.aih {
    @include fr.type;
    @include fr.hero;
    @include fr.layout;
}

.aih__title { max-width: 980px; }

.aih__jumps { margin-top: 56px; }

.aih__jump {
    display: flex;
    flex-direction: column;
    text-decoration: none;
    padding: 20px;
    border-radius: 14px;
    background: var(--vx-mint-08);
    border: 1px solid var(--vx-mint-20);
    transition: border-color 0.2s ease, background 0.2s ease;

    &:hover,
    &:focus-visible {
        border-color: var(--vx-mint-40);
        background: var(--vx-mint-12);
    }
}

.aih .aih__stage { font-size: 11px; }

.aih__jump-title {
    color: var(--vx-cream);
    font-weight: 600;
    margin-top: 8px;
}

.aih__jump-detail {
    font-size: 13px;
    margin-top: 4px;
}
</style>
