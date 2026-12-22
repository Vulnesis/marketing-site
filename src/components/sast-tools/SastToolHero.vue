<script setup lang="ts">
import { useGA4 } from '@shared/ga4-client'
import MkHero from '@/components/marketing/mk-hero.vue'
import type { SastToolMeta } from './tools'

interface Props {
    tool: SastToolMeta
}

defineProps<Props>()

const iconPath = (slug: string): string => `/icons/tools/${slug}.svg`

const ga4 = useGA4()
const onCta = (e: Event): void => ga4.trackCtaClick('tool_guide_hero', e)
</script>

<template>
    <MkHero
        class="sast-hero"
        @click="onCta"
        :lede="tool.tagline"
    >
        <template #eyebrow>
            <nav
                class="sast-hero__breadcrumb"
                aria-label="Breadcrumb"
            >
                <RouterLink to="/integrations" class="sast-hero__breadcrumb-link">Integrations</RouterLink>
                <span class="sast-hero__breadcrumb-sep" aria-hidden="true">/</span>
                <RouterLink to="/integrations" class="sast-hero__breadcrumb-link">SAST</RouterLink>
                <span class="sast-hero__breadcrumb-sep" aria-hidden="true">/</span>
                <span class="sast-hero__breadcrumb-current">{{ tool.name }}</span>
            </nav>
        </template>
        <template #title>
            <span class="sast-hero__headline-white">{{ tool.name }}</span>
            <br>
            <em class="sast-hero__headline-cyan">integration guide</em>
        </template>
        <template #actions>
            <a href="#quickstart" class="sast-hero__cta sast-hero__cta--primary mk-hero-btn mk-hero-btn--sand">
                Quick start &darr;
            </a>
            <a
                :href="tool.docsUrl"
                target="_blank"
                rel="noopener noreferrer"
                class="sast-hero__cta sast-hero__cta--secondary mk-hero-btn mk-hero-btn--mint"
            >
                Official docs &rarr;
            </a>
        </template>
        <template #visual>
            <div class="sast-hero__panel">
                <div class="sast-hero__inner">
                    <div class="sast-hero__icon-wrap">
                        <img
                            :src="iconPath(tool.iconSlug)"
                            :alt="tool.name"
                            class="sast-hero__icon"
                            loading="eager"
                        />
                    </div>
                    <div class="sast-hero__ident">
                        <span class="sast-hero__name">{{ tool.name }}</span>
                        <span
                            v-if="tool.language"
                            class="sast-hero__lang"
                        >{{ tool.language }}</span>
                    </div>
                </div>

                <span class="sast-hero__panel-ey">Report formats</span>
                <div class="sast-hero__badges">
                    <span
                        v-for="fmt in tool.formats"
                        :key="fmt"
                        class="sast-hero__badge"
                    >{{ fmt }}</span>
                </div>

                <a
                    v-if="tool.repoUrl"
                    :href="tool.repoUrl"
                    target="_blank"
                    rel="noopener noreferrer"
                    class="sast-hero__source"
                >
                    <VIcon icon="mdi-github" size="16" />
                    <span>Source</span>
                </a>
            </div>
        </template>
    </MkHero>
</template>

<style scoped lang="scss">
@use "@styles/marketing" as mk;

.sast-hero__breadcrumb {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 8px;
    margin-bottom: 20px;
    font-family: mk.$mono;
    font-size: 12px;
    letter-spacing: 0.12em;
    text-transform: uppercase;
}

.sast-hero__breadcrumb-link {
    color: var(--vx-mint);
    text-decoration: none;

    &:hover { color: var(--vx-cream); }
}

.sast-hero__breadcrumb-sep { color: mk.$on-dark-faint; }
.sast-hero__breadcrumb-current { color: mk.$on-dark-body; }

// The homepage's hero panel: a faint wash on the ink, 16px radius.
.sast-hero__panel {
    display: flex;
    flex-direction: column;
    gap: 16px;
    padding: 28px;
    border-radius: 16px;
    background:
        radial-gradient(120% 75% at 50% 0%, var(--vx-mint-08) 0%, transparent 60%),
        color-mix(in srgb, var(--vx-white) 3%, transparent);
    border: 1px solid color-mix(in srgb, var(--vx-white) 8%, transparent);
    box-shadow: 0 20px 80px color-mix(in srgb, var(--vx-black) 45%, transparent);
}

.sast-hero__inner {
    display: flex;
    align-items: center;
    gap: 20px;
}

// The tool's own mark keeps its colours, so it sits on a white tile.
.sast-hero__icon-wrap {
    flex-shrink: 0;
    display: flex;
    align-items: center;
    justify-content: center;
    width: 72px;
    height: 72px;
    padding: 14px;
    border-radius: 16px;
    background: var(--vx-white);

    @media (max-width: mk.$bp-sm) {
        width: 56px;
        height: 56px;
        padding: 10px;
        border-radius: 12px;
    }
}

.sast-hero__icon {
    width: 100%;
    height: 100%;
    object-fit: contain;
}

.sast-hero__ident {
    display: flex;
    flex-direction: column;
    gap: 4px;
    min-width: 0;
}

.sast-hero__name {
    font-family: mk.$display;
    font-weight: 400;
    font-size: 30px;
    line-height: 1.1;
    color: var(--vx-cream);
}

.sast-hero__lang {
    font-family: mk.$mono;
    font-size: 12px;
    letter-spacing: 0.12em;
    text-transform: uppercase;
    color: mk.$on-dark-faint;
}

.sast-hero__panel-ey {
    margin-top: 4px;
    font-family: mk.$mono;
    font-size: 11px;
    letter-spacing: 0.12em;
    text-transform: uppercase;
    color: var(--vx-mint);
}

.sast-hero__badges {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
}

// Format names keep their case (CycloneDX, SARIF), so the pill is not uppercased.
.sast-hero__badge {
    font-family: mk.$mono;
    font-size: 12px;
    color: var(--vx-mint);
    background: transparent;
    border: 1px solid mk.mint(40%);
    padding: 4px 12px;
    border-radius: var(--radius-pill);
}

.sast-hero__source {
    align-self: flex-start;
    display: inline-flex;
    align-items: center;
    gap: 6px;
    font-size: 14px;
    font-weight: 600;
    color: mk.$on-dark-body;
    text-decoration: none;

    &:hover { color: var(--vx-mint); }
}
</style>
