<script setup lang="ts">
// Public SEO page: Release Jails, the policy gate over accumulated repository state.
//
// Use cases lead. The mechanism is interesting to us and secondary to a reader
// deciding whether this solves a problem they have, so every section after the
// hero answers "what would I use this for" before it answers "how does it work".
//
// The verdict simulator grades a sample repository with the same jail lens
// /resolve/jail previews with (src/shared/jail-simulator.ts over jail-lens.ts),
// so the page and the console cannot disagree. Docs: .repo/jails-marketing.md.
import JailAdoption, { type AdoptionStep } from '@/components/jails-marketing/jail-adoption.vue'
import JailDriftTimeline from '@/components/jails-marketing/jail-drift-timeline.vue'
import JailLatestState from '@/components/jails-marketing/jail-latest-state.vue'
import JailRuleLanes from '@/components/jails-marketing/jail-rule-lanes.vue'
import JailRunOrder from '@/components/jails-marketing/jail-run-order.vue'
import JailUseCases, { type JailUseCase } from '@/components/jails-marketing/jail-use-cases.vue'
import JailVerdictSimulator from '@/components/jails-marketing/jail-verdict-simulator.vue'
import MarketingShowcase, { type ShowcaseShot } from '@/components/marketing/marketing-showcase.vue'
import MkBand from '@/components/marketing/mk-band.vue'
import MkCta from '@/components/marketing/mk-cta.vue'
import MkFaq from '@/components/marketing/mk-faq.vue'
import MkHero from '@/components/marketing/mk-hero.vue'
import SeoPageLayout from '@/components/SeoPageLayout.vue'
import { useGA4 } from '@shared/ga4-client'
import { onMounted, onUnmounted, ref } from 'vue'
import { DOCS } from '@/shared/docs-links'

const jailShots: ShowcaseShot[] = [
    { name: 'jail-spot-v2', width: 2400, height: 1688, alt: 'The Release Jails page in the Resolve Platform. Policy status shows enforcing, with enforcement set to enforce, stale or missing evidence set to fail and a staleness window of seven days. Below, a table of sample repositories shows what CI would report for each.' },
]

// Marketing routes always render light (src/shared/app-theme.ts), so this page
// does not set the theme itself.
const rulesScreenshot = 'https://vulnes.is/marketing/images/jail-rule-spot-v2-light.webp'
const policyScreenshot = 'https://vulnes.is/marketing/images/jail-policy-spot-v2-light.webp'

const ga4 = useGA4()
const copied = ref(false)

const useCases: JailUseCase[] = [
    {
        kind: 'VULN',
        title: 'Hold teams to the remediation windows you already publish',
        body: 'Your triage policy says a critical gets seven days and a high gets thirty. Nothing enforces it. A jail rule counts the findings past their window and fails the pipeline when too many are, reading the day counts from the triage policy rather than asking you to restate them.',
        rule: 'VULN, count past SLA, more than 0',
    },
    {
        kind: 'VULN',
        title: 'Stop a known exploited vulnerability sitting in a backlog',
        body: 'Rules filter on the attributes that decide urgency: listed in a KEV catalogue, a published fix available, reachable in your call graph, a direct dependency rather than a transitive one. A repository can carry two hundred findings and still be clean, or carry one and be jailed.',
        rule: 'VULN, flags kev and hasFix, count more than 0',
    },
    {
        kind: 'EOL',
        title: 'Retire runtimes and packages before support ends, not after',
        body: 'End-of-life is graded on proximity: already retired, within thirty days, this quarter, next quarter. Gate on the bucket you care about and the same grading the scanner uses applies, so a package called critical there is critical here.',
        rule: 'EOL, count at critical severity, more than 0',
    },
    {
        kind: 'GOAL',
        title: 'Land a migration instead of announcing one',
        body: 'Name the thing you are moving off and the date it has to be gone. Before the date the rule reports and does not break the build. After it, it blocks. A migration that has a number attached to it in every pipeline run is one people can see moving.',
        rule: 'GOAL, target pkg:npm/moment*, count 0 by 1 December',
    },
    {
        kind: 'GOAL',
        title: 'Stop a backlog growing while you work it down',
        body: 'A ratcheted goal breaks the build when the count goes up, even before its deadline. Teams carrying a large legacy backlog can agree to stop adding to it without pretending they can clear it this quarter.',
        rule: 'GOAL with ratchet, compared to the same branch last run',
    },
    {
        kind: 'HYGIENE',
        title: 'Keep hygiene categories from drifting',
        body: 'Secrets, licence violations, infrastructure misconfiguration, container findings and malware are all gateable on the same terms. Set a rule per category and a repository that regresses says so.',
        rule: 'HYGIENE, category secrets, count more than 0',
    },
    {
        kind: 'ANY',
        title: 'Notice when a repository quietly stopped being scanned',
        body: 'A pipeline that no longer runs a scanner looks identical to a clean one on every dashboard. Jails treat missing or stale evidence as its own outcome with its own exit code, so a broken scan stage is reported as a broken scan stage.',
        rule: 'Any rule, staleness window seven days',
    },
    {
        kind: 'ANY',
        title: 'Waive something on the record, with an expiry',
        body: 'An exemption carries a reason, whoever approved it, and a date it stops applying. The verdict still reports the real count and that the rule would have breached, so a green build never hides how it got green.',
        rule: 'Exemption, rule scoped, thirty days',
    },
    {
        kind: 'ANY',
        title: 'Run one policy across an estate, with exceptions where they are earned',
        body: 'An organisation default covers every repository. A repository with different obligations gets its own policy that replaces the default outright, rather than layering rules nobody can reason about.',
        rule: 'Organisation default plus per-repository override',
    },
    {
        kind: 'ANY',
        title: 'Give an auditor evidence rather than assurances',
        body: 'Every run writes attestations: OpenVEX or CycloneDX for the vulnerability half, SARIF for end-of-life, goals and hygiene. Assessment history is kept per rule and branch, so the question "was this enforced in March" has an answer.',
        rule: 'Artefacts written on every run, including failing ones',
    },
]

