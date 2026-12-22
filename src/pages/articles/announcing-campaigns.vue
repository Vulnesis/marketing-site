<script setup lang="ts">
const burndownScreenshot = 'https://vulnes.is/marketing/images/campaign-detail-spot-light.webp'
const scopeScreenshot = 'https://vulnes.is/marketing/images/campaigns-scope-screenshot.png'
const contextScreenshot = 'https://vulnes.is/marketing/images/campaign-context-light.webp'
import MkBand from '@/components/marketing/mk-band.vue'
import MkCta from '@/components/marketing/mk-cta.vue'
import MkHero from '@/components/marketing/mk-hero.vue'
import SeoPageLayout from '@/components/SeoPageLayout.vue'
import { articles } from '@shared/articles'
import { useGA4 } from '@shared/ga4-client'

const ga4 = useGA4()

const article = articles.find(a => a.slug === `announcing-campaigns`)

const trackCta = (target: string) => {
    ga4.trackInteraction('cross_link_click', 'navigation', target)
}

// The three ways a remediation push goes wrong when it lives in a spreadsheet.
const problems = [
    {
        icon: 'mdi-chart-line-variant',
        title: 'The denominator moved',
        body: 'You committed to 186 findings. Scanning carried on. By the time the team had closed forty, the total read 210, and the chart you showed your CTO in January no longer described anything. The work was going fine. The measurement was not.',
    },
    {
        icon: 'mdi-checkbox-marked-circle-outline',
        title: 'Done meant a ticket closed',
        body: 'Somebody moved a card to the right. Nothing checked whether the vulnerability was still there. Six weeks later an assessor asked for proof and the honest answer was that the ticket was closed, which is not the same claim.',
    },
    {
        icon: 'mdi-help-rhombus-outline',
        title: 'Nothing distinguished finished from empty',
        body: 'A repository name with a typo in it matches no findings. The burndown sits at zero from the first day and looks exactly like success. Nobody notices until the quarter ends.',
    },
]

// How a campaign is put together, in the order the creator asks for it.
const steps = [
    {
        n: '1',
        title: 'Pick what you are driving to done',
        body: 'Vulnerabilities, dependencies, or whole repositories. The choice decides which finish criteria and which filters are meaningful, so nothing later offers you an option that cannot apply.',
    },
    {
        n: '2',
        title: 'Say what finished means',
        body: 'Gone from a later scan. Moved past the fix version. Package removed. On a supported release. On the latest version. No fixable advisory left. Combine them with all or any.',
    },
    {
        n: '3',
        title: 'Choose the set, with the count in front of you',
        body: 'Filter by repository, weakness class, impact threshold, exploitation signal, reachability verdict, internet exposure, supply chain flag, lifecycle or licence. The count updates as you go, so you commit to a number you have seen rather than one you find out later.',
    },
    {
        n: '4',
        title: 'Freeze it, or let it grow',
        body: 'A frozen campaign fixes its cohort at creation and nothing joins afterwards. One that allows scope creep admits newly matching items on every evaluation. The first gives you a burndown that can land. The second is honest about a problem still getting worse.',
    },
]

// The eleven names the same work goes by.
const aliases = [
    { name: 'AppSec remediation campaign', body: 'The general case: a named push across several services at once.' },
    { name: 'Vulnerability remediation campaign', body: 'The older name, usually tied to a quarterly commitment or a customer requirement.' },
    { name: 'Risk reduction sprint', body: 'Short and bounded, aimed at whatever carries the most risk right now.' },
    { name: 'AppSec debt liquidation', body: 'The pile that accumulated faster than anyone cleared it.' },
    { name: 'Flaw eradication campaign', body: 'One weakness class, everywhere it appears, driven to zero.' },
    { name: 'Exploitation surface reduction', body: 'What an attacker could reach and could use, ahead of what merely scores highly.' },
    { name: 'Security hygiene sprint', body: 'Bringing a set of repositories up to a baseline.' },
    { name: 'Dependency upgrade wave', body: 'Moving packages off versions that are unsupported or carry known fixes.' },
    { name: 'SLA breach remediation', body: 'What is already past the window your own policy set.' },
    { name: 'Audit readiness sprint', body: 'Clearing what an assessor will ask about, with the evidence attached.' },
    { name: 'Policy enforcement wave', body: 'Clearing the backlog that would fail a build gate, so the gate can be switched on.' },
]

