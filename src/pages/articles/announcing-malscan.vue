<script setup lang="ts">
import MalscanStixDownloads from '@/components/MalscanStixDownloads.vue'
import MarketingShowcase, { type ShowcaseShot } from '@/components/marketing/marketing-showcase.vue'
import MkBand from '@/components/marketing/mk-band.vue'
import MkCta from '@/components/marketing/mk-cta.vue'
import MkHero from '@/components/marketing/mk-hero.vue'
import SeoPageLayout from '@/components/SeoPageLayout.vue'
import { articles } from '@shared/articles'
import { useGA4 } from '@shared/ga4-client'
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { PACKAGE_FIREWALL_REGISTRY_COUNT } from '@shared/marketing-counts'

const malscanShots: ShowcaseShot[] = [
    { name: 'malware-spot', width: 2400, height: 1688, alt: 'The Malware page in the Resolve Platform. Tiles count total threats, infected packages, infected repositories, indicators of compromise and actors. A weekly chart of detections sits above a table of threats with the package, registry, repositories, first seen and attribution.' },
    { name: 'malware-threat-spot', width: 2400, height: 1688, alt: 'A malware threat case file in the Resolve Platform for a malicious PyPI package. Counts show the repositories exposed, installed versions, indicators and threat actors, above a diagram linking the package to the repositories that use it, and a table of where it was detected.' },
]
const ga4 = useGA4()
const router = useRouter()
const heroCopied = ref(false)

const article = articles.find(a => a.slug === `announcing-malscan`)

const copyInstall = (): void => {
    navigator.clipboard.writeText('curl -fsSL https://cli.vulnes.is/install.sh | sh')
    heroCopied.value = true
    setTimeout(() => { heroCopied.value = false }, 2000)
    ga4.trackInteraction('cli_install_copied', 'engagement', 'article_malscan_launch')
}

const openDemo = () => {
    ga4.trackInteraction('demo_dialog_opened', 'engagement', 'article_malscan_launch')
    router.push('/request-a-demo')
}

const trackVdbCta = () => {
    ga4.trackInteraction('vdb_api_cta_clicked', 'engagement', 'article_malscan_launch')
}

const onStixDownload = (payload: { ecosystem: string, kind: string, url: string }) => {
    ga4.trackInteraction('stix_feed_downloaded', 'engagement', `article_malscan_${payload.ecosystem}_${payload.kind}`)
}

const audienceWins = [
    {
        icon: 'mdi-account-hard-hat-outline',
        eyebrow: 'For developers',
        title: 'Scan what is actually installed',
        body: 'Advisory databases know package names and versions. Malscan reads the bytes on your disk (node_modules, site-packages, vendor, target) and catches the embedded payload, the obfuscated postinstall script and the curl-piped-to-bash loader that no name-and-version lookup can see. Exit code 1 on a hit makes it a drop-in CI gate.',
    },
    {
        icon: 'mdi-shield-search',
        eyebrow: 'For SOC & CTI teams',
        title: 'The feeds are free. Take them',
        body: 'The same DNS and URL indicators Malscan matches against locally are published as free STIX 2.1 bundles, split per ecosystem and refreshed every 15 minutes. Pull them into your SIEM, firewall, EDR or CTI platform and block the same infrastructure supply-chain malware calls home to. No Vulnesis account required.',
    },
    {
        icon: 'mdi-door-closed-lock',
        eyebrow: 'For platform teams',
        title: 'The door and the house',
        body: `The Package Firewall blocks known-malicious packages at install time, across ${PACKAGE_FIREWALL_REGISTRY_COUNT} registries. Malscan covers the other half, everything already inside: the code installed before the firewall existed, vendored by hand, or malicious in a way only its bytes reveal. Same intelligence, both directions.`,
    },
]