const exitCodes = [
    { code: '0', label: 'Clear', body: 'Every rule evaluated and none breached.' },
    { code: '1', label: 'Jailed', body: 'At least one rule breached on evidence we hold.' },
    { code: '2', label: 'Usage', body: 'A local argument or configuration problem, caught before any work.' },
    { code: '3', label: 'Indeterminate', body: 'The gate ran but the evidence a rule needs is stale or missing.' },
]

const mechanics = [
    {
        title: 'Latest state, per tool, per category',
        body: 'Only the newest result of each tool counts. Categories are resolved separately, because static analysis and dependency scanning run in different jobs and drift apart. Anchoring every category to the newest commit would hide any category that did not run on it, and a hidden category reads exactly like a clean one.',
    },
    {
        title: 'Evidence has an age',
        body: 'Each rule has a staleness window. Past it, the rule is not graded on old evidence by default: it reports indeterminate. You can set it to warn and grade anyway, or to skip, but the default refuses to call a repository clean on the strength of a scan that stopped running in June.',
    },
    {
        title: 'Deadlines move a goal from reporting to blocking',
        body: 'A goal warns until its date and blocks after it. A goal that fails the build the day it is written is a threshold wearing a deadline, and teams learn to route around those. The ratchet is the separate promise: the count is not allowed to rise while the clock runs.',
    },
    {
        title: 'Exemptions never rewrite the evidence',
        body: 'A waiver suppresses the failure and nothing else. The verdict still carries the real observed count, the threshold, the fact that the rule would have breached, and which exemption changed the outcome.',
    },
    {
        title: 'Commit drift is reported and never gated',
        body: 'A pull request build scans the merge commit while the gate runs on the head commit. A workstation scan has no commit at all. Both are normal, so the difference is shown to the reader and left out of the decision.',
    },
    {
        title: 'Rules are evaluated, not short-circuited',
        body: 'Every enabled rule runs on every invocation. Order decides which rule supplies the headline reason, never which rules are checked, so vulnesis jail explain shows the whole picture rather than the first thing that failed.',
    },
]

const artefacts = [
    { cmd: 'vulnesis jail explain', body: 'Every rule, its observed value and its threshold' },
    { cmd: 'vulnesis jail exempt', body: 'A time-boxed waiver with a reason and an approver' },
]

const adoption: AdoptionStep[] = [
    {
        n: '01',
        title: 'Nothing happens until you write a rule',
        body: 'An organisation with no policy reports "no policy" and exits 0. Adding the command to a pipeline cannot break it.',
    },
    {
        n: '02',
        title: 'See the verdict before you enforce it',
        body: 'Run with --no-fail and the full verdict is reported while the exit code stays 0. Teams can watch what would have failed for a sprint before anything does.',
    },
    {
        n: '03',
        title: 'Disarm without a release',
        body: 'Setting enforcement to warn downgrades every rule at once, server side. It takes effect on the next pipeline run rather than when a new CLI version reaches every repository.',
    },
    {
        n: '04',
        title: 'Or fold it into a scan you already run',
        body: 'Pass --jail to any scan command to upload and assess in one step. The categories that invocation refreshed are current; the rest are still graded on their own evidence.',
    },
]

