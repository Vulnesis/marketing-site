<script setup lang="ts">
import MkBand from '@/components/marketing/mk-band.vue'
import MkCta from '@/components/marketing/mk-cta.vue'
import MkHero from '@/components/marketing/mk-hero.vue'
import SeoPageLayout from '@/components/SeoPageLayout.vue'
import { articles } from '@shared/articles'
import { useGA4 } from '@shared/ga4-client'
import { ref } from 'vue'
import { useRouter } from 'vue-router'

const axiosMatrixScreenshot = 'https://vulnes.is/marketing/images/safe-harbour-axios-table-light.webp'
const safeHarbourScreenshot = 'https://vulnes.is/marketing/images/safe-harbour-axios-light.webp'

const article = articles.find(a => a.slug === `announcing-safe-harbour`)
const ga4 = useGA4()
const router = useRouter()
const heroCopied = ref(false)

const copyInstall = (): void => {
    navigator.clipboard.writeText('curl -fsSL https://cli.vulnes.is/install.sh | sh')
    heroCopied.value = true
    setTimeout(() => { heroCopied.value = false }, 2000)
    ga4.trackInteraction('cli_install_copied', 'engagement', 'article_safeharbour_launch')
}

const openDemo = () => {
    ga4.trackInteraction('demo_dialog_opened', 'engagement', 'article_safeharbour_launch')
    router.push('/request-a-demo')
}

const trackVdbCta = () => {
    ga4.trackInteraction('vdb_api_cta_clicked', 'engagement', 'article_safeharbour_launch')
}

const audienceWins = [
    {
        icon: 'mdi-account-hard-hat-outline',
        eyebrow: 'For developers',
        title: 'The smallest bump that is actually safe',
        body: 'Safe Harbour walks every published version of a package, eliminates anything with a known problem on any axis, and ranks what remains by distance from the version you run. The answer is usually a patch or minor bump, not "jump three majors and rewrite your imports," so the fix ships in the same sprint it was found.',
    },
    {
        icon: 'mdi-shield-account-outline',
        eyebrow: 'For AppSec',
        title: 'A recommendation you can defend',
        body: 'Every version carries its evidence: vulnerability count and max severity, exploit maturity from PoC to weaponised, malware verdicts, end-of-life status, EPSS, CISA KEV and CVSS. When Safe Harbour says a version is clean, that claim is scored across all of it, not just whether "no CVE matched this string."',
    },
    {
        icon: 'mdi-source-branch-check',
        eyebrow: 'For platform teams',
        title: 'One answer everywhere',
        body: 'The version Safe Harbour recommends is a version the Package Firewall would also allow through. Remediation and prevention run on the same data, so a fix your developers apply is never a version your registry proxy then blocks. One source of truth, no contradictions.',
    },
]

const axes = [
    {
        num: 1,
        title: 'Vulnerabilities',
        body: 'Every known CVE, GHSA and ecosystem advisory affecting the version, with max severity. A version with one known critical is not a harbour, no matter how new it is.',
    },
    {
        num: 2,
        title: 'Exploits',
        body: 'Exploit maturity per version (PoC, weaponised, active, widespread), sourced from ExploitDB, Metasploit, Nuclei, VulnCheck XDB, GitHub PoCs and CrowdSec sightings. Twenty exploitable PoCs against an old release changes the urgency conversation.',
    },
    {
        num: 3,
        title: 'Malware',
        body: 'Known-malicious releases (the hijacked version pushed to the registry for six hours), flagged from OSSF Malicious Packages, OSV malware advisories and the Vulnesis VDB. A "newer" version can be the compromised one.',
    },
    {
        num: 4,
        title: 'End of life',
        body: 'Whether the release line still receives fixes at all. An unpatched but "vulnerability-free" version on a dead branch is borrowed time, and Safe Harbour treats it that way.',
    },
]

