<script setup lang="ts">
const scopeScreenshot = 'https://vulnes.is/marketing/images/campaigns-scope-screenshot.png'
const burndownScreenshot = 'https://vulnes.is/marketing/images/campaigns-burndown-screenshot.png'
const contextScreenshot = 'https://vulnes.is/marketing/images/campaign-context-spot-light.webp'
import MarketingShowcase, { type ShowcaseShot } from '@/components/marketing/marketing-showcase.vue'
import GetDemoButton from '@/components/marketing/GetDemoButton.vue'
import MkBand from '@/components/marketing/mk-band.vue'
import MkCta from '@/components/marketing/mk-cta.vue'
import MkFaq from '@/components/marketing/mk-faq.vue'
import MkHero from '@/components/marketing/mk-hero.vue'
import SeoPageLayout from '@/components/SeoPageLayout.vue'
import { useGA4 } from '@shared/ga4-client'
import { nextTick, onMounted, onUnmounted } from 'vue'
import { DOCS } from '@/shared/docs-links'

const campaignShots: ShowcaseShot[] = [
    { name: 'campaigns-lens-spot-v2', width: 2400, height: 1688, alt: 'The Campaigns page in the Resolve Platform. A progress bar shows 26% of items closed across active campaigns, with 367 of 1,409 closed and none past deadline. Below, a campaign named Blitz is open beside the list with its progress and a vulnerabilities target.' },
    { name: 'campaign-detail-spot', width: 2400, height: 1688, alt: 'A campaign detail page titled Blitz with a frozen scope, showing 365 of 1,409 items closed, tiles reading 0 of 365 verified closures, 21.5 days mean time to remediate, 1044 still open and a remediation policy of Essential 8 adjusted, with an amber notice that no later scan has confirmed any closure.' },
]
const ga4 = useGA4()

const observeReveal = (): void => {
    const observer = new IntersectionObserver(entries => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.classList.add('revealed')
                observer.unobserve(entry.target)
            }
        })
    }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' })

    document.querySelectorAll('.reveal-on-scroll').forEach(el => observer.observe(el))
}

onMounted(() => {
    ga4.trackPageView('/features/campaigns')
    nextTick(() => observeReveal())

    const script = document.createElement('script')

    script.type = 'application/ld+json'
    script.textContent = JSON.stringify({
        '@context': 'https://schema.org',
        '@type': 'WebPage',
        '@id': 'https://www.vulnes.is/features/campaigns#webpage',
        name: 'Campaigns: run a remediation push and prove it landed',
        description:
            'One way to run every named remediation push: AppSec remediation campaigns, risk reduction sprints, flaw eradication, dependency upgrade waves, SLA breach remediation and audit readiness sprints. Freeze the set, define what done means, and close on evidence a later scan confirms.',
        url: 'https://www.vulnes.is/features/campaigns',
        isPartOf: { '@id': 'https://www.vulnes.is/#website' },
        about: [
            'AppSec remediation campaign',
            'Vulnerability remediation campaign',
            'Risk reduction sprint',
            'AppSec debt liquidation',
            'Flaw eradication campaign',
            'Exploitation surface reduction',
            'Security hygiene sprint',
            'Dependency upgrade wave',
            'SLA breach remediation',
            'Audit readiness sprint',
            'Policy enforcement wave',
        ],
    })
    document.head.appendChild(script)
})

onUnmounted(() => {
    const script = document.head.querySelector('script[type="application/ld+json"]')

    if (script) script.remove()
})

const trackCta = (action: string): void => {
    ga4.trackEvent('cta_click', { button_location: 'campaigns', action })
}

const trackCrossLink = (target: string): void => {
    ga4.trackInteraction('cross_link_click', 'navigation', target)
}