const faqs = [
    {
        q: 'How is this different from the quality gate?',
        a: 'The quality gate grades one scan: it decides whether the findings this run produced should fail this build. A jail grades the repository across every tool and category that has ever reported for it, over time. A repository can pass every individual scan and still be jailed for a backlog that never gets worked, and the two are configured separately for that reason.',
    },
    {
        q: 'Does a nightly pipeline mean my thresholds breach permanently?',
        a: 'No. Only the newest result of each tool counts, resolved per category. A repository scanned every night for a year contributes one result per tool, not three hundred and sixty five. Categories are resolved separately because they run in different jobs and drift apart, so a category that did not run on the newest commit is not silently dropped.',
    },
    {
        q: 'Why does missing evidence get its own exit code?',
        a: 'Because it has a different owner. A breach is fixed by a developer changing a dependency. Missing coverage is fixed by whoever owns the pipeline configuration. A gate that reported both as exit 1 would send half its failures to the wrong person, and a gate that reported missing evidence as a pass would be worse.',
    },
    {
        q: 'What happens on a pull request, where the merge commit differs from the head commit?',
        a: 'Nothing. Commit drift is reported so a human reading the explanation can see it, and never gates. A build that scans the merge commit while the gate runs on the head commit is normal, and treating that as a coverage failure would jail every pull request.',
    },
    {
        q: 'Can I adopt this without breaking every pipeline on day one?',
        a: 'An organisation with no policy configured reports "no policy" and exits 0, so adding the command changes nothing until you write a rule. The flag --no-fail reports the full verdict and always exits 0. Setting enforcement to warn downgrades every rule at once, server side, without waiting for a CLI release to reach every pipeline.',
    },
    {
        q: 'What if a rule needs data we have never collected?',
        a: 'It reports as indeterminate rather than passing. Rules that measure against remediation windows need a triage policy linked to your organisation; without one the rule says so instead of grading you against a number nobody chose.',
    },
    {
        q: 'Where do the rules live?',
        a: 'In the Resolve Platform, under Configuration. They are versioned there and read by the CLI at run time, so a change applies to the next pipeline run without a release. The CLI can create and retire exemptions, which is the one write a pipeline needs at the moment it goes red.',
    },
    {
        q: 'Does it work outside GitHub Actions?',
        a: 'Yes. It is one command with an exit code, so any CI system can run it. Repository and branch identity is collected from the environment where a CI system provides it, and from the git checkout otherwise.',
    },
]

onMounted(() => {
    ga4.trackPageView('/features/jails')

    const script = document.createElement('script')

    script.type = 'application/ld+json'
    script.dataset.page = 'jails'
    script.textContent = JSON.stringify({
        '@context': 'https://schema.org',
        '@graph': [
            {
                '@type': 'SoftwareApplication',
                '@id': 'https://www.vulnes.is/features/jails#software',
                name: 'Vulnesis Release Jails',
                applicationCategory: 'DeveloperApplication',
                operatingSystem: 'Linux, macOS, Windows',
                url: 'https://www.vulnes.is/features/jails',
                provider: { '@type': 'Organization', name: 'Vulnesis', url: 'https://www.vulnes.is' },
            },
            {
                '@type': 'FAQPage',
                '@id': 'https://www.vulnes.is/features/jails#faq',
                mainEntity: faqs.map(f => ({
                    '@type': 'Question',
                    name: f.q,
                    acceptedAnswer: { '@type': 'Answer', text: f.a },
                })),
            },
        ],
    })
    document.head.appendChild(script)
})

onUnmounted(() => {
    document.head.querySelector('script[data-page="jails"]')?.remove()
})

const copyCmd = async (): Promise<void> => {
    try {
        await navigator.clipboard.writeText('vulnesis jail')
        copied.value = true
        setTimeout(() => { copied.value = false }, 2000)
        ga4.trackInteraction('cli_command_copied', 'engagement', 'feature_jails')
    } catch (err) {
        if (import.meta.env.DEV) console.warn('Could not copy the jail command', err)
    }
}