const presets = [
    {
        name: 'safest',
        tagline: 'Highest stable, no known risk',
        body: 'The highest stable release with no known vulnerability, exploit or malware report.',
        icon: 'mdi-anchor',
    },
    {
        name: 'latest',
        tagline: 'Highest stable release',
        body: 'The highest stable release (pre-releases skipped). For a package whose versions cannot be ordered by number, the most recent stable release by date.',
        icon: 'mdi-rocket-launch-outline',
    },
    {
        name: 'stable',
        tagline: 'Smallest upgrade',
        body: 'The stable release closest to the version you run, so the upgrade is as small as possible.',
        icon: 'mdi-pillar',
    },
    {
        name: 'rolling',
        tagline: 'Whatever shipped last',
        body: 'Every version published on the release day of the highest version, pre-releases included and malware removed; as a fix strategy, the one closest to your version.',
        icon: 'mdi-sync',
    },
]

const scoringSignals = [
    { source: 'safeHarbourScore',   body: 'The composite per-version score: clean on every axis scores highest, and each problem class discounts it. Sorting by this is sorting by "how safe is it to be here."' },
    { source: 'maxExploitMaturity', body: 'NONE → POC → WEAPONIZED → ACTIVE → WIDESPREAD. The difference between a theoretical CVE and one with a Metasploit module is the difference between next sprint and tonight.' },
    { source: 'inKev',              body: 'Whether any CVE affecting the version sits in the CISA or EU Known Exploited Vulnerabilities catalogs. This is the strongest public signal that a vulnerability is being used, with deadlines attached.' },
    { source: 'epss · cess · cvss', body: 'Probability of exploitation (EPSS), Coalition Exploit Scoring System, and classic CVSS ride on every version, so your own policy can weight them however your risk model demands.' },
]

const comparisonRows = [
    { tool: '"Bump to latest" bots',  target: 'Whatever is newest', checks: 'That a newer version exists', churn: 'Major-version churn, breaking changes, review fatigue' },
    { tool: 'npm audit fix & kin',    target: 'Minimum semver that clears the advisory DB', checks: 'Vulnerabilities only, not exploits, malware or EOL', churn: 'Low, but can land you on another vulnerable or dead version' },
    { tool: 'Pin and wait',           target: 'No change', checks: 'Nothing', churn: 'None today, all of it later, with interest' },
    { tool: 'Vulnesis Safe Harbour',  target: 'Closest version clean on all four axes, or your preset', checks: 'Vulnerabilities, exploits, malware and end-of-life per version', churn: 'Minimised by construction: distance from your version is the ranking key', isUs: true },
]

const surfaces = [
    { command: 'Packages page',               trigger: 'Web',    icon: 'mdi-view-dashboard-outline', description: 'Every dependency page renders the full version-safety matrix (your version, the recommendation banner, and the Latest / Safest / Stable markers) live from the registry.' },
    { command: 'safeHarbour.recommendedVersions', trigger: 'API', icon: 'mdi-api',                    description: 'The VDB API returns the recommendation, the reasoning, and the per-version scoring for any package: no source upload, just name and version. Wire it into your own tooling.' },
    { command: '/vulnetix:safe-version · /vulnetix:fix', trigger: 'Agent', icon: 'mdi-robot-outline', description: 'The Strix agent skills pick a safe pin capped by your --max-major-bump policy, or propose the full fix (version bump, override block, or inline patch) with dry-run verification.' },
]

const surfacesNote = 'When a package has no Safe Harbour at all (no published version clean on every axis), that is itself the answer: patching cannot help, and Vulnesis pivots you to mitigations instead, floating the matching detection rules to the top as your best available defence.'
</script>