const detectorFamilies = [
    {
        num: 1,
        title: 'iocscan',
        body: 'A STIX-driven IOC sweep of the filesystem: the malicious domains, IPs and URLs from the live feeds, matched against what your installed dependencies actually contain and contact.',
    },
    {
        num: 2,
        title: 'detect',
        body: 'Manifest and install-script analysis: curl-piped-to-shell postinstall hooks, shell obfuscation, suspicious lifecycle scripts. It runs an intent-qualified evidence / trigger / context model that reasons about taint edges, not just string matches.',
    },
    {
        num: 3,
        title: 'ioc',
        body: 'Indicator extraction from package contents: the hardcoded C2 domain, the exfil endpoint, the wallet address, each surfaced with the file and line that carries it.',
    },
    {
        num: 4,
        title: 'badhash',
        body: 'A known-bad artifact-hash blocklist: the exact bytes of packages caught in past campaigns, so a renamed or re-published copy of a known payload is caught by its hash, not its name.',
    },
]

const stixFacts = [
    { source: '{ecosystem}/dns.stix.json',  body: 'Malicious domains and IP patterns per ecosystem: generic, npm, pypi, go, cargo, rubygems, maven, packagist, nuget. The Generic feed aggregates for consumers that want one pull.' },
    { source: '{ecosystem}/urls.stix.json', body: 'C2 and exfiltration endpoints: full URL indicators for the campaigns Vulnesis tracks, in the same per-ecosystem split.' },
    { source: 'index.json + .sha256',       body: 'A manifest lists every feed with its size and checksum, and each bundle ships a sibling .sha256. Verify before you ingest, automate against the manifest.' },
    { source: 'dig TXT _dns.npm-malscan.vulnes.is', body: 'Feed locations are discoverable over DNS: a TXT record per ecosystem carries the live feed URN, so air-gapped-adjacent tooling can find feeds without hardcoding URLs.' },
]

const socTools = [
    { name: 'OpenCTI',            slug: 'opencti',            category: 'CTI platform' },
    { name: 'MISP',               slug: 'misp',               category: 'CTI platform' },
    { name: 'Microsoft Sentinel', slug: 'microsoft-sentinel', category: 'SIEM' },
    { name: 'Splunk',             slug: 'splunk',             category: 'SIEM' },
    { name: 'Elastic Security',   slug: 'elastic-security',   category: 'SIEM' },
    { name: 'IBM QRadar',         slug: 'qradar',             category: 'SIEM' },
    { name: 'Cortex XSOAR',       slug: 'cortex-xsoar',       category: 'SOAR' },
    { name: 'Tines',              slug: 'tines',              category: 'SOAR' },
    { name: 'Suricata',           slug: 'suricata',           category: 'Network edge' },
    { name: 'pfSense / OPNsense', slug: 'pfsense-opnsense',   category: 'Network edge' },
    { name: 'AWS GuardDuty',      slug: 'aws-guardduty',      category: 'Cloud' },
    { name: 'AWS WAF',            slug: 'aws-waf',            category: 'Cloud' },
]

const trackSocGuide = (slug: string) => {
    ga4.trackInteraction('stix_guide_clicked', 'engagement', `article_malscan_${slug}`)
}

const parity = [
    { source: 'vulnesis scan',            body: 'Malscan runs as a default pass inside the scan you already run. Disable it with --no-malscan. Findings land in the same SARIF and the same Resolve Platform pages as everything else.' },
    { source: 'vulnesis malscan [path]',  body: 'The standalone command for targeted sweeps: -o sarif writes SARIF 2.1.0 to .vulnesis/malscan.sarif, --include-home extends to home-directory installs, exit 1 on malware gates CI.' },
    { source: 'vulnesis sca --block-malware', body: 'Policy-level name-and-version blocking during SCA: the complement to Malscan\'s byte-level scanning, backed by the same malware intelligence.' },
    { source: '--fetch-definitions · --feeds', body: 'Refresh the local threat-intel definitions on demand (badnet blocklists plus the Vulnesis STIX index), or point --feeds at your own badnet-feeds/v1 JSON to fold private intel into the same engine.' },
]