const trackCta = (target: string): void => {
    ga4.trackInteraction('cross_link_click', 'navigation', target)
}
</script>

<template>
    <SeoPageLayout
        title="Release Jails: gate a pipeline on the whole repository"
        description="Vulnesis Release Jails fail a pipeline when a repository breaches organisation policy over its accumulated state: vulnerabilities past their remediation window, end-of-life dependencies, migrations that missed a deadline, and hygiene that regressed. Four rule kinds, time-boxed exemptions, VEX and SARIF evidence, and a separate exit code for missing scan coverage."
        keywords="security policy gate, vulnerability SLA enforcement, remediation window, CISA KEV gate, end-of-life dependencies, technical debt policy, migration tracking, dependency migration, CI security gate, exit code, OpenVEX, CycloneDX VEX, SARIF, policy as code, AppSec governance, exception management, risk acceptance, security exemptions, scan coverage, DevSecOps, Vulnesis"
    >
        <div
            class="jl"
            itemscope
            itemtype="https://schema.org/WebPage"
        >
            <!-- Hero: the build passed, the repository did not -->
            <MkHero
                eyebrow="Release Jails"
                :docs-href="DOCS.jail"
                docs-label="Jail docs"
                docs-track="docs_jails"
            >
                <template #title>
                    Your build passed.<br><em>Your repository did not.</em>
                </template>
                <template #lede>
                    <p
                        class="mk-hero__lede"
                        itemprop="description"
                    >
                        A scan tells you what it found today. It cannot tell you that forty criticals have been sitting
                        past their remediation window since March, that a runtime went end-of-life in April, or that the
                        migration everyone agreed to in January has not moved. Release Jails gate a pipeline on the
                        repository's accumulated state, so the backlog has somewhere to show up other than a report
                        nobody opens.
                    </p>
                    <div class="jl-cmd">
                        <code>vulnesis jail</code>
                        <button
                            type="button"
                            :aria-label="copied ? 'Command copied' : 'Copy command'"
                            @click="copyCmd"
                        >
                            <VIcon
                                :icon="copied ? 'mdi-check' : 'mdi-content-copy'"
                                size="17"
                            />
                        </button>
                    </div>
                </template>
                <template #actions>
                    <RouterLink
                        to="/resolve/jail"
                        class="mk-hero-btn mk-hero-btn--sand"
                        @click="trackCta('jails_configure')"
                    >
                        Configure a policy &rarr;
                    </RouterLink>
                    <RouterLink
                        to="/articles/release-jails"
                        class="mk-hero-btn mk-hero-btn--mint"
                        @click="trackCta('jails_announcement')"
                    >
                        Read the announcement
                    </RouterLink>
                </template>
                <template #visual>
                    <div class="jl-hero-panel">
                        <JailDriftTimeline />
                    </div>
                </template>
            </MkHero>

            <MarketingShowcase
                id="in-the-console"
                :shots="jailShots"
                tone="sand"
            />

            <!-- Use cases: the point of the page -->
            <MkBand>
                <figure class="mk-frame jl-shot">
                    <div
                        class="mk-frame__bar"
                        aria-hidden="true"
                    >
                        <i /><i /><i />
                    </div>
                    <img
                        :src="rulesScreenshot"
                        alt="Six sample repositories graded against one example rule, no open vulnerabilities. Four have open vulnerabilities, so the rule blocks and the run exits 1. Two have scans older than the seven-day window, so they are indeterminate and the run exits 3."
                        width="2400"
                        height="1190"
                        loading="lazy"
                    >
                </figure>
                <p class="jl-cap jl-cap--center">
                    The policy page grades sample repositories as you type, before you save a rule. Red blocks and exits 1.
                    Amber means the evidence is too old to judge, and exits 3.
                </p>
                <p class="mk-ey">
                    What teams use them for
                </p>
                <h2 class="mk-h2">
                    Ten policies you already have, and nothing currently enforces
                </h2>
                <p class="mk-lede">
                    Every one of these is a sentence somebody has already written down in a policy document. A jail
                    rule is that sentence, evaluated on every pipeline run.
                </p>
                <JailUseCases :cases="useCases" />
            </MkBand>

            <!-- Rule kinds -->
            <MkBand tone="ink">
                <p class="mk-ey mk-ey--mint">
                    Rule kinds
                </p>
                <h2 class="mk-h2 mk-h2--on-dark">
                    Four kinds of rule, one shape
                </h2>
                <p class="mk-lede mk-lede--on-dark">
                    Every rule selects a population, aggregates it, and compares the result to a threshold. Learning
                    one rule teaches you all of them.
                </p>
                <JailRuleLanes />
            </MkBand>

            <!-- Verdicts -->
            <MkBand id="simulate">
                <p class="mk-ey">
                    Verdicts
                </p>
                <h2 class="mk-h2">
                    Four exit codes, because there are four answers
                </h2>
                <p class="mk-lede">
                    Most gates have two: it passed or it did not. That collapses a broken pipeline into the same
                    signal as a real breach, and the two go to different people. Change the policy and the evidence
                    below and watch the exit code. The rules are the five in the capture above; the counts are a
                    sample repository.
                </p>
                <ul class="jl-codes">
                    <li
                        v-for="c in exitCodes"
                        :key="c.code"
                        :class="`jl-codes__c${c.code}`"
                    >
                        <b>{{ c.code }}</b>
                        <span>{{ c.label }}</span>
                        <p>{{ c.body }}</p>
                    </li>
                </ul>
                <JailVerdictSimulator />
                <p class="jl-note">
                    When a run both breaches a rule and cannot evaluate another, the exit code is 1. A violation you
                    can prove is more actionable than an unknown. Exit 2 is a local argument or configuration
                    problem, caught before any work.
                </p>
                <figure class="mk-frame jl-shot">
                    <div
                        class="mk-frame__bar"
                        aria-hidden="true"
                    >
                        <i /><i /><i />
                    </div>
                    <img
                        :src="policyScreenshot"
                        alt="The policy card for an organisation default: enforcement set to enforce so a breach fails the build, stale or missing evidence set to fail and report indeterminate as exit 3, and a staleness window of seven days."
                        width="2400"
                        height="640"
                        loading="lazy"
                    >
                </figure>
                <p class="jl-cap">
                    Staleness is a policy setting, not a hidden default. An organisation that would rather ship on old
                    evidence than stop the line can say so here.
                </p>
            </MkBand>

            <!-- Mechanism -->
            <MkBand>
                <p class="mk-ey">
                    Mechanism
                </p>
                <h2 class="mk-h2">
                    How the verdict is reached
                </h2>
                <p class="mk-lede">
                    Only the newest result of each tool counts, resolved per category. A repository scanned nightly
                    for a year contributes one result per tool, not 365.
                </p>
                <JailLatestState />
                <ul class="jl-mech">
                    <li
                        v-for="m in mechanics"
                        :key="m.title"
                    >
                        <h3>{{ m.title }}</h3>
                        <p>{{ m.body }}</p>
                    </li>
                </ul>
            </MkBand>

            <!-- Evidence -->
            <MkBand tone="ink">
                <div class="mk-split">
                    <div class="mk-split__text">
                        <p class="mk-ey mk-ey--mint">
                            Evidence
                        </p>
                        <h2 class="mk-h2 mk-h2--on-dark">
                            Written whether you pass or fail
                        </h2>
                        <p class="mk-lede mk-lede--on-dark">
                            A red gate is when the evidence is needed most, so artefacts are written before the exit
                            code is decided. The vulnerability half becomes OpenVEX, or CycloneDX if that is what your
                            consumers ingest. End-of-life, goals and hygiene become SARIF, because VEX has no
                            vocabulary for "this runtime is past support" or "this migration missed its date".
                        </p>
                        <p class="mk-lede mk-lede--on-dark">
                            Assessment history is recorded per rule, per branch, which is what makes a ratchet
                            possible and what answers an auditor asking whether a control was in force on a given
                            date.
                        </p>
                        <ul class="jl-art">
                            <li
                                v-for="a in artefacts"
                                :key="a.cmd"
                            >
                                <code>{{ a.cmd }}</code><span>{{ a.body }}</span>
                            </li>
                        </ul>
                    </div>
                    <div class="mk-split__media">
                        <JailRunOrder />
                    </div>
                </div>
            </MkBand>

            <!-- Adoption -->
            <MkBand>
                <p class="mk-ey">
                    Adoption
                </p>
                <h2 class="mk-h2">
                    Turning it on, and turning it off
                </h2>
                <JailAdoption :steps="adoption" />
            </MkBand>

            <MkFaq
                :items="faqs"
                eyebrow="Questions"
                title="Questions people arrive with"
            />

            <MkCta
                eyebrow="Release Jails"
                lede="Most teams can name their first three rules from memory. Configuring them takes about as long as saying them out loud."
                location="jails_bottom"
                :docs-href="DOCS.jail"
                docs-label="Jail documentation"
                docs-track="docs_jails_footer"
            >
                <template #title>
                    Write the policy <em>you already have.</em>
                </template>
                <template #actions>
                    <RouterLink
                        to="/resolve/jail"
                        class="mk-cta__btn mk-cta__btn--sand"
                        @click="trackCta('jails_configure_footer')"
                    >
                        Configure a policy &rarr;
                    </RouterLink>
                    <RouterLink
                        to="/features/quality-gate"
                        class="mk-cta__btn mk-cta__btn--ghost"
                        @click="trackCta('/features/quality-gate')"
                    >
                        Compare with the quality gate &rarr;
                    </RouterLink>
                </template>
            </MkCta>
        </div>
    </SeoPageLayout>
