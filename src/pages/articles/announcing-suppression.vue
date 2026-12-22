<script setup lang="ts">
import MarketingShowcase, { type ShowcaseShot } from '@/components/marketing/marketing-showcase.vue'
import MkBand from '@/components/marketing/mk-band.vue'
import MkCta from '@/components/marketing/mk-cta.vue'
import MkHero from '@/components/marketing/mk-hero.vue'
import SeoPageLayout from '@/components/SeoPageLayout.vue'
import { articles } from '@shared/articles'
import { useGA4 } from '@shared/ga4-client'
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { DOCS } from '@/shared/docs-links'

const article = articles.find(a => a.slug === `announcing-suppression`)

const suppressionShots: ShowcaseShot[] = [
    { name: 'suppression-policies-spot-v2', width: 2400, height: 1688, alt: 'The Suppression Policies page in the Resolve Platform. A chart shows when rules expire by month, beside a panel of what the rules cover. Below it, filters for active, expiring in 14 days, expired and inactive rules sit above a table of rules grouped by repository.' },
]

const ga4 = useGA4()
const router = useRouter()
const heroCopied = ref(false)

const copyCmd = (): void => {
    navigator.clipboard.writeText('vulnesis ignore add --finding CVE-2024-0001 --type risk_accepted --reason "not reachable" --expires-in 90')
    heroCopied.value = true
    setTimeout(() => { heroCopied.value = false }, 2000)
    ga4.trackInteraction('cli_command_copied', 'engagement', 'article_suppression_launch')
}

const openDemo = (): void => {
    ga4.trackInteraction('demo_dialog_opened', 'engagement', 'article_suppression_launch')
    router.push('/request-a-demo')
}

const trackCta = (target: string): void => {
    ga4.trackInteraction('cross_link_click', 'navigation', target)
}

const audienceWins = [
    {
        icon: 'mdi-console',
        eyebrow: 'For developers',
        title: 'Suppress where the work is',
        body: 'Drop a nosec comment on the line you just triaged, or run one vulnesis ignore command. No context switch to a web UI, no ticket, and the reason travels with the code or the repo.',
    },
    {
        icon: 'mdi-shield-account-outline',
        eyebrow: 'For AppSec',
        title: 'One policy for the whole org',
        body: 'Rules sync to the backend so a suppression made once applies everywhere, with a type, a reason, and an optional expiry on record. The Suppression Policies page is the single registry you audit.',
    },
    {
        icon: 'mdi-lock-check-outline',
        eyebrow: 'For the paranoid',
        title: 'Conservative by construction',
        body: 'A rule silences a finding only when every anchor it specifies matches. An anchorless rule matches nothing, so a broad "ignore everything" mistake is not expressible.',
    },
]

const flags = [
    { flag: '--rule', body: 'Rego rule id to suppress (the rego file id), e.g. vnx-sec-001.' },
    { flag: '--finding', body: 'Finding id (a CVE or other vuln id) to suppress.' },
    { flag: '--file', body: 'File path to suppress findings in; suffix-tolerant matching.' },
    { flag: '--category', body: 'Scanner category: sast, secrets, iac, container, sca, license or malware.' },
    { flag: '--type', body: 'Suppression type (see the seven below). Inferred as rego_rule when --rule is set, else risk_accepted.' },
    { flag: '--reason', body: 'Human-readable justification, kept on the rule.' },
    { flag: '--line-range', body: 'Line range within the file, e.g. 10-14.' },
    { flag: '--expires-in', body: 'Auto-expire the rule after N days (0 = never).' },
]

const types = [
    { name: 'false_positive', body: 'The finding is not real in this context.' },
    { name: 'wont_fix', body: 'Acknowledged, but a fix is not planned.' },
    { name: 'risk_accepted', body: 'The risk is understood and accepted, with a reason on record.' },
    { name: 'mitigated', body: 'A compensating control is already in place.' },
    { name: 'deferred', body: 'Not now; revisit later, ideally paired with an expiry.' },
    { name: 'rego_rule', body: 'Machine source: raised because a rego rule id was suppressed.' },
    { name: 'nosec', body: 'Machine source: raised from an inline nosec comment in code.' },
]

