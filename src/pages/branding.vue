<script setup lang="ts">
import SeoPageLayout from '@/components/SeoPageLayout.vue'
import { BRAND_COLORS } from '@shared/brand-swatches'

const PR_CALENDAR_URL = 'https://calendar.google.com/calendar/u/0/appointments/schedules/AcZssZ3XcGx-gqKOeie9QziCwWt6ZtFd6qISWMoft2b_cb4tNe1om_VjhCtTwDY2K3jfAFo_o2UVnl-X'

interface LogoVariant {
    name: string
    file: string
    bg: string
    description: string
}

interface LogoVariantExt extends LogoVariant {
    imgStyle?: string
}

const LOGO_VARIANTS: LogoVariantExt[] = [
    { name: 'Primary logo', file: '/images/vulnesis-logo.svg', bg: 'var(--vx-white)', description: 'Use on white and light backgrounds' },
    { name: 'Primary logo', file: '/images/vulnesis-logo-white.svg', bg: 'var(--vx-ink)', description: 'Use on Ink and dark backgrounds' },
    { name: 'Banner (white)', file: '/images/vulnesis-banner-white.svg', bg: 'var(--vx-ink)', description: 'Use on dark / ink backgrounds' },
    { name: 'Banner (Ink)', file: '/images/vulnesis-banner-dark.svg', bg: 'var(--vx-cream)', description: 'Use on Bone and light backgrounds' },
    { name: 'App icon', file: '/android-chrome-512x512.png', bg: 'var(--vx-cream)', description: 'Square app icon for avatars and favicons' },
    { name: 'App icon (alternative)', file: '/android-chrome-512x512.png', bg: 'var(--vx-cream)', description: 'App icon with slight rounded corners', imgStyle: 'border-radius: 22.5%' },
]
</script>