<template>
    <SeoPageLayout
        :title="article?.title ?? ``"
        :description="article?.description ?? ``"
        :keywords="article?.keywords"
    >
        <MkHero
            eyebrow="Product announcement"
            meta="3 June 2026"
            lede="Vulnesis now scores every published version of a dependency across four axes (vulnerabilities, exploits, malware and end-of-life) and recommends the closest version that is clean on all of them. Not the newest. The nearest safe one. Works from the package name alone: no source upload, from the Resolve Platform, the API, or your agent."
        >
            <template #title>
                Safe Harbour is live.<br><em>Upgrade to the closest clean version.</em>
            </template>
            <template #actions>
                <RouterLink
                    to="/features/safe-patching"
                    class="mk-hero-btn mk-hero-btn--mint"
                >
                    Read the feature page
                </RouterLink>
                <RouterLink
                    to="/features/safe-patching"
                    class="mk-hero-btn mk-hero-btn--sand"
                >
                    Try the live version explorer
                </RouterLink>
            </template>
        </MkHero>

        <!-- ─── Product showcase ──────────────────────────────────────────── -->
        <MkBand aria-labelledby="showcase-caption">
            <div class="stats">
                <div class="stats__item">
                    <span class="mk-stat">4</span>
                    <span class="stats__label">Risk axes scored on every version</span>
                </div>
                <div class="stats__item">
                    <span class="mk-stat">4</span>
                    <span class="stats__label">Presets: safest · latest · stable · rolling</span>
                </div>
                <div class="stats__item">
                    <span class="mk-stat">0</span>
                    <span class="stats__label">Lines of source you upload</span>
                </div>
            </div>
            <figure class="fig">
                <div class="mk-frame fig__frame">
                    <img
                        v-zoom-image
                        :src="safeHarbourScreenshot"
                        alt="The dependency page for npm axios in the Resolve Platform with 1.7.9 entered as the version in use: 152 versions scored across EOL, malware, vulnerability and exploit columns, with the Safe Harbour version 1.20.0 highlighted at the top and every release below it showing critical vulnerabilities"
                        class="fig__img"
                        width="2880"
                        height="2000"
                        loading="eager"
                    >
                    <span class="fig__zoom">
                        <VIcon
                            icon="mdi-magnify-plus-outline"
                            size="15"
                        />
                        Click to enlarge
                    </span>
                </div>
                <figcaption
                    id="showcase-caption"
                    class="fig__caption"
                >
                    The dependency page for <code>axios</code>: 152 versions scored live from the npm registry
                    across EOL, malware, vulnerabilities and exploits, with the Safe Harbour version marked at the top
                    and the version in use entered on the right.
                </figcaption>
            </figure>
            <div class="install">
                <div class="install__meta">
                    <span class="mk-ey mk-ey--mint">Install the CLI</span>
                    <span class="install__note">One command. Linux · macOS · WSL.</span>
                </div>
                <div class="install__row">
                    <code class="install__cmd">curl -fsSL https://cli.vulnes.is/install.sh | sh</code>
                    <button
                        type="button"
                        class="install__copy"
                        aria-label="Copy install command"
                        @click="copyInstall"
                    >
                        {{ heroCopied ? '✓' : 'Copy' }}
                    </button>
                </div>
            </div>
        </MkBand>

        <!-- ─── Why this matters ──────────────────────────────────────────── -->
        <MkBand>
            <div class="mk-head">
                <p class="mk-ey">
                    Why this matters
                </p>
                <h2 class="mk-h2 mk-h2--narrow">
                    "Latest" is not a remediation strategy.
                </h2>
                <p class="mk-lede">
                    Every upgrade bot and audit command answers the same question, "is there something newer?", when
                    the question that matters is "where is it safe to stand?" Newest can carry its own critical. The
                    minimum-semver fix can land on a dead branch. And the hijacked release pushed to the registry last
                    Tuesday is, by version number, an upgrade. Safe Harbour answers the real question.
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
        <MkBand tone="ink">
            <div class="mk-head">
                <p class="mk-ey mk-ey--mint">
                    How it works
                </p>
                <h2 class="mk-h2 mk-h2--on-dark mk-h2--narrow">
                    Four axes. Clean on every one, or it isn't a harbour.
                </h2>
            </div>
            <div class="mk-g4">
                <div
                    v-for="s in axes"
                    :key="s.num"
                    class="mk-card mk-card--dark"
                >
                    <span class="mk-stat mk-stat--mint">{{ s.num }}</span>
                    <h3 class="mk-card__title">
                        {{ s.title }}
                    </h3>
                    <p class="mk-card__desc">
                        {{ s.body }}
                    </p>
                </div>
            </div>
            <p class="mk-lede mk-lede--on-dark how-close">
                Versions that fail any axis are eliminated. What survives is ranked by <em>distance from the version
                    you run</em> (a patch bump beats a minor, a minor beats a major) because the safest upgrade is the
                one your team will actually apply. The presets are policy over that ranking.
            </p>
        </MkBand>

        <!-- ─── The matrix, close up ──────────────────────────────────────── -->
        <MkBand :wrap="false">
            <div class="mk-wrap mk-wrap--prose">
                <p class="mk-ey">
                    Latest · Safest · Stable
                </p>
                <h2 class="mk-h2">
                    Three markers, so the trade-off is visible.
                </h2>
                <div class="mk-prose prose-gap">
                    <p>
                        Here is <code>axios</code> at 0.32.0: five criticals and 61 public PoCs on the version in your
                        lockfile, a malware-flagged release two rows down, and 147 versions to choose from. The matrix marks
                        the three answers: <strong>latest</strong>, the highest stable release; <strong>safest</strong>,
                        the highest stable release with no known vulnerability, exploit or malware report; and
                        <strong>stable</strong>, the stable release closest to yours, so the upgrade is as small as
                        possible. A fourth marker, <strong>rolling</strong>, tags every version published on the most
                        recent release day, pre-releases included. Malware is removed from all four first; rolling alone
                        keeps versions with a known vulnerability, because it follows the newest code.
                    </p>
                </div>
            </div>
            <div class="mk-wrap">
                <figure class="fig">
                    <div class="mk-frame fig__frame">
                        <img
                            v-zoom-image
                            :src="axiosMatrixScreenshot"
                            alt="The version-safety matrix for npm axios: 152 versions with 3 Safe Harbour, the clean 1.20.0 row highlighted with Latest, Safest and Stable markers, and the releases below it each listing critical vulnerability counts and proof-of-concept exploits"
                            class="fig__img"
                            width="2200"
                            height="1000"
                            loading="lazy"
                        >
                        <span class="fig__zoom">
                            <VIcon
                                icon="mdi-magnify-plus-outline"
                                size="15"
                            />
                            Click to enlarge
                        </span>
                    </div>
                    <figcaption class="fig__caption">
                        3 Safe Harbour versions out of 152. Version <code>1.20.0</code> is clean on every axis and
                        carries the Latest, Safest and Stable markers, while every release below it carries critical
                        vulnerabilities, with proof-of-concept exploits on 1.17.0 and the releases shown below it.
                    </figcaption>
                </figure>
            </div>
        </MkBand>

        <!-- ─── Presets ───────────────────────────────────────────────────── -->
        <MkBand flush>
            <div class="mk-head">
                <p class="mk-ey">
                    Policy, not opinion
                </p>
                <h2 class="mk-h2 mk-h2--narrow">
                    Pick the preset that matches the moment.
                </h2>
            </div>
            <div class="mk-g4">
                <div
                    v-for="p in presets"
                    :key="p.name"
                    class="mk-card"
                >
                    <div class="item-top">
                        <VIcon
                            :icon="p.icon"
                            size="22"
                            class="card-icon card-icon--inline"
                        />
                        <div>
                            <code class="item-top__name">{{ p.name }}</code>
                            <span class="item-top__tag">{{ p.tagline }}</span>
                        </div>
                    </div>
                    <p class="mk-card__desc">
                        {{ p.body }}
                    </p>
                </div>
            </div>
            <p class="mk-body mk-body--lead note">
                Autofix applies a preset automatically; full version analysis surfaces every safe version so the
                call stays yours. Either way the ranking underneath is the same, and it is explainable.
            </p>
        </MkBand>

        <!-- ─── The evidence ──────────────────────────────────────────────── -->
        <MkBand tone="sand">
            <div class="mk-head">
                <p class="mk-ey">
                    The evidence
                </p>
                <h2 class="mk-h2 mk-h2--narrow">
                    Every recommendation shows its working.
                </h2>
                <p class="mk-lede">
                    Safe Harbour is a scored claim rather than a green tick. Each version in the matrix carries the
                    signals that produced its verdict, over the API and in the Resolve Platform, so your own policy can agree or
                    overrule with the same data in hand.
                </p>
            </div>
            <div class="signals">
                <div
                    v-for="p in scoringSignals"
                    :key="p.source"
                    class="signals__row"
                >
                    <code class="signals__source">{{ p.source }}</code>
                    <p class="mk-body">
                        {{ p.body }}
                    </p>
                </div>
            </div>
            <p class="mk-body mk-body--lead note">
                And because the Package Firewall evaluates installs against the same data, the version Safe Harbour
                recommends is one the firewall will let through. <em>Remediation and prevention agree</em>: your
                developers are never told to upgrade to a version the proxy then blocks at the door.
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
                    type="button"
                    class="mk-lk"
                    @click="openDemo"
                >
                    Talk to us about remediation policy →
                </button>
            </div>
        </MkBand>

        <!-- ─── Where it runs ─────────────────────────────────────────────── -->
        <MkBand>
            <div class="mk-head">
                <p class="mk-ey">
                    Where it runs
                </p>
                <h2 class="mk-h2 mk-h2--narrow">
                    Resolve Platform, API, or your coding agent.
                </h2>
                <p class="mk-lede">
                    Safe Harbour resolves against package and version metadata, so it works everywhere the name of a
                    package does: no scanner run required, though <code>vulnesis scan</code> enriches its findings with
                    the same recommendations.
                </p>
            </div>
            <div class="mk-g3">
                <div
                    v-for="item in surfaces"
                    :key="item.command"
                    class="mk-card"
                >
                    <div class="item-top">
                        <VIcon
                            :icon="item.icon"
                            size="22"
                            class="card-icon card-icon--inline"
                        />
                        <div>
                            <code class="item-top__name">{{ item.command }}</code>
                            <span class="mk-card__ey">{{ item.trigger }}</span>
                        </div>
                    </div>
                    <p class="mk-card__desc">
                        {{ item.description }}
                    </p>
                </div>
            </div>
            <div class="lifebuoy">
                <VIcon
                    icon="mdi-lifebuoy"
                    size="20"
                    class="lifebuoy__icon"
                />
                <p class="mk-body">
                    {{ surfacesNote }}
                </p>
            </div>
        </MkBand>

        <!-- ─── How it compares ───────────────────────────────────────────── -->
        <MkBand>
            <div class="mk-head">
                <p class="mk-ey">
                    How it compares
                </p>
                <h2 class="mk-h2 mk-h2--narrow">
                    The upgrade advice you get today, side by side.
                </h2>
                <p class="mk-lede">
                    Most tooling optimises for one thing: recency, minimum semver movement, or not touching anything.
                    None of those is safety. Safety is a property you have to score per version, across every failure
                    class, and then minimise the distance to.
                </p>
            </div>
            <div class="table-wrap">
                <table class="cmp">
                    <thead>
                        <tr>
                            <th>Approach</th>
                            <th>Upgrade target</th>
                            <th>What it actually checks</th>
                            <th>Cost to your team</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr
                            v-for="row in comparisonRows"
                            :key="row.tool"
                            :class="{ 'cmp__row--us': row.isUs }"
                        >
                            <td class="cmp__tool">
                                {{ row.tool }}
                            </td>
                            <td>{{ row.target }}</td>
                            <td>{{ row.checks }}</td>
                            <td>{{ row.churn }}</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <p class="mk-body mk-body--lead note">
                The quiet win is trust: when the recommended bump is a patch release with the evidence attached,
                developers stop treating security upgrades as roulette, and the median time from advisory to merged
                fix drops with it.
            </p>
        </MkBand>

        <!-- ─── What's next ───────────────────────────────────────────────── -->
        <MkBand
            flush
            :wrap="false"
        >
            <div class="mk-wrap mk-wrap--prose">
                <p class="mk-ey">
                    What's next
                </p>
                <h2 class="mk-h2">
                    From a recommendation to a merged fix.
                </h2>
                <div class="mk-prose prose-gap">
                    <p>
                        Safe Harbour already feeds the fix pipeline: version bumps ranked against override blocks and inline
                        patches, dependency-conflict resolution when a bump is blocked by peer constraints, and dry-run
                        verification before anything lands in a manifest. Next is deeper transitive awareness (recommending
                        the parent bump that clears a vulnerable transitive) and Safe Harbour markers on every surface a
                        version string appears in Vulnesis. Same scoring, same four presets.
                    </p>
                </div>
            </div>
        </MkBand>

        <!-- ─── CTA footer ────────────────────────────────────────────────── -->
        <MkCta
            eyebrow="Get started"
            location="article_safeharbour_launch"
        >
            <template #title>
                Find your nearest <em>Safe Harbour</em> today.
            </template>
            <p class="cta-sub">
                <RouterLink
                    to="/features/community"
                    class="free-tier-link"
                >
                    Free Community
                </RouterLink> API key. No card. Look up any package and see every version scored in under a minute.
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
                <RouterLink
                    to="/features/safe-patching"
                    class="mk-cta__btn mk-cta__btn--ghost"
                >
                    Explore Safe Patching →
                </RouterLink>
            </template>
        </MkCta>
    </SeoPageLayout>