// The names this work goes by, each with the shape it takes in Vulnesis. The
// list is the point of the page: teams arrive searching for the term their own
// organisation uses, and every one of these is the same machinery underneath.
const useCases = [
    {
        name: 'AppSec remediation campaign',
        target: 'Vulnerabilities',
        icon: 'mdi-bullseye-arrow',
        problem: 'A named push against a backlog somebody has committed to clearing, usually across several services at once.',
        setup: 'Scope by repository and scanner category. Done when the finding is gone from a later scan of the same repository.',
    },
    {
        name: 'Vulnerability remediation campaign',
        target: 'Vulnerabilities',
        icon: 'mdi-bug-check-outline',
        problem: 'The same work under the older name, often driven by a quarterly commitment or a customer requirement.',
        setup: 'Freeze the cohort so the number you reported at the start is the number you burn down against.',
    },
    {
        name: 'Risk reduction sprint',
        target: 'Vulnerabilities',
        icon: 'mdi-trending-down',
        problem: 'A short, bounded push at whatever carries the most risk right now rather than at everything.',
        setup: 'Scope by impact threshold and exploitation signal, then take the deadline from your remediation policy.',
    },
    {
        name: 'AppSec debt liquidation',
        target: 'Vulnerabilities',
        icon: 'mdi-archive-clock-outline',
        problem: 'Old findings nobody has looked at in months, accumulated faster than they were cleared.',
        setup: 'Scope by age and confidence, exclude test code and suppressed findings, and leave the scope frozen so the pile cannot grow while you work it.',
    },
    {
        name: 'Flaw eradication campaign',
        target: 'Vulnerabilities',
        icon: 'mdi-shield-bug-outline',
        problem: 'One weakness class, everywhere it appears, driven to zero. Cross-site scripting, path traversal, hardcoded credentials.',
        setup: 'Scope by CWE. Matching is exact, so a campaign against CWE-79 never quietly picks up CWE-790.',
    },
    {
        name: 'Exploitation surface reduction',
        target: 'Vulnerabilities',
        icon: 'mdi-target-account',
        problem: 'The findings an attacker could actually reach and actually use, ahead of the ones that only look severe.',
        setup: 'Scope by KEV listing, observed exploitation, reachability verdict and internet exposure, in any combination.',
    },
    {
        name: 'Security hygiene sprint',
        target: 'Repositories',
        icon: 'mdi-broom',
        problem: 'Bringing a set of repositories up to a baseline rather than chasing individual findings.',
        setup: 'Target repositories, which covers both the vulnerabilities in them and the dependencies they ship.',
    },
    {
        name: 'Dependency upgrade wave',
        target: 'Dependencies',
        icon: 'mdi-package-up',
        problem: 'Moving a package, or a whole class of packages, off versions that are unsupported or carry known fixes.',
        setup: 'Done when the package is removed, when it reaches the latest published version, or when it sits on a version with no remaining fixable advisory.',
    },
    {
        name: 'SLA breach remediation',
        target: 'Vulnerabilities',
        icon: 'mdi-clock-alert-outline',
        problem: 'Findings already past the window your own policy set, where the question is how far past and who owns them.',
        setup: 'Every closure is timed against your remediation policy windows and their grace allowances, per severity band.',
    },
    {
        name: 'Audit readiness sprint',
        target: 'Vulnerabilities',
        icon: 'mdi-gavel',
        problem: 'Clearing what an assessor will ask about, and being able to show the work rather than assert it.',
        setup: 'Closures record the scan run that observed them, and the campaign reports verified closures separately from claimed ones.',
    },
    {
        name: 'Policy enforcement wave',
        target: 'Dependencies',
        icon: 'mdi-traffic-light-outline',
        problem: 'Clearing the backlog that would fail a build gate, so the gate can be switched to blocking without stopping every pipeline on day one.',
        setup: 'Scope by the same conditions the quality gate tests, then turn the gate on once the campaign lands.',
    },
]

// The three ways a remediation push goes wrong when it is tracked in a
// spreadsheet or a ticket epic.
const failures = [
    {
        n: '01',
        title: 'The denominator moves',
        body: 'You scope a push at 186 findings, scanning continues, and by the time the team has closed 40 the total reads 210. The burndown never reaches zero and nobody can say whether the work is going well. A frozen campaign fixes its cohort at the moment you commit to it, so newly discovered findings are counted somewhere else.',
    },
    {
        n: '02',
        title: 'Done is claimed, not observed',
        body: 'A ticket closes, a row turns green, and nothing checked. Vulnesis closes an item when a later scan of the same repository no longer reports it, and records which scan run proved it. Closures without that evidence are counted, and reported, separately.',
    },
    {
        n: '03',
        title: 'A finished campaign looks like a broken one',
        body: 'A scope with a typo in a repository name matches nothing, and an empty burndown is indistinguishable from a completed one. Repository names are resolved against real repositories when you save, and a name that resolves to nothing is refused rather than stored.',
    },
]

