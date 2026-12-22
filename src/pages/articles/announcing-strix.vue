<script setup lang="ts">
import MkBand from '@/components/marketing/mk-band.vue'
import MkCta from '@/components/marketing/mk-cta.vue'
import MkHero from '@/components/marketing/mk-hero.vue'
import SeoPageLayout from '@/components/SeoPageLayout.vue'
import { articles } from '@shared/articles'
import { PIX_ARTICLE_CTA, PIX_ARTICLE_SUBTITLE, PIX_RETIRED_NOTE } from '@shared/pix-retired-note'
import { useGA4 } from '@shared/ga4-client'
import { DOCS } from '@/shared/docs-links'

const ga4 = useGA4()

const article = articles.find(a => a.slug === `announcing-strix`)

const trackAiFeatures = (): void => {
    ga4.trackInteraction(`ai_features_cta_clicked`, `engagement`, `article_pix_launch`)
}

// The closing headline is shared with the crawler copy; one phrase of it is set in italic mint.
const CTA_EM = `the right way`
const ctaHasEm = PIX_ARTICLE_CTA.h2.includes(CTA_EM)
const ctaParts = ctaHasEm ? PIX_ARTICLE_CTA.h2.split(CTA_EM) : [PIX_ARTICLE_CTA.h2, ``]

// The three personas Strix answers as. Each carries a plain-language brief, a
// scenario a SOC/AppSec/network-defence reader actually lives, and a light nod
// to the name it borrows, sparing enough that the reference is a reward, not a
// footnote, for the people who already know it.
const modes = [
    {
        key: 'rubber-duck',
        name: 'Rubber Duck',
        svg: '/strix-agreeable.svg',
        tagline: 'A fast, plain-spoken debugging and triage sounding-board.',
        best: 'Best when you want to reason through a finding, sanity-check an approach, or get unstuck quickly.',
        scenario: {
            title: 'Malscan just went red mid-pipeline.',
            body: 'A postinstall script in a transitive npm dependency tripped the malware pass, the build is failing, and standup is in ten minutes. Before you page anyone, paste the finding and think out loud: does the tainted value actually reach a shell, or is it read into a variable that never executes? Strix asks it back to you until the answer is obvious. Then you page the on-call, or clear the gate, on evidence instead of nerves.',
        },
        lore: 'The oldest trick in debugging is explaining the bug out loud to something that will not interrupt. This one answers back.',
    },
    {
        key: 'kremvax',
        name: 'Kremvax',
        svg: '/strix-contemplative.svg',
        tagline: 'A meticulous auditability and provenance analyst.',
        best: 'Best when you need an evidence trail: what was scanned, what the SBOM and signatures say, and why a decision holds up.',
        scenario: {
            title: '"What, exactly, did we ship?"',
            body: 'A dependency bumped itself overnight and the release is signed, but signed by whom? Kremvax walks the provenance: which build emitted the artifact, whether the SBOM matches the bytes actually on disk, and whether the signing key has authored every prior release or first appeared last Tuesday. When the auditor asks the 3am question, you hand them the trail (commit, build, attestation, PixLog entry) instead of a shrug.',
        },
        lore: 'Named for the net\'s oldest reminder that a node claiming to speak for someone, and a node that truly does, are not the same thing until somebody checks.',
    },
    {
        key: 'dark-avenger',
        name: 'Dark Avenger',
        svg: '/strix-professor.svg',
        tagline: 'A deep cross-domain investigator.',
        best: 'Best for hard, open-ended questions that need both the audit trail and the wider threat picture connected together.',
        scenario: {
            title: 'A payload that will not hold still.',
            body: 'A poisoned package reaches your shared CI cache and its hash refuses to match between runs. Dark Avenger holds both halves at once. First, your audit trail: every repository in the org that pulled the bad version before the firewall caught it. Then the wider picture: which tracked campaign the shifting payload belongs to, and the C2 infrastructure it beacons to, so your network team can block it at the edge. One thread, from the finding on your desk to the actor behind it.',
        },
        lore: 'The name belongs to the era when a payload first learned to wear a different face on every copy. Fitting, for the mode built to recognise it anyway.',
    },
]

