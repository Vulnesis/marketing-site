<script setup lang="ts">
import MkBand from '@/components/marketing/mk-band.vue'
import MkCta from '@/components/marketing/mk-cta.vue'
import MkHero from '@/components/marketing/mk-hero.vue'
import SeoPageLayout from '@/components/SeoPageLayout.vue'
import { articles } from '@shared/articles'
import { useGA4 } from '@shared/ga4-client'
import { DOCS } from '@/shared/docs-links'
import { BROWSER_ID_SCHEME_COUNT, VDB_SOURCES } from '@shared/marketing-counts'

const ga4 = useGA4()

const article = articles.find(a => a.slug === `announcing-browser-plugin`)

const docsUrl = DOCS.browserExtension
// Store listings, live since 15 September 2026. The release assets stay
// published for sideloading and checksum verification, and are linked from the
// feature page rather than from here.
const chromeStoreUrl = 'https://chromewebstore.google.com/detail/vulnetix/mfopdnbogadgchlpfjmfehcococbdbdd'
// Locale-less AMO path so the reader lands in their own locale.
const firefoxStoreUrl = 'https://addons.mozilla.org/firefox/addon/vulnetix/'

const sidebarShot = 'https://vulnes.is/marketing/images/browser-plugin-sca-screenshot.png'

const trackFeatureCta = (): void => ga4.trackInteraction('browser_feature_cta_clicked', 'engagement', 'article_browser_launch')
const trackInstallCta = (): void => ga4.trackInteraction('browser_install_cta_clicked', 'engagement', 'article_browser_launch')

// Brief on purpose. Each of these has a fuller treatment on the feature page,
// and the article's job is to make someone want to read that.
const highlights = [
    {
        icon: 'mdi-cursor-default-click-outline',
        title: 'Hover any identifier',
        body: 'Every identifier in the page text is underlined. Hovering shows severity, age, affected product and whether anyone is exploiting it.',
    },
    {
        icon: 'mdi-dock-right',
        title: 'A real sidebar',
        body: 'Every identifier on the tab in one list, sorted KEV-first, filtered to what is exploited, malicious or critical. It stays open while you read.',
    },
    {
        icon: 'mdi-tag-multiple-outline',
        title: `${BROWSER_ID_SCHEME_COUNT} schemes`,
        body: 'Including CVE, GHSA, OSV, EUVD, GCVE, MAL, RUSTSEC, PYSEC, GO, SNYK, DSA, USN, RHSA and ALAS, because a distribution notice does not cite a CVE.',
    },
    {
        icon: 'mdi-web',
        title: 'Both engines',
        body: 'Chrome, Edge, Brave, Arc, Opera, Vivaldi and Chromium from one build; Firefox, Firefox ESR, Zen, LibreWolf and Waterfox from a signed add-on.',
    },
    {
        icon: 'mdi-eye-off-outline',
        title: 'The page never leaves',
        body: 'Detection is local. Page content, URLs, titles, history and anything you type are never transmitted, and there is no telemetry at all.',
    },
    {
        icon: 'mdi-gauge-low',
        title: 'Lookups on request',
        body: 'A bulletin can carry more than a hundred identifiers. Fetching happens when you ask, results cache for a day, and running out degrades to a link.',
    },
]
</script>