const nosecExamples = [
    { code: '// nosec', body: "A bare nosec on a finding's line drops every finding on that line." },
    { code: '# nosec vnx-315,vnx-320', body: 'Drops only the listed rule ids on that line; everything else still reports.' },
    { code: '// nosec  (line 1)', body: 'On the first line of a file, applies to the whole file, for all rules.' },
    { code: '# nosec vnx-315  (line 1)', body: 'Whole-file skip, but only for the listed rule ids.' },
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
            meta="17 July 2026"
            lede="Every scanner produces findings a team decides not to act on. Vulnesis now has one suppression system for that decision: a CLI command, inline code comments, an offline memory file, and an org-wide policy registry, all speaking the same vocabulary. Suppress a finding once and it stays suppressed, with a reason on record."
        >
            <template #title>
                Ignore rules are live.<br><em>Suppress findings from the CLI, in code, and org-wide.</em>
            </template>
            <template #lede>
                <div class="install">
                    <div class="install__meta">
                        <span class="install__badge">Try it</span>
                        <span class="install__note">Risk-accepted, auto-expiring in 90 days.</span>
                    </div>
                    <div class="install__row">
                        <code class="install__cmd">vulnesis ignore add --finding CVE-2024-0001 --type risk_accepted --reason "not reachable" --expires-in 90</code>
                        <button
                            type="button"
                            class="install__copy"
                            aria-label="Copy command"
                            @click="copyCmd"
                        >
                            {{ heroCopied ? '✓' : 'Copy' }}
                        </button>
                    </div>
                </div>
            </template>
            <template #actions>
                <a
                    :href="DOCS.suppression"
                    class="mk-hero-btn mk-hero-btn--mint"
                    @click="trackCta('cli-docs-ignore')"
                >Read the CLI docs</a>
                <RouterLink
                    to="/features/policies"
                    class="mk-hero-btn mk-hero-btn--sand"
                    @click="trackCta('/features/policies')"
                >
                    See policy management
                </RouterLink>
            </template>
        </MkHero>

        <!-- Product screenshots -->
        <MarketingShowcase
            id="in-the-console"
            :shots="suppressionShots"
            tone="sand"
        />

        <!-- ─── Why this matters ──────────────────────────────────────────── -->
        <MkBand>
            <div class="mk-head">
                <p class="mk-ey">
                    Why this matters
                </p>
                <h2 class="mk-h2 mk-h2--narrow">
                    Triage is a decision. It deserves a record, not a mute button.
                </h2>
                <p class="mk-lede">
                    "Ignore this" is one of the most consequential actions in AppSec, and in most tools it is a
                    checkbox with no memory. Vulnesis makes it a first-class, auditable rule: anchored to what it
                    applies to, typed by why, justified by a reason, and optionally time-boxed, so a suppression is
                    something you can defend six months later.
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

        <!-- ─── The CLI ───────────────────────────────────────────────────── -->
        <MkBand tone="ink">
            <div class="mk-head">
                <p class="mk-ey mk-ey--mint">
                    vulnesis ignore
                </p>
                <h2 class="mk-h2 mk-h2--on-dark mk-h2--narrow">
                    One command, four subcommands.
                </h2>
                <p class="mk-lede mk-lede--on-dark">
                    The <code>vulnesis ignore</code> command (aliased <code>suppress</code>) manages rules with
                    <code>add</code>, <code>list</code>, <code>remove</code> and <code>sync</code>. A rule needs at
                    least one anchor: a rego rule id, a finding id, or a file path. Credentials are optional, with
                    none the rule lives locally, authenticated it also syncs to your org.
                </p>
            </div>
            <div class="flags">
                <div
                    v-for="f in flags"
                    :key="f.flag"
                    class="flags__row"
                >
                    <code class="flags__flag">{{ f.flag }}</code>
                    <p class="flags__body">
                        {{ f.body }}
                    </p>
                </div>
            </div>
        </MkBand>

        <!-- ─── Suppression types ─────────────────────────────────────────── -->
        <MkBand>
            <div class="mk-head">
                <p class="mk-ey">
                    Suppression types
                </p>
                <h2 class="mk-h2 mk-h2--narrow">
                    Say why as well as what.
                </h2>
                <p class="mk-lede">
                    Five types record a human triage outcome; two are machine sources Vulnesis sets for you. In the
                    Resolve Platform picker you choose from the five human ones, <code>rego_rule</code> and <code>nosec</code>
                    appear on rules that came from a suppressed rego id or an inline comment.
                </p>
            </div>
            <div class="mk-g3">
                <div
                    v-for="t in types"
                    :key="t.name"
                    class="mk-card"
                >
                    <code class="code-name">{{ t.name }}</code>
                    <p class="mk-card__desc">
                        {{ t.body }}
                    </p>
                </div>
            </div>
        </MkBand>

        <!-- ─── nosec ─────────────────────────────────────────────────────── -->
        <MkBand flush>
            <div class="mk-head">
                <p class="mk-ey">
                    nosec, in the code
                </p>
                <h2 class="mk-h2 mk-h2--narrow">
                    Suppress next to the line it describes.
                </h2>
                <p class="mk-lede">
                    For suppressions that belong with the code, Vulnesis reads gosec-compatible <code>nosec</code>
                    comments in <code>#</code>, <code>//</code>, <code>--</code> and <code>;</code> comment styles.
                    You never run a command for these: a SAST-family scan folds every directive it finds into
                    <code>.vulnetix/memory.yaml</code> and, when you are authenticated, mints or updates the matching
                    org rule automatically as part of the scan upload. Every scan reports how many findings the nosec
                    pass suppressed, so nothing disappears silently.
                </p>
            </div>
            <div class="mk-g2">
                <div
                    v-for="n in nosecExamples"
                    :key="n.code"
                    class="mk-card"
                >
                    <code class="mk-term nosec-code">{{ n.code }}</code>
                    <p class="mk-card__desc">
                        {{ n.body }}
                    </p>
                </div>
            </div>
        </MkBand>

        <!-- ─── Memory + org ──────────────────────────────────────────────── -->
        <MkBand>
            <div class="mk-head">
                <p class="mk-ey">
                    Local memory, org-wide policy
                </p>
                <h2 class="mk-h2 mk-h2--narrow">
                    Offline first, shared when you want it.
                </h2>
                <p class="mk-lede">
                    Rules are written to <code>.vulnetix/memory.yaml</code> under a <code>suppressions:</code> block,
                    so they work fully offline and travel with the repo alongside your triage history. When you
                    authenticate, sync makes them an organisation policy.
                </p>
            </div>
            <div class="stores">
                <div class="stores__row">
                    <span class="stores__source">.vulnetix/memory.yaml</span>
                    <p class="mk-body">
                        The offline store. Each rule keeps its uuid, rule id, category, type, reason, finding id, file path, line range, repository, branch, and created/expiry timestamps. Active, unexpired rules are applied on the next scan, no network required.
                    </p>
                </div>
                <div class="stores__row">
                    <span class="stores__source">vulnesis ignore sync</span>
                    <p class="mk-body">
                        Pulls the organisation's rules into local memory and pushes yours up, so a suppression made on one machine holds across the whole team.
                    </p>
                </div>
                <div class="stores__row">
                    <span class="stores__source">Suppression Policies page</span>
                    <p class="mk-body">
                        The central registry in the Resolve Platform: every rule grouped by repository and category, newest first, with extend, deactivate and delete actions. Per-finding "Ignore this finding" flows create rules straight from the finding pages.
                    </p>
                </div>
            </div>
            <div class="mk-prose prose">
                <p>
                    Suppression is deliberately conservative. A rule silences a finding only when <em>every</em> anchor
                    it specifies matches: the rego rule id (case-insensitive), the finding id, the category, and the
                    file path (suffix-tolerant, so <code>src/app.go</code> covers <code>repo/src/app.go</code>). An
                    anchorless rule matches nothing.
                </p>
                <p>
                    And because the scanner has your git history, it <strong>tracks code drift</strong>: each
                    suppression is pinned to the code snippet it was created against, and the scanner follows that
                    snippet across renames and line shifts (via git blame) to keep the file path and line number
                    accurate as the code evolves. When the anchored code is deleted, the rule is auto-deactivated with
                    reason <em>anchor removed</em>, so stale suppressions clean themselves up.
                </p>
            </div>
            <div class="mk-actions">
                <a
                    :href="DOCS.suppression"
                    class="mk-btn mk-btn--ink"
                    @click="trackCta('cli-docs-ignore')"
                >Read the ignore-rules tutorial</a>
                <button
                    type="button"
                    class="mk-lk"
                    @click="openDemo"
                >
                    Talk to us about org policy →
                </button>
            </div>
        </MkBand>

        <MkCta
            eyebrow="Get started"
            lede="Suppress from the CLI, in code, or org-wide, with a reason on every rule."
            location="article_suppression_launch"
            secondary-text="See policy management"
            secondary-to="/features/policies"
        >
            <template #title>
                Make "ignore this" an <em>auditable decision</em>.
            </template>
        </MkCta>
    </SeoPageLayout>
</template>

<style lang="scss" scoped>
@use "@styles/marketing" as mk;

@include mk.all;
@include mk.prose;

.mk-lede code {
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

.card-icon {
    display: block;
    margin-bottom: 14px;
    color: var(--vx-mint-strong);
}

// ── Hero command ───────────────────────────────────────
.install {
    max-width: 720px;
    margin: 0 0 32px;
    padding: 16px 18px;
    border-radius: 12px;
    background: mk.ink(40%);
    border: 1px solid mk.mint(20%);
}

.install__meta {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 10px;
}

.install__badge {
    font-family: mk.$mono;
    font-size: 12px;
    letter-spacing: 0.12em;
    text-transform: uppercase;
    color: var(--vx-mint);
}

.install__note {
    font-size: 13px;
    color: mk.$on-dark-faint;
}

.install__row {
    display: flex;
    gap: 10px;
    align-items: center;
}

.install__cmd {
    flex: 1;
    min-width: 0;
    font-family: mk.$mono;
    font-size: 13px;
    color: var(--vx-mint);
    white-space: nowrap;
    overflow-x: auto;
}

.install__copy {
    font-family: mk.$mono;
    font-size: 12px;
    padding: 6px 14px;
    border: 0;
    border-radius: 6px;
    cursor: pointer;
    color: var(--vx-ink);
    background: var(--vx-mint);

    &:hover { filter: brightness(1.08); }
    &:focus-visible { outline: 2px solid var(--vx-mint); outline-offset: 3px; }
}

// ── CLI flags (ink) ────────────────────────────────────
.flags {
    display: flex;
    flex-direction: column;
    gap: 10px;
}

.flags__row {
    display: grid;
    grid-template-columns: 11rem minmax(0, 1fr);
    gap: 20px;
    align-items: start;
    padding: 14px 20px;
    border-radius: 10px;
    background: var(--vx-ink-2);
    border: 1px solid var(--vx-hairline-on-dark);

    @media (max-width: mk.$bp-sm) { grid-template-columns: minmax(0, 1fr); gap: 6px; }
}

.flags__flag {
    font-family: mk.$mono;
    font-size: 14px;
    color: var(--vx-mint);
}

.flags__body {
    margin: 0;
    font-size: 15px;
    line-height: 1.6;
    color: mk.$on-dark-body;
}

// ── Types and nosec ────────────────────────────────────
.code-name {
    display: block;
    margin-bottom: 8px;
    font-family: mk.$mono;
    font-size: 14px;
    color: mk.$mint-on-light;
}

.nosec-code {
    display: block;
    margin-bottom: 12px;
    white-space: nowrap;
}

// ── Memory and org ─────────────────────────────────────
.stores {
    display: flex;
    flex-direction: column;
    gap: 12px;
    margin-bottom: 40px;
}

.stores__row {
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

.stores__source {
    font-family: mk.$mono;
    font-size: 13px;
    color: var(--vx-ink);
    word-break: break-word;
}

.prose { max-width: 720px; }

button.mk-lk {
    background: none;
    border: 0;
    padding: 0;
    cursor: pointer;
    font-family: inherit;
}
</style>
