<script setup lang="ts">
import {
  buildTile,
  upcomingVendorArchives,
  vendorArchives,
  type VendorTile,
} from '@/shared/articles'
import { useGA4 } from '@/shared/ga4-client'
import {
  FOOTER_TAGLINE,
  footerBottomLinks,
  footerColumns,
  footerDocsLink,
  type FooterColumn,
  type FooterGroup,
  type SiteLink,
} from '@/shared/site-links'
import { reactive } from 'vue'
import { useRouter } from 'vue-router'
import { useDarkChrome } from '@/composables/useDarkChrome'

const ga4 = useGA4()

// The footer is always ink: its buttons take the dark theme's gold.
const darkChrome = useDarkChrome()

// Below desktop width each column collapses to a disclosure row. Desktop
// shows every list regardless, so this only matters on tablets and phones.
// The lists stay in the DOM when closed, so crawlers and find-in-page still
// reach every link.
const openColumns = reactive<Record<string, boolean>>({})

const toggleColumn = (title: string): void => {
    openColumns[title] = !openColumns[title]
}

const columnId = (title: string): string =>
    `footer-col-${title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`

// A column's main group, then its second group when it has one.
const columnGroups = (col: FooterColumn): FooterGroup[] =>
    col.more ? [col, col.more] : [col]

const columnLinks = (col: FooterColumn): SiteLink[] =>
    columnGroups(col).flatMap(g => g.links)

const router = useRouter()

const openDemoDialog = (): void => {
    router.push('/request-a-demo')
    ga4.trackInteraction('demo_dialog_opened', 'engagement', 'site_footer_cta')
}

const clickEvent = (link: SiteLink): string =>
    link.external ? 'footer_external_link_click' : 'footer_link_click'

const shippedVendorTiles: VendorTile[] = vendorArchives()
    .map(a => buildTile(a.vendor!, a.path, false))

const upcomingVendorTiles: VendorTile[] = upcomingVendorArchives
    .map(v => buildTile(v.vendor, undefined, true))
</script>