// Everything a campaign is made of, in the order the creator asks for it.
const anatomy = [
    {
        label: 'Target',
        icon: 'mdi-crosshairs',
        body: 'Vulnerabilities, dependencies, or whole repositories. The target decides which done criteria and which filters mean anything, so it is chosen first.',
    },
    {
        label: 'Done criteria',
        icon: 'mdi-check-decagram-outline',
        body: 'What has to be true for one item to be finished. Several can apply at once, joined with all or any.',
    },
    {
        label: 'Scope',
        icon: 'mdi-filter-variant',
        body: 'The filters that pick the cohort, with a live count beside them. An empty filter set covers the whole estate, and the count says so before you commit.',
    },
    {
        label: 'Timing',
        icon: 'mdi-snowflake',
        body: 'Frozen, where the cohort is fixed at creation, or scope creep, where newly matching items join on each evaluation. Frozen keeps the denominator still; creep is honest about a problem that is still growing.',
    },
    {
        label: 'Deadline',
        icon: 'mdi-calendar-check-outline',
        body: 'A date you pick, a date derived from your remediation policy, or the earliest CISA KEV due date in the cohort. The source is recorded, so a policy change re-derives only the deadlines that came from the policy.',
    },
    {
        label: 'Assignment',
        icon: 'mdi-account-group-outline',
        body: 'Owners, contributors and contacts, drawn from the people who actually commit to the repositories in scope.',
    },
]

// The six ways an item can close, plus the one that is always applied.
const criteria = [
    {
        label: 'Gone from later scans',
        target: 'Vulnerabilities',
        body: 'The most recent scan of the repository no longer reports that finding. The scan has to be newer than the moment the item joined, so a repository nobody has re-scanned closes nothing.',
    },
    {
        label: 'Moved to a safe version',
        target: 'Vulnerabilities',
        body: 'Gone from a later scan, and the package has moved at or past the fix version recorded when the item was admitted.',
    },
    {
        label: 'On a supported release',
        target: 'Vulnerabilities',
        body: 'The installed version sits on a release the upstream still supports, or on the latest one published, depending on which you pick.',
    },
    {
        label: 'Package removed',
        target: 'Dependencies',
        body: 'The dependency is no longer present in the newest scan of its repository.',
    },
    {
        label: 'On the latest version',
        target: 'Dependencies',
        body: 'The installed version matches the newest the lifecycle catalogue knows about. Packages with no upstream authority stay open rather than being assumed current.',
    },
    {
        label: 'No fixable advisory left',
        target: 'Dependencies',
        body: 'The installed version carries no remaining vulnerability that has a fix available. A package with only unfixable advisories against it is not something the team can act on.',
    },
    {
        label: 'Fix confirmed by a scan',
        target: 'Always applied',
        body: 'The scanner itself reported the finding as fixed and named the run that verified it. This is the strongest evidence available, so it closes an item whatever else you configured.',
    },
]

// What the campaign reports once it is running.
const metrics = [
    {
        label: 'Burndown',
        icon: 'mdi-chart-timeline-variant-shimmer',
        body: 'Items still open on each day, split by the severity they carried when they joined. Computed from the cohort rather than from a snapshot, so the past does not move when you look at it again.',
    },
    {
        label: 'Verified against claimed',
        icon: 'mdi-clipboard-check-outline',
        body: 'How many closures a later scan actually observed, against how many were inferred another way. A campaign where every closure rests on a claim says so plainly.',
    },
    {
        label: 'Mean time to remediate',
        icon: 'mdi-timer-outline',
        body: 'From the finding first being seen to the campaign closing it, with the median beside the mean and a weekly series so you can see whether the team is getting faster.',
    },
    {
        label: 'SLA posture',
        icon: 'mdi-scale-balance',
        body: 'Each closure timed against your remediation policy window for its severity, including the grace allowance. With no policy set, nothing is graded, because a deadline nobody agreed to is not a standard.',
    },
    {
        label: 'Net flow',
        icon: 'mdi-swap-vertical',
        body: 'Items joining against items closing, per week. For a frozen campaign the joining line is flat by design, which is the point of freezing it.',
    },
    {
        label: 'Disposition and decision posture',
        icon: 'mdi-file-tree-outline',
        body: 'The full outcome vocabulary from the ingestion snapshots covering the campaign period, alongside the SSVC act, attend and track counts.',
    },
    {
        label: 'Delivery throughput',
        icon: 'mdi-source-pull',
        body: 'Issues and pull requests linked to the cohort: how many are open, how many merged, how many files they changed.',
    },
]

