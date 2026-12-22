<script setup lang="ts">
import MkBand from '@/components/marketing/mk-band.vue'
import MkCta from '@/components/marketing/mk-cta.vue'
import MkHero from '@/components/marketing/mk-hero.vue'
import SeoPageLayout from '@/components/SeoPageLayout.vue'
import { EDITOR_SURFACE } from '@shared/agent-surface'
import { articles } from '@shared/articles'
import { useGA4 } from '@shared/ga4-client'
import { useRouter } from 'vue-router'
import { VDB_SOURCES } from '@shared/marketing-counts'

const article = articles.find(a => a.slug === `announcing-vscode-plugin`)

const ga4 = useGA4()
const router = useRouter()

const openVsxUrl = 'https://open-vsx.org/extension/vulnetix/vulnetix'

const trackFeatureCta = (): void => ga4.trackInteraction('vscode_feature_cta_clicked', 'engagement', 'article_vscode_launch')
const trackInstallCta = (): void => ga4.trackInteraction('vscode_install_cta_clicked', 'engagement', 'article_vscode_launch')

const openDemo = () => {
    ga4.trackInteraction('demo_dialog_opened', 'engagement', 'article_vscode_launch')
    router.push('/request-a-demo')
}

const audienceWins = [
    {
        icon: 'mdi-account-hard-hat-outline',
        eyebrow: 'For developers',
        title: 'Fix it while you still remember why',
        body: 'The finding lands on the line that causes it, with the safe version and the dependency chain that pulled it in. No pipeline wait, no context rebuild, no argument in review. The change is usually one line; everything around it is what costs the afternoon.',
    },
    {
        icon: 'mdi-shield-account-outline',
        eyebrow: 'For AppSec',
        title: 'One engine, both sides of the wall',
        body: 'The extension drives the same binary as your pipeline, against the same rules, so what vulnesis scan reports in CI is what the developer already saw in the editor. Nothing is a surprise at the pull request.',
    },
    {
        icon: 'mdi-lock-outline',
        eyebrow: 'For whoever signs off on the tooling',
        title: 'Local by architecture, not by promise',
        body: 'The rule set is compiled into a binary on your disk and evaluated in a process on your machine. Dependency matching sends package coordinates and nothing else, which is a property you can verify rather than a commitment you have to trust.',
    },
]

const scanners = [
    {
        num: 1,
        title: 'Dependencies',
        body: '40+ ecosystems, direct and transitive, with the safe version to move to and the chain that introduced it.',
    },
    {
        num: 2,
        title: 'Code',
        body: '790 rules for injection, unsafe deserialization, weak cryptography, SSRF and authentication mistakes.',
    },
    {
        num: 3,
        title: 'Secrets',
        body: '1,090 credential patterns for keys, tokens and connection strings, checked when you save the file.',
    },
    {
        num: 4,
        title: 'Containers',
        body: 'End-of-life base images, root users, remote ADD, secrets baked into layers, mounted Docker sockets.',
    },
    {
        num: 5,
        title: 'Infrastructure',
        body: 'Terraform, OpenTofu, Kubernetes and Helm, checked while you write the resource rather than after it is applied.',
    },
]

// Each row names the record type the answer comes from. That is the whole
// point: these are separate tables in the VDB, not adjectives.
const recordTypes = [
    { source: 'KEV catalogues', body: 'CISA, the EU/ENISA catalogue, VulnCheck and the Vulnesis KEV. CISA entries carry the binding remediation due date and required action; the others do not, and a finding says which catalogue it came from.' },
    { source: 'Exploit records', body: 'ExploitDB, Metasploit, Nuclei, VulnCheck XDB, CrowdSec, GitHub proof-of-concepts, HackerOne, Bugcrowd, Intigriti, MISP, nmap NSE and Shadowserver among 20 sources, counted per source with first and last observation dates.' },
    { source: 'Lifecycle records', body: 'End-of-life products and releases with their support dates. Nothing issues a CVE when support ends, so an advisory-only tool reports an abandoned runtime as clean.' },
    { source: 'Malware records', body: 'Published packages confirmed malicious, with the evidence, the indicators and, where attribution exists, the actor. A malicious package rarely has a CVE at all.' },
]

const comparisonRows = [
    { question: 'Is this dependency vulnerable?', feed: 'Advisory match on name and version range', ours: 'The same match, plus exploit counts per source, KEV membership and deadline, EPSS, SSVC and dated sightings' },
    { question: 'Is anyone exploiting it?', feed: 'A CVSS score, which measures impact if exploited', ours: 'Exploit records across 20 sources, in-the-wild sightings with dates, exploitation maturity, attributed actors' },
    { question: 'Is this version still supported?', feed: 'Not answered: support ending produces no advisory', ours: 'End-of-life product and release records with support dates' },
    { question: 'Is this package malicious?', feed: 'Not answered: malicious packages rarely receive a CVE', ours: 'Malware records with evidence, indicators and actor attribution' },
    { question: 'What do I watch for until I can patch?', feed: 'Not answered: detection content is a separate product', ours: 'Snort and Suricata signatures, YARA rules and Nuclei templates, returned whole' },
]