<template>
    <SeoPageLayout
        title="Media & Branding"
        description="Vulnesis brand guidelines: logos, colours, typography and attribution requirements for press, media and partners."
        keywords="vulnetix brand, logo, media kit, press kit, brand guidelines"
    >
        <section class="brand-page">
            <VContainer>
                <!-- Header -->
                <header class="brand-header">
                    <div class="brand-header__eyebrow">
                        MEDIA &amp; BRANDING
                    </div>
                    <h1 class="brand-header__title">
                        Brand Guidelines
                    </h1>
                    <p class="brand-header__lead">
                        Everything you need to represent Vulnesis accurately in press coverage, partner materials, and public communications.
                    </p>
                </header>

                <!-- PR enquiries banner -->
                <div class="brand-pr-banner">
                    <div class="brand-pr-banner__body">
                        <VIcon
                            icon="mdi-calendar-clock"
                            size="24"
                            class="brand-pr-banner__icon"
                        />
                        <div>
                            <div class="brand-pr-banner__label">
                                Press &amp; PR enquiries
                            </div>
                            <div class="brand-pr-banner__sub">
                                Book a media briefing. Please mention it is a PR enquiry when scheduling.
                            </div>
                        </div>
                    </div>
                    <a
                        :href="PR_CALENDAR_URL"
                        target="_blank"
                        rel="noopener noreferrer"
                        class="brand-pr-banner__btn"
                    >
                        Book a call
                        <VIcon
                            icon="mdi-arrow-top-right"
                            size="15"
                        />
                    </a>
                </div>

                <!-- Logos -->
                <div class="brand-section">
                    <h2 class="brand-section__title">
                        Logo
                    </h2>
                    <p class="brand-section__lead">
                        Always use official logo files. Do not recreate, distort, recolour, or add effects to the Vulnesis logo.
                    </p>
                    <div class="brand-logos">
                        <div
                            v-for="v in LOGO_VARIANTS"
                            :key="v.file + v.description"
                            class="brand-logo-card"
                        >
                            <div
                                class="brand-logo-card__preview"
                                :style="{ background: v.bg }"
                            >
                                <img
                                    :src="v.file"
                                    :alt="v.name"
                                    class="brand-logo-card__img"
                                    :style="v.imgStyle"
                                >
                            </div>
                            <div class="brand-logo-card__meta">
                                <span class="brand-logo-card__name">{{ v.name }}</span>
                                <span class="brand-logo-card__desc">{{ v.description }}</span>
                            </div>
                        </div>
                    </div>

                    <div class="brand-dos-donts">
                        <div class="brand-dos">
                            <div class="brand-dos-donts__head brand-dos-donts__head--do">
                                <VIcon
                                    icon="mdi-check-circle"
                                    size="18"
                                />
                                Do
                            </div>
                            <ul>
                                <li>Use the official logo files provided above</li>
                                <li>Maintain clear space of at least the height of the "V" around the logo</li>
                                <li>Use the primary logo on light backgrounds and the white banner on dark backgrounds</li>
                                <li>Reproduce the logo at a size where all elements remain legible</li>
                            </ul>
                        </div>
                        <div class="brand-donts">
                            <div class="brand-dos-donts__head brand-dos-donts__head--dont">
                                <VIcon
                                    icon="mdi-close-circle"
                                    size="18"
                                />
                                Don't
                            </div>
                            <ul>
                                <li>Don't recolour, outline, shadow, or alter the logo in any way</li>
                                <li>Don't use the logo on backgrounds that create poor contrast</li>
                                <li>Don't stretch, squash, or rotate the logo</li>
                                <li>Don't place the logo inside a box or container unless approved by Vulnesis</li>
                                <li>Don't use the logo to suggest partnership or endorsement without written approval</li>
                            </ul>
                        </div>
                    </div>
                </div>

                <!-- Colours -->
                <div class="brand-section">
                    <h2 class="brand-section__title">
                        Brand Colours
                    </h2>
                    <p class="brand-section__lead">
                        Reproduce these colour values exactly. Do not substitute or approximate: off-brand colours undermine recognition.
                    </p>
                    <div class="brand-swatches">
                        <div
                            v-for="c in BRAND_COLORS"
                            :key="c.token"
                            class="brand-swatch"
                            :class="{ 'brand-swatch--dark': c.onDark }"
                        >
                            <div
                                class="brand-swatch__color"
                                :style="{ background: `var(${c.token})`, border: c.onDark ? '1px solid color-mix(in srgb, var(--vx-ink) 12%, transparent)' : 'none' }"
                            />
                            <div class="brand-swatch__meta">
                                <span class="brand-swatch__name">{{ c.name }}</span>
                                <code class="brand-swatch__hex">{{ c.hex }}</code>
                                <code class="brand-swatch__rgb">rgb({{ c.rgb }})</code>
                                <span class="brand-swatch__usage">{{ c.usage }}</span>
                            </div>
                        </div>
                    </div>
                </div>

                <!-- Typography -->
                <div class="brand-section">
                    <h2 class="brand-section__title">
                        Typography
                    </h2>
                    <div class="brand-type-grid">
                        <div class="brand-type-card">
                            <div
                                class="brand-type-card__sample"
                                style="font-family: var(--font-sans);"
                            >
                                Geist
                            </div>
                            <div class="brand-type-card__meta">
                                <span class="brand-type-card__role">Primary typeface</span>
                                <span class="brand-type-card__stack">Geist → Inter → system-ui → sans-serif</span>
                                <span class="brand-type-card__use">Headings, body text, UI labels</span>
                            </div>
                        </div>
                        <div class="brand-type-card">
                            <div
                                class="brand-type-card__sample"
                                style="font-family: var(--font-mono); font-size: 1.6rem;"
                            >
                                Geist Mono
                            </div>
                            <div class="brand-type-card__meta">
                                <span class="brand-type-card__role">Monospace typeface</span>
                                <span class="brand-type-card__stack">Geist Mono → JetBrains Mono → SFMono-Regular → monospace</span>
                                <span class="brand-type-card__use">Code, CVE identifiers, technical data</span>
                            </div>
                        </div>
                    </div>
                </div>

                <!-- Attribution -->
                <div class="brand-section">
                    <h2 class="brand-section__title">
                        Attribution Requirements
                    </h2>
                    <p class="brand-section__lead">
                        When referencing Vulnesis in publications, articles, or other media, please follow these guidelines.
                    </p>
                    <div class="brand-attribution-list">
                        <div class="brand-attr-item">
                            <VIcon
                                icon="mdi-domain"
                                size="20"
                                class="brand-attr-item__icon"
                            />
                            <div>
                                <div class="brand-attr-item__label">
                                    Company name
                                </div>
                                <div class="brand-attr-item__value">
                                    Vulnesis Pty Ltd (ABN 18&nbsp;684&nbsp;319&nbsp;917)
                                </div>
                                <div class="brand-attr-item__note">
                                    Shortened to <strong>Vulnesis</strong> in running text. Do not write "VulnetiX", "vulnetix", or any other variation.
                                </div>
                            </div>
                        </div>
                        <div class="brand-attr-item">
                            <VIcon
                                icon="mdi-web"
                                size="20"
                                class="brand-attr-item__icon"
                            />
                            <div>
                                <div class="brand-attr-item__label">
                                    Website
                                </div>
                                <div class="brand-attr-item__value">
                                    <a
                                        href="https://www.vulnes.is"
                                        target="_blank"
                                        rel="noopener noreferrer"
                                    >www.vulnes.is</a>
                                </div>
                            </div>
                        </div>
                        <div class="brand-attr-item">
                            <VIcon
                                icon="mdi-map-marker"
                                size="20"
                                class="brand-attr-item__icon"
                            />
                            <div>
                                <div class="brand-attr-item__label">
                                    Headquarters
                                </div>
                                <div class="brand-attr-item__value">
                                    Australia
                                </div>
                            </div>
                        </div>
                        <div class="brand-attr-item">
                            <VIcon
                                icon="mdi-tag-outline"
                                size="20"
                                class="brand-attr-item__icon"
                            />
                            <div>
                                <div class="brand-attr-item__label">
                                    Category
                                </div>
                                <div class="brand-attr-item__value">
                                    Application Security / Vulnerability Management
                                </div>
                                <div class="brand-attr-item__note">
                                    Vulnesis provides a Vulnerability Database (VDB) and supply-chain security platform for software teams.
                                </div>
                            </div>
                        </div>
                        <div class="brand-attr-item">
                            <VIcon
                                icon="mdi-copyright"
                                size="20"
                                class="brand-attr-item__icon"
                            />
                            <div>
                                <div class="brand-attr-item__label">
                                    Copyright line
                                </div>
                                <div class="brand-attr-item__value">
                                    © {{ new Date().getFullYear() }} Vulnesis Pty Ltd. All rights reserved.
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                <!-- Contact / PR -->
                <div class="brand-section brand-section--last">
                    <h2 class="brand-section__title">
                        Media &amp; Press Enquiries
                    </h2>
                    <p class="brand-section__lead">
                        For interviews, press releases, product briefings, and partnership announcements, book a call using the link below. Please note that it is a PR enquiry when you schedule so we can prepare appropriately.
                    </p>
                    <a
                        :href="PR_CALENDAR_URL"
                        target="_blank"
                        rel="noopener noreferrer"
                        class="brand-pr-cta"
                    >
                        <VIcon
                            icon="mdi-calendar-clock-outline"
                            size="22"
                        />
                        <span>Book a media briefing</span>
                        <VIcon
                            icon="mdi-arrow-top-right"
                            size="16"
                        />
                    </a>
                    <p class="brand-general-contact">
                        For general enquiries: <a href="mailto:support@vulnes.is">support@vulnes.is</a>
                    </p>
                </div>
            </VContainer>
        </section>
    </SeoPageLayout>