<template>
    <SeoPageLayout
        :title="article?.title ?? ``"
        :description="article?.description ?? ``"
        :keywords="article?.keywords"
    >
        <MkHero
            eyebrow="Product announcement"
            meta="1 September 2026"
        >
            <template #title>
                Vulnesis now runs in your browser.<br>
                <em>Every identifier on the page, answered where you found it.</em>
            </template>
            <template #lede>
                <p class="mk-hero__lede">
                    The Vulnesis browser extension makes every vulnerability identifier on every page
                    live. Hover one for the record, or open a sidebar listing all of them, ordered so
                    the ones being exploited are at the top. Detection runs in your browser; the page
                    itself is never sent anywhere.
                </p>
                <!--
                  The article is dated 1 September; both store listings went live
                  on the 15th. Dated in place rather than silently rewritten,
                  because the install instructions people read in the first two
                  weeks were the sideloading ones.
                -->
                <p class="hero-update">
                    <strong>Update, 15 September 2026:</strong> the extension is now published in the
                    Chrome Web Store and on Firefox Add-ons. Both listings are reviewed builds that
                    install in one click and update themselves; the release files linked from the
                    feature page remain published for sideloading and checksum verification.
                </p>
            </template>
            <template #actions>
                <a
                    :href="chromeStoreUrl"
                    target="_blank"
                    rel="noopener noreferrer"
                    class="mk-hero-btn mk-hero-btn--mint"
                    @click="trackInstallCta"
                >Add to Chrome</a>
                <a
                    :href="firefoxStoreUrl"
                    target="_blank"
                    rel="noopener noreferrer"
                    class="mk-hero-btn mk-hero-btn--sand"
                    @click="trackInstallCta"
                >Add to Firefox</a>
                <RouterLink
                    to="/features/browser-plugin"
                    class="hero-link"
                    @click="trackFeatureCta"
                >
                    Read the feature page
                </RouterLink>
            </template>
        </MkHero>

        <!-- ─── Why ───────────────────────────────────────────────────────── -->
        <MkBand :wrap="false">
            <div class="mk-wrap">
                <!--
                  Properties of the product, not of one page it was pointed at.
                  An earlier version led with "120 identifiers on a single vendor
                  bulletin", which is a fact about that month's Microsoft page
                  rather than about the extension: next month it is 90, and away
                  from the screenshot below it means nothing. Each of these three
                  is substantiated further down the article.
                -->
                <div class="stats">
                    <div class="stats__item">
                        <span class="mk-stat">4.8M</span>
                        <span class="mk-item-desc">Advisory records behind every hover</span>
                    </div>
                    <div class="stats__item">
                        <span class="mk-stat">20</span>
                        <span class="mk-item-desc">Exploit sources, counted separately</span>
                    </div>
                    <div class="stats__item">
                        <span class="mk-stat">4</span>
                        <span class="mk-item-desc">KEV catalogues, not one</span>
                    </div>
                </div>
            </div>
            <div class="mk-wrap mk-wrap--prose">
                <p class="mk-ey">
                    Why this matters
                </p>
                <h2 class="mk-h2">
                    The lookup is cheap. The interruption is not.
                </h2>
                <div class="mk-prose prose">
                    <p>
                        Vulnerability identifiers live in text. They arrive in vendor bulletins, release
                        notes, tickets, pull requests, newsletters and chat, and every single one is
                        inert: to find out whether it matters you select it, copy it, open a tab, search,
                        read, then come back and find your place again. Do that thirty times on one
                        Patch Tuesday page and the afternoon is gone, most of it spent on identifiers
                        that turned out not to matter.
                    </p>
                    <p>
                        The expensive part was never the lookup. It was the context switch around it, and
                        the fact that you had to pay it before you knew whether it was worth paying.
                    </p>
                </div>
            </div>
        </MkBand>

        <!-- ─── Screenshot ────────────────────────────────────────────────── -->
        <MkBand flush>
            <div class="mk-head">
                <p class="mk-ey">
                    In the browser
                </p>
                <h2 class="mk-h2 mk-h2--narrow">
                    One bulletin. A hundred and twenty identifiers.
                </h2>
            </div>
            <figure class="showcase__figure">
                <div class="mk-frame">
                    <img
                        :src="sidebarShot"
                        alt="A Microsoft Security Update Guide page listing CVEs by release date, with the Vulnesis sidebar open on the right. The sidebar header reads 120 identifiers, 55 loaded, with a KEV-first sort and filter chips for KEV, Malware, High plus and Exploit. The first card shows CVE-2026-42897 badged KEV with a CVSS 4.0 score of 9.3 critical, the affected Exchange Server versions, a Weaponized label and an Open in Resolve Platform link."
                        class="showcase__img"
                        width="3837"
                        height="2194"
                        loading="lazy"
                    >
                </div>
                <figcaption class="showcase__caption">
                    A real security update guide, unmodified. The page is ordered by release date;
                    the sidebar re-orders it by what is being exploited. Note the counts:
                    <strong>120 found, 55 loaded</strong>. The rest wait, because fetching
                    a hundred and twenty records to answer a question about four of them is how a
                    daily allowance disappears on a single page.
                </figcaption>
            </figure>
        </MkBand>

        <!-- ─── What it does ──────────────────────────────────────────────── -->
        <MkBand>
            <div class="mk-head">
                <p class="mk-ey">
                    What it does
                </p>
                <h2 class="mk-h2">
                    Six things, briefly
                </h2>
            </div>
            <div class="mk-g3">
                <div
                    v-for="h in highlights"
                    :key="h.title"
                    class="mk-card"
                >
                    <VIcon
                        :icon="h.icon"
                        size="24"
                        class="card-icon"
                    />
                    <h3 class="mk-card__title">
                        {{ h.title }}
                    </h3>
                    <p class="mk-card__desc">
                        {{ h.body }}
                    </p>
                </div>
            </div>
            <p class="more">
                Each of these has a fuller answer, including the architecture behind the privacy
                claims and the exact install steps for every browser, on the
                <RouterLink to="/features/browser-plugin" @click="trackFeatureCta">feature page</RouterLink>.
            </p>
        </MkBand>

        <!-- ─── The data ──────────────────────────────────────────────────── -->
        <MkBand
            tone="ink"
            :wrap="false"
        >
            <div class="mk-wrap mk-wrap--prose">
                <p class="mk-ey mk-ey--mint">
                    The part that is not the extension
                </p>
                <h2 class="mk-h2 mk-h2--on-dark">
                    An extension is a delivery mechanism. The data is the product.
                </h2>
                <div class="mk-prose prose prose--on-dark">
                    <p>
                        Two extensions can underline the same text and disagree completely about what to
                        do next, because the difference is not the hover card. It is what the identifier
                        can be joined to. Every card can carry four KEV catalogues rather than one, with
                        CISA's binding remediation deadline where it applies; exploit records counted
                        across twenty sources with first and last observation dates; malware and typosquat
                        records for packages that never receive a CVE; end-of-life data for a runtime
                        nobody will patch again; and EPSS alongside CVSS, because how bad something would
                        be and whether anyone is doing it are different questions.
                    </p>
                    <p>
                        That comes from the same VDB the CLI, the pipeline, the Resolve Platform and the MCP server
                        read: {{ VDB_SOURCES }} upstream sources, enumerable through the public
                        <code>/v1/sources</code> endpoint, across 4.8M advisory records and 173M
                        affected-version rows. The browser is one more place to read it, not a thinner
                        separate product.
                    </p>
                </div>
            </div>
        </MkBand>

        <!-- ─── Privacy ───────────────────────────────────────────────────── -->
        <MkBand :wrap="false">
            <div class="mk-wrap mk-wrap--prose">
                <p class="mk-ey">
                    The obvious question
                </p>
                <h2 class="mk-h2">
                    It reads every page. Here is exactly what it sends.
                </h2>
                <div class="mk-prose prose">
                    <p>
                        Vulnerability identifiers, and only when you ask for them: when you hover
                        one, when you open the sidebar, or if you deliberately turn on prefetch. Your API
                        key travels with the lookup. That is the complete list.
                    </p>
                    <p>
                        Never transmitted: page URLs, titles or content, your history, tabs, bookmarks or
                        cookies, and anything you type. The scanner skips inputs, text areas and
                        editable regions entirely, so it does not read them in the first place. There is
                        no telemetry, no analytics and no crash reporting of any kind. The credential
                        lives in the background worker and is never handed to the script running beside
                        the page, so a compromised site cannot exfiltrate something it was never given.
                    </p>
                    <p>
                        The permissions list is short enough to check: storage, alarms, the side panel and
                        two API hosts. Tabs, scripting, web navigation, cookies and all-URLs are
                        deliberately not requested, and a build check fails if that changes. You can also
                        disable it per site, or invert it so it runs only where you say.
                    </p>
                </div>
            </div>
        </MkBand>

        <MkCta location="article_browser_launch">
            <template #title>
                Make the next bulletin <em>readable</em>
            </template>
            <p class="cta-lede">
                Free on the <RouterLink to="/features/community">Community plan</RouterLink>, one click from either store, and it updates itself.
                Every release still ships checksums and the sources exactly as submitted for
                store review, for anyone who installs the files directly.
            </p>
            <template #actions>
                <a
                    :href="chromeStoreUrl"
                    target="_blank"
                    rel="noopener noreferrer"
                    class="mk-cta__btn mk-cta__btn--sand"
                    @click="trackInstallCta"
                >Add to Chrome</a>
                <a
                    :href="firefoxStoreUrl"
                    target="_blank"
                    rel="noopener noreferrer"
                    class="mk-cta__btn mk-cta__btn--ghost"
                    @click="trackInstallCta"
                >Add to Firefox</a>
            </template>
            <p class="cta-links">
                <RouterLink to="/features/browser-plugin" @click="trackFeatureCta">Feature page</RouterLink>
                <span aria-hidden="true">&middot;</span>
                <a :href="docsUrl" target="_blank" rel="noopener noreferrer">Documentation</a>
                <span aria-hidden="true">&middot;</span>
                <RouterLink to="/features/vscode-plugin">VS Code Plugin</RouterLink>
            </p>
        </MkCta>
    </SeoPageLayout>
