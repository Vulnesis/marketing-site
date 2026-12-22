<script setup lang="ts">
// Versioned by the build (a hashed /assets URL, cached a year), 1600 px wide for 2x screens.
import foundersPhoto from '@images/vulnetix-founders.webp'
import SeoPageLayout from '@/components/SeoPageLayout.vue'
import { ABOUT_CONTACT, ABOUT_HERO, ABOUT_META, ABOUT_MISSION, ABOUT_PEOPLE, ABOUT_VISION, ABOUT_WORK } from '@shared/about-copy'
import { useGA4 } from '@shared/ga4-client'
import { onMounted } from 'vue'

const ga4 = useGA4()

onMounted(() => {
    ga4.trackPageView('/about')
})
</script>

<template>
    <SeoPageLayout
        :title="ABOUT_META.title"
        :description="ABOUT_META.description"
        :keywords="ABOUT_META.keywords"
    >
        <div itemscope itemtype="https://schema.org/AboutPage">
            <section class="hero-section">
                <VContainer>
                    <VRow
                        align="center"
                        class="min-vh-50"
                    >
                        <VCol
                            cols="12"
                            lg="6"
                        >
                            <div class="hero-content">
                                <h1 class="hero-title" itemprop="headline">
                                    {{ ABOUT_HERO.title }}
                                </h1>
                                <p class="hero-description" itemprop="description">
                                    {{ ABOUT_HERO.description }}
                                </p>
                                <div class="hero-actions">
                                    <VBtn
                                        color="primary"
                                        size="large"
                                        :to="ABOUT_HERO.primary.to"
                                        class="me-4"
                                        @click="ga4.trackEvent('cta_click', { button_location: 'hero', button_text: ABOUT_HERO.primary.label, page: 'about_us' })"
                                    >
                                        {{ ABOUT_HERO.primary.label }}
                                    </VBtn>
                                    <VBtn
                                        variant="outlined"
                                        size="large"
                                        :to="ABOUT_HERO.secondary.to"
                                        @click="ga4.trackEvent('cta_click', { button_location: 'hero', button_text: ABOUT_HERO.secondary.label, page: 'about_us' })"
                                    >
                                        {{ ABOUT_HERO.secondary.label }}
                                    </VBtn>
                                </div>
                            </div>
                        </VCol>
                        <VCol
                            cols="12"
                            lg="6"
                        >
                            <div class="hero-visual">
                                <VCard
                                    class="about-preview"
                                    elevation="24"
                                >
                                    <VImg
                                        :src="foundersPhoto"
                                        alt="Vulnesis founders Sean Marshall and Christopher Langton"
                                        aspect-ratio="16/10"
                                        cover
                                    />
                                </VCard>
                            </div>
                        </VCol>
                    </VRow>
                </VContainer>
            </section>

            <section class="mission-section py-16">
                <VContainer>
                    <VRow align="center">
                        <VCol
                            cols="12"
                            lg="6"
                        >
                            <div class="mission-content">
                                <h2 class="mission-title mb-4">
                                    {{ ABOUT_MISSION.h2 }}
                                </h2>
                                <p class="mission-description mb-6">
                                    {{ ABOUT_MISSION.paragraphs[0] }}
                                </p>
                                <p class="mission-description mb-6">
                                    {{ ABOUT_MISSION.paragraphs[1] }}
                                    <RouterLink :to="ABOUT_MISSION.link.to" class="mission-crosslink">{{ ABOUT_MISSION.link.label }}</RouterLink>.
                                </p>
                                <div class="mission-values">
                                    <div
                                        v-for="v in ABOUT_MISSION.values"
                                        :key="v.title"
                                        class="value-item mb-4"
                                    >
                                        <VIcon
                                            color="primary"
                                            size="32"
                                            class="me-3"
                                        >{{ v.icon }}</VIcon>
                                        <div>
                                            <h4 class="value-title">{{ v.title }}</h4>
                                            <p class="value-description">{{ v.body }}</p>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </VCol>
                        <VCol
                            cols="12"
                            lg="6"
                        >
                            <div class="vision-content">
                                <h3 class="vision-subtitle text-primary mb-3">{{ ABOUT_VISION.eyebrow }}</h3>
                                <h2 class="vision-title mb-4">{{ ABOUT_VISION.h2 }}</h2>
                                <p class="vision-description mb-6">
                                    {{ ABOUT_VISION.body }}
                                </p>
                                <VCard
                                    class="vision-highlight"
                                    elevation="2"
                                >
                                    <VCardText class="pa-6">
                                        <h3 class="value-title">{{ ABOUT_VISION.card.title }}</h3>
                                        <p class="value-description mt-2">{{ ABOUT_VISION.card.body }}</p>
                                        <p class="mt-4">
                                            <RouterLink
                                                :to="ABOUT_VISION.card.link.to"
                                                class="mission-crosslink"
                                                @click="ga4.trackEvent('cta_click', { button_location: 'vision', button_text: ABOUT_VISION.card.link.label, page: 'about_us' })"
                                            >{{ ABOUT_VISION.card.link.label }}</RouterLink>
                                        </p>
                                    </VCardText>
                                </VCard>
                            </div>
                        </VCol>
                    </VRow>
                </VContainer>
            </section>

            <section class="company-section py-16">
                <VContainer>
                    <header class="section-header text-center mb-12">
                        <h2 class="section-title">{{ ABOUT_PEOPLE.h2 }}</h2>
                        <p class="section-description">
                            {{ ABOUT_PEOPLE.lede }}
                        </p>
                    </header>

                    <VRow>
                        <VCol
                            cols="12"
                            lg="8"
                            class="mx-auto"
                        >
                            <VCard
                                class="company-story"
                                elevation="8"
                            >
                                <VCardText class="pa-8">
                                    <div class="story-content">
                                        <h3 class="story-title mb-4">{{ ABOUT_PEOPLE.storyTitle }}</h3>
                                        <p
                                            v-for="(para, i) in ABOUT_PEOPLE.story"
                                            :key="i"
                                            class="story-text mb-4"
                                        >
                                            {{ para }}
                                        </p>
                                        <ul class="people-list mb-6">
                                            <li
                                                v-for="p in ABOUT_PEOPLE.people"
                                                :key="p.name"
                                                itemprop="author"
                                                itemscope
                                                itemtype="https://schema.org/Person"
                                            >
                                                <strong itemprop="name">{{ p.name }}</strong>, <span itemprop="jobTitle">{{ p.role }}</span>
                                            </li>
                                        </ul>
                                        <div class="story-milestones">
                                            <VRow>
                                                <VCol
                                                    v-for="m in ABOUT_PEOPLE.milestones"
                                                    :key="m.year"
                                                    cols="6"
                                                    md="4"
                                                    class="text-center"
                                                >
                                                    <div class="milestone">
                                                        <div class="milestone-year">{{ m.year }}</div>
                                                        <div class="milestone-event mt-2">{{ m.event }}</div>
                                                    </div>
                                                </VCol>
                                            </VRow>
                                        </div>
                                    </div>
                                </VCardText>
                            </VCard>
                        </VCol>
                    </VRow>
                </VContainer>
            </section>

            <section class="culture-section py-16">
                <VContainer>
                    <header class="section-header text-center mb-12">
                        <h2 class="section-title">{{ ABOUT_WORK.h2 }}</h2>
                        <p class="section-description">
                            {{ ABOUT_WORK.lede }}
                        </p>
                    </header>

                    <VRow>
                        <VCol
                            v-for="w in ABOUT_WORK.items"
                            :key="w.title"
                            cols="12"
                            md="6"
                            lg="3"
                            class="mb-8"
                        >
                            <VCard
                                class="culture-card h-100"
                                elevation="2"
                            >
                                <VCardText class="pa-6 text-center">
                                    <div class="culture-icon mb-4">
                                        <VIcon
                                            color="primary"
                                            size="64"
                                        >{{ w.icon }}</VIcon>
                                    </div>
                                    <h3 class="culture-title mb-3">{{ w.title }}</h3>
                                    <p class="culture-description">
                                        {{ w.body }}
                                    </p>
                                    <p class="mt-3">
                                        <RouterLink
                                            :to="w.to"
                                            class="mission-crosslink"
                                            @click="ga4.trackEvent('culture_value_click', { value: w.title, section: 'how_we_work' })"
                                        >{{ w.link }}</RouterLink>
                                    </p>
                                </VCardText>
                            </VCard>
                        </VCol>
                    </VRow>
                </VContainer>
            </section>

            <section class="contact-section py-16">
                <VContainer>
                    <VRow
                        align="center"
                        justify="center"
                    >
                        <VCol
                            cols="12"
                            lg="8"
                            class="text-center"
                        >
                            <h2 class="contact-title mb-4">{{ ABOUT_CONTACT.h2 }}</h2>
                            <p class="contact-description mb-8">
                                {{ ABOUT_CONTACT.body }}
                            </p>
                            <div class="contact-actions mb-8">
                                <VBtn
                                    color="primary"
                                    size="x-large"
                                    :to="ABOUT_CONTACT.primary.to"
                                    class="me-4"
                                    @click="ga4.trackEvent('cta_click', { button_location: 'contact', button_text: ABOUT_CONTACT.primary.label, page: 'about_us' })"
                                >
                                    {{ ABOUT_CONTACT.primary.label }}
                                </VBtn>
                                <VBtn
                                    variant="outlined"
                                    size="x-large"
                                    :href="ABOUT_CONTACT.email.href"
                                    @click="ga4.trackEvent('contact_click', { contact_type: 'email', contact_method: 'team', section: 'contact_actions' })"
                                >
                                    {{ ABOUT_CONTACT.email.label }}
                                </VBtn>
                            </div>
                            <div class="contact-links">
                                <VBtn
                                    variant="text"
                                    :href="ABOUT_CONTACT.discord.href"
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    class="me-4"
                                    @click="ga4.trackEvent('social_link_click', { platform: 'discord', section: 'contact_links' })"
                                >
                                    <VIcon start>mdi-discord</VIcon>
                                    {{ ABOUT_CONTACT.discord.label }}
                                </VBtn>
                                <VBtn
                                    variant="text"
                                    :href="ABOUT_CONTACT.support.href"
                                    class="me-4"
                                    @click="ga4.trackEvent('contact_click', { contact_type: 'email', contact_method: 'support', section: 'contact_links' })"
                                >
                                    <VIcon start>mdi-email</VIcon>
                                    {{ ABOUT_CONTACT.support.label }}
                                </VBtn>
                            </div>
                        </VCol>
                    </VRow>
                </VContainer>
            </section>
        </div>
    </SeoPageLayout>
