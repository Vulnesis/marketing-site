<script setup lang="ts">
import MkBand from '@/components/marketing/mk-band.vue'
import MkCta from '@/components/marketing/mk-cta.vue'
import MkFaq from '@/components/marketing/mk-faq.vue'
import MkHero from '@/components/marketing/mk-hero.vue'
import SeoPageLayout from '@/components/SeoPageLayout.vue'
import { useGA4 } from '@shared/ga4-client'
import { nextTick, onMounted, onUnmounted } from 'vue'
import { DOCS } from '@/shared/docs-links'
import { BROWSER_ID_SCHEME_COUNT, VDB_SOURCES } from '@shared/marketing-counts'

const ga4 = useGA4()

const docsUrl = DOCS.browserExtension

// The stores are the install path now. The release assets stay published and
// linked, because an enterprise that sideloads by policy, an air-gapped build
// and anyone verifying a checksum all still need the files. The repository is
// private, so the release workflow mirrors them to vulnes.is.
const chromeStoreUrl = 'https://chromewebstore.google.com/detail/vulnetix/mfopdnbogadgchlpfjmfehcococbdbdd'
// Locale-less AMO path: addons.mozilla.org redirects it to the reader's own
// locale, where a hard-coded /en-GB/ would pin everyone to British English.
const firefoxStoreUrl = 'https://addons.mozilla.org/firefox/addon/vulnetix/'
const releaseBase = 'https://vulnes.is/marketing/downloads/browser-extension/latest'
const chromeZip = `${releaseBase}/vulnetix-chrome.zip`

// Published from vdb-manager/terraform/marketing-images/.
const sidebarShot = 'https://vulnes.is/marketing/images/browser-plugin-sca-screenshot.png'

const observeReveal = () => {
    const observer = new IntersectionObserver(entries => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.classList.add('revealed')
                observer.unobserve(entry.target)
            }
        })
    }, { threshold: 0.1, rootMargin: '0px 0px -50px 0px' })

    document.querySelectorAll('.reveal-on-scroll').forEach(el => observer.observe(el))
}

onMounted(() => {
    ga4.trackPageView('/features/browser-plugin')
    nextTick(() => observeReveal())

    const script = document.createElement('script')

    script.type = 'application/ld+json'
    script.textContent = JSON.stringify({
        '@context': 'https://schema.org',
        '@graph': [
            {
                '@type': 'SoftwareApplication',
                '@id': 'https://www.vulnes.is/features/browser-plugin#software',
                name: 'Vulnesis Browser Extension',
                applicationCategory: 'SecurityApplication',
                operatingSystem: 'Windows, macOS, Linux',
                downloadUrl: [chromeStoreUrl, firefoxStoreUrl],
                installUrl: chromeStoreUrl,
                offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD', description: 'Free on the Community plan' },
                featureList: [
                    'Inline hover cards on every vulnerability identifier on any page',
                    'Browser sidebar listing every identifier on the active tab',
                    'Sort by KEV first and filter by KEV, malware, high severity and exploit availability',
                    `${BROWSER_ID_SCHEME_COUNT} identifier schemes including CVE, GHSA, OSV, EUVD, GCVE, MAL, RUSTSEC, PYSEC, DSA, USN, RHSA and ALAS`,
                    'Detection runs locally: page content, URLs and titles are never transmitted',
                    'Lookups only on request, with a 24-hour cache and an opt-in prefetch',
                    'Credential held in the background worker, never exposed to page scripts',
                    'Per-origin allow and deny lists, including an only-run-where-I-say inversion',
                    'Chromium and Firefox, including Chrome, Edge, Brave, Arc, Opera and Vivaldi',
                    'Published in the Chrome Web Store and on Firefox Add-ons, with automatic updates',
                    'No telemetry, analytics or crash reporting of any kind',
                ],
                creator: { '@id': 'https://www.vulnes.is/#organization' },
            },
        ],
    })
    document.head.appendChild(script)
})

onUnmounted(() => {
    const script = document.head.querySelector('script[type="application/ld+json"]')

    if (script) script.remove()
})

// Every identifier scheme the scanner recognises. Named individually because
// "CVE and others" is exactly the vagueness this page exists to replace.
const identifiers = [
    { id: 'CVE', desc: 'MITRE / NVD' },
    { id: 'GHSA', desc: 'GitHub Security Advisories' },
    { id: 'OSV', desc: 'Open Source Vulnerabilities' },
    { id: 'EUVD', desc: 'ENISA EU database' },
    { id: 'GCVE', desc: 'Global CVE allocation' },
    { id: 'MAL', desc: 'Malicious package records' },
    { id: 'RUSTSEC', desc: 'Rust advisory database' },
    { id: 'PYSEC', desc: 'Python advisory database' },
    { id: 'GO', desc: 'Go vulnerability database' },
    { id: 'SNYK', desc: 'Snyk advisory identifiers' },
    { id: 'DSA', desc: 'Debian security advisories' },
    { id: 'USN', desc: 'Ubuntu security notices' },
    { id: 'RHSA', desc: 'Red Hat security advisories' },
    { id: 'ALAS', desc: 'Amazon Linux security advisories' },
]

// Two families, named browsers in each, because "Chromium-based" is not an
// answer to "does it work in Arc?".
const browserFamilies = [
    {
        icon: 'mdi-google-chrome',
        family: 'Chromium',
        note: 'One build, from the Chrome Web Store, and it updates itself. The sidebar uses the native side panel.',
        browsers: ['Chrome', 'Edge', 'Brave', 'Arc', 'Opera', 'Vivaldi', 'Chromium'],
    },
    {
        icon: 'mdi-firefox',
        family: 'Firefox',
        note: `Reviewed and signed by Mozilla, from addons.mozilla.org. The sidebar uses Firefox's own sidebar, and can open itself when identifiers are found.`,
        browsers: ['Firefox', 'Firefox ESR', 'Firefox Developer Edition', 'Zen', 'LibreWolf', 'Waterfox'],
    },
]