// Context the page surfaces before somebody schedules the work.
const context = [
    { label: 'How risky is the code being touched', body: 'File complexity and authorship concentration. A single-maintainer high-complexity file is a different bet from a well-trafficked one, and the review pool for the first is one person.' },
    { label: 'Is a patch even possible', body: 'How much of the backlog has a patch available, how much is planned inside tolerance, and how much has no path because the vulnerability is transitive.' },
    { label: 'How far the version has to move', body: 'The distance from installed to fixed, checked against your own autofix ceiling. A bump the quality gate would refuse is not a remediation the team can ship.' },
    { label: 'Will a bump break a peer', body: 'The declared dependency ranges an upgrade has to satisfy, read in both directions.' },
    { label: 'Who can actually merge', body: 'Repository access for the repositories in scope, so work is not assigned to somebody without write access.' },
    { label: 'Who is still here', body: 'Contributor status: active, aging, stale, dormant, departed. Routing a campaign to somebody who left six months ago is preventable.' },
    { label: 'Which exceptions expire mid-campaign', body: 'Active suppressions covering the cohort and the dates they stop covering it. Work arriving on a date somebody already chose.' },
    { label: 'What you have already published', body: 'The VEX statements covering these findings, so what you tell consumers stays consistent with what you are doing.' },
    { label: 'How much noise is in the count', body: 'Deduplication by identifier, asset, category and component, plus test-code attribution and version or distribution false positives.' },
    { label: 'What the analyser estimated', body: 'Effort and technical debt for the static-analysis half, and how much of it has a one-click fix.' },
]

// Acting when there is no patch to apply.
const noPatch = [
    { label: 'Detect it instead', icon: 'mdi-radar', body: 'Snort and YARA rules matched to the CVEs in the cohort, and whether they are already published in one of your detection rule feeds.' },
    { label: 'Defender guidance', icon: 'mdi-shield-sword-outline', body: 'ATT&CK mitigations, detections and D3FEND counter-techniques mapped to the same CVEs, plus the required action where CISA has set one.' },
    { label: 'Stop the next one at the door', icon: 'mdi-firewall', body: 'Package firewall entries already blocking any of the packages the campaign covers.' },
    { label: 'Make it non-recurring', icon: 'mdi-gate-and', body: 'The quality gate conditions that would have caught this, ready to switch to blocking once the campaign has cleared the backlog that would fail them.' },
]

const faqs = [
    {
        q: 'What is a remediation campaign?',
        a: 'A named, time-boxed push to drive a chosen set of security work to a defined finish, with the set fixed at the start so progress can be measured against it. Different organisations call it a remediation campaign, a risk reduction sprint, a debt liquidation exercise or an eradication programme. The mechanics are the same.',
    },
    {
        q: 'How is this different from a saved filter or a dashboard view?',
        a: 'A saved filter re-answers the question "what matches today". A campaign records which items were admitted, when, on whose authority, and what later observation closed each one. That is what lets you show the work afterwards rather than only look at the present state.',
    },
    {
        q: 'What happens when a finding is re-scanned and gets a new identifier?',
        a: 'Cohort membership is keyed on the identity that survives a re-scan, being the repository, package and advisory identifier together, rather than on a database row that is re-minted on every scan and eventually purged by retention.',
    },
    {
        q: 'Can a campaign cover a repository Vulnesis has never scanned?',
        a: 'Yes. Type the name and it is resolved when you save: first against repositories already stored, then against the public forge, then a generic git probe for other hosts. A repository that exists is ingested so the campaign can bind to it. One that exists nowhere is refused, with the reason shown against the field.',
    },
    {
        q: 'Does freezing the scope mean new findings are ignored?',
        a: 'They are not part of that campaign. They still appear everywhere else in Vulnesis, and a campaign set to allow scope creep will admit them on its next evaluation. Freezing is a choice about what the burndown measures, not about what gets scanned.',
    },
    {
        q: 'What if a scan never runs again on a repository in scope?',
        a: 'Nothing closes. Criteria that work by absence require a scan newer than the moment the item joined, because a repository nobody has re-scanned proves nothing. Reading silence as success is the failure mode this guards against.',
    },
]
</script>