</template>

<style lang="scss" scoped>
@use "@styles/marketing" as mk;

.people-list {
    margin: 0;
    padding: 0;
    list-style: none;
}

.hero-section {
    background: linear-gradient(135deg,
            color-mix(in srgb, var(--vx-mint-strong) 5%, transparent) 0%,
            var(--vx-white) 50%,
            mk.mint(5%) 100%);
    padding: 4rem 0;

    .hero-title {
        font-size: 3rem;
        font-weight: 800;
        line-height: 1.1;
        margin-bottom: 1.5rem;

        @media (max-width: 768px) {
            font-size: 2.5rem;
        }
    }

    .hero-description {
        font-size: 1.25rem;
        line-height: 1.6;
        color: mk.ink(80%);
        margin-bottom: 2rem;
    }

    .hero-stats {
        display: flex;
        gap: 2rem;
        margin-bottom: 2rem;

        @media (max-width: 768px) {
            gap: 1rem;
        }

        .stat-item {
            text-align: center;

            .stat-number {
                font-size: 2rem;
                font-weight: 800;
                color: mk.$mint-on-light;
                line-height: 1;
            }

            .stat-label {
                font-size: 0.875rem;
                color: var(--vx-fg-muted);
                font-weight: 500;
            }
        }
    }

    .about-preview {
        border-radius: 1rem;
        overflow: hidden;
    }
}