</template>

<style lang="scss" scoped>
@use "@styles/marketing" as mk;

@include mk.all;
@include mk.prose;

.hero-update {
    max-width: 680px;
    margin: -12px 0 32px;
    padding: 14px 18px;
    border-radius: 12px;
    border: 1px solid var(--vx-hairline-on-dark);
    font-size: 15px;
    line-height: 1.6;
    color: mk.$on-dark-body;

    strong { color: var(--vx-mint); font-weight: 600; }
}

.hero-link {
    align-self: center;
    font-weight: 600;
    font-size: 15px;
    text-decoration: none;
    color: var(--vx-mint);

    &:hover { color: var(--vx-cream); }
}

.stats {
    display: flex;
    flex-wrap: wrap;
    gap: 24px 56px;
    margin-bottom: 72px;
    padding-bottom: 40px;
    border-bottom: 1px solid mk.$hair-soft;
}

.stats__item {
    display: flex;
    flex-direction: column;
    gap: 6px;
    min-width: 12rem;

    .mk-stat { color: mk.$mint-on-light; }
}

.prose { margin-top: 24px; }

.prose--on-dark {
    color: mk.$on-dark-body;

    code {
        background: mk.bone(10%);
        color: var(--vx-cream);
    }
}

.showcase__figure { margin: 0; }