<template>
    <SeoPageLayout
        title="Campaigns: remediation pushes you can prove landed"
        description="Run AppSec remediation campaigns, vulnerability remediation campaigns, risk reduction sprints, AppSec debt liquidation, flaw eradication campaigns, exploitation surface reduction, security hygiene sprints, dependency upgrade waves, SLA breach remediation, audit readiness sprints and policy enforcement waves in one place. Freeze the cohort, define what done means, and close on evidence a later scan confirms."
        keywords="remediation campaign, AppSec remediation campaign, vulnerability remediation campaign, risk reduction sprint, AppSec debt liquidation, flaw eradication campaign, exploitation surface reduction, security hygiene sprint, dependency upgrade wave, SLA breach remediation, audit readiness sprint, policy enforcement wave, vulnerability burndown, mean time to remediate, MTTR, SLA compliance, remediation SLA, security debt, CTEM, Vulnesis"
    >
        <div class="cmp">
            <MkHero
                eyebrow="Campaigns"
                :docs-href="DOCS.campaigns"
                docs-label="Campaigns docs"
                docs-track="docs_campaigns"
            >
                <template #title>
                    Every remediation push,
                    <em>run the same way.</em>
                </template>
                <template #lede>
                    <p class="mk-hero__lede cmp-hero__subtitle">
                        Your organisation has a name for it. A remediation campaign, a risk reduction
                        sprint, a debt liquidation exercise, an eradication programme. Underneath, all of
                        them are the same three decisions: which work, what finished means, and how you
                        know it happened.
                    </p>
                    <p class="mk-hero__lede cmp-hero__subtitle">
                        Campaigns fixes the set at the moment you commit to it, then closes each item only
                        when a later scan says so. What you get at the end is a burndown that reached zero
                        and the scan runs that proved it, rather than a spreadsheet of tickets somebody
                        marked green.
                    </p>
                </template>
                <template #actions>
                    <GetDemoButton location="campaigns_hero" />
                    <RouterLink
                        to="/pricing"
                        class="mk-hero-btn mk-hero-btn--sand"
                        @click="trackCta('pricing_hero'); trackCrossLink('/pricing')"
                    >
                        See pricing
                    </RouterLink>
                </template>
                <template #visual>
                    <!-- Scope builder capture -->
                    <figure class="cmp-showcase__figure">
                        <div class="cmp-shot mk-frame mk-frame--dark">
                            <div class="mk-frame__bar">
                                <i />
                                <i />
                                <i />
                            </div>
                            <img
                                :src="scopeScreenshot"
                                alt="The campaign scope builder, showing filter groups for repositories, finding identity, weakness class, impact thresholds, exploitation and reachability, with a live count of 186 findings broken down as 12 critical, 61 high, 84 medium and 29 low"
                                class="cmp-shot__img"
                                width="3200"
                                height="1480"
                                loading="eager"
                            >
                        </div>
                        <figcaption class="cmp-showcase__caption">
                            The scope builder counts as you type. You see the size of the commitment before you make it.
                        </figcaption>
                    </figure>
                </template>
            </MkHero>

            <MarketingShowcase
                id="in-the-console"
                :shots="campaignShots"
                tone="sand"
            />

            <!-- The dozen names -->
            <MkBand class="cmp-section">
                <div class="mk-head">
                    <span class="mk-ey">The work has a dozen names</span>
                    <h2 class="mk-h2">
                        Whatever you call it, this is how it gets run.
                    </h2>
                    <p class="mk-lede">
                        The vocabulary changes between industries, between auditors, and between one
                        security leader and the next. The list below is the same feature described eleven
                        ways, with the setup each one implies. If your team uses a term that is not here,
                        one of these is it.
                    </p>
                </div>

                <div class="mk-g3 cmp-cards">
                    <article
                        v-for="u in useCases"
                        :key="u.name"
                        class="cmp-card mk-card reveal-on-scroll"
                    >
                        <div class="cmp-card__head">
                            <VIcon
                                :icon="u.icon"
                                size="22"
                                class="cmp-card__icon"
                            />
                            <span class="cmp-kind mk-pill">{{ u.target }}</span>
                        </div>
                        <h3 class="cmp-card__title">
                            {{ u.name }}
                        </h3>
                        <p class="cmp-card__body">
                            {{ u.problem }}
                        </p>
                        <p class="cmp-card__setup">
                            <VIcon
                                size="15"
                                class="cmp-card__setup-icon"
                                icon="mdi-cog-outline"
                            />
                            <span>{{ u.setup }}</span>
                        </p>
                    </article>
                </div>
            </MkBand>

            <!-- Three failures, on ink -->
            <MkBand
                tone="ink"
                class="cmp-section cmp-section--dark"
            >
                <div class="mk-head">
                    <span class="mk-ey mk-ey--mint">Why it needs a feature</span>
                    <h2 class="mk-h2 mk-h2--on-dark">
                        Three ways a remediation push goes wrong.
                    </h2>
                </div>

                <div class="mk-g3 cmp-cards">
                    <article
                        v-for="f in failures"
                        :key="f.title"
                        class="cmp-dark-card mk-card mk-card--dark reveal-on-scroll"
                    >
                        <span class="cmp-dark-card__n mk-stat mk-stat--mint">{{ f.n }}</span>
                        <h3 class="cmp-dark-card__title">
                            {{ f.title }}
                        </h3>
                        <p class="cmp-dark-card__body">
                            {{ f.body }}
                        </p>
                    </article>
                </div>
            </MkBand>

            <!-- Anatomy + burndown shot -->
            <MkBand class="cmp-section">
                <div class="mk-head">
                    <span class="mk-ey">Anatomy</span>
                    <h2 class="mk-h2">
                        What a campaign is made of.
                    </h2>
                </div>

                <div class="mk-g3 cmp-cards">
                    <div
                        v-for="a in anatomy"
                        :key="a.label"
                        class="cmp-mech mk-card reveal-on-scroll"
                    >
                        <VIcon
                            :icon="a.icon"
                            size="22"
                            class="cmp-card__icon"
                        />
                        <div>
                            <h3 class="cmp-mech__title">
                                {{ a.label }}
                            </h3>
                            <p class="cmp-mech__body">
                                {{ a.body }}
                            </p>
                        </div>
                    </div>
                </div>

                <figure class="cmp-figure reveal-on-scroll">
                    <div class="cmp-shot mk-frame">
                        <div class="mk-frame__bar">
                            <i />
                            <i />
                            <i />
                        </div>
                        <img
                            :src="burndownScreenshot"
                            alt="A campaign detail page titled Blitz, frozen at 1409 items with 93 closed, tiles reading 0 of 93 verified closures, 6.4 days mean time to remediate, 1316 still open and a remediation policy of Essential 8 adjusted, above a burndown stacked by the severity each item carried when it joined and an SLA posture table giving the window, closed count, open count and average age per severity"
                            class="cmp-shot__img"
                            width="3838"
                            height="2194"
                            loading="lazy"
                        >
                    </div>
                    <figcaption class="cmp-figure__caption">
                        One campaign, frozen at 1409 items. 93 have closed and the verified-closures tile
                        reads 0 of 93, in red, because nothing in scope has been re-scanned since they
                        moved. Progress and proof are reported as two numbers, never as one.
                    </figcaption>
                </figure>
            </MkBand>

            <!-- Definition of done -->
            <MkBand class="cmp-section cmp-section--tint">
                <div class="mk-head">
                    <span class="mk-ey">Definition of done</span>
                    <h2 class="mk-h2">
                        What counts as finished.
                    </h2>
                    <p class="mk-lede">
                        Pick one criterion or several, joined with all or any. Every criterion that works
                        by absence requires a scan newer than the moment the item joined the campaign,
                        because a repository nobody has re-scanned is silence rather than success.
                    </p>
                </div>

                <div class="cmp-rows">
                    <div
                        v-for="c in criteria"
                        :key="c.label"
                        class="cmp-row reveal-on-scroll"
                    >
                        <h3 class="cmp-row__title">
                            {{ c.label }}
                            <span
                                class="cmp-tag mk-pill"
                                :class="{ 'cmp-tag--always mk-pill--ink': c.target === 'Always applied' }"
                            >{{ c.target }}</span>
                        </h3>
                        <p class="cmp-row__body">
                            {{ c.body }}
                        </p>
                    </div>
                </div>
            </MkBand>

            <!-- Measurement -->
            <MkBand
                flush
                class="cmp-section"
            >
                <div class="mk-head">
                    <span class="mk-ey">Measurement</span>
                    <h2 class="mk-h2">
                        What the campaign reports.
                    </h2>
                </div>

                <div class="mk-g2 cmp-cards">
                    <div
                        v-for="m in metrics"
                        :key="m.label"
                        class="cmp-mech mk-card reveal-on-scroll"
                    >
                        <VIcon
                            :icon="m.icon"
                            size="22"
                            class="cmp-card__icon"
                        />
                        <div>
                            <h3 class="cmp-mech__title">
                                {{ m.label }}
                            </h3>
                            <p class="cmp-mech__body">
                                {{ m.body }}
                            </p>
                        </div>
                    </div>
                </div>
            </MkBand>

            <!-- Estate context, on ink -->
            <MkBand
                tone="ink"
                class="cmp-section cmp-section--deep"
            >
                <div class="mk-head">
                    <span class="mk-ey mk-ey--mint">Before you schedule it</span>
                    <h2 class="mk-h2 mk-h2--on-dark">
                        What the estate already knows about this work.
                    </h2>
                    <p class="mk-lede mk-lede--on-dark">
                        A backlog of 186 findings is not 186 equal pieces of work. Each section below loads
                        on request, from data Vulnesis already holds, so the plan is made with it rather
                        than after the first sprint discovers it.
                    </p>
                </div>

                <div class="cmp-context">
                    <div
                        v-for="c in context"
                        :key="c.label"
                        class="cmp-context__row reveal-on-scroll"
                    >
                        <span class="cmp-context__label">{{ c.label }}</span>
                        <p class="cmp-context__body">
                            {{ c.body }}
                        </p>
                    </div>
                </div>

                <figure class="cmp-figure reveal-on-scroll">
                    <div class="cmp-shot mk-frame mk-frame--dark">
                        <div class="mk-frame__bar">
                            <i />
                            <i />
                            <i />
                        </div>
                        <img
                            :src="contextScreenshot"
                            alt="The Context tab of the Blitz campaign, with 367 of 1,409 items closed and a grid of collapsible question cards: is a patch even possible, how far the version has to move, will a bump break a peer, deadlines, acting without a patch, and more. The first card is open and shows 629 findings with no fix published against 415 with a patch available."
                            class="cmp-shot__img"
                            width="2400"
                            height="2194"
                            loading="lazy"
                        >
                    </div>
                    <figcaption class="cmp-figure__caption cmp-figure__caption--dark">
                        Every card is a question the first sprint would otherwise answer for you. They
                        load on request, so opening one costs nothing until you want the answer.
                    </figcaption>
                </figure>
            </MkBand>

            <!-- No patch available -->
            <MkBand class="cmp-section cmp-section--tint">
                <div class="mk-head">
                    <span class="mk-ey">No patch available</span>
                    <h2 class="mk-h2">
                        When the fix does not exist yet.
                    </h2>
                    <p class="mk-lede">
                        Part of most campaigns has nowhere to go: the advisory has no patch, or the fix is
                        in a transitive dependency nobody has published. Those items stay open and the
                        campaign shows what can be done instead.
                    </p>
                </div>

                <div class="mk-g2 cmp-cards">
                    <div
                        v-for="n in noPatch"
                        :key="n.label"
                        class="cmp-mech cmp-mech--plain mk-card reveal-on-scroll"
                    >
                        <VIcon
                            :icon="n.icon"
                            size="22"
                            class="cmp-card__icon"
                        />
                        <div>
                            <h3 class="cmp-mech__title">
                                {{ n.label }}
                            </h3>
                            <p class="cmp-mech__body">
                                {{ n.body }}
                            </p>
                        </div>
                    </div>
                </div>

                <p class="cmp-related mk-body mk-body--lead">
                    A campaign is only as good as the ranking that chose its cohort and the policy that
                    set its deadline. Read how the queue is ordered in
                    <RouterLink
                        to="/features/risk-prioritization"
                        class="cmp-inline-link"
                        @click="trackCrossLink('/features/risk-prioritization')"
                    >
                        Risk Prioritization
                    </RouterLink>, how the estate is mapped in
                    <RouterLink
                        to="/features/threat-model"
                        class="cmp-inline-link"
                        @click="trackCrossLink('/features/threat-model')"
                    >
                        Threat Model and Tech Stack Graph
                    </RouterLink>, and what the evidence feeds in
                    <RouterLink
                        to="/features/reports"
                        class="cmp-inline-link"
                        @click="trackCrossLink('/features/reports')"
                    >
                        Compliance Reporting
                    </RouterLink>.
                </p>
            </MkBand>

            <!-- FAQ -->
            <MkFaq
                :items="faqs"
                eyebrow="Questions"
                title="Questions people arrive with."
            />

            <MkCta
                eyebrow="Campaigns"
                lede="Pick a target, say what finished means, and watch the count while you narrow the scope."
                location="campaigns_bottom"
                secondary-text="Read the announcement"
                secondary-to="/articles/announcing-campaigns"
                :docs-href="DOCS.campaigns"
                docs-label="Campaigns documentation"
                docs-track="docs_campaigns_footer"
            >
                <template #title>
                    Commit to the work, then <em>show it landed.</em>
                </template>
            </MkCta>
        </div>
    </SeoPageLayout>