</template>

<style lang="scss" scoped>
@use "@styles/marketing" as mk;

@include mk.all;
@include mk.prose;

.mk-lede code,
.mk-prose code,
.fig__caption code {
    font-family: mk.$mono;
    font-size: 0.88em;
    padding: 2px 6px;
    border-radius: 6px;
    background: var(--vx-ink-05);
    color: var(--vx-ink);
}

.mk-lede--on-dark code {
    background: mk.mint(12%);
    color: var(--vx-mint);
}

.mk-lede em,
.note em { font-style: italic; }

.prose-gap { margin-top: 24px; }

.note {
    max-width: 780px;
    margin-top: 32px;
}

.how-close { max-width: 780px; margin-top: 40px; }

// ── Stats ─────────────────────────────────────────────
.stats {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 20px;
    margin-bottom: 56px;

    @media (max-width: mk.$bp-sm) { grid-template-columns: minmax(0, 1fr); }
}

.stats__item {
    padding-top: 18px;
    border-top: 1px solid mk.$hair;
}

.stats__label {
    display: block;
    margin-top: 10px;
    font-size: 14px;
    line-height: 1.5;
    color: var(--vx-fg-muted);
}

// ── Figures ───────────────────────────────────────────
.fig { margin: 40px 0 0; }

.fig__frame {
    position: relative;
    cursor: zoom-in;
}