// Where people actually meet a CVE number, phrased as the moment rather than the
// job title.
const useCases = [
    {
        icon: 'mdi-file-document-multiple-outline',
        title: 'A vendor bulletin with a hundred entries',
        body: 'Patch Tuesday, a quarterly critical update, a distribution notice. The page lists everything shipped, in release-date order, with no indication which four matter tonight. Sort by KEV, filter to what has a public exploit, and the list you actually work is on screen before you have opened a second tab.',
    },
    {
        icon: 'mdi-source-pull',
        title: 'A dependency bump in review',
        body: 'A pull request updates a lockfile and the description cites six advisories. Read them where they are, in the diff, rather than reconstructing them in another window and losing your place in the review.',
    },
    {
        icon: 'mdi-ticket-confirmation-outline',
        title: 'A ticket someone else raised',
        body: 'A CVE pasted into Jira, ServiceNow or Linear with no context and a due date attached. The card answers whether it is exploited, whether it is in a KEV catalogue and how old it is, without leaving the ticket.',
    },
    {
        icon: 'mdi-email-alert-outline',
        title: 'A customer asking about one specific CVE',
        body: 'A questionnaire, an auditor, a security review email. You need a defensible answer in the next few minutes, not a research project, and the Resolve Platform link is one click from the identifier they quoted.',
    },
    {
        icon: 'mdi-newspaper-variant-outline',
        title: 'Security news and research',
        body: 'A newsletter, a conference write-up, a vendor blog naming half a dozen issues. Which of them are actually being exploited is the only question that decides whether you keep reading.',
    },
    {
        icon: 'mdi-forum-outline',
        title: 'Wherever your team is talking',
        body: 'Slack, Teams, Discourse and mailing list archives in a browser tab are where most identifiers are first seen. The extension treats them like any other page, because to it they are.',
    },
]

// The architecture claims, each of which is checkable in the source or the
// manifest rather than a matter of trust.
const architecture = [
    {
        icon: 'mdi-eye-off-outline',
        title: 'The page is never sent anywhere',
        body: 'Detection runs entirely in your browser. Only the matched identifiers leave, and those are public catalogue numbers. Page URLs, titles, content, your history, tabs, bookmarks and cookies are never transmitted, and the scanner skips inputs, textareas and contenteditable regions entirely, so text you are typing is never even read.',
    },
    {
        icon: 'mdi-key-outline',
        title: 'The credential never reaches the page',
        body: 'Every request is made from the background worker, so the script running alongside the page never holds your key. A compromised site cannot exfiltrate a credential it was never handed. A lint rule bars the import and a test walks the whole import graph to catch a transitive one.',
    },
    {
        icon: 'mdi-vector-square',
        title: 'It paints without touching the page',
        body: 'Matches are drawn with the CSS Custom Highlight API, which mutates no DOM. It cannot break React or Vue reconciliation, cannot be clobbered by a re-render, and cannot feed a MutationObserver back into itself. It also spans element boundaries, so an identifier split across a link and a bold tag is still one match.',
    },
    {
        icon: 'mdi-speedometer',
        title: 'Scanning stays off the main thread',
        body: `The matcher runs in a worker. Where a site's content security policy blocks that, a handshake detects it and the identical matcher runs in idle-time slices instead, so a strict page degrades in speed rather than in function.`,
    },
    {
        icon: 'mdi-shield-lock-outline',
        title: 'Permissions you can count',
        body: 'Storage, alarms, the side panel and two API hosts. Deliberately not requested: tabs, scripting, web navigation, cookies, offscreen documents, unlimited storage or all-URLs. Nothing is web-accessible. A CI check fails the build if any of that changes.',
    },
    {
        icon: 'mdi-playlist-check',
        title: 'You choose where it runs',
        body: 'Disable it per site, or invert the whole thing and have it run only on origins you name. An internal wiki that should never see an extension is one entry away from being excluded.',
    },
]

