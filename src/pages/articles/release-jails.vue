<script setup lang="ts">
// Product announcement: Release Jails.
//
// Deliberately not a second feature page. This is the release note: what shipped,
// why we built it this way, what we decided against, and what it costs to adopt.
// The feature page at /features/jails carries the use cases.
import MkBand from '@/components/marketing/mk-band.vue'
import MkCta from '@/components/marketing/mk-cta.vue'
import MkHero from '@/components/marketing/mk-hero.vue'
import SeoPageLayout from '@/components/SeoPageLayout.vue'
import { useGA4 } from '@shared/ga4-client'
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import MarketingShowcase, { type ShowcaseShot } from '@/components/marketing/marketing-showcase.vue'

const jailShots: ShowcaseShot[] = [
    { name: 'jail-spot-v2', width: 2400, height: 1688, alt: 'The Release Jails page in the Resolve Platform. Policy status shows enforcing, with enforcement set to enforce, stale or missing evidence set to fail and a staleness window of seven days. Below, a table of sample repositories shows what CI would report for each.' },
]
const ga4 = useGA4()
const router = useRouter()
const copied = ref(false)

const copyCmd = (): void => {
    navigator.clipboard.writeText('vulnesis jail')
    copied.value = true
    setTimeout(() => { copied.value = false }, 2000)
    ga4.trackInteraction('cli_command_copied', 'engagement', 'article_jails_launch')
}

const openDemo = (): void => {
    ga4.trackInteraction('demo_dialog_opened', 'engagement', 'article_jails_launch')
    router.push('/request-a-demo')
}

const trackCta = (target: string): void => {
    ga4.trackInteraction('cross_link_click', 'navigation', target)
}

const shipped = [
    {
        icon: 'mdi-console-line',
        title: 'vulnesis jail',
        body: 'Assesses the repository against your organisation policy and sets the exit code. Subcommands explain, list and exempt inspect and waive without gating.',
    },
    {
        icon: 'mdi-view-dashboard-outline',
        title: 'A policy editor in the Resolve Platform',
        body: 'Ordered rules under Configuration, alongside the quality gate. Rules are read at run time, so a change applies on the next pipeline run rather than the next release.',
    },
    {
        icon: 'mdi-file-certificate-outline',
        title: 'Attestations on every run',
        body: 'OpenVEX or CycloneDX for the vulnerability breaches, SARIF for end-of-life, goals and hygiene. Written before the exit code is decided, so a failing run still leaves evidence.',
    },
    {
        icon: 'mdi-flag-outline',
        title: 'A --jail flag on every scan command',
        body: 'Upload and assess in one invocation. The categories that run refresh their own evidence; everything else is still graded on what it has.',
    },
]

const decisions = [
    {
        title: 'A breach beats an unknown',
        body: 'When one rule breaches and another cannot be evaluated, the run exits 1, not 3. A violation we can prove is more actionable than an absence, and reporting the absence first would send the reader to inspect a pipeline while a known exploited vulnerability sat in the backlog.',
    },
    {
        title: 'Missing evidence is not a pass',
        body: 'The default for stale or absent coverage is to refuse a verdict. It would have been easier to grade whatever was there, and the result would be a gate that reports a repository as clean on the strength of a scan that stopped running months ago.',
    },
    {
        title: 'Commit drift never gates',
        body: 'We built it to gate on commit equality first and reverted that. A pull request build scans the merge commit while the gate runs on the head commit, so the strict version jailed every pull request on the first day. It is reported to the reader and left out of the decision.',
    },
    {
        title: 'A goal warns before it blocks',
        body: 'A migration rule that fails the build the moment it is written is a threshold with a date attached, and teams route around those. Goals report until their deadline. The ratchet is the separate, smaller promise: the count is not allowed to rise while the clock runs.',
    },
    {
        title: 'Exemptions expire',
        body: 'There is no permanent waiver. A waiver that never ends is a policy change, and it belongs in the policy where somebody can see it rather than in an exception list nobody reads.',
    },
    {
        title: 'The frozen cohort was left alone',
        body: 'Campaign membership stays keyed on the identity that survives a rescan. Binding it to a foreign key would have been tidier and would have broken every cohort whose repository row was later re-minted.',
    },
]