const comparisonRows = [
    { tool: 'Registry advisory lookup', sees: 'Known-bad names and versions', inside: 'No: nothing already on disk is re-checked', feeds: 'No' },
    { tool: 'Traditional AV',           sees: 'Binary signatures, mostly Windows-era', inside: 'Rarely understands package ecosystems or lockfiles', feeds: 'Proprietary' },
    { tool: 'Manual dependency review', sees: 'Whatever the reviewer opens', inside: 'In theory, at hours per package', feeds: 'No' },
    { tool: 'Vulnesis Malscan',        sees: 'Bytes on disk: IOC matches, install-script analysis, indicator extraction, known-bad hashes', inside: 'Yes: 10 ecosystems, project and home installs', feeds: 'Free STIX 2.1, per-ecosystem, 15-min refresh', isUs: true },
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
            meta="26 June 2026"
            lede="The Vulnesis CLI now ships an in-process malware engine that scans the dependencies already installed on your disk: four detector families across ten ecosystems. And the intelligence it runs on is published as free STIX 2.1 feeds: per-ecosystem DNS and URL indicators, refreshed every 15 minutes, ready for your SIEM, firewall, EDR or CTI platform."
        >
            <template #title>
                Malscan is live.<br><em>And its threat intel is free.</em>
            </template>
            <template #actions>
                <a
                    href="#stix-feeds"
                    class="mk-hero-btn mk-hero-btn--mint"
                >Get the STIX feeds</a>
                <RouterLink
                    to="/articles/malware-intelligence"
                    class="mk-hero-btn mk-hero-btn--sand"
                >
                    Browse the malware intelligence
                </RouterLink>
            </template>
        </MkHero>

        <!-- Product screenshots -->
        <MarketingShowcase
            id="in-the-console"
            :shots="malscanShots"
            tone="sand"
        />

        <!-- ─── Figures, install and terminal showcase ────────────────────── -->
        <MkBand aria-labelledby="showcase-caption">
            <div class="stats">
                <div class="stats__item">
                    <span class="mk-stat">4</span>
                    <span class="stats__label">Detector families: iocscan · detect · ioc · badhash</span>
                </div>
                <div class="stats__item">
                    <span class="mk-stat">10</span>
                    <span class="stats__label">Ecosystems scanned, npm to Hex</span>
                </div>
                <div class="stats__item">
                    <span class="mk-stat">15<span class="stats__unit">min</span></span>
                    <span class="stats__label">STIX feed refresh cadence</span>
                </div>
            </div>

            <div class="install">
                <div class="install__meta">
                    <span class="mk-ey">Install the CLI</span>
                    <span class="install__agents">One command. Linux · macOS · WSL.</span>
                </div>
                <div class="install__row">
                    <code class="install__cmd">curl -fsSL https://cli.vulnes.is/install.sh | sh</code>
                    <button
                        class="mk-btn mk-btn--ink install__copy"
                        aria-label="Copy install command"
                        @click="copyInstall"
                    >
                        {{ heroCopied ? '✓' : 'Copy' }}
                    </button>
                </div>
            </div>

            <figure class="showcase__figure">
                <div class="mk-frame mk-frame--dark">
                    <div class="mk-frame__bar">
                        <i /><i /><i />
                        <span class="mk-frame__url">vulnesis malscan</span>
                    </div>
                    <pre class="term__code"><code><span class="tline tline--cmd">$ vulnesis malscan</span><br><span class="tline tline--dim">Scanning ./api: node_modules · site-packages · vendor · 10 ecosystems</span><br><span class="tline tline--dim">Definitions: Vulnesis STIX index + badnet blocklists (refreshed 12 min ago)</span><br><br><span class="tline tline--hdr"> MALWARE FINDINGS </span><br><span class="tline tline--bad"> IOC-STIX-MATCH    node_modules/htp-request/dist/loader.js        beacon domain on npm DNS feed</span><br><span class="tline tline--bad"> P-CURL-PIPE       node_modules/color-strings/package.json        postinstall: curl … | bash</span><br><span class="tline tline--bad"> B-KNOWN-BAD-HASH  vendor/cache/streamer-0.4.2.gem                artifact hash on blocklist</span><br><br><span class="tline tline--res"> evidence · trigger · context attached to every finding</span><br><span class="tline tline--ok">3 findings · SARIF 2.1.0 written to .vulnesis/malscan.sarif · exit 1</span></code></pre>
                </div>
                <figcaption
                    id="showcase-caption"
                    class="showcase__caption"
                >
                    Byte-level scanning of installed dependencies: a STIX IOC match, a curl-piped postinstall and a
                    known-bad artifact hash, each with its evidence, written to SARIF, failing the build.
                </figcaption>
            </figure>
        </MkBand>

        <!-- ─── Why this matters ──────────────────────────────────────────── -->
        <MkBand>
            <div class="mk-head">
                <p class="mk-ey">
                    Why this matters
                </p>
                <h2 class="mk-h2 mk-h2--narrow">
                    The registry lookup can't see inside the package.
                </h2>
                <p class="mk-lede">
                    Supply-chain malware has two lives: the moment it is installed, and every day it sits on disk
                    afterwards. Blocklists handle the first, if the campaign is already known. Nothing in the standard
                    toolchain handles the second: the compromised release you installed before it was flagged, the
                    vendored copy, the payload hidden in a file no advisory names. Malscan reads the bytes.
                </p>
            </div>
            <div class="mk-g3">
                <div
                    v-for="w in audienceWins"
                    :key="w.title"
                    class="mk-card"
                >
                    <VIcon
                        :icon="w.icon"
                        size="24"
                        class="card-icon"
                    />
                    <span class="mk-card__ey">{{ w.eyebrow }}</span>
                    <h3 class="mk-card__title">
                        {{ w.title }}
                    </h3>
                    <p class="mk-card__desc">
                        {{ w.body }}
                    </p>
                </div>
            </div>
        </MkBand>

        <!-- ─── How it works ──────────────────────────────────────────────── -->
        <MkBand>
            <div class="mk-head">
                <p class="mk-ey">
                    How it works
                </p>
                <h2 class="mk-h2 mk-h2--narrow">
                    Four detector families, one engine.
                </h2>
            </div>
            <div class="mk-g4">
                <div
                    v-for="s in detectorFamilies"
                    :key="s.num"
                    class="mk-card"
                >
                    <span class="mk-stat step-num">{{ s.num }}</span>
                    <h3 class="mk-card__title step-title">
                        {{ s.title }}
                    </h3>
                    <p class="mk-card__desc">
                        {{ s.body }}
                    </p>
                </div>
            </div>
            <p class="mk-body mk-body--lead prose-note">
                The engine is the open <code>malscan-engine</code> Go module, running in-process. No daemon, no
                upload of your files. It scans JavaScript (npm, pnpm, yarn, bun), Python, Go, Rust, Ruby, PHP,
                Java, .NET, Dart and Elixir installs, project-local by default and home-directory-wide with
                <code>--include-home</code>.
            </p>
        </MkBand>

        <!-- ─── STIX feeds, the headline ──────────────────────────────────── -->
        <MkBand id="stix-feeds">
            <div class="mk-head">
                <p class="mk-ey">
                    The headline: free threat feeds
                </p>
                <h2 class="mk-h2 mk-h2--narrow">
                    The intelligence is yours. STIX 2.1, no strings.
                </h2>
                <p class="mk-lede">
                    Every campaign Vulnesis tracks feeds two machine-readable bundles per ecosystem: <strong>DNS</strong>
                    (malicious domains and IPs) and <strong>URLs</strong> (C2 and exfiltration endpoints). Published
                    at <code>vulnes.is/malscan-stix/</code>, refreshed every 15 minutes, checksummed, and licensed
                    AGPL-3.0 so they stay free. Malscan matches against these same feeds locally; your firewall can
                    block the same infrastructure.
                </p>
            </div>
            <div class="stix__embed">
                <MalscanStixDownloads
                    variant="marketing"
                    @download="onStixDownload"
                />
            </div>
            <div class="rows">
                <div
                    v-for="p in stixFacts"
                    :key="p.source"
                    class="rows__row"
                >
                    <span class="rows__source">{{ p.source }}</span>
                    <p class="rows__body">
                        {{ p.body }}
                    </p>
                </div>
            </div>
        </MkBand>

        <!-- ─── SOC integrations ──────────────────────────────────────────── -->
        <MkBand tone="ink">
            <div class="mk-head">
                <p class="mk-ey mk-ey--mint">
                    Wire it into your stack
                </p>
                <h2 class="mk-h2 mk-h2--on-dark mk-h2--narrow">
                    Step-by-step guides for the tools your SOC runs.
                </h2>
                <p class="mk-lede mk-lede--on-dark">
                    Twelve integration guides show exactly how to pull the feeds into your platform: connector
                    configuration, polling cadence, checksum verification and indicator extraction, per tool.
                </p>
            </div>
            <div class="mk-g4">
                <RouterLink
                    v-for="t in socTools"
                    :key="t.slug"
                    :to="`/integrations/stix/${t.slug}`"
                    class="mk-card mk-card--dark soc__tile"
                    @click="trackSocGuide(t.slug)"
                >
                    <span class="mk-card__title soc__tile-name">{{ t.name }}</span>
                    <span class="mk-card__ey">{{ t.category }}</span>
                    <VIcon
                        icon="mdi-arrow-right"
                        size="16"
                        class="soc__tile-arrow"
                    />
                </RouterLink>
            </div>
            <p class="mk-body mk-body--on-dark soc__note">
                Or start at the <RouterLink to="/integrations/stix" class="mk-lk mk-lk--mint">STIX integrations hub</RouterLink>
                for the full list, grouped by CTI platform, SIEM, SOAR, network edge and cloud.
            </p>
        </MkBand>

        <!-- ─── CLI & firewall parity ─────────────────────────────────────── -->
        <MkBand>
            <div class="mk-head">
                <p class="mk-ey">
                    No new workflow
                </p>
                <h2 class="mk-h2 mk-h2--narrow">
                    In the scan you run. Behind the firewall you trust.
                </h2>
                <p class="mk-lede">
                    Malscan is not a separate product to roll out. It is a pass inside <code>vulnesis scan</code>, a
                    standalone command when you need one, and the byte-level complement to the Package Firewall's
                    install-time blocking. Authenticated runs upload findings to the Malware page in the Resolve Platform.
                </p>
            </div>
            <div class="rows">
                <div
                    v-for="p in parity"
                    :key="p.source"
                    class="rows__row"
                >
                    <span class="rows__source">{{ p.source }}</span>
                    <p class="rows__body">
                        {{ p.body }}
                    </p>
                </div>
            </div>
            <p class="mk-body mk-body--lead prose-note">
                Think of it as one policy, two enforcement points: the <RouterLink to="/features/package-firewall">Package Firewall</RouterLink>
                turns known-malicious packages away at the door, and Malscan sweeps the rooms. <em>Same
                    intelligence, both directions</em>, with the STIX feeds extending that intelligence to every
                control you already operate.
            </p>

            <div class="mk-actions">
                <RouterLink
                    to="/resolve/register"
                    class="mk-btn mk-btn--ink"
                    @click="trackVdbCta"
                >
                    Register (FREE API key)
                </RouterLink>
                <button
                    class="mk-lk"
                    type="button"
                    @click="openDemo"
                >
                    Talk to us about supply-chain defence →
                </button>
            </div>
        </MkBand>

        <!-- ─── How it compares ───────────────────────────────────────────── -->
        <MkBand>
            <div class="mk-head">
                <p class="mk-ey">
                    How it compares
                </p>
                <h2 class="mk-h2 mk-h2--narrow">
                    Name-checking is not malware scanning.
                </h2>
                <p class="mk-lede">
                    Most "malware protection" in the software supply chain is a name-and-version lookup against a
                    blocklist: necessary, and blind to everything already installed or not yet reported. The
                    difference shows up the day a campaign is discovered that shipped weeks ago.
                </p>
            </div>
            <div class="compare__table-wrap">
                <table class="compare-table">
                    <thead>
                        <tr>
                            <th class="compare-table__col-tool">
                                Approach
                            </th>
                            <th>What it sees</th>
                            <th>Covers what's already installed</th>
                            <th>Shares its intel</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr
                            v-for="row in comparisonRows"
                            :key="row.tool"
                            :class="{ 'compare-table__row--us': row.isUs }"
                        >
                            <td class="compare-table__tool">
                                {{ row.tool }}
                            </td>
                            <td>{{ row.sees }}</td>
                            <td>{{ row.inside }}</td>
                            <td>{{ row.feeds }}</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <p class="mk-body prose-note">
                The AGPL-3.0 licence on the feeds is deliberate: threat intelligence gets better when defenders
                share it, and indicators of active campaigns should not sit behind a paywall while the campaigns
                run.
            </p>
        </MkBand>

        <!-- ─── What's next ───────────────────────────────────────────────── -->
        <MkBand flush>
            <div class="next">
                <p class="mk-ey">
                    What's next
                </p>
                <h2 class="mk-h2 mk-h2--sm">
                    More detectors. More feeds. Same price for the intel.
                </h2>
                <p class="mk-lede">
                    The detector families keep growing as campaigns teach the engine new tricks, and the per-ecosystem
                    feed set expands as new registries come under watch. Custom feed folding via
                    <code>--feeds</code> already lets you run private intel through the same engine. Deeper SIEM-side
                    enrichment and richer STIX object types are next. The feeds stay free, and the 15-minute cadence
                    stays.
                </p>
            </div>
        </MkBand>

        <MkCta
            eyebrow="Get started"
            location="article_malscan_launch"
        >
            <template #title>
                Sweep your dependencies <em>today</em>.
            </template>
            <p class="cta-sub">
                <RouterLink to="/features/community" class="cta-sub__link">Free Community</RouterLink> API key. No card. Install the CLI and run <code>vulnesis malscan</code> in under five minutes, or just take the feeds.
            </p>
            <template #actions>
                <RouterLink
                    to="/resolve/register"
                    class="mk-cta__btn mk-cta__btn--sand"
                    @click="trackVdbCta"
                >
                    Register (FREE API key)
                </RouterLink>
                <button
                    type="button"
                    class="mk-cta__btn mk-cta__btn--ghost get-demo"
                    @click="openDemo"
                >
                    Request a demo
                </button>
                <a
                    href="#stix-feeds"
                    class="mk-cta__btn mk-cta__btn--ghost"
                >Download the STIX feeds →</a>
            </template>
        </MkCta>
    </SeoPageLayout>
</template>

<style lang="scss" scoped>
@use "@styles/marketing" as mk;

@include mk.all;

code {
    font-family: mk.$mono;
    font-size: 0.88em;
    padding: 2px 6px;
    border-radius: 6px;
    background: var(--vx-ink-05);
    color: var(--vx-ink);
}

.card-icon {
    margin-bottom: 14px;
    color: var(--vx-mint-strong);
}

.mk-card__desc {
    font-size: 14px;
    line-height: 1.6;
}

.prose-note {
    max-width: 720px;
    margin-top: 32px;

    a {
        color: mk.$mint-on-light;
        font-weight: 600;
    }

    em { font-style: italic; color: var(--vx-ink); }
}

// ── Figures, install, terminal ────────────────────────
.stats {
    display: flex;
    flex-wrap: wrap;
    gap: 24px 56px;
    margin-bottom: 40px;
}

.stats__item {
    display: flex;
    flex-direction: column;
    gap: 8px;
    max-width: 260px;
}

.stats__unit {
    margin-left: 4px;
    font-family: mk.$mono;
    font-size: 14px;
    color: var(--vx-fg-muted);
}

.stats__label {
    font-size: 14px;
    line-height: 1.5;
    color: var(--vx-fg-muted);
}

.install {
    max-width: 720px;
    margin-bottom: 56px;
    padding: 22px;
    border-radius: 14px;
    background: var(--vx-white);
    border: 1px solid mk.$hair-soft;
}

.install__meta {
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    gap: 6px 16px;
    margin-bottom: 12px;
}

.install__agents {
    font-size: 14px;
    color: var(--vx-fg-muted);
}

.install__row {
    display: flex;
    gap: 12px;
    align-items: stretch;
}

.install__cmd {
    flex: 1;
    min-width: 0;
    overflow-x: auto;
    white-space: nowrap;
    padding: 12px 14px;
    border-radius: 10px;
    background: var(--vx-ink-3);
    color: var(--vx-bone);
    font-size: 13px;
}

.showcase__figure { margin: 0; }

.term__code {
    margin: 0;
    padding: 20px 22px;
    overflow-x: auto;
    font-family: mk.$mono;
    font-size: 13px;
    line-height: 1.7;
    color: var(--vx-bone);

    code {
        padding: 0;
        background: none;
        color: inherit;
        font-size: inherit;
    }
}

.tline--cmd { color: var(--vx-cream); }
.tline--dim { color: mk.$on-dark-faint; }
.tline--hdr { color: var(--vx-ink); background: var(--vx-sand); }
.tline--bad { color: var(--vx-coral); }
.tline--res { color: mk.$on-dark-body; }
.tline--ok { color: var(--vx-mint); }

.showcase__caption {
    max-width: 720px;
    margin: 18px 0 0;
    font-size: 14px;
    line-height: 1.6;
    color: var(--vx-fg-muted);
}

// ── Detector families ─────────────────────────────────
.step-num { color: mk.$mint-on-light; }

.mk-card .step-title {
    font-family: mk.$mono;
    font-weight: 400;
    margin-top: 12px;
}

// ── Source and command rows ───────────────────────────
.stix__embed { margin-bottom: 40px; }

.rows {
    border-radius: 14px;
    background: var(--vx-white);
    border: 1px solid mk.$hair-soft;
}

.rows__row {
    display: grid;
    grid-template-columns: minmax(0, 320px) minmax(0, 1fr);
    gap: 8px 24px;
    padding: 16px 22px;
    border-bottom: 1px solid mk.$hair-soft;

    &:last-child { border-bottom: 0; }

    @media (max-width: mk.$bp-md) { grid-template-columns: minmax(0, 1fr); }
}

.rows__source {
    font-family: mk.$mono;
    font-size: 13px;
    color: var(--vx-ink);
    overflow-wrap: anywhere;
}

.rows__body {
    margin: 0;
    font-size: 14px;
    line-height: 1.6;
    color: var(--vx-fg-muted);
}

// ── SOC integrations ──────────────────────────────────
.soc__tile {
    position: relative;
    display: flex;
    flex-direction: column;
    gap: 6px;
    padding-right: 44px;

    .soc__tile-name { margin-top: 0; }
}

.soc__tile-arrow {
    position: absolute;
    top: 50%;
    right: 18px;
    transform: translateY(-50%);
    color: var(--vx-mint);
}

.soc__note {
    max-width: 720px;
    margin-top: 32px;

    .mk-lk { display: inline; }
}

button.mk-lk {
    padding: 0;
    border: 0;
    background: none;
    cursor: pointer;
}

// ── What's next ───────────────────────────────────────
.next {
    max-width: 800px;
    padding-top: 40px;
    border-top: 1px solid mk.$hair-soft;
}

// ── Compare ───────────────────────────────────────────
.compare__table-wrap {
    overflow-x: auto;
    border-radius: 14px;
    background: var(--vx-white);
    border: 1px solid mk.$hair-soft;
}

.compare-table {
    width: 100%;
    min-width: 720px;
    border-collapse: collapse;

    th,
    td {
        padding: 14px 18px;
        text-align: left;
        vertical-align: top;
        border-bottom: 1px solid mk.$hair-soft;
        font-size: 14px;
    }

    th {
        font-family: mk.$mono;
        font-size: 12px;
        font-weight: 400;
        letter-spacing: 0.12em;
        text-transform: uppercase;
        white-space: nowrap;
        color: var(--vx-ink);
        background: var(--vx-ink-05);
    }

    td {
        line-height: 1.55;
        color: var(--vx-fg-muted);
    }

    tbody tr:last-child td { border-bottom: 0; }
}

.compare-table__tool {
    font-weight: 600;
    white-space: nowrap;
    color: var(--vx-ink) !important;
}

.compare-table__row--us {
    background: var(--vx-mint-12);

    td { color: var(--vx-ink); font-weight: 500; }
}

// ── Closing CTA lede ──────────────────────────────────
.cta-sub {
    max-width: 640px;
    margin: 18px auto 0;
    font-size: 18px;
    line-height: 1.65;
    color: mk.$on-dark-body;

    code {
        background: mk.mint(12%);
        color: var(--vx-mint);
    }
}

.cta-sub__link {
    color: var(--vx-mint);
    font-weight: 600;
}
</style>