// The install answers live in the FAQ so they do not push the product argument
// down the page, but the store links are also a top-level CTA.
const faq = [
    {
        q: 'How do I install it in Chrome, Edge, Brave, Arc, Opera or Vivaldi?',
        a: 'From the Chrome Web Store listing, choose Add to Chrome. Edge, Brave, Arc, Opera and Vivaldi all install Chrome Web Store extensions directly; Edge asks once for permission to allow extensions from other stores, and Opera may prompt to install its Chrome extension bridge. Updates then arrive on their own.',
    },
    {
        q: 'How do I install it in Firefox?',
        a: 'From the listing on addons.mozilla.org, choose Add to Firefox. The build there has been through Mozilla review and is signed, it installs permanently and it updates itself. Firefox ESR, Zen, LibreWolf and Waterfox install the same add-on from the same page.',
    },
    {
        q: 'Can I install it without using a store?',
        a: 'Yes, and every release still publishes the files for it. For Chromium, download vulnetix-chrome.zip and unzip it, open chrome://extensions, turn on Developer mode, choose Load unpacked and pick the unzipped folder; a raw .zip cannot be dragged onto the extensions page the way a .crx can, so unzipping first is the step people miss. For Firefox, a permanent install comes from addons.mozilla.org; vulnetix-firefox.zip is unsigned and loads from about:debugging only until Firefox restarts. Sideloaded copies do not update themselves, so the store is the better path unless policy says otherwise.',
    },
    {
        q: 'Where are the downloads and the checksums?',
        a: 'Every release publishes the Chromium zip, the Firefox zip, the sources as submitted for review, and SHA256SUMS.txt covering all of them, on vulnes.is. The links on this page always resolve to the newest release, because each release ships copies of its files under fixed, version-less names. The versioned filenames sit beside them in a folder per release and remain authoritative for provenance.',
    },
    {
        q: 'Which identifiers does it detect?',
        a: `${BROWSER_ID_SCHEME_COUNT} schemes, including CVE, GHSA, OSV, EUVD, GCVE, MAL, RUSTSEC, PYSEC, GO, SNYK, DSA, USN, RHSA and ALAS. That matters on real pages, where a distribution notice cites a USN or a DSA, an ecosystem advisory cites a GHSA or a PYSEC, and a malicious package has a MAL record and no CVE at all.`,
    },
    {
        q: 'Do I need an account?',
        a: 'Detection and highlighting need nothing. Looking an identifier up needs a Vulnesis credential, which you can obtain by approving the browser from an existing session, the same device-code flow the CLI uses, or by pasting an API key. The Community plan is free.',
    },
    {
        q: 'What actually leaves my browser?',
        a: `Vulnerability identifiers, and only when you ask for them: when you hover one, when you open the sidebar, or if you have deliberately enabled prefetch. Your API key travels with each lookup. Nothing else is transmitted, and there is no telemetry, analytics or crash reporting of any kind. Because a lookup tells the API which identifier you looked at, your organisation's request log will show which identifiers this browser queried, though not where you saw them.`,
    },
    {
        q: 'Will it slow pages down or break them?',
        a: 'Scanning the page costs no network at all and runs off the main thread. Highlighting mutates no DOM, so it cannot interfere with a single-page application re-rendering underneath it. Lookups are cached for 24 hours, so returning to an identifier you have already seen costs nothing.',
    },
    {
        q: 'What happens when I run out of quota?',
        a: 'It degrades to a linker rather than failing. The card tells you how long until your quota resets and keeps the Resolve Platform link live, so the identifier is still one click from full triage. That is also why lookups are on request by default: a single vendor bulletin can carry more than a hundred identifiers, and fetching all of them on page load would spend a daily allowance on one page.',
    },
    {
        q: 'Why does it ask to read all websites?',
        a: `Because identifiers appear on arbitrary pages, and a content script has to be present to find them. The mitigations are real and inspectable: the script's first action is to check the current origin against your list, Settings offers an only-run-where-I-allow inversion, and the extension requests none of the permissions that would let it act on what it sees.`,
    },
]
</script>