.mission-section {
    .mission-title {
        font-size: 2.5rem;
        font-weight: 700;
    }

    .mission-description {
        font-size: 1.125rem;
        color: var(--vx-fg-muted);
        line-height: 1.6;
    }

    .mission-crosslink {
        color: mk.$mint-on-light;
        font-weight: 600;
        text-decoration: none;

        &:hover { text-decoration: underline; }
    }

    .value-item {
        display: flex;
        align-items: flex-start;

        .value-title {
            font-size: 1.125rem;
            font-weight: 600;
            margin-bottom: 0.25rem;
        }

        .value-description {
            color: var(--vx-fg-muted);
            margin: 0;
        }
    }

    .vision-subtitle {
        font-size: 1rem;
        font-weight: 600;
        text-transform: uppercase;
        letter-spacing: 0.05em;
    }

    .vision-title {
        font-size: 2rem;
        font-weight: 700;
    }

    .vision-description {
        font-size: 1.125rem;
        color: var(--vx-fg-muted);
        line-height: 1.6;
    }

    .vision-highlight {
        border-radius: 1rem;
        border-left: 4px solid mk.$mint-on-light;

        .vision-quote {
            font-size: 1.125rem;
            font-style: italic;
            color: mk.ink(80%);
            line-height: 1.6;
            margin: 0;
        }

        .quote-author {
            color: mk.ink(60%);
        }
    }
}