.fig__img {
    display: block;
    width: 100%;
    height: auto;
}

.fig__zoom {
    position: absolute;
    right: 12px;
    bottom: 12px;
    display: inline-flex;
    align-items: center;
    gap: 6px;
    padding: 4px 10px;
    border-radius: 999px;
    font-family: mk.$mono;
    font-size: 11px;
    color: var(--vx-cream);
    background: mk.ink(70%);
    pointer-events: none;
}

.fig__caption {
    max-width: 780px;
    margin-top: 14px;
    font-size: 14px;
    line-height: 1.6;
    color: var(--vx-fg-muted);
}

// ── Install ───────────────────────────────────────────
.install {
    max-width: 720px;
    margin-top: 40px;
    padding: 18px 20px;
    border-radius: 12px;
    background: var(--vx-ink);
    color: var(--vx-bone);
}

.install__meta {
    display: flex;
    flex-wrap: wrap;
    justify-content: space-between;
    align-items: center;
    gap: 8px;
    margin-bottom: 10px;
}

.install__note { font-size: 13px; color: mk.$on-dark-faint; }

.install__row {
    display: flex;
    align-items: center;
    gap: 10px;
}

.install__cmd {
    flex: 1;
    overflow-x: auto;
    white-space: nowrap;
    font-family: mk.$mono;
    font-size: 13px;
    color: var(--vx-mint);
}