const rollout = [
    { step: '1', title: 'Add the command', body: 'An organisation with no policy reports "no policy" and exits 0. Nothing changes until a rule exists.' },
    { step: '2', title: 'Write one rule', body: 'Most teams can name their first from memory. Start with the remediation window you already publish.' },
    { step: '3', title: 'Watch it for a sprint', body: 'Run with --no-fail. The full verdict is reported and the exit code stays 0.' },
    { step: '4', title: 'Enforce', body: 'Remove the flag. If it goes badly, set enforcement to warn in the Resolve Platform and every rule downgrades at once, without a CLI release.' },
]
</script>

<template>
    <SeoPageLayout
        title="Release Jails are live"
        description="Release Jails gate a pipeline on the whole repository: vulnesis jail assesses a repository against your organisation policy across every tool and category, with exit code 3 for evidence it could not reach."
        keywords="release jails, vulnesis jail, release gate, CI policy, remediation window, end-of-life, strategic goals, exit code, Vulnesis CLI"
    >
        <MkHero
            eyebrow="Product announcement"
            meta="21 August 2026"
            lede="A scan answers one question: what is in this code right now. It cannot answer the question a security programme actually runs on, which is whether the backlog is getting worked. Jails put that question in the pipeline. A repository is jailed when it breaches a policy your organisation set, measured across every tool and category that has ever reported for it."
        >
            <template #title>
                Release Jails are live.<br>
                <em>Gate a pipeline on the whole repository.</em>
            </template>
            <template #actions>
                <div class="cmd">
                    <code>vulnesis jail</code>
                    <button
                        class="cmd__copy"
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
                <RouterLink
                    to="/features/jails"
                    class="mk-hero-btn mk-hero-btn--mint"
                    @click="trackCta('article_jails_feature')"
                >
                    See the use cases
                </RouterLink>
                <button
                    type="button"
                    class="mk-hero-btn mk-hero-btn--sand"
                    @click="openDemo"
                >
                    Request a demo
                </button>
            </template>
        </MkHero>

        <!-- Product screenshots -->
        <MarketingShowcase
            id="in-the-console"
            :shots="jailShots"
            tone="sand"
        />

        <!-- ─── The gap ───────────────────────────────────────────────────── -->
        <MkBand
            class="gap"
            :wrap="false"
        >
            <div class="mk-wrap mk-wrap--prose">
                <div class="mk-prose">
                    <p class="mk-ey">
                        Why we built it
                    </p>
                    <h2>The gap this closes.</h2>
                    <p>
                        We already ship a quality gate. It grades one scan and decides whether the findings
                        that run produced should fail that build. It is good at what it does and it has a
                        blind spot: a repository can pass every individual scan for a year while its backlog
                        grows, its runtimes go out of support, and the migration everyone agreed to in
                        January stays exactly where it was.
                    </p>
                    <p>
                        Nothing in a per-scan gate can see that, because none of it is visible in a single
                        run. It is visible in the accumulation, which is where the policies organisations
                        actually write live. Seven days for a critical. No end-of-life runtimes in
                        production. Off the deprecated HTTP client by the end of the quarter. Those are
                        policies, and until now the only thing enforcing them was somebody remembering to
                        check.
                    </p>
                    <p>
                        Release Jails are the enforcement. Same command shape as everything else in the CLI, one
                        exit code, and the policy lives in the Resolve Platform where it can be reviewed.
                    </p>
                </div>
            </div>
        </MkBand>

        <!-- ─── What shipped ──────────────────────────────────────────────── -->
        <MkBand
            class="shipped"
            flush
        >
            <div class="mk-head">
                <p class="mk-ey">
                    In this release
                </p>
                <h2 class="mk-h2">
                    What shipped.
                </h2>
            </div>
            <div class="stats">
                <div class="stats__item">
                    <span class="mk-stat">4</span>
                    <span class="stats__label">Rule kinds, one shape</span>
                </div>
                <div class="stats__item">
                    <span class="mk-stat">3</span>
                    <span class="stats__label">Exit code for evidence we could not reach</span>
                </div>
                <div class="stats__item">
                    <span class="mk-stat">0</span>
                    <span class="stats__label">Pipelines broken before your first rule</span>
                </div>
            </div>
            <div class="mk-g2">
                <article
                    v-for="s in shipped"
                    :key="s.title"
                    class="mk-card"
                >
                    <VIcon
                        :icon="s.icon"
                        size="23"
                        class="card-icon"
                    />
                    <h3 class="mk-card__title">
                        {{ s.title }}
                    </h3>
                    <p class="mk-card__desc">
                        {{ s.body }}
                    </p>
                </article>
            </div>
            <p class="aside">
                Rules come in four kinds: vulnerabilities, end-of-life, strategic goals and hygiene.
                They share one shape, so learning one teaches you the rest. The
                <RouterLink
                    to="/features/jails"
                    class="inline-link"
                    @click="trackCta('article_jails_feature_inline')"
                >feature page</RouterLink>
                walks through what each is for.
            </p>
        </MkBand>

        <!-- ─── Exit code 3 ───────────────────────────────────────────────── -->
        <MkBand
            class="exit3"
            tone="ink"
        >
            <div class="exit3__inner">
                <div class="exit3__mark">
                    <span class="exit3__num">3</span>
                    <span class="exit3__caption">exit code</span>
                </div>
                <div class="exit3__copy">
                    <p class="mk-ey mk-ey--mint">
                        The part we care most about
                    </p>
                    <h2 class="mk-h2 mk-h2--on-dark">
                        A gate needs somewhere to say "I could not tell".
                    </h2>
                    <p class="mk-lede mk-lede--on-dark">
                        Most gates have two outcomes. Passed, or did not. We added a third for the case where
                        the gate ran and could not reach a verdict, because the evidence a rule needs is
                        stale or was never collected.
                    </p>
                    <p class="mk-lede mk-lede--on-dark">
                        That case is common and it is dangerous. A pipeline stage that quietly stopped
                        running produces a repository with no recent findings, which on every dashboard in
                        the industry looks exactly like a repository with no problems. Reporting it as a pass
                        is the worst available answer. Reporting it as a failure is not much better, because
                        it sends a developer hunting for a vulnerability that does not exist.
                    </p>
                    <p class="mk-lede mk-lede--on-dark">
                        So it gets its own code. Exit 1 means a developer changes a dependency. Exit 3 means
                        whoever owns the pipeline configuration has something to fix. The two failures have
                        different owners, and a gate that cannot tell them apart sends half of them to the
                        wrong person.
                    </p>
                </div>
            </div>
        </MkBand>

        <!-- ─── Decisions ─────────────────────────────────────────────────── -->
        <MkBand class="decisions">
            <div class="mk-head">
                <p class="mk-ey">
                    Design notes
                </p>
                <h2 class="mk-h2">
                    Decisions worth explaining.
                </h2>
                <p class="mk-lede">
                    Several of these came from getting it wrong first.
                </p>
            </div>
            <div class="mk-g3">
                <article
                    v-for="d in decisions"
                    :key="d.title"
                    class="mk-card"
                >
                    <h3 class="mk-card__title">
                        {{ d.title }}
                    </h3>
                    <p class="mk-card__desc">
                        {{ d.body }}
                    </p>
                </article>
            </div>
        </MkBand>

        <!-- ─── Rollout ───────────────────────────────────────────────────── -->
        <MkBand class="rollout">
            <div class="mk-head">
                <p class="mk-ey">
                    Rollout
                </p>
                <h2 class="mk-h2">
                    Adopting it without breaking a pipeline.
                </h2>
            </div>
            <div class="mk-g4">
                <div
                    v-for="r in rollout"
                    :key="r.step"
                    class="mk-card"
                >
                    <div class="step-num">
                        {{ r.step }}
                    </div>
                    <h3 class="mk-card__title">
                        {{ r.title }}
                    </h3>
                    <p class="mk-card__desc">
                        {{ r.body }}
                    </p>
                </div>
            </div>
            <p class="aside">
                Existing quality gate configuration is untouched: the two are separate policies answering
                separate questions, and they stay that way.
                <em>If you already run <code>vulnesis scan</code> in CI, adding <code>vulnesis jail</code>
                    after it is the whole integration.</em>
            </p>
        </MkBand>

        <!-- ─── CTA footer ────────────────────────────────────────────────── -->
        <MkCta
            eyebrow="Available now"
            location="article_jails_launch"
            lede="Release Jails are available now in the Vulnesis CLI and the Resolve Platform. Most teams can name their first three rules out loud. Configuring them takes about as long."
        >
            <template #title>
                Write the policy <em>you already have</em>.
            </template>
            <template #actions>
                <RouterLink
                    to="/resolve/jail"
                    class="mk-cta__btn mk-cta__btn--sand"
                    @click="trackCta('article_jails_configure')"
                >
                    Configure a policy
                </RouterLink>
                <RouterLink
                    to="/features/jails"
                    class="mk-cta__btn mk-cta__btn--ghost"
                    @click="trackCta('article_jails_feature_cta')"
                >
                    See the use cases
                </RouterLink>
            </template>
        </MkCta>
    </SeoPageLayout>