</template>

<style scoped lang="scss">
@use "@styles/marketing" as mk;

.jl {
    @include mk.root;
    @include mk.all;
}

// The hero's diagram panel, the homepage's: a faint fill and hairline on the ink.
.jl-hero-panel {
    padding: 24px;
    border-radius: 16px;
    background: color-mix(in srgb, var(--vx-white) 3%, transparent);
    border: 1px solid color-mix(in srgb, var(--vx-white) 8%, transparent);
    box-shadow: mk.$frame-shadow;
}

.jl-cmd {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    margin: -8px 0 32px;
    padding: 6px 6px 6px 16px;
    border: 1px solid mk.mint(30%);
    border-radius: 10px;
    background: var(--vx-ink-3);

    code { font-family: mk.$mono; font-size: 15px; color: var(--vx-mint); }

    button {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        width: 40px;
        height: 40px;
        border: 0;
        border-radius: 6px;
        background: transparent;
        color: var(--vx-bone);
        cursor: pointer;

        &:hover { background: mk.bone(8%); }
        &:focus-visible { outline: 2px solid var(--vx-mint); outline-offset: 2px; }
    }
}

.mk-frame.jl-shot { margin-top: 40px; }
.mk-frame.jl-shot:first-child { margin-top: 0; }

.jl-cap {
    max-width: 80ch;
    margin: 12px 0 0;
    font-size: 14px;
    line-height: 1.6;
    color: var(--vx-fg-muted);

    &--center { margin: 16px auto 64px; text-align: center; }
}