.install__copy {
    padding: 6px 14px;
    border: 0;
    border-radius: 6px;
    font-family: mk.$mono;
    font-size: 12px;
    color: var(--vx-ink);
    background: var(--vx-mint);
    cursor: pointer;

    &:focus-visible { outline: 2px solid var(--vx-mint); outline-offset: 3px; }
}

// ── Cards ─────────────────────────────────────────────
.card-icon {
    display: block;
    margin-bottom: 14px;
    color: var(--vx-mint-strong);

    &--inline { margin: 2px 0 0; flex-shrink: 0; }
}

.item-top {
    display: flex;
    gap: 12px;
    align-items: flex-start;
    margin-bottom: 10px;
}

.item-top__name {
    display: block;
    font-family: mk.$mono;
    font-size: 14px;
    color: mk.$mint-on-light;
    word-break: break-word;
}

.item-top__tag {
    display: block;
    margin-top: 2px;
    font-size: 13px;
    font-weight: 600;
    color: var(--vx-ink);
}

// ── Evidence rows ─────────────────────────────────────
.signals {
    display: flex;
    flex-direction: column;
    gap: 12px;
}

.signals__row {
    display: grid;
    grid-template-columns: 14rem 1fr;
    gap: 20px;
    align-items: start;
    padding: 18px 22px;
    border-radius: 14px;
    border: 1px solid mk.$hair-soft;
    background: var(--vx-white);

    @media (max-width: 720px) { grid-template-columns: 1fr; gap: 6px; }
}