<template>
    <footer
        class="site-footer"
        :class="darkChrome"
    >
        <div class="footer-inner">
            <VContainer class="footer-container">
                <!-- Top band: brand and tagline, with both calls to action -->
                <div class="footer-band">
                    <div class="footer-brand">
                        <RouterLink to="/" class="footer-logo-link" aria-label="Vulnesis Home">
                            <div class="footer-mark" role="img" aria-label="Vulnesis Logo"></div>
                            <div class="footer-wordmark" role="img" aria-label="Vulnesis"></div>
                        </RouterLink>
                        <p class="tagline-text">
                            {{ FOOTER_TAGLINE }}
                        </p>
                    </div>
                    <div class="footer-docs">
                        <span class="footer-col-title footer-docs__title">Documentation</span>
                        <a
                            :href="footerDocsLink.href"
                            class="footer-docs__search"
                            target="_blank"
                            rel="noopener noreferrer"
                            @click="ga4.trackInteraction('footer_external_link_click', 'navigation', footerDocsLink.text)"
                        >
                            <VIcon size="18" class="footer-docs__icon">mdi-magnify</VIcon>
                            <span class="footer-docs__label">{{ footerDocsLink.text }}</span>
                            <span class="footer-docs__host">docs.vulnes.is</span>
                        </a>
                    </div>
                    <div class="footer-ctas">
                        <VBtn
                            class="footer-demo-btn"
                            size="large"
                            @click="openDemoDialog"
                        >
                            Request a demo
                            <VIcon end size="16">mdi-arrow-right</VIcon>
                        </VBtn>
                        <RouterLink
                            to="/features/community"
                            class="footer-free-cta"
                            @click="ga4.trackInteraction('footer_link_click', 'navigation', 'Start free')"
                        >
                            <span class="footer-free-cta__label">Start free</span>
                            <span class="footer-free-cta__tab" aria-hidden="true">
                                <span class="footer-free-cta__mark" />
                            </span>
                        </RouterLink>
                    </div>
                </div>

                <!-- Link columns: five across on desktop, disclosure rows below -->
                <nav class="footer-nav-columns" aria-label="Footer">
                    <div
                        v-for="col in footerColumns"
                        :key="col.title"
                        class="footer-col"
                        :class="{ 'footer-col--open': openColumns[col.title] }"
                    >
                        <h4 class="footer-col-title">
                            <button
                                type="button"
                                class="footer-col-toggle"
                                :aria-expanded="openColumns[col.title] ? 'true' : 'false'"
                                :aria-controls="columnId(col.title)"
                                @click="toggleColumn(col.title)"
                            >
                                <span>
                                    {{ col.title }}
                                    <span class="footer-col-count">{{ columnLinks(col).length }}</span>
                                </span>
                                <VIcon class="footer-col-chevron" size="18">mdi-chevron-down</VIcon>
                            </button>
                        </h4>
                        <div :id="columnId(col.title)" class="footer-col-body">
                            <template v-for="(group, gi) in columnGroups(col)" :key="group.title">
                                <h5 v-if="gi > 0" class="footer-col-title footer-col-subtitle">{{ group.title }}</h5>
                                <ul class="footer-col-links">
                                    <li v-for="link in group.links" :key="link.text">
                                        <RouterLink
                                            v-if="link.to"
                                            :to="link.to"
                                            @click="ga4.trackInteraction(clickEvent(link), 'navigation', link.text)"
                                        >{{ link.text }}</RouterLink>
                                        <a
                                            v-else
                                            :href="link.href"
                                            :target="link.external ? '_blank' : undefined"
                                            :rel="link.external ? 'noopener noreferrer' : undefined"
                                            @click="ga4.trackInteraction(clickEvent(link), 'navigation', link.text)"
                                        >
                                            {{ link.text }}
                                            <VIcon v-if="link.external" size="11" class="footer-ext-icon">mdi-open-in-new</VIcon>
                                        </a>
                                    </li>
                                </ul>
                            </template>
                        </div>
                    </div>
                </nav>

                <!-- Vendor Patching Advisories rail -->
                <div class="footer-vendor-rail">
                    <h4 class="footer-col-title">Vendor Patching Advisories</h4>
                    <div class="vendor-tile-grid">
                        <RouterLink
                            v-for="tile in shippedVendorTiles"
                            :key="tile.name"
                            :to="tile.to!"
                            class="vendor-tile vendor-tile--shipped"
                            @click="ga4.trackInteraction('footer_link_click', 'navigation', `Vendor: ${tile.name}`)"
                        >
                            <VIcon v-if="tile.mdi" size="22" class="vendor-tile-icon">{{ tile.mdi }}</VIcon>
                            <svg
                                v-else-if="tile.svg"
                                class="vendor-tile-svg"
                                viewBox="0 0 24 24"
                                xmlns="http://www.w3.org/2000/svg"
                                aria-hidden="true"
                            ><path :d="tile.svg" /></svg>
                            <span class="vendor-tile-name">{{ tile.label }}</span>
                        </RouterLink>
                        <div
                            v-for="tile in upcomingVendorTiles"
                            :key="tile.name"
                            class="vendor-tile vendor-tile--soon"
                            :aria-label="`${tile.name} advisories coming soon`"
                        >
                            <VIcon v-if="tile.mdi" size="22" class="vendor-tile-icon">{{ tile.mdi }}</VIcon>
                            <svg
                                v-else-if="tile.svg"
                                class="vendor-tile-svg"
                                viewBox="0 0 24 24"
                                xmlns="http://www.w3.org/2000/svg"
                                aria-hidden="true"
                            ><path :d="tile.svg" /></svg>
                            <span class="vendor-tile-name">{{ tile.label }}</span>
                            <span class="vendor-tile-soon-flag">Soon</span>
                        </div>
                    </div>
                </div>

                <!-- Bottom Bar -->
                <div class="footer-bottom">
                    <p class="footer-copyright">
                        &copy; {{ new Date().getFullYear() }} Vulnesis. All rights reserved.
                    </p>
                    <div class="footer-bottom-links">
                        <template v-for="link in footerBottomLinks" :key="link.text">
                            <RouterLink
                                v-if="link.to"
                                :to="link.to"
                                @click="ga4.trackInteraction(clickEvent(link), 'navigation', link.text)"
                            >{{ link.text }}</RouterLink>
                            <a
                                v-else
                                :href="link.href"
                                :target="link.external ? '_blank' : undefined"
                                :rel="link.external ? 'noopener noreferrer' : undefined"
                                @click="ga4.trackInteraction(clickEvent(link), 'navigation', link.text)"
                            >{{ link.text }}</a>
                        </template>
                    </div>
                </div>
            </VContainer>
        </div>
    </footer>
</template>

<style lang="scss" scoped>
@use "@styles/marketing" as mk;

