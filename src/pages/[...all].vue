<script setup lang="ts">
import { useGA4 } from '@shared/ga4-client'
import { computed, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'

const route = useRoute()
const router = useRouter()
const ga4 = useGA4()

onMounted(() => {
    ga4.trackPageView(route.fullPath)
    document.title = '404 - Page Not Found | Vulnesis'
})

const attemptedPath = computed<string>(() => {
    const raw = Array.isArray(route.params.pathMatch)
        ? (route.params.pathMatch as string[]).join('/')
        : (route.params.pathMatch as string) ?? ''

    
    return raw ? `/${raw}` : route.path
})

const quickLinks: Array<{ label: string; to: string; icon: string; desc: string }> = [
    { label: 'Vulnerability Database', to: '/vdb', icon: 'mdi-shield-search', desc: 'Search CVEs, exploits, and fixes' },
    { label: 'Code Scanner', to: '/features/code-scanner', icon: 'mdi-code-scan', desc: 'SPDX & CycloneDX scanning' },
    { label: 'Integrations', to: '/integrations', icon: 'mdi-puzzle', desc: 'Connect your toolchain' },
    { label: 'AI features', to: '/features/ai', icon: 'mdi-robot', desc: 'Agentic security workflows' },
    { label: 'Research Lab', to: '/articles', icon: 'mdi-flask', desc: 'Security research & analysis' },
    { label: 'Pricing', to: '/pricing', icon: 'mdi-tag', desc: 'Plans for teams of any size' },
]

const navigateHome = (): void => {
    ga4.trackInteraction('404_home_clicked', 'navigation', '404_page')
    router.push('/')
}

const navigate = (to: string, label: string): void => {
    ga4.trackInteraction('404_link_clicked', 'navigation', `404_${label.replace(/\s+/g, '_').toLowerCase()}`)
    router.push(to)
}
</script>

<template>
    <div class="not-found-page">
        <!-- Terminal-style header -->
        <header class="nf-header">
            <div class="nf-status-bar">
                <span class="nf-status-dot nf-status-dot--red" />
                <span class="nf-status-dot nf-status-dot--amber" />
                <span class="nf-status-dot nf-status-dot--green" />
                <span class="nf-status-label font-mono">vulnetix://error</span>
            </div>

            <div class="nf-terminal-body">
                <p class="nf-prompt font-mono">
                    <span class="nf-prompt-arrow">&gt;</span>
                    <span class="nf-prompt-cmd">curl</span>
                    <span class="nf-prompt-path">{{ attemptedPath }}</span>
                </p>
                <p class="nf-error font-mono">
                    <span class="nf-error-code">HTTP/1.1 404</span>
                    <span class="nf-error-msg">Resource not found at this endpoint</span>
                </p>
                <p class="nf-blurb font-mono">
                    <span class="nf-blurb-prefix">#</span>
                    The page you requested doesn't exist or has moved.
                </p>
            </div>
        </header>

        <!-- Quick navigation -->
        <nav class="nf-links" aria-label="Suggested pages">
            <h2 class="nf-links-title">Quick Navigation</h2>
            <div class="nf-links-grid">
                <VBtn
                    v-for="link in quickLinks"
                    :key="link.to"
                    variant="tonal"
                    block
                    class="nf-link-btn text-none"
                    @click="navigate(link.to, link.label)"
                >
                    <template #prepend>
                        <VIcon :icon="link.icon" size="20" />
                    </template>
                    <div class="nf-link-content text-left">
                        <span class="nf-link-label">{{ link.label }}</span>
                        <span class="nf-link-desc font-mono">{{ link.desc }}</span>
                    </div>
                    <template #append>
                        <VIcon icon="mdi-arrow-right" size="16" />
                    </template>
                </VBtn>
            </div>
        </nav>

        <!-- Home CTA -->
        <div class="nf-footer">
            <VBtn
                size="large"
                color="primary"
                rounded="pill"
                class="text-none"
                @click="navigateHome"
            >
                <VIcon icon="mdi-home" size="20" class="me-2" />
                Back to Home
            </VBtn>
        </div>

        <!-- Background decoration -->
        <div class="nf-bg-grid" aria-hidden="true" />
        <div class="nf-bg-scanline" aria-hidden="true" />
    </div>
</template>

<style lang="scss" scoped>
@use "@styles/marketing" as mk;

// Layout
.not-found-page {
    position: relative;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    min-height: 100vh;
    min-height: 100dvh;
    padding: 2rem;
    background: var(--vx-white);
    overflow: hidden;
}

// Background decorations
.nf-bg-grid {
    position: absolute;
    inset: 0;
    pointer-events: none;
    z-index: 0;
    background-image:
        linear-gradient(color-mix(in srgb, var(--vx-mint-strong) 4%, transparent) 1px, transparent 1px),
        linear-gradient(90deg, color-mix(in srgb, var(--vx-mint-strong) 4%, transparent) 1px, transparent 1px);
    background-size: 48px 48px;
    mask-image: radial-gradient(ellipse 60% 60% at 50% 40%, black 20%, transparent 70%);
}

.nf-bg-scanline {
    position: absolute;
    inset: 0;
    pointer-events: none;
    z-index: 0;
    background: repeating-linear-gradient(
        0deg,
        transparent,
        transparent 2px,
        mk.ink(1.5%) 2px,
        mk.ink(1.5%) 4px
    );
}

// Terminal header
.nf-header {
    position: relative;
    z-index: 1;
    width: 100%;
    max-width: 640px;
    border-radius: 12px;
    background: color-mix(in srgb, var(--vx-white) 85%, transparent);
    border: 1px solid color-mix(in srgb, var(--vx-mint-strong) 18%, transparent);
    box-shadow:
        0 0 0 1px color-mix(in srgb, var(--vx-mint-strong) 6%, transparent),
        0 8px 32px rgba(0, 0, 0, 0.12);
    backdrop-filter: blur(20px);
    overflow: hidden;
    margin-bottom: 2.5rem;
}

.nf-status-bar {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 12px 16px;
    background: mk.ink(4%);
    border-bottom: 1px solid color-mix(in srgb, var(--vx-mint-strong) 10%, transparent);
}

.nf-status-dot {
    width: 10px;
    height: 10px;
    border-radius: 50%;

    &--red { background: var(--vx-coral); }
    &--amber { background: var(--vx-sand-amber); }
    &--green { background: var(--vx-mint-light); }
}

.nf-status-label {
    margin-left: auto;
    font-size: 12px;
    color: mk.ink(45%);
    letter-spacing: 0.04em;
}

.nf-terminal-body {
    padding: 24px 24px 28px;
}

.nf-prompt {
    display: flex;
    align-items: baseline;
    gap: 8px;
    font-size: 14px;
    margin-bottom: 16px;
    color: var(--vx-ink);
    opacity: 0.85;
    flex-wrap: wrap;
}

.nf-prompt-arrow {
    color: mk.$mint-on-light;
    font-weight: 700;
}

.nf-prompt-cmd {
    color: mk.ink(50%);
}

.nf-prompt-path {
    color: mk.ink(75%);
    word-break: break-all;
}

.nf-error {
    display: flex;
    align-items: baseline;
    gap: 12px;
    font-size: 18px;
    margin-bottom: 12px;
    flex-wrap: wrap;
}

.nf-error-code {
    color: color-mix(in srgb, var(--vx-coral) 60%, var(--vx-ink));
    font-weight: 700;
    letter-spacing: 0.03em;
}

.nf-error-msg {
    color: var(--vx-ink);
}

.nf-blurb {
    font-size: 13px;
    color: mk.ink(55%);
    line-height: 1.6;

    .nf-blurb-prefix {
        color: mk.ink(25%);
        margin-right: 6px;
    }
}

// Quick links
.nf-links {
    position: relative;
    z-index: 1;
    width: 100%;
    max-width: 640px;
    margin-bottom: 2rem;
}

.nf-links-title {
    font-size: 14px;
    font-weight: 600;
    letter-spacing: 0.06em;
    text-transform: uppercase;
    color: mk.ink(50%);
    margin-bottom: 14px;
    padding-left: 4px;
}

.nf-links-grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
    gap: 10px;
}