</template>

<style scoped lang="scss">
@use "@styles/marketing" as mk;

.cmp {
    @include mk.root;
    @include mk.all;
    @include mk.reveal;
}

// ── Hero capture ────────────────────────────────────────────────────────────
.cmp-showcase__figure { margin: 0; }

.cmp-showcase__caption {
    margin-top: 14px;
    font-size: 14px;
    line-height: 1.55;
    color: mk.$on-dark-faint;
}

.cmp-shot__img {
    display: block;
    width: 100%;
    height: auto;
}

.cmp-figure {
    margin: 48px 0 0;

    &__caption {
        max-width: 64ch;
        margin-top: 16px;
        font-size: 14px;
        line-height: 1.6;
        color: var(--vx-fg-muted);

        &--dark { color: mk.$on-dark-faint; }
    }
}

// ── Cards ───────────────────────────────────────────────────────────────────
.cmp-card {
    display: flex;
    flex-direction: column;
    gap: 10px;

    &__head {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 12px;
    }

    &__icon { color: var(--vx-mint-strong); flex-shrink: 0; }

    &__title {
        margin: 4px 0 0;
        font-size: 17px;
        font-weight: 600;
        color: var(--vx-ink);
    }

    &__body {
        margin: 0;
        font-size: 14px;
        line-height: 1.55;
        color: var(--vx-fg-muted);
    }

    &__setup {
        display: flex;
        gap: 8px;
        margin: auto 0 0;
        padding: 10px 12px;
        border-radius: 10px;
        background: var(--vx-ink-05);
        font-size: 13px;
        line-height: 1.5;
        color: var(--vx-fg-muted);
    }

    &__setup-icon { color: var(--vx-mint-strong); flex-shrink: 0; margin-top: 2px; }
}