.signals__source {
    font-family: mk.$mono;
    font-size: 13px;
    color: var(--vx-ink);
    word-break: break-word;
}

// ── Where it runs ─────────────────────────────────────
.lifebuoy {
    display: flex;
    gap: 12px;
    align-items: flex-start;
    max-width: 860px;
    margin-top: 32px;
    padding: 18px 22px;
    border-radius: 14px;
    border: 1px solid mk.$hair-soft;
    background: var(--vx-white);
}

.lifebuoy__icon { flex-shrink: 0; color: var(--vx-mint-strong); }

// ── Compare table ─────────────────────────────────────
.table-wrap {
    overflow-x: auto;
    border-radius: 14px;
    border: 1px solid mk.$hair-soft;
    background: var(--vx-white);
}

.cmp {
    width: 100%;
    min-width: 720px;
    border-collapse: collapse;

    th, td {
        padding: 14px 18px;
        text-align: left;
        vertical-align: top;
        font-size: 14px;
        border-bottom: 1px solid mk.$hair-soft;
    }

    th {
        font-family: mk.$mono;
        font-size: 12px;
        font-weight: 400;
        letter-spacing: 0.12em;
        text-transform: uppercase;
        white-space: nowrap;
        background: var(--vx-ink-05);
        color: var(--vx-ink);
    }

    td { line-height: 1.55; color: var(--vx-fg-muted); }
}

.cmp__tool { font-weight: 600; color: var(--vx-ink); }

.cmp__row--us {
    background: color-mix(in srgb, var(--vx-mint) 14%, transparent);

    td { color: var(--vx-ink); }
}

// ── CTA ───────────────────────────────────────────────
.cta-sub {
    max-width: 640px;
    margin: 18px auto 0;
    font-size: 18px;
    line-height: 1.65;
    color: mk.$on-dark-body;
}

.free-tier-link { color: var(--vx-mint); }
</style>