</template>

<style scoped>
.brand-page { padding: 3rem 0 5rem; }

/* Header */
.brand-header { text-align: center; max-width: 680px; margin: 0 auto 2.5rem; }
.brand-header__eyebrow {
    font-size: 0.72rem; font-weight: 700; letter-spacing: 0.14em; text-transform: uppercase;
    color: var(--vx-mint-strong); margin-bottom: 0.6rem;
}
.brand-header__title { font-size: 2.5rem; font-weight: 800; color: var(--vx-ink); margin: 0 0 0.75rem; line-height: 1.15; }
.brand-header__lead { font-size: 1.05rem; color: color-mix(in srgb, var(--vx-ink) 70%, transparent); line-height: 1.6; margin: 0; }

/* PR banner */
.brand-pr-banner {
    display: flex; align-items: center; justify-content: space-between; gap: 1rem; flex-wrap: wrap;
    background: linear-gradient(135deg, var(--vx-ink) 0%, var(--vx-ink-2) 100%);
    border-radius: 14px; padding: 1.1rem 1.4rem; margin-bottom: 3rem; color: var(--vx-bone);
}
.brand-pr-banner__body { display: flex; align-items: center; gap: 0.85rem; }
.brand-pr-banner__icon { color: var(--vx-mint); flex-shrink: 0; }
.brand-pr-banner__label { font-weight: 700; font-size: 0.95rem; color: var(--vx-white); }
.brand-pr-banner__sub { font-size: 0.82rem; color: color-mix(in srgb, var(--vx-bone) 75%, transparent); margin-top: 0.1rem; }
.brand-pr-banner__btn {
    display: inline-flex; align-items: center; gap: 0.35rem; white-space: nowrap;
    padding: 0.5rem 1.1rem; border-radius: 8px; font-size: 0.88rem; font-weight: 600;
    background: var(--vx-mint); color: var(--vx-ink); text-decoration: none;
    transition: opacity 120ms ease;
}
.brand-pr-banner__btn:hover { opacity: 0.85; }