<template>
    <SeoPageLayout
        title="Browser Extension: Every CVE on the Page, Answered in Place"
        :description="`Vulnerability identifiers on any page become live. Hover for the record, or open a sidebar listing every identifier on the tab, sorted KEV-first and filtered to what is exploited. Detects ${BROWSER_ID_SCHEME_COUNT} identifier schemes across Chrome, Edge, Brave, Arc, Opera, Vivaldi and Firefox, from the Chrome Web Store and Firefox Add-ons. Detection runs locally: page content, URLs and titles are never transmitted, and no telemetry is collected.`"
        keywords="browser extension CVE, CVE lookup extension, vulnerability browser plugin, Chrome CVE extension, Firefox CVE extension, Edge security extension, Brave, Arc, Opera, Vivaldi, GHSA lookup, OSV lookup, EUVD, RUSTSEC, PYSEC, USN, DSA, RHSA, ALAS, CISA KEV browser, EPSS, exploit intelligence, vulnerability triage, threat intelligence extension, security research tools, Vulnesis"
    >
        <div class="bx-page">
            <!-- 1. Hero -->
            <MkHero eyebrow="Vulnesis Browser Extension">
                <template #title>
                    Every identifier on the page,<br>
                    <em>answered in place.</em>
                </template>
                <template #lede>
                    <p class="mk-hero__lede">
                        A CVE number in a bulletin, a ticket or a release note is a dead end: you
                        copy it, open a tab, search, read, and come back having lost your place.
                        This makes every identifier on any page live. Hover it for the record,
                        or open a sidebar listing all of them, sorted so the exploited ones are
                        at the top.
                    </p>
                    <div class="bx-note">
                        <VIcon
                            icon="mdi-shield-lock-outline"
                            size="20"
                            class="bx-note__icon"
                        />
                        <p>Detection runs in your browser. Page content, URLs and titles are never transmitted, and there is no telemetry of any kind.</p>
                    </div>
                </template>
                <template #actions>
                    <a
                        :href="chromeStoreUrl"
                        target="_blank"
                        rel="noopener noreferrer"
                        class="mk-hero-btn mk-hero-btn--sand"
                        @click="ga4.trackEvent('cta_click', { button_location: 'hero', button_text: 'Add to Chrome', page: 'browser-plugin' })"
                    >Add to Chrome</a>
                    <a
                        :href="firefoxStoreUrl"
                        target="_blank"
                        rel="noopener noreferrer"
                        class="mk-hero-btn mk-hero-btn--mint"
                        @click="ga4.trackEvent('cta_click', { button_location: 'hero', button_text: 'Add to Firefox', page: 'browser-plugin' })"
                    >Add to Firefox</a>
                    <a
                        :href="docsUrl"
                        target="_blank"
                        rel="noopener noreferrer"
                        class="bx-hero-link"
                        @click="ga4.trackEvent('cta_click', { button_location: 'hero', button_text: 'Documentation', page: 'browser-plugin' })"
                    >Documentation &rarr;</a>
                </template>
                <template #visual>
                    <div class="bx-hero-panel">
                        <div
                            class="card-mock"
                            aria-hidden="true"
                        >
                            <p class="card-mock__context">
                                &hellip; a fix is available for
                                <span class="card-mock__id">CVE-2026-42897</span>
                                in the May update &hellip;
                            </p>
                            <div class="card-mock__pop">
                                <div class="card-mock__row">
                                    <span class="sev sev--critical">9.3 CRITICAL</span>
                                    <span class="kev-badge">KEV</span>
                                </div>
                                <strong>Cross-Site Scripting in Microsoft Exchange Server</strong>
                                <span class="card-mock__line">Microsoft Exchange Server 2016, 2019, Subscription Edition</span>
                                <span class="card-mock__line card-mock__line--weap">Weaponized &middot; exploit observed in the wild</span>
                                <span class="card-mock__link">Open in Resolve Platform</span>
                            </div>
                        </div>
                        <p class="bx-hero-free">
                            Free on the <RouterLink
                                to="/features/community"
                                class="bx-hero-free__lk"
                            >
                                Community plan
                            </RouterLink>. One click from the Chrome Web Store or Firefox
                            Add-ons, with no developer mode and no unpacked folder. The
                            release files are still published for anyone who sideloads by policy.
                        </p>
                    </div>
                </template>
            </MkHero>

            <!-- 2. The problem -->
            <MkBand
                id="problem"
                tone="sand"
            >
                <div class="mk-head">
                    <p class="mk-ey reveal-on-scroll">
                        Why this exists
                    </p>
                    <h2 class="mk-h2 reveal-on-scroll">
                        The identifier is right there. The answer is four tabs away.
                    </h2>
                    <p class="mk-lede reveal-on-scroll">
                        Vulnerability identifiers are text. They appear in vendor bulletins, release
                        notes, tickets, pull requests, newsletters and chat, and every one of them is
                        inert. The work of deciding whether it matters happens somewhere else, and
                        the cost is not the lookup, it is the twenty context switches around it.
                    </p>
                </div>
                <div class="mk-g2">
                    <div class="mk-card compare-card reveal-on-scroll">
                        <span class="mk-card__ey compare-tag compare-tag--bad">
                            <VIcon
                                icon="mdi-close"
                                size="14"
                            />
                            One identifier, the usual way
                        </span>
                        <ul class="compare-list">
                            <li>Select it, copy it, open a tab</li>
                            <li>Search, land on a database page, read</li>
                            <li>Search again for whether anyone is exploiting it</li>
                            <li>Return, and find your place on the page again</li>
                            <li>Repeat, for every identifier on the page</li>
                        </ul>
                    </div>
                    <div class="mk-card compare-card reveal-on-scroll">
                        <span class="mk-card__ey compare-tag">
                            <VIcon
                                icon="mdi-check"
                                size="14"
                            />
                            The same page, with the extension
                        </span>
                        <ul class="compare-list">
                            <li>Every identifier is already underlined</li>
                            <li>Hover one for severity, age, product and exploitation</li>
                            <li>Open the sidebar for all of them at once</li>
                            <li>Sort KEV-first, filter to what has an exploit</li>
                            <li>Click through to full triage only when it earns it</li>
                        </ul>
                    </div>
                </div>
            </MkBand>

            <!-- 3. The screenshot -->
            <MkBand id="in-the-browser">
                <div class="mk-head">
                    <p class="mk-ey reveal-on-scroll">
                        In the browser
                    </p>
                    <h2 class="mk-h2 reveal-on-scroll">
                        One vendor bulletin. A hundred and twenty identifiers.
                    </h2>
                    <p class="mk-lede reveal-on-scroll">
                        This is a real security update guide, unmodified, with the sidebar open beside
                        it. The page lists everything shipped that month in release-date order. The
                        sidebar re-orders it by what is being exploited.
                    </p>
                </div>
                <figure class="shot-figure reveal-on-scroll">
                    <div class="mk-frame">
                        <div
                            class="mk-frame__bar"
                            aria-hidden="true"
                        >
                            <i /><i /><i />
                        </div>
                        <img
                            :src="sidebarShot"
                            alt="A Microsoft Security Update Guide page listing CVEs by release date, with the Vulnesis sidebar open on the right. The sidebar header reads 120 identifiers, 55 loaded, with a KEV-first sort and filter chips for KEV, Malware, High plus and Exploit. The first card shows CVE-2026-42897 badged KEV with a CVSS 4.0 score of 9.3 critical, the affected Exchange Server versions, a Weaponized label and an Open in Resolve Platform link."
                            width="3837"
                            height="2194"
                            loading="lazy"
                        >
                    </div>
                    <figcaption class="bx-cap">
                        Note the counts. <strong>120 identifiers found, 55 loaded.</strong> The
                        rest are waiting, because fetching a hundred and twenty records to answer a
                        question about four of them is how a daily quota disappears on one page. The
                        footer shows exactly what remains and when it resets.
                    </figcaption>
                </figure>
            </MkBand>

            <!-- 4. Two surfaces -->
            <MkBand
                id="surfaces"
                flush
            >
                <div class="mk-head">
                    <p class="mk-ey reveal-on-scroll">
                        Two surfaces
                    </p>
                    <h2 class="mk-h2 reveal-on-scroll">
                        Read one, or triage all of them
                    </h2>
                </div>
                <div class="mk-g2">
                    <div class="mk-card bx-card reveal-on-scroll">
                        <VIcon
                            icon="mdi-cursor-default-click-outline"
                            size="24"
                            class="bx-icon"
                        />
                        <h3>The hover card</h3>
                        <p>
                            Every identifier in the page text gets a dotted underline. Hovering one
                            shows the same summary the Resolve Platform renders: severity and vector,
                            how old the record is, the affected product, whether an exploit exists and
                            whether it has been seen in the wild.
                        </p>
                        <p class="bx-card__foot">
                            One hover fetches one record. Nothing is loaded speculatively.
                        </p>
                    </div>
                    <div class="mk-card bx-card reveal-on-scroll">
                        <VIcon
                            icon="mdi-dock-right"
                            size="24"
                            class="bx-icon"
                        />
                        <h3>The sidebar</h3>
                        <p>
                            A real browser sidebar, not a popup that closes when you click the page.
                            It lists every identifier on the active tab and stays open while you read.
                            Sort KEV-first, then filter to <strong>KEV</strong>,
                            <strong>malware</strong>, <strong>high and critical</strong>, or
                            <strong>exploit available</strong>.
                        </p>
                        <p class="bx-card__foot">
                            Loads in batches of 25 with four concurrent requests, so a long page fills
                            in progressively rather than stalling.
                        </p>
                    </div>
                </div>
                <p class="bx-note-line reveal-on-scroll">
                    Both deep-link into the Resolve Platform for full triage: complete record,
                    affected version ranges, remediation and the ability to record a decision
                    against your organisation. The extension answers "does this matter?"
                    in place; the Resolve Platform is where you do something about it.
                </p>
            </MkBand>

            <!-- 5. Identifiers -->
            <MkBand id="identifiers">
                <div class="mk-head">
                    <p class="mk-ey reveal-on-scroll">
                        {{ BROWSER_ID_SCHEME_COUNT }} schemes
                    </p>
                    <h2 class="mk-h2 reveal-on-scroll">
                        Not everything worth knowing has a CVE
                    </h2>
                    <p class="mk-lede reveal-on-scroll">
                        A distribution notice cites a USN or a DSA. An ecosystem advisory cites a GHSA
                        or a PYSEC. A malicious package has a MAL record and frequently no CVE at all.
                        An extension that only recognises one scheme goes quiet on exactly the pages
                        where the others appear.
                    </p>
                </div>
                <div class="id-grid reveal-on-scroll">
                    <div
                        v-for="i in identifiers"
                        :key="i.id"
                        class="id-chip"
                    >
                        <span class="id-chip__id">{{ i.id }}</span>
                        <span class="id-chip__desc">{{ i.desc }}</span>
                    </div>
                </div>
            </MkBand>

            <!-- 6. Browsers -->
            <MkBand
                id="browsers"
                flush
            >
                <div class="mk-head">
                    <p class="mk-ey reveal-on-scroll">
                        Browser support
                    </p>
                    <h2 class="mk-h2 reveal-on-scroll">
                        Both engines, both stores
                    </h2>
                    <p class="mk-lede reveal-on-scroll">
                        Extensions in this category are commonly built for a single browser and
                        published to a single store. That quietly excludes everyone on a fork and
                        everyone on Firefox. Vulnesis ships a reviewed build to the Chrome Web
                        Store and to addons.mozilla.org, so whichever engine you are on, it
                        installs in one click and updates itself.
                    </p>
                </div>
                <div class="mk-g2">
                    <div
                        v-for="fam in browserFamilies"
                        :key="fam.family"
                        class="mk-card bx-card reveal-on-scroll"
                    >
                        <div class="browser-card__head">
                            <VIcon
                                :icon="fam.icon"
                                size="24"
                                class="bx-icon"
                            />
                            <h3>{{ fam.family }}</h3>
                        </div>
                        <div class="browser-chips">
                            <span
                                v-for="b in fam.browsers"
                                :key="b"
                                class="browser-chip"
                            >{{ b }}</span>
                        </div>
                        <p>{{ fam.note }}</p>
                    </div>
                </div>
                <p class="bx-note-line reveal-on-scroll">
                    Firefox ESR 128 predates the highlight API the extension prefers, so it is
                    feature-detected: on older builds matches are wrapped instead, which also
                    supplies a keyboard path to the card. The point is that an older long-term
                    support browser is a supported configuration rather than a broken one.
                </p>
            </MkBand>

            <!-- 7. Use cases -->
            <MkBand id="use-cases">
                <div class="mk-head">
                    <p class="mk-ey reveal-on-scroll">
                        Where it earns its place
                    </p>
                    <h2 class="mk-h2 reveal-on-scroll">
                        Six places an identifier arrives without its answer
                    </h2>
                </div>
                <div class="mk-g3">
                    <div
                        v-for="c in useCases"
                        :key="c.title"
                        class="mk-card bx-card reveal-on-scroll"
                    >
                        <VIcon
                            :icon="c.icon"
                            size="24"
                            class="bx-icon"
                        />
                        <h3>{{ c.title }}</h3>
                        <p>{{ c.body }}</p>
                    </div>
                </div>
            </MkBand>

            <!-- 8. The data: the proof band -->
            <MkBand
                id="data"
                tone="ink"
            >
                <div class="mk-head">
                    <p class="mk-ey mk-ey--mint reveal-on-scroll">
                        What is behind the card
                    </p>
                    <h2 class="mk-h2 mk-h2--on-dark reveal-on-scroll">
                        An extension is a delivery mechanism. The data is the product.
                    </h2>
                    <p class="mk-lede mk-lede--on-dark reveal-on-scroll">
                        Two extensions can underline the same text and disagree entirely about what
                        you should do next, because the difference is not the hover card. It is what
                        the identifier can be joined to. The Vulnesis VDB aggregates {{ VDB_SOURCES }} upstream
                        sources, enumerable through the public <code>/v1/sources</code> endpoint,
                        across 4.8M advisory records and 173M affected-version rows.
                    </p>
                </div>
                <!--
                  What the card is backed by, not how many things
                  were counted. A scheme count has no reference
                  point, and a browser count is trivially padded.
                -->
                <div class="bx-stats reveal-on-scroll">
                    <div class="bx-stats__item">
                        <span class="mk-stat mk-stat--mint">4.8M</span>
                        <span class="bx-stats__label">Advisory records behind every hover</span>
                    </div>
                    <div class="bx-stats__item">
                        <span class="mk-stat mk-stat--mint">20</span>
                        <span class="bx-stats__label">Exploit sources, counted separately</span>
                    </div>
                    <div class="bx-stats__item">
                        <span class="mk-stat mk-stat--mint">4</span>
                        <span class="bx-stats__label">KEV catalogues, not one</span>
                    </div>
                </div>
                <div class="data-list reveal-on-scroll">
                    <div class="data-row">
                        <strong>Four KEV catalogues, not one.</strong>
                        CISA, the EU/ENISA catalogue, VulnCheck and the Vulnesis KEV. CISA entries
                        carry the binding remediation due date; the card says which catalogue an
                        entry came from rather than flattening them into one badge.
                    </div>
                    <div class="data-row">
                        <strong>Exploit records counted per source.</strong>
                        ExploitDB, Metasploit, Nuclei, VulnCheck XDB, CrowdSec, GitHub
                        proof-of-concepts, HackerOne, Bugcrowd, MISP, nmap NSE and Shadowserver
                        among twenty, each with its own count and first and last observation dates.
                    </div>
                    <div class="data-row">
                        <strong>Malware and typosquat records.</strong>
                        Packages confirmed malicious, with evidence, indicators and, where
                        attribution exists, the actor. A malicious package rarely receives a CVE,
                        so this is a separate record type entirely.
                    </div>
                    <div class="data-row">
                        <strong>End-of-life release data.</strong>
                        A runtime or framework that stopped receiving security fixes never gets an
                        advisory announcing it. Lifecycle records cover the product, its releases
                        and their support dates.
                    </div>
                    <div class="data-row">
                        <strong>EPSS, CVSS v4 and exploitation maturity.</strong>
                        A score tells you how bad an issue would be if exploited. Whether anyone is
                        exploiting it is a different question, and the card answers both.
                    </div>
                </div>
                <p class="bx-note-line bx-note-line--on-dark reveal-on-scroll">
                    The same records answer the same questions in the CLI, in CI, in the Resolve Platform
                    and through the <RouterLink
                        to="/features/mcp-server"
                        class="mk-lk mk-lk--mint"
                    >
                        MCP server
                    </RouterLink>.
                    The browser is one more place to read them, not a thinner separate product.
                </p>
            </MkBand>

            <!-- 9. Architecture and privacy -->
            <MkBand id="architecture">
                <div class="mk-head">
                    <p class="mk-ey reveal-on-scroll">
                        How it behaves
                    </p>
                    <h2 class="mk-h2 reveal-on-scroll">
                        An extension that reads every page you visit should be boring
                    </h2>
                    <p class="mk-lede reveal-on-scroll">
                        This one asks for a lot of trust by its nature, so every claim below is a
                        property of the build rather than a promise in a policy.
                    </p>
                </div>
                <div class="mk-g3">
                    <div
                        v-for="a in architecture"
                        :key="a.title"
                        class="mk-card bx-card reveal-on-scroll"
                    >
                        <VIcon
                            :icon="a.icon"
                            size="24"
                            class="bx-icon"
                        />
                        <h3>{{ a.title }}</h3>
                        <p>{{ a.body }}</p>
                    </div>
                </div>
                <p class="bx-note-line reveal-on-scroll">
                    One honest limitation: extension storage is not encrypted at rest, so anyone
                    with access to your browser profile can read the stored credential. Browser
                    extensions have no route to an operating system keychain. That is a platform
                    constraint rather than a decision, and it is worth knowing before you sign in
                    on a shared machine.
                </p>
            </MkBand>

            <!-- 10. FAQ, including install -->
            <MkFaq
                :items="faq"
                eyebrow="Questions"
                title="Installing, and everything else"
            />

            <!-- 11. Downloads -->
            <MkCta
                id="get-started"
                eyebrow="Get the extension"
                lede="Free on the Community plan. Install from the store your browser already trusts, or take the files: every release ships checksums and the sources exactly as submitted for store review."
                location="browser_plugin_bottom"
            >
                <template #title>
                    Make the next bulletin <em>readable</em>
                </template>
                <div class="dl-grid">
                    <a
                        :href="chromeStoreUrl"
                        target="_blank"
                        rel="noopener noreferrer"
                        class="dl-card dl-card--store"
                        @click="ga4.trackEvent('cta_click', { button_location: 'footer_cta', button_text: 'chrome web store', page: 'browser-plugin' })"
                    >
                        <VIcon
                            icon="mdi-google-chrome"
                            size="22"
                        />
                        <span class="dl-card__name">Chrome Web Store</span>
                        <span class="dl-card__desc">Chrome, Edge, Brave, Arc, Opera, Vivaldi</span>
                    </a>
                    <a
                        :href="firefoxStoreUrl"
                        target="_blank"
                        rel="noopener noreferrer"
                        class="dl-card dl-card--store"
                        @click="ga4.trackEvent('cta_click', { button_location: 'footer_cta', button_text: 'firefox add-ons', page: 'browser-plugin' })"
                    >
                        <VIcon
                            icon="mdi-firefox"
                            size="22"
                        />
                        <span class="dl-card__name">Firefox Add-ons</span>
                        <span class="dl-card__desc">Reviewed and signed by Mozilla</span>
                    </a>
                    <a
                        :href="chromeZip"
                        class="dl-card"
                        @click="ga4.trackEvent('cta_click', { button_location: 'footer_cta', button_text: 'chrome zip', page: 'browser-plugin' })"
                    >
                        <VIcon
                            icon="mdi-google-chrome"
                            size="22"
                        />
                        <span class="dl-card__name">vulnetix-chrome.zip</span>
                        <span class="dl-card__desc">Sideload, Developer mode required</span>
                    </a>
                    <a
                        :href="`${releaseBase}/vulnetix-firefox.zip`"
                        class="dl-card"
                        @click="ga4.trackEvent('cta_click', { button_location: 'footer_cta', button_text: 'firefox zip', page: 'browser-plugin' })"
                    >
                        <VIcon
                            icon="mdi-firefox"
                            size="22"
                        />
                        <span class="dl-card__name">vulnetix-firefox.zip</span>
                        <span class="dl-card__desc">Unsigned, temporary load for testing</span>
                    </a>
                    <a
                        :href="`${releaseBase}/vulnetix-sources.zip`"
                        class="dl-card"
                        @click="ga4.trackEvent('cta_click', { button_location: 'footer_cta', button_text: 'sources', page: 'browser-plugin' })"
                    >
                        <VIcon
                            icon="mdi-file-code-outline"
                            size="22"
                        />
                        <span class="dl-card__name">vulnetix-sources.zip</span>
                        <span class="dl-card__desc">Sources as submitted for review</span>
                    </a>
                    <a
                        :href="`${releaseBase}/SHA256SUMS.txt`"
                        class="dl-card"
                        @click="ga4.trackEvent('cta_click', { button_location: 'footer_cta', button_text: 'checksums', page: 'browser-plugin' })"
                    >
                        <VIcon
                            icon="mdi-check-decagram-outline"
                            size="22"
                        />
                        <span class="dl-card__name">SHA256SUMS.txt</span>
                        <span class="dl-card__desc">Checksums for every asset</span>
                    </a>
                </div>
                <template #actions>
                    <a
                        :href="docsUrl"
                        target="_blank"
                        rel="noopener noreferrer"
                        class="mk-cta__btn mk-cta__btn--sand"
                    >Documentation</a>
                    <RouterLink
                        to="/features/vscode-plugin"
                        class="mk-cta__btn mk-cta__btn--ghost"
                    >
                        VS Code Plugin
                    </RouterLink>
                    <RouterLink
                        to="/articles/announcing-browser-plugin"
                        class="mk-cta__btn mk-cta__btn--ghost"
                    >
                        The announcement
                    </RouterLink>
                </template>
            </MkCta>
        </div>
    </SeoPageLayout>