// The same intelligence Strix reasons over is free and open source outside the
// dashboard: in the terminal (the CLI) and in the developer's own AI coding
// agent (the plugin the CLI powers). Each row maps toil a triage guide would
// walk you through by hand to the command that does it for free.
const openSurface = [
    {
        icon: 'mdi-console',
        title: 'The open-source CLI',
        body: 'The scanning engine behind everything: SCA, SAST, secrets, IaC, container, binary and in-process malware scanning, plus SBOM, VEX and Safe Harbour version analysis. Apache-2.0, runs on your machine, no source leaves it.',
        links: [
            { text: 'CLI docs', href: DOCS.cliInstall, external: true },
            { text: 'github.com/Vulnesis/cli', href: 'https://github.com/Vulnesis/cli', external: true },
        ],
    },
    {
        icon: 'mdi-robot-happy-outline',
        title: 'The open-source AI coding plugin',
        body: 'Strix in your editor: role-shaped slash-commands (/vulnetix:soc-triage, /vulnetix:fix, /vulnetix:safe-version, /vulnetix:vex-publish) and quiet install/commit/push gates that check a dependency before it lands. It composes with the CLI and stays silent when the repo is clean.',
        links: [
            { text: 'Plugin docs', href: DOCS.pixInstall, external: true },
            { text: 'github.com/Vulnetix/pix-ai-coding-assistant', href: 'https://github.com/Vulnesis/strix-ai-coding-assistant', external: true },
        ],
    },
    {
        icon: 'mdi-clipboard-list-outline',
        title: 'The toil it replaces',
        body: 'Intake, dedup, reproduce, confirm the vulnerable path is reachable, chase provenance, write the VEX, coordinate the fix. That is the manual coordination loop a triage guide lays out step by step. Strix runs that loop for you, and points you to the guide when you want the reasoning behind a call.',
        links: [
            { text: 'Developers\' Triage Guide', href: 'https://0x73746f66.github.io/vuln-coordinator/', external: true },
            { text: 'Malware intelligence', to: '/articles/malware-intelligence' },
        ],
    },
]