.showcase__img {
    display: block;
    width: 100%;
    height: auto;
}

.showcase__caption {
    max-width: 720px;
    margin: 22px auto 0;
    font-size: 15px;
    line-height: 1.6;
    color: var(--vx-fg-muted);

    strong { color: var(--vx-ink); }
}

.card-icon {
    display: block;
    margin-bottom: 14px;
    color: var(--vx-mint-strong);
}

.mk-card .mk-card__title { margin-top: 0; }

.mk-card__desc {
    font-size: 14px;
    line-height: 1.6;
}

.more {
    max-width: 720px;
    margin: 32px 0 0;
    font-size: 16px;
    line-height: 1.7;
    color: var(--vx-fg-muted);

    a { color: mk.$mint-on-light; font-weight: 600; }
}

.cta-lede {
    max-width: 640px;
    margin: 18px auto 0;
    font-size: 18px;
    line-height: 1.65;
    color: mk.$on-dark-body;

    a { color: var(--vx-mint); font-weight: 600; }
}

.cta-links {
    display: flex;
    flex-wrap: wrap;
    justify-content: center;
    gap: 6px 12px;
    margin: 24px 0 0;
    font-size: 15px;
    color: mk.$on-dark-faint;

    a {
        color: var(--vx-mint);
        font-weight: 600;
        text-decoration: none;

        &:hover { color: var(--vx-cream); }
    }
}
</style>