</template>

<style scoped lang="scss">
@use "@styles/marketing" as mk;

.bx-page {
    @include mk.root;
    @include mk.all;
    @include mk.reveal;

    code {
        font-family: mk.$mono;
        font-size: 0.9em;
        padding: 1px 6px;
        border-radius: 6px;
        color: var(--vx-mint);
        background: mk.bone(8%);
    }
}

// ── Hero ─────────────────────────────────────────────────────────────────────

.bx-note {
    display: flex;
    gap: 12px;
    align-items: flex-start;
    max-width: 560px;
    margin: -8px 0 32px;
    padding: 14px 18px;
    border: 1px solid mk.mint(22%);
    border-radius: 12px;
    background: color-mix(in srgb, var(--vx-white) 4%, transparent);

    p { margin: 0; font-size: 15px; line-height: 1.6; color: mk.$on-dark-body; }
}

.bx-note__icon { flex-shrink: 0; margin-top: 1px; color: var(--vx-mint); }

.bx-hero-link {
    display: inline-flex;
    align-items: center;
    height: 62px;
    font-size: 17px;
    font-weight: 500;
    text-decoration: none;
    color: mk.$on-dark-body;

    &:hover { color: var(--vx-cream); }
    &:focus-visible { outline: 2px solid var(--vx-mint); outline-offset: 3px; }

    @media (max-width: mk.$bp-sm) { height: 52px; }
}