$footer-bg: var(--vx-ink-2);
$footer-text: var(--vx-bone);
$footer-heading: var(--vx-cream);
$footer-muted: mk.bone(70%);
$footer-border: mk.bone(10%);
$footer-cyan: var(--vx-mint);

.site-footer {
    background: $footer-bg;
    color: $footer-text;
    position: relative;
    overflow: hidden;
}

.footer-inner {
    position: relative;
}

.footer-container {
    max-width: 1440px;
    padding-top: 56px;
    padding-bottom: 32px;
}

// The tablet and phone breakpoint: below it the link columns collapse.
$footer-collapse: 1100px;

// ── Top band: brand + both calls to action ──
.footer-band {
    display: flex;
    justify-content: space-between;
    align-items: flex-end;
    gap: 40px;
    padding-bottom: 44px;
    border-bottom: 1px solid $footer-border;

    @media (max-width: $footer-collapse) {
        flex-direction: column;
        align-items: flex-start;
        gap: 28px;
        padding-bottom: 32px;
    }
}

.footer-brand {
    flex: 1 1 0;
    max-width: 460px;
}

// One docs site, so one entry for it: a search-styled link that opens the
// docs search dialog on arrival (docs.vulnes.is/?search).
.footer-docs {
    flex: 1 1 0;
    max-width: 480px;
    display: flex;
    flex-direction: column;
    gap: 10px;

    @media (max-width: $footer-collapse) {
        align-self: stretch;
        max-width: 520px;
    }
}

.footer-docs__title {
    margin: 0;
}

.footer-docs__search {
    display: flex;
    align-items: center;
    gap: 12px;
    min-height: 52px;
    padding: 0 14px 0 16px;
    border-radius: 10px;
    background: mk.bone(6%);
    border: 1px solid mk.bone(16%);
    text-decoration: none;
    transition: background 0.2s ease, border-color 0.2s ease;

    &:hover {
        background: mk.bone(10%);
        border-color: mk.mint(45%);

        .footer-docs__label {
            color: var(--vx-white);
        }
    }

    &:focus-visible {
        outline: 2px solid var(--vx-mint);
        outline-offset: 2px;
    }
}

.footer-docs__icon {
    color: $footer-cyan;
}

.footer-docs__label {
    flex: 1;
    min-width: 0;
    font-size: 0.95rem;
    color: $footer-muted;
    transition: color 0.2s ease;
}

.footer-docs__host {
    font-family: var(--font-mono);
    font-size: 0.75rem;
    color: mk.bone(55%);

    @media (max-width: 359px) {
        display: none;
    }
}

.footer-ctas {
    display: flex;
    align-items: flex-end;
    gap: 20px;
    flex-wrap: wrap;

    @media (max-width: 640px) {
        gap: 14px;
    }
}

// Start free in the hero "Request a demo" style: a sand-to-mint label with the
// mark on an offset mint tab, bottom-aligned with Request a demo.
.footer-free-cta {
    position: relative;
    display: inline-block;
    padding: 30px 28px 0 0;
    text-decoration: none;
    transition: filter 0.25s ease, transform 0.2s ease;

    &:hover {
        filter: brightness(1.06) drop-shadow(0 4px 16px rgba(255, 196, 0, 0.45));
        transform: translateY(-2px);
    }

    &:focus-visible {
        outline: 2px solid var(--vx-mint);
        outline-offset: 4px;
        border-radius: 12px;
    }
}

.footer-free-cta__label {
    display: block;
    padding: 13px 30px;
    border-radius: 10px;
    border: 1px solid rgba(5, 8, 13, 0.18);
    background: linear-gradient(90deg, var(--vx-sand) 0%, color-mix(in srgb, var(--vx-sand) 55%, var(--vx-mint)) 60%, var(--vx-mint) 100%);
    color: var(--vx-ink);
    font-size: 1.25rem;

    @media (max-width: 640px) {
        padding: 13px 22px;
    }
    font-weight: 500;
    line-height: 1.1;
    white-space: nowrap;
}

.footer-free-cta__tab {
    position: absolute;
    top: 0;
    right: 0;
    width: 38px;
    height: 38px;
    border-radius: 8px;
    border: 1px solid rgba(5, 8, 13, 0.18);
    background: linear-gradient(135deg, color-mix(in srgb, var(--vx-mint) 70%, white), var(--vx-mint));
    display: flex;
    align-items: center;
    justify-content: center;
}