// How Strix compares to the AI features shipping in other AppSec tools. The
// honest framing: most are "found means fixed" autofix boxes bolted onto a
// SAST scanner. Strix is a conversational analyst that also proves provenance and
// connects a finding to the wider threat picture, and it is free and open.
const comparison = [
    {
        tool: 'Snyk Agent Fix',
        approach: 'Agentic autofix for SAST findings, grounded in a library of expert-written fixes.',
        provenance: 'Partial: SCA advisories, not signature provenance',
        threat: 'No, remediation-focused',
        oss: 'Commercial SaaS',
    },
    {
        tool: 'Endor Labs AURI',
        approach: 'AI analyst that triages findings true/false-positive on function-level reachability.',
        provenance: 'Reachability to container; not signing-key lineage',
        threat: 'Limited',
        oss: 'Commercial SaaS',
    },
    {
        tool: 'Aikido AutoTriage / AutoFix',
        approach: 'Cross-scanner noise reduction, then autofix pull requests across SAST, SCA, IaC and secrets.',
        provenance: 'No',
        threat: 'No',
        oss: 'Commercial SaaS',
    },
    {
        tool: 'GitHub Copilot Autofix',
        approach: 'CodeQL alerts turned into LLM fix suggestions inside the pull request.',
        provenance: 'No',
        threat: 'No',
        oss: 'GitHub Code Security licence',
    },
    {
        tool: 'Semgrep Assistant',
        approach: 'AI triage and fix guidance layered over Semgrep SAST findings.',
        provenance: 'No',
        threat: 'No',
        oss: 'Scanner OSS; Assistant is paid cloud',
    },
    {
        tool: 'Strix (Vulnesis)',
        approach: 'Conversational, three modes: a triage sounding-board, a provenance analyst and a cross-domain investigator.',
        provenance: 'Yes: SBOM-vs-bytes, signing-key lineage, PixLog trail',
        threat: 'Yes: campaign, actor and C2 from the Vulnesis VDB',
        oss: 'Open-source CLI + open-source coding plugin, free',
        isUs: true,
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
            :lede="PIX_ARTICLE_SUBTITLE"
            meta="5 July 2026"
        >
            <template #eyebrow>
                <img
                    src="/strix.svg"
                    alt="Strix, the Vulnesis AI assistant"
                    class="pix-mascot"
                    width="88"
                    height="88"
                >
                <span class="mk-hero__ey">Product announcement</span>
            </template>
            <template #title>
                The bird is back.<br><em>And Strix speaks three ways.</em>
            </template>
            <template #actions>
                <a
                    href="#modes"
                    class="mk-hero-btn mk-hero-btn--mint"
                >Three ways to ask</a>
                <RouterLink
                    to="/features/software-factory"
                    class="mk-hero-btn mk-hero-btn--sand"
                    @click="trackAiFeatures"
                >
                    See Software Factory
                </RouterLink>
            </template>
        </MkHero>

        <!-- ─── Retirement note: the drawer this article describes is gone ──── -->
        <MkBand
            tone="sand"
            class="retired"
            aria-label="Update, October 2026"
        >
            <div class="retired__card">
                <p class="mk-ey">
                    {{ PIX_RETIRED_NOTE.label }}
                </p>
                <p class="retired__body">
                    {{ PIX_RETIRED_NOTE.body }}
                </p>
                <p class="retired__links">
                    <RouterLink
                        v-for="l in PIX_RETIRED_NOTE.links"
                        :key="l.to"
                        :to="l.to"
                        class="mk-lk"
                    >
                        {{ l.text }}
                    </RouterLink>
                </p>
            </div>
        </MkBand>

        <!-- ─── Three ways to ask ─────────────────────────────────────────── -->
        <MkBand id="modes">
            <div class="mk-head">
                <p class="mk-ey">
                    Three ways to ask Strix
                </p>
                <h2 class="mk-h2 mk-h2--narrow">
                    Same context. A different frame of mind.
                </h2>
                <p class="mk-lede">
                    The three modes read the same live data: your findings, exploit intelligence, SBOMs, signatures
                    and the PixLog audit trail. They differ in temperament: what they reach for first, how much they
                    show their working, and how far they range from the record. You are not switching tools. You are
                    telling Strix which question you are actually asking.
                </p>
            </div>

            <div class="mk-g3">
                <article
                    v-for="m in modes"
                    :key="m.key"
                    class="mode"
                >
                    <header class="mode__head">
                        <img
                            :src="m.svg"
                            :alt="`Strix in ${m.name} mode`"
                            class="mode__avatar"
                            width="72"
                            height="72"
                            loading="lazy"
                        >
                        <div>
                            <h3 class="mode__name">
                                {{ m.name }}
                            </h3>
                            <p class="mode__tagline">
                                {{ m.tagline }}
                            </p>
                        </div>
                    </header>
                    <p class="mode__best">
                        {{ m.best }}
                    </p>
                    <div class="mode__scenario">
                        <span class="mk-ey mk-ey--sm">In the field</span>
                        <h4 class="mode__scenario-title">
                            {{ m.scenario.title }}
                        </h4>
                        <p class="mode__scenario-body">
                            {{ m.scenario.body }}
                        </p>
                    </div>
                    <p class="mode__lore">
                        {{ m.lore }}
                    </p>
                </article>
            </div>
        </MkBand>

        <!-- ─── Grounded, not guessing ────────────────────────────────────── -->
        <MkBand tone="ink">
            <div class="mk-head">
                <p class="mk-ey mk-ey--mint">
                    Why it can be trusted with the hard ones
                </p>
                <h2 class="mk-h2 mk-h2--on-dark mk-h2--narrow">
                    Grounded in the record, not the vibe.
                </h2>
                <p class="mk-lede mk-lede--on-dark grounded__intro">
                    A security assistant that makes things up is worse than none. Every answer Strix gives is anchored to
                    real records: the finding, its enrichment, the SBOM, the signature chain. Every model call is
                    logged to PixLog with model name, tokens and cost. When Dark Avenger reaches for the wider threat
                    picture, it is joining <em>your</em> audit trail to intelligence Vulnesis already tracks, not
                    improvising a story. Ask it to show its working, and it will.
                </p>
            </div>
            <div class="mk-g3">
                <div class="mk-card mk-card--dark">
                    <VIcon
                        icon="mdi-file-tree-outline"
                        size="24"
                        class="card-icon card-icon--dark"
                    />
                    <h3 class="mk-card__title">
                        Every claim traces back
                    </h3>
                    <p class="mk-card__desc">
                        Answers cite the finding, the SBOM component, the version or the rule they came from, so a triage decision survives a second look, and an audit.
                    </p>
                </div>
                <div class="mk-card mk-card--dark">
                    <VIcon
                        icon="mdi-clipboard-text-clock-outline"
                        size="24"
                        class="card-icon card-icon--dark"
                    />
                    <h3 class="mk-card__title">
                        Logged to PixLog
                    </h3>
                    <p class="mk-card__desc">
                        Model, token counts and cost recorded per inference. No black boxes, and a bill you can predict with per-organisation budgets.
                    </p>
                </div>
                <div class="mk-card mk-card--dark">
                    <VIcon
                        icon="mdi-account-check-outline"
                        size="24"
                        class="card-icon card-icon--dark"
                    />
                    <h3 class="mk-card__title">
                        You stay in the loop
                    </h3>
                    <p class="mk-card__desc">
                        Strix proposes; you decide. Low-confidence calls route to a human, and every override feeds back so the next answer is sharper.
                    </p>
                </div>
            </div>
        </MkBand>

        <!-- ─── Free & open source ────────────────────────────────────────── -->
        <MkBand>
            <div class="mk-head">
                <p class="mk-ey">
                    Free, and open source
                </p>
                <h2 class="mk-h2 mk-h2--narrow">
                    Strix in Resolve is one surface. The engine is yours.
                </h2>
                <p class="mk-lede">
                    The intelligence Strix reasons over does not live behind the dashboard. The same scanning engine is a
                    <RouterLink to="/features/community" class="inline-link">free</RouterLink>, Apache-2.0 CLI in your terminal, and the same assistant runs inside your own AI coding agent
                    as an open-source plugin, the one the CLI powers. Together they take the manual coordination loop
                    an AppSec engineer walks by hand and run it for you, in the flow of the work.
                </p>
            </div>
            <div class="mk-g3">
                <div
                    v-for="o in openSurface"
                    :key="o.title"
                    class="mk-card oss__card"
                >
                    <VIcon
                        :icon="o.icon"
                        size="24"
                        class="card-icon"
                    />
                    <h3 class="mk-card__title">
                        {{ o.title }}
                    </h3>
                    <p class="mk-card__desc oss__card-body">
                        {{ o.body }}
                    </p>
                    <div class="oss__card-links">
                        <template
                            v-for="l in o.links"
                            :key="l.text"
                        >
                            <RouterLink
                                v-if="l.to"
                                :to="l.to"
                                class="mk-lk"
                            >
                                {{ l.text }} &rarr;
                            </RouterLink>
                            <a
                                v-else
                                :href="l.href"
                                target="_blank"
                                rel="noopener noreferrer"
                                class="mk-lk"
                            >
                                {{ l.text }}
                                <VIcon
                                    icon="mdi-open-in-new"
                                    size="12"
                                />
                            </a>
                        </template>
                    </div>
                </div>
            </div>
            <p class="oss__foot">
                New to the queue it clears? The <RouterLink to="/features/code-scanner">Code Scanner</RouterLink>,
                the <RouterLink to="/features/package-firewall">Package Firewall</RouterLink> and
                <RouterLink to="/features/safe-patching">Safe Patching</RouterLink> are the free tools Strix reaches
                for, the same ones running under the hood when it proposes a fix or blocks a bad install.
            </p>
        </MkBand>

        <!-- ─── How Strix compares ──────────────────────────────────────────── -->
        <MkBand>
            <div class="mk-head">
                <p class="mk-ey">
                    How it compares
                </p>
                <h2 class="mk-h2 mk-h2--narrow">
                    Most AI security tools stop at "found means fixed."
                </h2>
                <p class="mk-lede">
                    The AI shipping in AppSec tools is, mostly, an autofix box bolted to a SAST scanner. That is
                    valuable, and narrow: it answers "here is a patch" and little else. Strix answers three different
                    questions: talk me through it, prove it holds up, and connect it to who is behind it. It does
                    that on free, open tooling rather than a per-seat platform.
                </p>
            </div>
            <div class="compare__table-wrap">
                <table class="compare-table">
                    <thead>
                        <tr>
                            <th class="compare-table__col-tool">
                                Tool
                            </th>
                            <th>AI approach</th>
                            <th>Provenance &amp; audit trail</th>
                            <th>Threat-intel investigation</th>
                            <th>Open source &amp; free</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr
                            v-for="row in comparison"
                            :key="row.tool"
                            :class="{ 'compare-table__row--us': row.isUs }"
                        >
                            <td class="compare-table__tool">
                                {{ row.tool }}
                            </td>
                            <td>{{ row.approach }}</td>
                            <td>{{ row.provenance }}</td>
                            <td>{{ row.threat }}</td>
                            <td>{{ row.oss }}</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <p class="mk-body compare__close">
                Autofix is table stakes, and Vulnesis does it too: <code>/vulnetix:fix</code> in the plugin,
                Safe Harbour in the platform. The difference is what happens around the fix: the evidence trail that
                survives an audit, and the line from a finding to the campaign behind it. Comparisons drawn from each
                vendor's published documentation as of July 2026.
            </p>
        </MkBand>

        <MkCta
            eyebrow="Meet Strix"
            :lede="PIX_ARTICLE_CTA.sub"
            location="article_pix_launch"
            secondary-text="Explore Software Factory"
            secondary-to="/features/software-factory"
        >
            <template #title>
                <template v-if="ctaHasEm">
                    {{ ctaParts[0] }}<em>{{ CTA_EM }}</em>{{ ctaParts[1] }}
                </template>
                <template v-else>
                    {{ PIX_ARTICLE_CTA.h2 }}
                </template>
            </template>
        </MkCta>
    </SeoPageLayout>
</template>

<style lang="scss" scoped>
@use "@styles/marketing" as mk;

@include mk.all;

.pix-mascot {
    display: block;
    width: 88px;
    height: 88px;
    margin-bottom: 18px;
}

// ── Retirement note (sand pull-out) ───────────────────
.retired__card { max-width: 720px; }

.retired__body {
    margin: 12px 0 0;
    font-size: 17px;
    line-height: 1.7;
    color: var(--vx-ink);
}

.retired__links {
    display: flex;
    flex-wrap: wrap;
    gap: 6px 22px;
    margin: 18px 0 0;
}

// ── Cards ─────────────────────────────────────────────
.card-icon {
    margin-bottom: 14px;
    color: var(--vx-mint-strong);

    &--dark { color: var(--vx-mint); }
}

.mk-card .mk-card__title { margin-top: 0; }

.mk-card__desc { font-size: 14px; line-height: 1.6; }

.inline-link,
.oss__foot a,
.grounded__intro em {
    color: mk.$mint-on-light;
    font-weight: 600;
}

.grounded__intro em {
    font-style: italic;
    color: var(--vx-mint);
}

// ── Modes ─────────────────────────────────────────────
.mode {
    display: flex;
    flex-direction: column;
    padding: 22px;
    border-radius: 14px;
    background: var(--vx-white);
    border: 1px solid mk.$hair-soft;
}

.mode__head {
    display: flex;
    align-items: center;
    gap: 14px;
    margin-bottom: 16px;
}

.mode__avatar {
    width: 72px;
    height: 72px;
    flex-shrink: 0;
}

.mode__name {
    margin: 0 0 2px;
    font-family: mk.$display;
    font-size: 30px;
    font-weight: 400;
    line-height: 1.1;
    color: var(--vx-ink);
}

.mode__tagline {
    margin: 0;
    font-size: 14px;
    line-height: 1.45;
    color: var(--vx-fg-muted);
}

.mode__best {
    margin: 0 0 20px;
    font-size: 15px;
    line-height: 1.6;
    font-weight: 500;
    color: var(--vx-ink);
}

.mode__scenario {
    flex: 1;
    margin-bottom: 18px;
    padding: 16px 18px;
    border-radius: 10px;
    background: var(--vx-ink-05);
}

.mode__scenario-title {
    margin: 8px 0;
    font-size: 16px;
    font-weight: 600;
    line-height: 1.35;
    color: var(--vx-ink);
}

.mode__scenario-body {
    margin: 0;
    font-size: 14px;
    line-height: 1.6;
    color: var(--vx-fg-muted);
}

.mode__lore {
    margin: 0;
    padding-top: 14px;
    border-top: 1px solid mk.$hair-soft;
    font-size: 13px;
    line-height: 1.55;
    font-style: italic;
    color: var(--vx-fg-muted);
}

// ── Free and open source ──────────────────────────────
.oss__card {
    display: flex;
    flex-direction: column;
}

.oss__card-body { flex: 1; margin-bottom: 18px; }

.oss__card-links {
    display: flex;
    flex-wrap: wrap;
    gap: 8px 18px;

    .mk-lk { font-size: 14px; }
}

.oss__foot {
    max-width: 720px;
    margin: 40px 0 0;
    font-size: 16px;
    line-height: 1.7;
    color: var(--vx-fg-muted);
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

.compare__close {
    max-width: 720px;
    margin-top: 26px;

    code {
        font-family: mk.$mono;
        font-size: 13px;
        padding: 2px 6px;
        border-radius: 6px;
        background: var(--vx-ink-05);
        color: var(--vx-ink);
    }
}
</style>