</template>

<style lang="scss" scoped>
@use "@styles/marketing" as mk;

@include mk.all;
@include mk.prose;

.mk-prose h2 { margin-top: 14px; }

// ── Hero command ─────────────────────────────────────────────────────────────
.cmd {
    display: inline-flex;
    align-items: center;
    gap: 12px;
    height: 62px;
    padding: 0 10px 0 20px;
    border-radius: 6px;
    border: 1.5px solid mk.mint(30%);
    background: color-mix(in srgb, var(--vx-black) 25%, transparent);

    code {
        font-family: mk.$mono;
        font-size: 16px;
        color: var(--vx-mint);
    }
}

.cmd__copy {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 38px;
    height: 38px;
    border-radius: 6px;
    border: 0;
    cursor: pointer;
    color: var(--vx-mint);
    background: mk.mint(12%);

    &:hover { background: mk.mint(22%); }
    &:focus-visible { outline: 2px solid var(--vx-mint); outline-offset: 2px; }
}

// ── Stats ────────────────────────────────────────────────────────────────────
.stats {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 20px;
    margin-bottom: 40px;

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

.card-icon {
    color: var(--vx-mint-strong);
    margin-bottom: 6px;
}

.aside {
    max-width: 720px;
    margin: 32px 0 0;
    font-size: 16px;
    line-height: 1.65;
    color: var(--vx-fg-muted);

    code {
        font-family: mk.$mono;
        font-size: 0.88em;
        padding: 2px 6px;
        border-radius: 6px;
        background: var(--vx-ink-05);
        color: var(--vx-ink);
    }
}

.inline-link {
    color: mk.$mint-on-light;
    font-weight: 600;
    text-decoration: underline;
    text-underline-offset: 3px;

    &:hover { color: var(--vx-ink); }
}

// ── Exit code 3 ──────────────────────────────────────────────────────────────
.exit3__inner {
    display: grid;
    grid-template-columns: 13rem minmax(0, 1fr);
    gap: 56px;
    align-items: start;

    @media (max-width: mk.$bp-md) { grid-template-columns: minmax(0, 1fr); gap: 32px; }
}

.exit3__mark {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    padding: 32px 16px;
    border-radius: 16px;
    background: var(--vx-ink-2);
    border: 1px solid var(--vx-hairline-on-dark);
}

.exit3__num {
    font-family: mk.$display;
    font-weight: 400;
    font-size: 104px;
    line-height: 0.9;
    color: var(--vx-mint);
}

.exit3__caption {
    margin-top: 12px;
    font-family: mk.$mono;
    font-size: 12px;
    letter-spacing: 0.12em;
    text-transform: uppercase;
    color: mk.$on-dark-faint;
}

// ── Rollout ──────────────────────────────────────────────────────────────────
.step-num {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 40px;
    height: 40px;
    border-radius: 999px;
    margin-bottom: 8px;
    font-family: mk.$mono;
    font-size: 15px;
    background: var(--vx-ink);
    color: var(--vx-mint);
}
</style>