.jl-codes {
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
    gap: 16px;
    margin: 32px 0 0;
    padding: 0;
    list-style: none;

    li { padding: 22px; border: 1px solid mk.$hair-soft; border-radius: 14px; background: var(--vx-white); }
    b { display: block; font-family: mk.$display; font-size: 40px; font-weight: 400; line-height: 1; }
    span { display: block; margin: 8px 0 4px; font-weight: 600; color: var(--vx-ink); }
    p { margin: 0; font-size: 14px; line-height: 1.55; color: var(--vx-fg-muted); }
}

.jl-codes__c0 b { color: mk.$mint-on-light; }
.jl-codes__c1 b { color: var(--vx-coral); }
.jl-codes__c2 b { color: var(--vx-fg-muted); }
.jl-codes__c3 b { color: var(--vx-sand-amber); }

.jl-note { max-width: 80ch; margin: 16px 0 0; font-size: 14px; line-height: 1.6; color: var(--vx-fg-muted); }

.jl-mech {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 20px;
    margin: 40px 0 0;
    padding: 0;
    list-style: none;

    li { padding-top: 14px; border-top: 2px solid var(--vx-ink); }
    h3 { margin: 0 0 6px; font-size: 16px; font-weight: 600; color: var(--vx-ink); }
    p { margin: 0; font-size: 14px; line-height: 1.6; color: var(--vx-fg-muted); }
}

.jl-art {
    display: grid;
    gap: 10px;
    margin: 22px 0 0;
    padding: 0;
    list-style: none;

    li { display: grid; gap: 2px; }
    code { font-family: mk.$mono; font-size: 14px; color: var(--vx-mint); }
    span { font-size: 14px; color: mk.$on-dark-body; }
}

@media (max-width: mk.$bp-md) {
    .jl-codes { grid-template-columns: repeat(2, minmax(0, 1fr)); }
    .jl-mech { grid-template-columns: minmax(0, 1fr); }
}

@media (max-width: mk.$bp-sm) {
    .jl-codes { grid-template-columns: minmax(0, 1fr); }
}
</style>