/* Sections */
.brand-section { margin-bottom: 3rem; }
.brand-section--last { margin-bottom: 0; }
.brand-section__title {
    font-size: 1.4rem; font-weight: 700; color: var(--vx-ink);
    margin: 0 0 0.5rem; padding-bottom: 0.5rem; border-bottom: 2px solid var(--vx-mint);
    display: inline-block;
}
.brand-section__lead { font-size: 0.92rem; color: color-mix(in srgb, var(--vx-ink) 70%, transparent); margin: 0.6rem 0 1.25rem; line-height: 1.6; max-width: 640px; }

/* Logos */
.brand-logos { display: grid; grid-template-columns: repeat(auto-fill, minmax(220px, 1fr)); gap: 1rem; margin-bottom: 1.5rem; }
.brand-logo-card { border: 1px solid color-mix(in srgb, var(--vx-ink) 12%, transparent); border-radius: 12px; overflow: hidden; }
.brand-logo-card__preview {
    height: 140px; display: flex; align-items: center; justify-content: center; padding: 1.5rem;
}
.brand-logo-card__img { max-width: 100%; max-height: 100%; object-fit: contain; }
.brand-logo-card__meta { padding: 0.75rem 1rem; border-top: 1px solid color-mix(in srgb, var(--vx-ink) 8%, transparent); }
.brand-logo-card__name { display: block; font-weight: 600; font-size: 0.88rem; color: var(--vx-ink); }
.brand-logo-card__desc { display: block; font-size: 0.76rem; color: color-mix(in srgb, var(--vx-ink) 60%, transparent); margin-top: 0.15rem; }

/* Do / Don't */
.brand-dos-donts { display: grid; grid-template-columns: 1fr 1fr; gap: 1rem; }
.brand-dos-donts__head {
    display: flex; align-items: center; gap: 0.4rem; font-weight: 700; font-size: 0.88rem;
    margin-bottom: 0.6rem; padding: 0.4rem 0.6rem; border-radius: 6px;
}
.brand-dos-donts__head--do { background: color-mix(in srgb, var(--vx-mint-light) 15%, transparent); color: color-mix(in srgb, var(--vx-mint-light) 45%, var(--vx-ink)); }
.brand-dos-donts__head--dont { background: color-mix(in srgb, var(--vx-coral) 12%, transparent); color: color-mix(in srgb, var(--vx-coral) 60%, var(--vx-ink)); }
.brand-dos ul, .brand-donts ul { margin: 0 0 0 1.25rem; padding: 0; font-size: 0.84rem; color: color-mix(in srgb, var(--vx-ink) 80%, transparent); }
.brand-dos li, .brand-donts li { margin-bottom: 0.4rem; }