// What the estate already knows, surfaced before the work is scheduled.
const context = [
    { icon: 'mdi-account-hard-hat-outline', label: 'Single-maintainer files', body: 'One author holding four fifths of a file is a review pool of one person.' },
    { icon: 'mdi-bandage', label: 'Whether a patch exists', body: 'How much of the backlog has somewhere to go, and how much is stuck behind a transitive dependency.' },
    { icon: 'mdi-arrow-expand-horizontal', label: 'How far the version moves', body: 'The distance to the fix, checked against your own autofix ceiling.' },
    { icon: 'mdi-source-merge', label: 'Who can merge', body: 'Repository access for everything in scope, before work is assigned.' },
    { icon: 'mdi-account-clock-outline', label: 'Who is still here', body: 'Contributor status, so a campaign is not routed to somebody who left in March.' },
    { icon: 'mdi-calendar-alert', label: 'Exceptions that expire', body: 'Suppressions covering the cohort, and the dates they stop.' },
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
            meta="29 July 2026"
            lede="Every security team runs these. A push at a backlog, a sprint at whatever is worst, a wave of dependency upgrades before an audit. Almost nobody can show afterwards that the work happened, because the set kept moving and finished meant somebody closed a ticket. Campaigns fixes the set when you commit to it and closes each item only when a later scan says it is gone."
        >
            <template #title>
                Campaigns are live.<br>
                <em>Your burndown finally lands on zero.</em>
            </template>
            <template #actions>
                <RouterLink
                    to="/features/campaigns"
                    class="mk-hero-btn mk-hero-btn--mint"
                    @click="trackCta('/features/campaigns')"
                >
                    Read the feature page
                </RouterLink>
                <RouterLink
                    to="/request-a-demo"
                    class="mk-hero-btn mk-hero-btn--sand"
                    @click="trackCta('/request-a-demo')"
                >
                    Request a demo
                </RouterLink>
            </template>
        </MkHero>

        <!-- ─── Product showcase ──────────────────────────────────────────── -->
        <MkBand
            class="showcase"
            aria-labelledby="showcase-caption"
        >
            <div class="stats">
                <div class="stats__item">
                    <span class="mk-stat">3</span>
                    <span class="stats__label">Targets: vulnerabilities, dependencies, repositories</span>
                </div>
                <div class="stats__item">
                    <span class="mk-stat">7</span>
                    <span class="stats__label">Ways an item can be judged finished</span>
                </div>
                <div class="stats__item">
                    <span class="mk-stat">13</span>
                    <span class="stats__label">Context reports before you schedule the work</span>
                </div>
            </div>
            <figure class="fig">
                <div class="mk-frame fig__frame">
                    <img
                        v-zoom-image
                        :src="burndownScreenshot"
                        alt="A campaign detail page titled Blitz with a frozen scope, showing 365 of 1,409 items closed, tiles reading 0 of 365 verified closures, 21.5 days mean time to remediate, 1044 still open and a remediation policy of Essential 8 adjusted, with an amber notice that no later scan has confirmed any closure"
                        class="fig__img"
                        width="2400"
                        height="1688"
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
                    A live campaign. 365 of 1,409 items have closed and the verified-closures tile reads 0 of
                    365, in red, because no repository in scope has been re-scanned since those items moved.
                    The campaign says so on its own front page rather than counting them as proven.
                </figcaption>
            </figure>
        </MkBand>

        <!-- ─── Why ───────────────────────────────────────────────────────── -->
        <MkBand>
            <div class="mk-head">
                <p class="mk-ey">
                    Why we built it
                </p>
                <h2 class="mk-h2 mk-h2--narrow">
                    Three things that go wrong in a spreadsheet.
                </h2>
            </div>
            <div class="mk-g3">
                <article
                    v-for="p in problems"
                    :key="p.title"
                    class="mk-card"
                >
                    <VIcon
                        :icon="p.icon"
                        size="24"
                        class="card-icon"
                    />
                    <h3 class="mk-card__title">
                        {{ p.title }}
                    </h3>
                    <p class="mk-card__desc">
                        {{ p.body }}
                    </p>
                </article>
            </div>
        </MkBand>

        <!-- ─── How ───────────────────────────────────────────────────────── -->
        <MkBand tone="ink">
            <div class="mk-head">
                <p class="mk-ey mk-ey--mint">
                    How it works
                </p>
                <h2 class="mk-h2 mk-h2--on-dark mk-h2--narrow">
                    Four decisions, then it runs itself.
                </h2>
            </div>
            <div class="mk-g4">
                <div
                    v-for="s in steps"
                    :key="s.n"
                    class="mk-card mk-card--dark"
                >
                    <div class="step-num">
                        {{ s.n }}
                    </div>
                    <h3 class="mk-card__title">
                        {{ s.title }}
                    </h3>
                    <p class="mk-card__desc">
                        {{ s.body }}
                    </p>
                </div>
            </div>

            <figure class="fig fig--spaced">
                <div class="mk-frame mk-frame--dark fig__frame">
                    <img
                        v-zoom-image
                        :src="scopeScreenshot"
                        alt="Step three of the new-campaign wizard, Scope, with filter groups for where to look, finding identity and weakness class beside a live panel reading 186 findings broken down as 12 critical, 61 high, 84 medium and 29 low, listing the first CVEs it selects"
                        class="fig__img"
                        width="3200"
                        height="1480"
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
                <figcaption class="fig__caption fig__caption--dark">
                    Step three. The count on the right moves as you filter, so the number you commit to is
                    one you have already seen. An empty filter set selects the whole estate, which the
                    wizard says out loud rather than leaving you to infer.
                </figcaption>
            </figure>
        </MkBand>

        <!-- ─── Evidence (sand pull-out) ──────────────────────────────────── -->
        <MkBand tone="sand">
            <div class="mk-head">
                <p class="mk-ey">
                    The part that matters
                </p>
                <h2 class="mk-h2 mk-h2--narrow">
                    Closed, and closed with proof, are different numbers.
                </h2>
                <p class="mk-lede">
                    When a later scan of the same repository no longer reports a finding, Campaigns closes
                    the item and records which scan run proved it. When something else closes it, the item
                    is still closed, but the run is missing and the campaign says so. Those two counts are
                    never added together.
                </p>
            </div>

            <div class="evidence__panel">
                <div class="evidence__head">
                    <span class="evidence__name">Log4Shell eradication</span>
                    <span class="mk-pill">Frozen scope</span>
                    <span class="mk-pill">Vulnerabilities</span>
                    <span class="mk-pill mk-pill--ink">9d left</span>
                </div>
                <p class="evidence__done">
                    Done when all of: gone from later scans, moved to a safe version.
                </p>
                <div class="evidence__bar">
                    <span
                        class="evidence__fill"
                        style="width:94%"
                    />
                </div>
                <div class="evidence__figures">
                    <span><strong>174 / 186</strong> closed</span>
                    <span><strong>151</strong> verified by a later scan</span>
                    <span><strong>23</strong> closed without one</span>
                </div>
            </div>

            <p class="mk-body mk-body--lead note">
                A campaign where every closure rests on a claim gets told plainly, on its own page,
                before an assessor is the one who points it out. The fix is not a policy change. It is
                re-scanning the repositories in scope.
            </p>
        </MkBand>

        <!-- ─── Names ─────────────────────────────────────────────────────── -->
        <MkBand>
            <div class="mk-head">
                <p class="mk-ey">
                    You may call it something else
                </p>
                <h2 class="mk-h2 mk-h2--narrow">
                    Eleven names, one feature.
                </h2>
                <p class="mk-lede">
                    Nobody agrees what to call this. The term changes between industries, between auditors,
                    and between one security leader and the next. Every one of these is the same machinery
                    with a different scope and a different definition of finished.
                </p>
            </div>
            <div class="names__grid">
                <div
                    v-for="a in aliases"
                    :key="a.name"
                    class="names__row"
                >
                    <span class="names__name">{{ a.name }}</span>
                    <p class="names__body">
                        {{ a.body }}
                    </p>
                </div>
            </div>
        </MkBand>

        <!-- ─── Context ───────────────────────────────────────────────────── -->
        <MkBand>
            <div class="mk-head">
                <p class="mk-ey">
                    Before the first standup
                </p>
                <h2 class="mk-h2 mk-h2--narrow">
                    A backlog of 186 is not 186 equal jobs.
                </h2>
                <p class="mk-lede">
                    Vulnesis already holds the things that decide how hard each item will be. A campaign
                    puts them on the same page as the burndown rather than leaving them to be discovered
                    in the second week.
                </p>
            </div>
            <div class="mk-g3">
                <div
                    v-for="c in context"
                    :key="c.label"
                    class="mk-card"
                >
                    <VIcon
                        :icon="c.icon"
                        size="21"
                        class="card-icon"
                    />
                    <h3 class="mk-card__title">
                        {{ c.label }}
                    </h3>
                    <p class="mk-card__desc">
                        {{ c.body }}
                    </p>
                </div>
            </div>

            <figure class="fig fig--spaced">
                <div class="mk-frame fig__frame">
                    <img
                        v-zoom-image
                        :src="contextScreenshot"
                        alt="The Context tab of the Blitz campaign, with 367 of 1,409 items closed and a grid of collapsible question cards: is a patch even possible, how far the version has to move, will a bump break a peer, deadlines, acting without a patch, and more. The first card is open and shows 629 findings with no fix published against 415 with a patch available."
                        class="fig__img"
                        width="2880"
                        height="2000"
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
                    Each card is a question you would otherwise answer in the second week. They load on
                    request, from data Vulnesis already holds, so opening one costs nothing until you
                    want the answer.
                </figcaption>
            </figure>

            <p class="mk-body mk-body--lead note">
                For the part of the backlog with no patch at all, the campaign lists what can be done
                instead: detection rules matched to the CVEs involved, ATT&amp;CK mitigations and D3FEND
                counter-techniques, package firewall entries already blocking the packages, and the
                quality gate conditions ready to switch on once the backlog is clear.
            </p>
        </MkBand>

        <MkCta
            eyebrow="Get started"
            lede="Pick a target, say what finished means, and watch the count while you narrow the scope. The campaign freezes when you create it, and the first evaluation runs on its own."
            location="article_campaigns_launch"
            secondary-text="Read the feature page"
            secondary-to="/features/campaigns"
        >
            <template #title>
                Commit to the work, then <em>show it landed</em>.
            </template>
        </MkCta>
    </SeoPageLayout>
</template>

<style lang="scss" scoped>
@use "@styles/marketing" as mk;

@include mk.all;

// ── Stats (moved out of the hero) ─────────────────────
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
.fig {
    margin: 0;

    &--spaced { margin-top: 56px; }
}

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
    max-width: 720px;
    margin: 16px 0 0;
    font-size: 14px;
    line-height: 1.6;
    color: var(--vx-fg-muted);

    &--dark { color: mk.$on-dark-faint; }
}