// The hero's visual panel, the homepage's: a faint fill and hairline on the ink.
.bx-hero-panel {
    padding: 24px;
    border-radius: 16px;
    background: color-mix(in srgb, var(--vx-white) 3%, transparent);
    border: 1px solid color-mix(in srgb, var(--vx-white) 8%, transparent);
    box-shadow: mk.$frame-shadow;
}

.bx-hero-free {
    margin: 18px 0 0;
    font-size: 14px;
    line-height: 1.6;
    color: mk.$on-dark-faint;
}

.bx-hero-free__lk { color: var(--vx-mint); text-decoration: none; &:hover { text-decoration: underline; } }

.card-mock {
    padding: 22px;
    border-radius: 12px;
    background: var(--vx-ink-3);
    border: 1px solid mk.mint(20%);
}

.card-mock__context {
    margin: 0 0 16px;
    font-size: 15px;
    line-height: 1.8;
    color: mk.$on-dark-faint;
}

.card-mock__id {
    font-family: mk.$mono;
    color: var(--vx-cream);
    text-decoration: underline dotted;
    text-decoration-color: var(--vx-mint);
    text-underline-offset: 4px;
}

.card-mock__pop {
    display: flex;
    flex-direction: column;
    gap: 5px;
    padding: 14px 16px;
    border-radius: 10px;
    background: color-mix(in srgb, var(--vx-white) 5%, transparent);
    border: 1px solid var(--vx-hairline-on-dark);
    font-size: 13px;

    strong { line-height: 1.45; color: var(--vx-cream); }
}