.company-section {
    background: var(--vx-white);
    position: relative;

    &::before {
        content: '';
        position: absolute;
        top: 0;
        left: 0;
        right: 0;
        bottom: 0;
        background: color-mix(in srgb, var(--vx-mint-strong) 2%, transparent);
        z-index: 0;
    }

    > .v-container {
        position: relative;
        z-index: 1;
    }

    .company-story {
        border-radius: 1rem;

        .story-title {
            font-size: 1.75rem;
            font-weight: 700;
            color: mk.$mint-on-light;
        }

        .story-text {
            font-size: 1rem;
            color: var(--vx-fg-muted);
            line-height: 1.6;
            margin-bottom: 1rem;
        }

        .story-milestones {
            margin-top: 2rem;

            .milestone {
                .milestone-year {
                    font-size: 1.5rem;
                    font-weight: 800;
                    color: mk.$mint-on-light;
                    line-height: 1;
                }

                .milestone-event {
                    font-size: 1.875rem;
                    color: var(--vx-ink);
                    font-weight: 800;
                }
            }
        }
    }
}

.culture-section {
    .section-header {
        .section-title {
            font-size: 2.5rem;
            font-weight: 700;
            margin-bottom: 1rem;
        }

        .section-description {
            font-size: 1.125rem;
            color: var(--vx-fg-muted);
            max-width: 600px;
            margin: 0 auto;
        }
    }

    .culture-card {
        border-radius: 1rem;
        transition: all 0.3s ease;

        &:hover {
            transform: translateY(-4px);
            box-shadow: 0 12px 40px color-mix(in srgb, var(--vx-mint-strong) 15%, transparent) !important;
        }

        .culture-title {
            font-size: 1.25rem;
            font-weight: 600;
        }

        .culture-description {
            color: var(--vx-fg-muted);
            line-height: 1.6;
        }
    }
}

.contact-section {
    .contact-title {
        font-size: 2.5rem;
        font-weight: 700;
    }

    .contact-description {
        font-size: 1.125rem;
        color: var(--vx-fg-muted);
        max-width: 600px;
        margin: 0 auto 2rem auto;
    }

    .contact-links {
        display: flex;
        justify-content: center;
        gap: 1rem;
        flex-wrap: wrap;
    }
}

@include mk.vuetify-primary;
</style>