.cmp-mech {
    display: flex;
    gap: 14px;
    align-items: flex-start;

    &__title {
        margin: 0 0 6px;
        font-size: 16px;
        font-weight: 600;
        color: var(--vx-ink);
    }

    &__body {
        margin: 0;
        font-size: 14px;
        line-height: 1.6;
        color: var(--vx-fg-muted);
    }
}

.cmp-dark-card {
    &__n { margin-bottom: 14px; }

    &__title {
        margin: 0 0 8px;
        font-family: mk.$display;
        font-weight: 400;
        font-size: 30px;
        line-height: 1.1;
        color: var(--vx-cream);
    }

    &__body {
        margin: 0;
        font-size: 15px;
        line-height: 1.6;
        color: mk.$on-dark-body;
    }
}

// ── Definition of done ──────────────────────────────────────────────────────
.cmp-rows {
    display: grid;
    gap: 12px;
}

.cmp-row {
    padding: 18px 22px;
    border-radius: 14px;
    background: var(--vx-white);
    border: 1px solid mk.$hair-soft;

    &__title {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 10px;
        margin: 0 0 6px;
        font-size: 16px;
        font-weight: 600;
        color: var(--vx-ink);
    }

    &__body {
        margin: 0;
        font-size: 14px;
        line-height: 1.6;
        color: var(--vx-fg-muted);
    }
}

// ── Estate context ──────────────────────────────────────────────────────────
.cmp-context {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 12px;

    @media (max-width: mk.$bp-sm) { grid-template-columns: minmax(0, 1fr); }
}

.cmp-context__row {
    padding: 18px 22px;
    border-radius: 14px;
    background: var(--vx-ink-2);
    border: 1px solid var(--vx-hairline-on-dark);
}

.cmp-context__label {
    display: block;
    font-size: 16px;
    font-weight: 600;
    color: var(--vx-cream);
}

.cmp-context__body {
    margin: 6px 0 0;
    font-size: 14px;
    line-height: 1.6;
    color: var(--vx-fg-on-dark-soft);
}

// ── Related ─────────────────────────────────────────────────────────────────
.cmp-related {
    max-width: 64ch;
    margin-top: 40px;
}

.cmp-inline-link {
    font-weight: 600;
    color: mk.$mint-on-light;
    text-decoration: none;

    &:hover { text-decoration: underline; }
}
</style>