.card-mock__row { display: flex; gap: 8px; align-items: center; margin-bottom: 3px; }

.sev,
.kev-badge {
    padding: 2px 8px;
    border-radius: 6px;
    font-family: mk.$mono;
    font-size: 11px;
    letter-spacing: 0.08em;
}

.sev--critical { background: color-mix(in srgb, var(--vx-coral) 20%, transparent); color: var(--vx-coral); }
.kev-badge { background: color-mix(in srgb, var(--vx-sand-amber) 18%, transparent); color: var(--vx-sand-amber); }

.card-mock__line {
    font-family: mk.$mono;
    font-size: 12px;
    color: mk.$on-dark-body;

    &--weap { color: var(--vx-coral); }
}

.card-mock__link { margin-top: 6px; font-weight: 600; color: var(--vx-mint); }

// ── Shared band pieces ───────────────────────────────────────────────────────

.bx-icon { color: mk.$mint-on-light; }

.bx-card {
    h3 { margin: 14px 0 8px; font-size: 17px; font-weight: 600; color: var(--vx-ink); }
    p { margin: 0; font-size: 15px; line-height: 1.6; color: var(--vx-fg-muted); }
}

.bx-card .bx-card__foot {
    margin-top: 14px;
    padding-top: 14px;
    border-top: 1px solid mk.$hair-soft;
    font-size: 14px;
}