// ── Cards ─────────────────────────────────────────────
.card-icon {
    margin-bottom: 12px;
    color: var(--vx-mint-strong);
}

.mk-card .mk-card__title { margin-top: 0; }

.mk-card__desc {
    font-size: 14px;
    line-height: 1.6;
}

.step-num {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 40px;
    height: 40px;
    margin-bottom: 14px;
    border-radius: 999px;
    font-family: mk.$display;
    font-size: 22px;
    color: var(--vx-ink);
    background: var(--vx-mint);
}

// ── Evidence ──────────────────────────────────────────
.evidence__panel {
    max-width: 720px;
    padding: 22px;
    border-radius: 14px;
    background: var(--vx-white);
    border: 1px solid mk.$hair-soft;
}

.evidence__head {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 8px;
    margin-bottom: 10px;
}

.evidence__name {
    margin-right: 6px;
    font-size: 17px;
    font-weight: 600;
    color: var(--vx-ink);
}

.evidence__done {
    margin: 0 0 14px;
    font-size: 14px;
    color: var(--vx-fg-muted);
}

.evidence__bar {
    height: 8px;
    overflow: hidden;
    border-radius: 999px;
    background: mk.ink(10%);
}

.evidence__fill {
    display: block;
    height: 100%;
    background: var(--vx-mint-strong);
}

.evidence__figures {
    display: flex;
    flex-wrap: wrap;
    gap: 8px 22px;
    margin-top: 12px;
    font-family: mk.$mono;
    font-size: 13px;
    color: var(--vx-fg-muted);

    strong { font-weight: 500; color: var(--vx-ink); }
}

.note {
    max-width: 720px;
    margin-top: 32px;
}

// ── Names ─────────────────────────────────────────────
.names__grid {
    display: flex;
    flex-direction: column;
    max-width: 1040px;
    border-top: 1px solid mk.$hair-soft;
}

.names__row {
    display: grid;
    grid-template-columns: 20rem 1fr;
    gap: 20px;
    padding: 14px 0;
    border-bottom: 1px solid mk.$hair-soft;

    @media (max-width: mk.$bp-sm) {
        grid-template-columns: minmax(0, 1fr);
        gap: 4px;
    }
}

.names__name {
    padding-top: 2px;
    font-family: mk.$mono;
    font-size: 13px;
    line-height: 1.5;
    word-break: break-word;
    color: mk.$mint-on-light;
}

.names__body {
    margin: 0;
    font-size: 15px;
    line-height: 1.6;
    color: var(--vx-fg-muted);
}
</style>
