<script setup lang="ts">
// The demo request page. Its copy is src/shared/request-demo-page.ts, which the
// crawler entry in src/ssr/pages.ts reads too.
import SeoPageLayout from '@/components/SeoPageLayout.vue'
import EmbeddedCTAForm from '@/components/EmbeddedCTAForm.vue'
import {
    FIRST_CALLS,
    REQUEST_DEMO_CARDS,
    REQUEST_DEMO_FORM,
    REQUEST_DEMO_HERO,
    REQUEST_DEMO_META,
    REQUEST_DEMO_TRY_FREE,
} from '@shared/request-demo-page'
</script>

<template>
    <SeoPageLayout
        :title="REQUEST_DEMO_META.title"
        :description="REQUEST_DEMO_META.description"
        keywords="AppSec demo, vulnerability management demo, security platform, enterprise demo, CISO"
    >
        <section class="demo-hero">
            <VContainer>
                <VRow justify="center">
                    <VCol cols="12" lg="8" class="text-center">
                        <h1 class="hero-title mb-4">
                            {{ REQUEST_DEMO_HERO.h1 }}
                        </h1>
                        <p class="hero-subtitle mb-8">
                            {{ REQUEST_DEMO_HERO.lede }}
                        </p>
                    </VCol>
                </VRow>
            </VContainer>
        </section>

        <section class="demo-form-section">
            <EmbeddedCTAForm
                :title="REQUEST_DEMO_FORM.title"
                :subtitle="REQUEST_DEMO_FORM.subtitle"
                source="request-a-demo"
                variant="primary"
            />
            <p class="try-free text-center">
                {{ REQUEST_DEMO_TRY_FREE.lead }}
                <RouterLink :to="REQUEST_DEMO_TRY_FREE.link.to">{{ REQUEST_DEMO_TRY_FREE.link.text }}</RouterLink>
            </p>
        </section>

        <section class="value-props-section">
            <VContainer>
                <VRow justify="center">
                    <VCol cols="12" lg="10">
                        <VRow>
                            <VCol
                                v-for="card in REQUEST_DEMO_CARDS"
                                :key="card.title"
                                cols="12"
                                md="4"
                            >
                                <VCard class="value-card" elevation="0">
                                    <VCardText class="text-center pa-6">
                                        <VIcon size="48" color="primary" class="mb-4" aria-hidden="true">{{ card.icon }}</VIcon>
                                        <h3 class="value-title mb-2">{{ card.title }}</h3>
                                        <p class="value-description">{{ card.body }}</p>
                                    </VCardText>
                                </VCard>
                            </VCol>
                        </VRow>
                    </VCol>
                </VRow>
            </VContainer>
        </section>

        <!-- Problem statements from first calls, unattributed, so not styled as testimonials. -->
        <section class="quotes-section">
            <VContainer>
                <VRow justify="center" class="mb-8">
                    <VCol cols="12" lg="8" class="text-center">
                        <h2 class="section-title mb-4">{{ FIRST_CALLS.h2 }}</h2>
                    </VCol>
                </VRow>
                <VRow justify="center">
                    <VCol cols="12" lg="10">
                        <VRow>
                            <VCol
                                v-for="line in FIRST_CALLS.lines"
                                :key="line.context"
                                cols="12"
                                md="6"
                            >
                                <VCard class="quote-card" elevation="0">
                                    <VCardText class="pa-6">
                                        <p class="quote-context text-medium-emphasis mb-2">{{ line.context }}</p>
                                        <p class="quote-text mb-0">{{ line.text }}</p>
                                    </VCardText>
                                </VCard>
                            </VCol>
                        </VRow>
                    </VCol>
                </VRow>
            </VContainer>
        </section>
    </SeoPageLayout>
</template>

<style lang="scss" scoped>
@use "@styles/marketing" as mk;

.demo-hero {
    padding: 6rem 0 3rem;
    background: linear-gradient(135deg,
        color-mix(in srgb, var(--vx-mint-strong) 5%, transparent) 0%,
        var(--vx-white) 50%,
        mk.mint(3%) 100%);

    .hero-title {
        font-size: clamp(2rem, 5vw, 3rem);
        font-weight: 700;
        color: var(--vx-ink);
        line-height: 1.2;
    }

    .hero-subtitle {
        font-size: clamp(1.1rem, 2vw, 1.25rem);
        color: var(--vx-fg-muted);
        max-width: 600px;
        margin: 0 auto;
        line-height: 1.6;
    }
}

.demo-form-section {
    margin-top: -2rem;

    .try-free {
        margin: 0.5rem 1rem 0;
        color: var(--vx-fg-muted);
    }
}

.value-props-section {
    padding: 4rem 0;
    background: var(--vx-white);

    .value-card {
        background: color-mix(in srgb, var(--vx-mint-strong) 3%, transparent);
        border: 1px solid mk.ink(10%);
        border-radius: 16px;
        height: 100%;
        transition: all 0.3s ease;

        &:hover {
            transform: translateY(-4px);
            box-shadow: 0 12px 32px color-mix(in srgb, var(--vx-mint-strong) 10%, transparent);
            border-color: color-mix(in srgb, var(--vx-mint-strong) 20%, transparent);
        }

        .value-title {
            font-size: 1.1rem;
            font-weight: 600;
            color: var(--vx-ink);
        }

        .value-description {
            font-size: 0.95rem;
            color: var(--vx-fg-muted);
            line-height: 1.5;
            margin: 0;
        }
    }
}

.quotes-section {
    padding: 4rem 0 6rem;
    background: linear-gradient(180deg,
        var(--vx-white) 0%,
        color-mix(in srgb, var(--vx-mint-strong) 3%, transparent) 100%);

    .section-title {
        font-size: clamp(1.5rem, 3vw, 2rem);
        font-weight: 700;
        color: var(--vx-ink);
    }

    .quote-card {
        background: color-mix(in srgb, var(--vx-white) 80%, transparent);
        border: 1px solid mk.ink(10%);
        border-radius: 16px;
        height: 100%;
        transition: all 0.3s ease;

        &:hover {
            transform: translateY(-2px);
            box-shadow: 0 8px 24px color-mix(in srgb, var(--vx-mint-strong) 8%, transparent);
        }

        .quote-text {
            font-size: 1.05rem;
            color: var(--vx-ink);
            line-height: 1.6;
        }

        .quote-context {
            font-size: 0.875rem;
            font-weight: 500;
        }
    }
}
</style>