/* Swatches */
.brand-swatches { display: grid; grid-template-columns: repeat(auto-fill, minmax(240px, 1fr)); gap: 0.75rem; }
.brand-swatch { display: flex; gap: 0.75rem; align-items: flex-start; border: 1px solid color-mix(in srgb, var(--vx-ink) 10%, transparent); border-radius: 10px; padding: 0.6rem; }
.brand-swatch__color { width: 52px; height: 52px; border-radius: 8px; flex-shrink: 0; }
.brand-swatch__meta { display: flex; flex-direction: column; gap: 0.15rem; min-width: 0; }
.brand-swatch__name { font-weight: 700; font-size: 0.88rem; color: var(--vx-ink); }
.brand-swatch__hex, .brand-swatch__rgb {
    font-family: var(--font-mono); font-size: 0.76rem;
    color: color-mix(in srgb, var(--vx-ink) 65%, transparent); background: color-mix(in srgb, var(--vx-ink) 5%, transparent);
    padding: 0.05rem 0.3rem; border-radius: 4px; display: inline-block; width: fit-content;
}
.brand-swatch__usage { font-size: 0.74rem; color: color-mix(in srgb, var(--vx-ink) 60%, transparent); line-height: 1.35; margin-top: 0.1rem; }

/* Typography */
.brand-type-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 1rem; }
.brand-type-card { border: 1px solid color-mix(in srgb, var(--vx-ink) 12%, transparent); border-radius: 12px; padding: 1.5rem 1.25rem; }
.brand-type-card__sample { font-size: 2.2rem; font-weight: 700; color: var(--vx-ink); margin-bottom: 1rem; }
.brand-type-card__meta { display: flex; flex-direction: column; gap: 0.25rem; }
.brand-type-card__role { font-size: 0.82rem; font-weight: 700; color: var(--vx-mint-strong); text-transform: uppercase; letter-spacing: 0.06em; }
.brand-type-card__stack { font-size: 0.74rem; color: color-mix(in srgb, var(--vx-ink) 55%, transparent); font-family: var(--font-mono); }
.brand-type-card__use { font-size: 0.82rem; color: color-mix(in srgb, var(--vx-ink) 75%, transparent); }

/* Attribution */
.brand-attribution-list { display: flex; flex-direction: column; gap: 0; border: 1px solid color-mix(in srgb, var(--vx-ink) 12%, transparent); border-radius: 12px; overflow: hidden; }
.brand-attr-item { display: flex; gap: 1rem; align-items: flex-start; padding: 1rem 1.25rem; border-bottom: 1px solid color-mix(in srgb, var(--vx-ink) 7%, transparent); }
.brand-attr-item:last-child { border-bottom: none; }
.brand-attr-item__icon { color: var(--vx-mint-strong); flex-shrink: 0; margin-top: 0.1rem; }
.brand-attr-item__label { font-size: 0.72rem; font-weight: 700; text-transform: uppercase; letter-spacing: 0.06em; color: color-mix(in srgb, var(--vx-ink) 55%, transparent); margin-bottom: 0.2rem; }
.brand-attr-item__value { font-size: 0.92rem; font-weight: 600; color: var(--vx-ink); }
.brand-attr-item__value a { color: var(--vx-mint-strong); text-decoration: none; }
.brand-attr-item__value a:hover { text-decoration: underline; }
.brand-attr-item__note { font-size: 0.8rem; color: color-mix(in srgb, var(--vx-ink) 60%, transparent); margin-top: 0.25rem; line-height: 1.45; }

/* PR CTA */
.brand-pr-cta {
    display: inline-flex; align-items: center; gap: 0.5rem;
    padding: 0.75rem 1.4rem; border-radius: 10px; font-size: 0.95rem; font-weight: 700;
    background: var(--vx-ink); color: var(--vx-mint); text-decoration: none;
    transition: opacity 120ms ease; margin-bottom: 1rem;
}
.brand-pr-cta:hover { opacity: 0.85; }
.brand-general-contact { font-size: 0.86rem; color: color-mix(in srgb, var(--vx-ink) 65%, transparent); }
.brand-general-contact a { color: var(--vx-mint-strong); }

@media (max-width: 720px) {
    .brand-header__title { font-size: 1.8rem; }
    .brand-dos-donts { grid-template-columns: 1fr; }
    .brand-type-grid { grid-template-columns: 1fr; }
    .brand-pr-banner { flex-direction: column; align-items: flex-start; }
}
</style>