.footer-free-cta__mark {
    width: 20px;
    height: 20px;
    background-color: var(--vx-ink);
    -webkit-mask-image: url('/images/vulnesis-logo-white.svg');
    mask-image: url('/images/vulnesis-logo-white.svg');
    -webkit-mask-size: contain;
    mask-size: contain;
    -webkit-mask-repeat: no-repeat;
    mask-repeat: no-repeat;
    -webkit-mask-position: center;
    mask-position: center;
}

.footer-logo-link {
    display: inline-flex;
    align-items: center;
    gap: 12px;
    text-decoration: none;
    margin-bottom: 20px;
}

.footer-mark {
    width: 36px;
    height: 36px;
    flex-shrink: 0;
    background-color: var(--vx-white);
    -webkit-mask-image: url('/images/vulnesis-logo-white.svg');
    mask-image: url('/images/vulnesis-logo-white.svg');
    -webkit-mask-size: contain;
    mask-size: contain;
    -webkit-mask-repeat: no-repeat;
    mask-repeat: no-repeat;
    -webkit-mask-position: center;
    mask-position: center;
    transition: transform 0.3s ease;

    .footer-logo-link:hover & {
        transform: scale(1.06);
    }
}

.footer-wordmark {
    height: 1.6rem;
    width: auto;
    min-width: 120px;
    flex-shrink: 0;
    background-color: var(--vx-white);
    -webkit-mask-image: url('/images/vulnesis-banner-white.svg');
    mask-image: url('/images/vulnesis-banner-white.svg');
    -webkit-mask-size: contain;
    mask-size: contain;
    -webkit-mask-repeat: no-repeat;
    mask-repeat: no-repeat;
    -webkit-mask-position: center left;
    mask-position: center left;
}

.tagline-text {
    font-size: 0.95rem;
    line-height: 1.55;
    color: $footer-muted;
    margin: 0 0 20px;
}

.footer-demo-btn {
    background: $footer-cyan !important;
    color: $footer-bg !important;
    font-weight: 600;
    letter-spacing: 0.01em;
    border-radius: 10px;
    min-height: 52px;
    text-transform: none;
    transition: all 0.25s ease;

    &:hover {
        background: color-mix(in srgb, var(--vx-mint) 80%, var(--vx-sand)) !important;
        transform: translateY(-2px);
        box-shadow: 0 6px 20px mk.mint(30%);
    }
}

// ── Link columns ──
.footer-nav-columns {
    display: grid;
    grid-template-columns: repeat(5, minmax(0, 1fr));
    gap: 40px 32px;
    padding: 48px 0 52px;

    @media (max-width: $footer-collapse) {
        display: flex;
        flex-direction: column;
        gap: 0;
        padding: 8px 0 24px;
    }
}

.footer-col-title {
    font-size: 0.75rem;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.08em;
    color: $footer-heading;
    margin: 0 0 18px;

    @media (max-width: $footer-collapse) {
        margin: 0;
    }
}

// On desktop the toggle is a plain heading: no pointer, no chevron or count.
.footer-col-toggle {
    all: unset;
    box-sizing: border-box;
    display: flex;
    align-items: center;
    justify-content: space-between;
    width: 100%;
    font: inherit;
    letter-spacing: inherit;
    text-transform: inherit;
    color: inherit;
    cursor: default;

    @media (max-width: $footer-collapse) {
        min-height: 56px;
        font-size: 0.8rem;
        cursor: pointer;

        &:focus-visible {
            outline: 2px solid var(--vx-mint);
            outline-offset: 2px;
            border-radius: 6px;
        }
    }
}

.footer-col-count,
.footer-col-chevron {
    display: none !important;
}

.footer-col-count {
    margin-left: 10px;
    font-family: var(--font-mono);
    font-size: 0.7rem;
    font-weight: 500;
    letter-spacing: 0;
    color: mk.bone(50%);
}

.footer-col-chevron {
    transition: transform 0.2s ease;
}

@media (max-width: $footer-collapse) {
    .footer-col {
        border-bottom: 1px solid $footer-border;
    }

    .footer-col-count {
        display: inline !important;
    }

    .footer-col-chevron {
        display: inline-flex !important;
    }

    .footer-col--open .footer-col-chevron {
        transform: rotate(180deg);
    }
}

// The column body holds the main list and any second group. Below desktop
// width it is what the disclosure row shows and hides.
.footer-col-body {
    @media (max-width: $footer-collapse) {
        display: none;
        padding-bottom: 22px;

        .footer-col--open & {
            display: block;
        }
    }
}

// A second group's heading inside a column ("Get help" under Developers).
.footer-col-subtitle {
    margin: 28px 0 18px;

    @media (max-width: $footer-collapse) {
        margin: 22px 0 14px;
        font-size: 0.7rem;
    }
}