.nf-link-btn {
    justify-content: flex-start;
    padding: 12px 16px;
    border-radius: 10px;
    background: mk.ink(3%) !important;
    border: 1px solid color-mix(in srgb, var(--vx-mint-strong) 8%, transparent) !important;
    transition: border-color 200ms ease, background 200ms ease;

    &:hover {
        background: color-mix(in srgb, var(--vx-mint-strong) 6%, transparent) !important;
        border-color: color-mix(in srgb, var(--vx-mint-strong) 20%, transparent) !important;
    }
}

.nf-link-content {
    display: flex;
    flex-direction: column;
    flex: 1;
}

.nf-link-label {
    font-size: 14px;
    font-weight: 500;
    color: var(--vx-ink);
}

.nf-link-desc {
    font-size: 11px;
    color: mk.ink(45%);
    margin-top: 2px;
    letter-spacing: 0.02em;
}

// Footer CTA
.nf-footer {
    position: relative;
    z-index: 1;
}

// Utility
.font-mono {
    font-family: var(--font-mono);
}

// Responsive
@media (max-width: 600px) {
    .not-found-page {
        padding: 1.25rem;
    }

    .nf-links-grid {
        grid-template-columns: 1fr;
    }

    .nf-error {
        font-size: 15px;
    }

    .nf-prompt {
        font-size: 12px;
    }
}

@include mk.vuetify-primary;
</style>