const editors = [
    'VS Code',
    'Cursor',
    'Windsurf',
    'VSCodium',
    'code-server',
    'Gitpod',
    'Coder',
    'Eclipse Theia',
    'OpenVSCode Server',
    'Firebase Studio',
    'Kiro',
    'Positron',
    'Trae',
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
            meta="10 August 2026"
            lede="Vulnerable dependencies, insecure code, leaked secrets, container and infrastructure misconfiguration, on the line that causes them, while you are still holding the problem in your head. Scanning runs on your machine, and the same engine runs in your pipeline, so nothing is a surprise at the pull request."
        >
            <template #title>
                You already fixed it. You just did not know yet.<br>
                <em>Vulnesis is now in your editor.</em>
            </template>
            <template #actions>
                <a
                    :href="openVsxUrl"
                    target="_blank"
                    rel="noopener noreferrer"
                    class="mk-hero-btn mk-hero-btn--mint"
                    @click="trackInstallCta"
                >Install for VS Code</a>
                <RouterLink
                    to="/features/vscode-plugin"
                    class="mk-hero-btn mk-hero-btn--sand"
                    @click="trackFeatureCta"
                >
                    Read the feature page
                </RouterLink>
            </template>
        </MkHero>

        <!-- ─── Why this matters ──────────────────────────────────────────── -->
        <MkBand class="why">
            <div class="stats">
                <div class="stats__item">
                    <span class="mk-stat">13</span>
                    <span class="stats__label">Editors beyond Microsoft's build of one</span>
                </div>
                <div class="stats__item">
                    <span class="mk-stat">6</span>
                    <span class="stats__label">Scanners, from dependencies to infrastructure</span>
                </div>
                <div class="stats__item">
                    <span class="mk-stat">0</span>
                    <span class="stats__label">Lines of your source code sent anywhere</span>
                </div>
            </div>
            <div class="mk-head">
                <p class="mk-ey">
                    Why this matters
                </p>
                <h2 class="mk-h2 mk-h2--narrow">
                    The cost of a vulnerability is mostly the delay.
                </h2>
                <p class="mk-lede">
                    Scanning in CI is not wrong. It is late. By the time a pipeline reports something,
                    you have written the code, opened the pull request, and started on the next thing.
                    Now the fix is an interruption: rebuild the context, work out whether the finding
                    is real, decide whether it can wait, argue about it in review. The same finding on
                    the line, while you are still looking at it, is a thirty-second decision.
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

        <!-- ─── Kinds of finding ──────────────────────────────────────────── -->
        <MkBand class="how">
            <div class="mk-head">
                <p class="mk-ey">
                    What it looks at
                </p>
                <h2 class="mk-h2 mk-h2--narrow">
                    {{ EDITOR_SURFACE.scanners }} kinds of finding, because attackers do not specialise.
                </h2>
                <p class="mk-lede">
                    Most editor security extensions do one thing: dependencies, or secrets, or static
                    analysis. Real incidents rarely respect that boundary.
                </p>
            </div>
            <div class="mk-g3">
                <div
                    v-for="s in scanners"
                    :key="s.num"
                    class="mk-card"
                >
                    <span class="step-num">{{ s.num }}</span>
                    <h3 class="mk-card__title">
                        {{ s.title }}
                    </h3>
                    <p class="mk-card__desc">
                        {{ s.body }}
                    </p>
                </div>
            </div>
        </MkBand>

        <!-- ─── The data behind the underline ─────────────────────────────── -->
        <MkBand class="records">
            <div class="mk-head">
                <p class="mk-ey">
                    What is behind the underline
                </p>
                <h2 class="mk-h2 mk-h2--narrow">
                    An extension is a delivery mechanism. The data is the product.
                </h2>
                <p class="mk-lede">
                    Two extensions can look identical, draw the same squiggle, and disagree completely
                    about what you should do next. The difference is not the editor integration. It is
                    what the underline can be joined to. Each row below is a distinct record type in
                    the Vulnesis VDB, not a category invented for this page.
                </p>
            </div>
            <div class="records__list">
                <div
                    v-for="r in recordTypes"
                    :key="r.source"
                    class="records__row"
                >
                    <span class="records__source">{{ r.source }}</span>
                    <p class="records__body">
                        {{ r.body }}
                    </p>
                </div>
            </div>
            <div class="stats stats--below">
                <div class="stats__item">
                    <span class="mk-stat">{{ VDB_SOURCES }}</span>
                    <span class="stats__label">Upstream sources aggregated, enumerable through the public <code>/v1/sources</code> endpoint</span>
                </div>
                <div class="stats__item">
                    <span class="mk-stat">4.8M</span>
                    <span class="stats__label">Advisory records across CVE, GHSA, OSV, EUVD and vendor feeds</span>
                </div>
                <div class="stats__item">
                    <span class="mk-stat">173M</span>
                    <span class="stats__label">Affected-version rows, which is what makes a version-range answer precise</span>
                </div>
            </div>
        </MkBand>

        <!-- ─── How it compares ───────────────────────────────────────────── -->
        <MkBand
            tone="ink"
            class="compare"
        >
            <div class="mk-head">
                <p class="mk-ey mk-ey--mint">
                    How it compares
                </p>
                <h2 class="mk-h2 mk-h2--on-dark mk-h2--narrow">
                    Three of these five questions have no advisory to answer them.
                </h2>
                <p class="mk-lede mk-lede--on-dark">
                    Nothing here is a claim about anyone's roadmap. It is a claim about data. An
                    extension backed by an advisory feed answers advisory questions, and end-of-life,
                    malware and detection content are not advisories.
                </p>
            </div>
            <div class="compare__table-wrap">
                <table class="compare-table">
                    <thead>
                        <tr>
                            <th class="compare-table__col-q">
                                The question in front of you
                            </th>
                            <th>What advisory data alone can answer</th>
                            <th>What Vulnesis answers, and from where</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr
                            v-for="row in comparisonRows"
                            :key="row.question"
                        >
                            <td class="compare-table__q">
                                {{ row.question }}
                            </td>
                            <td class="compare-table__feed">
                                {{ row.feed }}
                            </td>
                            <td class="compare-table__ours">
                                {{ row.ours }}
                            </td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <p class="mk-body mk-body--on-dark mk-body--lead compare__close">
                The same records answer the same questions in the CLI, in CI, in the Resolve Platform and
                through the MCP server. The editor is one more place to read them, not a thinner
                copy of the product.
            </p>
        </MkBand>

        <!-- ─── Local ─────────────────────────────────────────────────────── -->
        <MkBand
            tone="sand"
            class="local"
            :wrap="false"
        >
            <div class="mk-wrap mk-wrap--prose">
                <p class="mk-ey">
                    Privacy
                </p>
                <div class="mk-prose">
                    <h2>Your code does not leave your machine.</h2>
                    <p class="local__intro">
                        Not a policy. An architecture. The rule set is compiled into a binary on your disk,
                        and evaluation happens in a process on your machine.
                    </p>
                    <p>
                        Matching a dependency to known advisories does require asking something, because
                        there is no local copy of the vulnerability database. What gets sent is package
                        coordinates: <code>pkg:npm/lodash@4.17.20</code>. Not your code, not your file
                        paths, not your repository name. Turn dependency lookups off entirely and code,
                        secret, container and infrastructure scanning still work in full, offline.
                    </p>
                </div>
                <div class="mk-actions">
                    <RouterLink
                        to="/resolve/register"
                        class="mk-btn mk-btn--ink"
                    >
                        Register (FREE API key)
                    </RouterLink>
                    <button
                        type="button"
                        class="mk-btn mk-btn--line"
                        @click="openDemo"
                    >
                        Talk to us about editor rollout
                    </button>
                </div>
            </div>
        </MkBand>

        <!-- ─── Editors ───────────────────────────────────────────────────── -->
        <MkBand class="editors">
            <div class="mk-head">
                <p class="mk-ey">
                    Coverage
                </p>
                <h2 class="mk-h2 mk-h2--narrow">
                    {{ EDITOR_SURFACE.editors }} editors, because forks are where developers went.
                </h2>
                <p class="mk-lede">
                    Only Microsoft's own builds of VS Code may use the Visual Studio Marketplace. Every
                    fork uses Open VSX instead, and most security extensions never publish there, which
                    quietly excludes a large share of working developers. We publish to both.
                </p>
            </div>
            <div class="chip-grid">
                <span
                    v-for="editor in editors"
                    :key="editor"
                    class="chip"
                >{{ editor }}</span>
            </div>
            <p class="mk-body mk-body--lead editors__note">
                Cloud workspaces included, and worth being precise about: Gitpod, Coder,
                code-server and Firebase Studio present a browser interface, but the extension runs
                next to your files rather than in the browser sandbox. Scanning there is exactly as
                capable as on a laptop. The exception is <code>vscode.dev</code> and
                <code>github.dev</code>: they have no filesystem and cannot load the extension, and
                rather than ship a second, weaker engine for those, we say so.
            </p>
        </MkBand>

        <!-- ─── CTA footer ────────────────────────────────────────────────── -->
        <MkCta
            eyebrow="Get started"
            location="article_vscode_launch"
        >
            <template #title>
                Free on the <em>Community plan</em>.
            </template>
            <p class="cta-sub">
                No account needed to start scanning. A Pro plan adds ranked safe versions and exploit
                data to dependency findings. See <RouterLink
                    to="/features/community"
                    class="free-tier-link"
                >
                    what the Community plan includes
                </RouterLink>.
            </p>
            <template #actions>
                <a
                    :href="openVsxUrl"
                    target="_blank"
                    rel="noopener noreferrer"
                    class="mk-cta__btn mk-cta__btn--sand"
                    @click="trackInstallCta"
                >Install for VS Code</a>
                <RouterLink
                    to="/features/vscode-plugin"
                    class="mk-cta__btn mk-cta__btn--ghost"
                    @click="trackFeatureCta"
                >
                    See what it finds
                </RouterLink>
                <RouterLink
                    to="/features/mcp-server"
                    class="cta-text"
                >
                    Or give your agent the same data &rarr;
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
.stats__label code,
.editors__note code {
    font-family: mk.$mono;
    font-size: 0.88em;
    padding: 2px 6px;
    border-radius: 6px;
    background: var(--vx-ink-05);
    color: var(--vx-ink);
}

.card-icon {
    display: block;
    margin-bottom: 14px;
    color: var(--vx-mint-strong);
}

.step-num {
    display: block;
    font-family: mk.$display;
    font-size: 34px;
    line-height: 1;
    color: mk.$mint-on-light;
}

// ── Stats (moved out of the hero) ─────────────────────
.stats {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 20px;
    margin-bottom: 56px;

    &--below { margin: 48px 0 0; }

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

// ── Record types ──────────────────────────────────────
.records__list {
    display: grid;
    gap: 12px;
}

.records__row {
    display: grid;
    grid-template-columns: 14rem minmax(0, 1fr);
    gap: 20px;
    align-items: start;
    padding: 18px 22px;
    border-radius: 14px;
    background: var(--vx-white);
    border: 1px solid mk.$hair-soft;

    @media (max-width: mk.$bp-sm) { grid-template-columns: minmax(0, 1fr); gap: 6px; }
}

.records__source {
    font-family: mk.$mono;
    font-size: 12px;
    letter-spacing: 0.12em;
    text-transform: uppercase;
    color: mk.$mint-on-light;
    padding-top: 3px;
}

.records__body {
    margin: 0;
    font-size: 15px;
    line-height: 1.6;
    color: var(--vx-fg-muted);
}

// ── Comparison table (ink) ────────────────────────────
.compare__table-wrap {
    overflow-x: auto;
    border-radius: 14px;
    border: 1px solid var(--vx-hairline-on-dark);
}

.compare-table {
    width: 100%;
    min-width: 720px;
    border-collapse: collapse;

    th,
    td {
        padding: 16px 20px;
        text-align: left;
        vertical-align: top;
        font-size: 15px;
        line-height: 1.55;
        border-top: 1px solid var(--vx-hairline-on-dark);
    }

    thead th {
        border-top: 0;
        font-family: mk.$mono;
        font-size: 12px;
        font-weight: 400;
        letter-spacing: 0.12em;
        text-transform: uppercase;
        color: var(--vx-mint);
        background: var(--vx-ink-2);
    }
}

.compare-table__col-q { width: 26%; }
.compare-table__q { color: var(--vx-cream); font-weight: 600; }
.compare-table__feed { color: mk.$on-dark-faint; }
.compare-table__ours { color: mk.$on-dark-body; }

.compare__close {
    max-width: 720px;
    margin-top: 32px;
}

// ── Local (sand) ──────────────────────────────────────
.local__intro {
    font-size: 19px;
    color: var(--vx-ink);
}

// ── Editors ───────────────────────────────────────────
.chip-grid {
    display: flex;
    flex-wrap: wrap;
    gap: 10px;
}

.chip {
    font-family: mk.$mono;
    font-size: 13px;
    padding: 8px 14px;
    border-radius: 999px;
    background: var(--vx-white);
    border: 1px solid mk.$hair-soft;
    color: var(--vx-ink);
}

.editors__note {
    max-width: 720px;
    margin-top: 32px;
}

// ── CTA ───────────────────────────────────────────────
.cta-sub {
    max-width: 640px;
    margin: 18px auto 0;
    font-size: 18px;
    line-height: 1.65;
    color: mk.$on-dark-body;
}

.free-tier-link,
.cta-text {
    color: var(--vx-mint);
    font-weight: 600;
    text-decoration: none;

    &:hover { color: var(--vx-cream); }
}
</style>