.footer-col-links {
    list-style: none;
    padding: 0;
    margin: 0;

    li {
        margin-bottom: 11px;

        &:last-child {
            margin-bottom: 0;
        }
    }

    @media (max-width: $footer-collapse) {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 14px 24px;

        li {
            margin-bottom: 0;
        }

        a {
            font-size: 0.95rem;
        }
    }

    @media (max-width: 640px) {
        grid-template-columns: minmax(0, 1fr);

        a {
            min-height: 28px;
        }
    }

    a {
        color: $footer-muted;
        text-decoration: none;
        font-size: 0.875rem;
        font-weight: 400;
        line-height: 1.5;
        display: inline-flex;
        align-items: center;
        gap: 4px;
        transition: color 0.2s ease;

        &:hover {
            color: var(--vx-white);
        }
    }
}

.footer-ext-icon {
    opacity: 0.4;
    transition: opacity 0.2s ease;

    a:hover & {
        opacity: 0.75;
    }
}

// ── Vendor tile rail ──
.footer-vendor-rail {
    border-top: 1px solid $footer-border;

    @media (max-width: $footer-collapse) {
        border-top: 0;
    }

    padding-top: 28px;
    margin-bottom: 32px;
}

.vendor-tile-grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(104px, 1fr));
    gap: 10px;

    @media (max-width: 599px) {
        grid-template-columns: repeat(auto-fill, minmax(92px, 1fr));
    }

    @media (max-width: 359px) {
        grid-template-columns: repeat(2, 1fr);
    }
}

.vendor-tile {
    position: relative;
    min-height: 82px;
    border-radius: 10px;
    padding: 10px 8px 8px;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 6px;
    text-decoration: none;
    transition: transform 0.18s ease, background 0.18s ease, border-color 0.18s ease;

    @media (max-width: 599px) {
        min-height: 78px;
    }
}

.vendor-tile--shipped {
    background: mk.mint(6%);
    border: 1px solid mk.mint(18%);

    .vendor-tile-icon {
        color: $footer-cyan;
    }

    .vendor-tile-svg {
        fill: $footer-cyan;
    }

    .vendor-tile-name {
        color: $footer-text;
    }

    &:hover {
        background: mk.mint(14%);
        border-color: mk.mint(40%);
        transform: translateY(-2px);

        .vendor-tile-name {
            color: var(--vx-white);
        }
    }
}

.vendor-tile--soon {
    background: transparent;
    border: 1px dashed $footer-border;
    cursor: default;

    .vendor-tile-icon {
        color: $footer-muted;
        opacity: 0.7;
    }

    .vendor-tile-svg {
        fill: $footer-muted;
        opacity: 0.7;
    }

    .vendor-tile-name {
        color: $footer-muted;
    }
}

.vendor-tile-svg {
    width: 22px;
    height: 22px;
    display: block;
}

.vendor-tile-name {
    font-size: 0.7rem;
    font-weight: 500;
    line-height: 1.25;
    max-width: 100%;
    text-align: center;
    word-break: break-word;
    overflow-wrap: break-word;
    hyphens: auto;
}

.vendor-tile-soon-flag {
    position: absolute;
    top: 4px;
    right: 4px;
    font-size: 0.5rem;
    font-weight: 700;
    letter-spacing: 0.06em;
    text-transform: uppercase;
    color: $footer-muted;
    background: mk.bone(8%);
    padding: 1px 4px;
    border-radius: 3px;
    line-height: 1.3;
}

// ── Bottom Bar ──
.footer-bottom {
    border-top: 1px solid $footer-border;
    padding-top: 24px;
    display: flex;
    align-items: center;
    justify-content: space-between;
    flex-wrap: wrap;
    gap: 12px;
}

.footer-copyright {
    font-size: 0.8rem;
    color: $footer-muted;
    margin: 0;
}

.footer-bottom-links {
    display: flex;
    gap: 20px;
    flex-wrap: wrap;

    a {
        font-size: 0.8rem;
        color: $footer-muted;
        text-decoration: none;
        transition: color 0.2s ease;

        &:hover {
            color: var(--vx-white);
        }
    }
}

// ── Mobile ──
@media (max-width: 599px) {
    .footer-container {
        padding-top: 40px;
        padding-bottom: 24px;
    }


    .footer-bottom {
        flex-direction: column;
        align-items: flex-start;
    }
}
</style>