.bx-note-line {
    max-width: 80ch;
    margin: 32px 0 0;
    font-size: 15px;
    line-height: 1.6;
    color: var(--vx-fg-muted);

    &--on-dark { color: mk.$on-dark-body; }
}

// ── Problem ──────────────────────────────────────────────────────────────────

.compare-tag {
    display: inline-flex;
    align-items: center;
    gap: 6px;

    &--bad { color: var(--vx-ink); }
}

.compare-list {
    margin: 16px 0 0;
    padding: 0;
    list-style: none;

    li {
        padding: 10px 0;
        border-top: 1px solid mk.$hair-soft;
        font-size: 15px;
        line-height: 1.5;
        color: var(--vx-fg-muted);

        &:first-child { border-top: 0; }
    }
}

// ── Screenshot ───────────────────────────────────────────────────────────────

.shot-figure { margin: 0; }

.bx-cap {
    max-width: 80ch;
    margin: 16px 0 0;
    font-size: 14px;
    line-height: 1.6;
    color: var(--vx-fg-muted);

    strong { color: var(--vx-ink); }
}

// ── Identifiers ──────────────────────────────────────────────────────────────

.id-grid {
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
    gap: 16px;
}

.id-chip {
    display: flex;
    flex-direction: column;
    gap: 4px;
    padding: 16px 18px;
    border-radius: 14px;
    background: var(--vx-white);
    border: 1px solid mk.$hair-soft;
}

.id-chip__id { font-family: mk.$mono; font-size: 14px; color: var(--vx-ink); }
.id-chip__desc { font-size: 13px; line-height: 1.45; color: var(--vx-fg-muted); }

// ── Browsers ─────────────────────────────────────────────────────────────────

.browser-card__head {
    display: flex;
    gap: 10px;
    align-items: center;

    h3 { margin: 0; }
}

.browser-chips { display: flex; flex-wrap: wrap; gap: 8px; margin: 16px 0; }

.browser-chip {
    padding: 4px 10px;
    border-radius: 999px;
    background: mk.ink(6%);
    font-family: mk.$mono;
    font-size: 12px;
    color: var(--vx-ink);
}

// ── Data ─────────────────────────────────────────────────────────────────────

.bx-stats {
    display: flex;
    flex-wrap: wrap;
    gap: 48px;
    margin-bottom: 40px;
}

.bx-stats__item { display: flex; flex-direction: column; gap: 8px; }

.bx-stats__label {
    font-family: mk.$mono;
    font-size: 12px;
    letter-spacing: 0.12em;
    text-transform: uppercase;
    color: mk.$on-dark-faint;
}

.data-list {
    border-radius: 14px;
    border: 1px solid var(--vx-hairline-on-dark);
    background: var(--vx-ink-2);
}

.data-row {
    padding: 18px 22px;
    border-top: 1px solid var(--vx-hairline-on-dark);
    font-size: 15px;
    line-height: 1.6;
    color: mk.$on-dark-body;

    &:first-child { border-top: 0; }

    strong { color: var(--vx-cream); }
}

// ── CTA downloads ────────────────────────────────────────────────────────────

.dl-grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(220px, 1fr));
    gap: 16px;
    max-width: 1040px;
    margin: 36px auto 0;
    text-align: left;
}

.dl-card {
    display: flex;
    flex-direction: column;
    gap: 6px;
    padding: 18px;
    border-radius: 14px;
    border: 1px solid var(--vx-hairline-on-dark);
    background: color-mix(in srgb, var(--vx-white) 4%, transparent);
    color: var(--vx-mint);
    text-decoration: none;
    transition: background-color 0.2s ease, transform 0.2s ease;

    &:hover { background: color-mix(in srgb, var(--vx-white) 7%, transparent); transform: translateY(-2px); }
    &:focus-visible { outline: 2px solid var(--vx-mint); outline-offset: 3px; }

    @media (prefers-reduced-motion: reduce) { transition: none; &:hover { transform: none; } }
}

.dl-card__name { font-family: mk.$mono; font-size: 14px; color: var(--vx-cream); }
.dl-card__desc { font-size: 13px; line-height: 1.5; color: mk.$on-dark-faint; }

// The store cards are the recommended path, so they carry the mint border and
// drop the monospace the filenames use.
.dl-card--store {
    border-color: mk.mint(40%);
    background: mk.mint(6%);

    .dl-card__name { font-family: mk.$sans; font-weight: 600; }
}

@media (max-width: mk.$bp-md) {
    .id-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
}

@media (max-width: mk.$bp-sm) {
    .id-grid { grid-template-columns: minmax(0, 1fr); }
    .bx-stats { gap: 28px; }
}
</style>
