<script setup lang="ts">
// Public marketing page. Describes WHAT virtual patching is and HOW the
// Vulnesis Team decides what to build, never how any of it is produced.
//
// The page is built around where a rule sits on the request path: a diagram in
// the hero, an exposure window, and a matrix of where an exploit shows up against
// which format applies. Static on purpose, with no scroll effects.
import DefenceFormatMark from '@/components/defences/DefenceFormatMark.vue'
import SeoPageLayout from '@/components/SeoPageLayout.vue'
import { BLOCK_GROUPS, detectionFormat, formatsForLane } from '@/shared/detection-formats'
import { useGA4 } from '@shared/ga4-client'
import { onMounted, onUnmounted } from 'vue'
import MarketingShowcase, { type ShowcaseShot } from '@/components/marketing/marketing-showcase.vue'
import MkBand from '@/components/marketing/mk-band.vue'
import MkCta from '@/components/marketing/mk-cta.vue'
import MkHero from '@/components/marketing/mk-hero.vue'
import { DOCS } from '@/shared/docs-links'

const virtualPatchingShots: ShowcaseShot[] = [
    { name: 'virtual-patching-v2', alt: 'The Virtual Patching page in the Resolve Platform. A rules cart sits beside tabs for your feeds, virtual patches, Snort rules and web application firewalls. Below it, the rule formats are grouped in the order a request meets them (edge, sensor, web server), and a bar splits your published feeds by format.' },
]
const ga4 = useGA4()

onMounted(() => {
    ga4.trackPageView('/features/virtual-patching')

    const script = document.createElement('script')

    script.type = 'application/ld+json'
    script.textContent = JSON.stringify({
        '@context': 'https://schema.org',
        '@type': 'WebPage',
        '@id': 'https://www.vulnes.is/features/virtual-patching#webpage',
        name: 'Virtual Patching',
        description:
            'Blocking rules built from real exploits, for Snort, Suricata, ModSecurity, nginx, AWS WAF and Cloudflare. Close the window between disclosure and deployment.',
        url: 'https://www.vulnes.is/features/virtual-patching',
        isPartOf: { '@id': 'https://www.vulnes.is/#website' },
        about: ['Virtual patching', 'Web application firewall', 'Intrusion prevention', 'Compensating controls'],
    })
    document.head.appendChild(script)
})

onUnmounted(() => {
    const script = document.head.querySelector('script[type="application/ld+json"]')

    if (script) script.remove()
})

const trackCta = (action: string): void => {
    ga4.trackEvent('cta_click', { button_location: 'virtual_patching', action })
}

const trackCrossLink = (target: string): void => {
    ga4.trackInteraction('cross_link_click', 'navigation', target)
}

const formats = formatsForLane('block')

// The request path, top to bottom. The first and last stops carry no format: the
// exploit arrives at one end and the application it never reaches sits at the other.
const stages = [
    { num: '01', name: 'Internet', note: 'The exploit request arrives.', formats: [], tag: '', protected: false },
    ...BLOCK_GROUPS.map(g => ({
        num: g.num,
        name: g.name,
        note: g.note,
        formats: g.feedTypes.flatMap(t => {
            const f = detectionFormat(t)

            return f ? [f] : []
        }),
        tag: 'Block',
        protected: false,
    })),
    { num: '05', name: 'Your application', note: 'Patch pending. Nothing reaches it.', formats: [], tag: 'Protected', protected: true },
]

const steps = [
    {
        num: '01',
        title: 'We obtain the exploit',
        body: 'Every proof of concept, exploit script and weaponised payload published for a vulnerability is collected into the Vulnesis vulnerability database, from roughly twenty five sources.',
    },
    {
        num: '02',
        title: 'The Vulnesis Team evaluates it',
        body: 'One question is answered about each exploit: where can this actually be caught? On the wire, on the device, both, or nowhere observable.',
    },
    {
        num: '03',
        title: 'That answer decides the format',
        body: 'An exploit carried in an HTTP request admits a WAF rule. One that speaks a raw protocol admits a packet signature. One that admits neither is recorded as such, and no rule is built.',
    },
    {
        num: '04',
        title: 'We build only what fits, and check it loads',
        body: `Each rule is validated against its target's rules before it is published. A signature the sensor would reject does not reach you.`,
    },
]

// Where an exploit shows up decides which formats exist for it.
const matrix = [
    { row: 'Carried in an HTTP request', rule: true, signature: true, detection: false },
    { row: 'Speaks a raw protocol', rule: false, signature: true, detection: false },
    { row: 'Acts only on the device', rule: false, signature: false, detection: true },
    { row: 'Leaves nothing observable', rule: false, signature: false, detection: false },
]

const audiences = [
    {
        title: 'Platform and network operations',
        body: `When a critical advisory lands on a Friday, you need something to put in front of the application before Monday's deploy window.`,
    },
    {
        title: 'Cloud and infrastructure teams',
        body: 'A rule that merges into the WebACL you already have is a change you can make in minutes and roll back just as fast.',
    },
    {
        title: 'Security engineering',
        body: 'You are asked, every time, whether there is a compensating control. This is the answer, with the exploit it came from attached.',
    },
    {
        title: 'Risk and compliance',
        body: 'A deployed, documented blocking rule with named coverage limits is a far better artifact than a promise to patch next quarter.',
    },
]

const chain = ['curate', 'publish', '[feed URL] + checksum', 'your sensor or pipeline']

const limits = [
    { label: 'Mode', body: 'Every rule states the mode it is safe to start in. If we think it could misfire, it arrives recommending log only, and it says why.' },
    { label: 'Coverage', body: 'Every rule states what it does not cover, including evasions we know it does not survive.' },
    { label: 'Role', body: 'A virtual patch is a control. It buys you time to patch properly and does not replace patching.' },
]
</script>

<template>
    <SeoPageLayout
        title="Virtual Patching: block the exploit while the patch is still pending"
        description="Blocking rules built from the real exploits published for your vulnerabilities, in the formats your edge and your sensors already load. Snort, Suricata, ModSecurity, nginx, AWS WAF, Cloudflare and layer 7 patterns."
        keywords="virtual patching, compensating controls, WAF rules, ModSecurity, AWS WAF, Cloudflare WAF, Snort, Suricata, intrusion prevention, exploit mitigation"
    >
        <div class="vp">
            <MkHero
                eyebrow="Virtual Patching · Block on the wire"
                lede="Between the moment an exploit is published and the moment your fix reaches production, the only thing in front of the vulnerability is whatever you can deploy at the edge. Vulnesis builds that from the exploit itself, in the format your tooling already loads."
                :docs-href="DOCS.virtualPatching"
                docs-label="Virtual patching docs"
                docs-track="docs_virtual_patching"
            >
                <template #title>
                    The patch is weeks away. <em>The exploit is public today.</em>
                </template>
                <template #actions>
                    <RouterLink
                        to="/resolve/register"
                        class="mk-hero-btn mk-hero-btn--sand"
                        @click="trackCta('register')"
                    >
                        Get a free API key
                    </RouterLink>
                    <RouterLink
                        to="/features/countermeasures"
                        class="mk-hero-btn mk-hero-btn--mint"
                        @click="trackCrossLink('countermeasures')"
                    >
                        See the detection side →
                    </RouterLink>
                </template>
                <template #visual>
                    <div class="vp-path-panel">
                        <p class="vp-path__caption">
                            A request travels top to bottom. Each rule stops it at a different point.
                        </p>
                        <ol class="vp-path">
                            <li
                                v-for="s in stages"
                                :key="s.num"
                                class="vp-path__stop"
                                :class="{ 'vp-path__stop--end': s.protected }"
                            >
                                <span class="vp-path__num">{{ s.num }}</span>
                                <div class="vp-path__main">
                                    <h3 class="vp-path__name">
                                        {{ s.name }}
                                    </h3>
                                    <p class="vp-path__note">
                                        {{ s.note }}
                                    </p>
                                    <ul
                                        v-if="s.formats.length"
                                        class="vp-path__formats"
                                    >
                                        <li
                                            v-for="f in s.formats"
                                            :key="f.feedType"
                                        >
                                            <DefenceFormatMark
                                                :feed-type="f.feedType"
                                                :size="24"
                                                variant="solid"
                                            />
                                            {{ f.name }}
                                        </li>
                                    </ul>
                                </div>
                                <span
                                    v-if="s.tag"
                                    class="vp-path__tag"
                                    :class="{ 'vp-path__tag--ok': s.protected }"
                                >{{ s.tag }}</span>
                            </li>
                        </ol>
                    </div>
                </template>
            </MkHero>

            <!-- Product screenshots -->
            <MarketingShowcase
                id="in-the-console"
                :shots="virtualPatchingShots"
                tone="sand"
            />

            <MkBand id="window">
                <p class="mk-ey">
                    The window
                </p>
                <h2 class="mk-h2">
                    Close the gap between disclosure and deployment
                </h2>
                <p class="mk-lede">
                    The fix arrives when it arrives. A virtual patch cuts the time you are exposed while you
                    wait for it. The diagram is a schematic and is not to scale.
                </p>
                <div class="vp-window">
                    <div>
                        <p class="vp-window__label">
                            Waiting for the fix
                        </p>
                        <div class="vp-window__bar vp-window__bar--exposed">
                            Exposed until the fix reaches production
                        </div>
                        <p class="vp-window__axis">
                            <span>Exploit published</span><span>Fix in production</span>
                        </p>
                    </div>
                    <div>
                        <p class="vp-window__label">
                            With a virtual patch
                        </p>
                        <div class="vp-window__split">
                            <div class="vp-window__bar vp-window__bar--exposed vp-window__bar--short">
                                Exposed
                            </div>
                            <div class="vp-window__bar vp-window__bar--covered">
                                Blocked at the edge while the patch is pending
                            </div>
                        </div>
                        <p class="vp-window__axis vp-window__axis--split">
                            <span class="vp-window__axis-a">Exploit published</span>
                            <span class="vp-window__axis-b"><span>Rule deployed</span><span>Fix in production</span></span>
                        </p>
                    </div>
                </div>
            </MkBand>

            <MkBand id="formats">
                <p class="mk-ey">
                    Seven formats
                </p>
                <h2 class="mk-h2">
                    Each rule is written for its own tool
                </h2>
                <p class="mk-lede">
                    Each format has its own constraints, and a rule that ignores them does not load.
                    Bracketed values stand in for the exploit's own.
                </p>
                <ul class="vp-sheet">
                    <li
                        v-for="f in formats"
                        :key="f.feedType"
                        class="vp-sheet__row"
                    >
                        <DefenceFormatMark
                            :feed-type="f.feedType"
                            :size="52"
                            variant="solid"
                        />
                        <div class="vp-sheet__name">
                            <h3>{{ f.name }}</h3>
                            <p class="vp-sheet__native">
                                {{ f.native }}
                            </p>
                        </div>
                        <p class="vp-sheet__body">
                            {{ f.summary }}
                        </p>
                        <code class="vp-sheet__code">{{ f.sample }}</code>
                    </li>
                </ul>
            </MkBand>

            <MkBand
                id="evaluation"
                tone="ink"
            >
                <div class="vp-split">
                    <div class="vp-split__lead">
                        <p class="mk-ey mk-ey--mint">
                            Before anything is written
                        </p>
                        <h2 class="mk-h2 mk-h2--on-dark">
                            How we decide what to build
                        </h2>
                        <p class="mk-lede mk-lede--on-dark">
                            A rule is only worth deploying if it fires on the attack and on very little else.
                            Working out which vulnerabilities admit such a rule is the whole job.
                        </p>
                    </div>
                    <ol class="vp-steps">
                        <li
                            v-for="s in steps"
                            :key="s.num"
                            class="vp-step"
                        >
                            <span class="vp-step__num">{{ s.num }}</span>
                            <div>
                                <h3 class="vp-step__title">
                                    {{ s.title }}
                                </h3>
                                <p class="vp-step__body">
                                    {{ s.body }}
                                </p>
                            </div>
                        </li>
                    </ol>
                </div>

                <div
                    class="vp-matrix"
                    role="region"
                    aria-label="Which format applies to which kind of exploit"
                    tabindex="0"
                >
                    <p class="vp-matrix__title">
                        What the evaluation decides
                    </p>
                    <p class="vp-matrix__sub">
                        Where the exploit shows up picks the format. If it shows up nowhere, we record that and
                        build nothing.
                    </p>
                    <table class="vp-matrix__table">
                        <thead>
                            <tr>
                                <th scope="col">
                                    <span class="vp-sr">Exploit</span>
                                </th>
                                <th scope="col">
                                    WAF rule
                                </th>
                                <th scope="col">
                                    Packet signature
                                </th>
                                <th scope="col">
                                    Host detection
                                </th>
                            </tr>
                        </thead>
                        <tbody>
                            <tr
                                v-for="r in matrix"
                                :key="r.row"
                            >
                                <th scope="row">
                                    {{ r.row }}
                                </th>
                                <td><span class="vp-cell" :class="{ 'vp-cell--yes': r.rule }">{{ r.rule ? 'Rule' : 'None' }}</span></td>
                                <td><span class="vp-cell" :class="{ 'vp-cell--yes': r.signature }">{{ r.signature ? 'Signature' : 'None' }}</span></td>
                                <td><span class="vp-cell" :class="{ 'vp-cell--yes': r.detection }">{{ r.detection ? 'Detection' : 'None' }}</span></td>
                            </tr>
                        </tbody>
                    </table>
                </div>
            </MkBand>

            <MkBand id="audiences">
                <h2 class="mk-h2">
                    Who reaches for this
                </h2>
                <div class="vp-table">
                    <div
                        v-for="a in audiences"
                        :key="a.title"
                        class="vp-table__row"
                    >
                        <h3>{{ a.title }}</h3>
                        <p>{{ a.body }}</p>
                    </div>
                </div>
            </MkBand>

            <MkBand id="deploy">
                <h2 class="mk-h2">
                    Deploy it the way you already deploy rules
                </h2>
                <p class="mk-lede">
                    Curate the rules you want into a feed, publish it, and point your sensor or your pipeline
                    at the URL. It fetches the file it expects, with a checksum beside it. Rules you are not
                    ready to enforce publish commented out, and switch on when you are.
                </p>
                <ol class="vp-chain">
                    <template
                        v-for="(c, i) in chain"
                        :key="c"
                    >
                        <li :class="{ 'vp-chain__end': i === chain.length - 1 }">
                            {{ c }}
                        </li>
                        <li
                            v-if="i < chain.length - 1"
                            class="vp-chain__arrow"
                            aria-hidden="true"
                        >
                            →
                        </li>
                    </template>
                </ol>
                <p class="mk-body vp-deploy__note">
                    Or take them one at a time: the Resolve Platform, the API and the CLI all hand you the rule body in
                    its native format, named the way its tool wants it.
                </p>
                <div class="mk-actions">
                    <RouterLink
                        to="/vdb"
                        class="mk-btn mk-btn--ink"
                        @click="trackCrossLink('vdb')"
                    >
                        Explore the vulnerability database →
                    </RouterLink>
                </div>
            </MkBand>

            <MkBand
                id="limits"
                tone="sand"
            >
                <h2 class="mk-h2">
                    What we will always tell you
                </h2>
                <div class="vp-limits">
                    <div
                        v-for="l in limits"
                        :key="l.label"
                        class="vp-limits__row"
                    >
                        <span class="vp-limits__label">{{ l.label }}</span>
                        <p>{{ l.body }}</p>
                    </div>
                </div>
            </MkBand>

            <MkCta
                eyebrow="Virtual Patching"
                location="virtual_patching_bottom"
                :docs-href="DOCS.virtualPatching"
                docs-label="Virtual patching documentation"
                docs-track="docs_virtual_patching_footer"
            >
                <template #title>
                    Block the exploit <em>while the patch is still pending</em>
                </template>
                <template #actions>
                    <RouterLink
                        to="/resolve/register"
                        class="mk-cta__btn mk-cta__btn--sand"
                        @click="trackCta('register_bottom')"
                    >
                        Get a free API key
                    </RouterLink>
                    <RouterLink
                        to="/features/countermeasures"
                        class="mk-cta__btn mk-cta__btn--ghost"
                        @click="trackCrossLink('countermeasures')"
                    >
                        See the detection side →
                    </RouterLink>
                </template>
            </MkCta>
        </div>
    </SeoPageLayout>
</template>

<style scoped lang="scss">
@use "@styles/marketing" as mk;

.vp {
    @include mk.root;
    @include mk.all;
}

// Vuetify sets a colour on every h1-h6 directly, so each heading names its own.
.vp :where(h2, h3) { margin: 0; }
.vp :where(p, ol, ul) { margin: 0; }

// ── Hero: the request path, top to bottom ─────────────────────────────────────
.vp-path-panel {
    padding: 22px 22px 14px;
    border-radius: 16px;
    background: color-mix(in srgb, var(--vx-white) 3%, transparent);
    border: 1px solid color-mix(in srgb, var(--vx-white) 8%, transparent);
    box-shadow: 0 24px 60px color-mix(in srgb, var(--vx-black) 30%, transparent);
}

.vp-path__caption {
    margin-bottom: 12px;
    font-family: mk.$mono;
    font-size: 12px;
    letter-spacing: 0.12em;
    text-transform: uppercase;
    color: mk.$on-dark-faint;
}

.vp-path {
    list-style: none;
    padding: 0;
}

.vp-path__stop {
    position: relative;
    display: flex;
    align-items: flex-start;
    gap: 14px;
    padding: 12px 10px;
    border-top: 1px solid var(--vx-hairline-on-dark);

    &--end {
        border-radius: 10px;
        background: mk.mint(10%);
        border-top-color: transparent;
    }
}

.vp-path__num { flex: none; width: 22px; padding-top: 2px; font-family: mk.$mono; font-size: 12px; color: var(--vx-mint); }
.vp-path__main { flex: 1 1 auto; min-width: 0; }
.vp-path__name { font-family: mk.$sans; font-size: 15px; font-weight: 600; color: var(--vx-cream); }
.vp-path__note { margin-top: 2px; font-size: 13px; line-height: 1.5; color: mk.$on-dark-body; }

.vp-path__formats {
    list-style: none;
    padding: 0;
    display: flex;
    flex-wrap: wrap;
    gap: 8px 16px;
    margin-top: 10px;

    li { display: flex; align-items: center; gap: 8px; font-size: 13px; font-weight: 500; color: var(--vx-bone); }
}

.vp-path__tag {
    flex: none;
    padding-top: 2px;
    font-family: mk.$mono;
    font-size: 11px;
    letter-spacing: 0.12em;
    text-transform: uppercase;
    color: var(--vx-sand-amber);

    &--ok { color: var(--vx-mint); }
}

// ── The exposure window ───────────────────────────────────────────────────────
.vp-window { display: grid; gap: 28px; margin-top: 40px; }
.vp-window__label { margin-bottom: 10px; font-size: 15px; font-weight: 600; color: var(--vx-ink); }

.vp-window__bar {
    display: flex;
    align-items: center;
    min-height: 48px;
    padding: 0 16px;
    border-radius: 10px;
    font-size: 14px;
    font-weight: 500;
    color: var(--vx-ink);

    &--exposed { border: 1px solid var(--vx-coral); background: var(--vx-coral-15); }
    &--short { flex: 1 1 0; min-width: 0; border-radius: 10px 0 0 10px; padding: 0 12px; }

    &--covered {
        flex: 5 1 0;
        min-width: 0;
        border: 1px solid var(--vx-mint-strong);
        border-radius: 0 10px 10px 0;
        background: mk.mint(22%);
    }
}

.vp-window__split { display: flex; }

.vp-window__axis {
    display: flex;
    justify-content: space-between;
    gap: 16px;
    margin-top: 8px;
    font-family: mk.$mono;
    font-size: 12px;
    color: var(--vx-fg-muted);

    &--split { justify-content: flex-start; }
}

.vp-window__axis-a { flex: 1 1 0; min-width: 0; }
.vp-window__axis-b { flex: 5 1 0; min-width: 0; display: flex; justify-content: space-between; gap: 16px; }

// ── The format sheet ──────────────────────────────────────────────────────────
.vp-sheet { list-style: none; padding: 0; margin-top: 40px; border-top: 1px solid var(--vx-ink); }

.vp-sheet__row {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 16px 28px;
    padding: 22px 0;
    border-bottom: 1px solid mk.$hair-soft;
}

.vp-sheet__name { flex: 1 1 200px; min-width: 0; }
.vp-sheet__name h3 { margin-bottom: 3px; font-size: 17px; font-weight: 600; color: var(--vx-ink); }
.vp-sheet__native { font-family: mk.$mono; font-size: 12px; color: var(--vx-fg-muted); }
.vp-sheet__body { flex: 1 1 240px; font-size: 14px; line-height: 1.6; color: var(--vx-fg-muted); }

.vp-sheet__code {
    flex: 2 1 340px;
    min-width: 0;
    overflow-x: auto;
    padding: 12px 14px;
    border-radius: 10px;
    background: var(--vx-ink-3);
    font-family: mk.$mono;
    font-size: 12px;
    line-height: 1.5;
    color: var(--vx-mint);
    white-space: pre;
}

// ── Decision steps and the matrix, on ink ─────────────────────────────────────
.vp-split { display: flex; flex-wrap: wrap; gap: 36px 64px; }
.vp-split__lead { flex: 1 1 320px; }

.vp-steps {
    flex: 2 1 480px;
    list-style: none;
    padding: 0;
    border-top: 1px solid mk.mint(40%);
}

.vp-step { display: flex; gap: 20px; padding: 20px 0; border-bottom: 1px solid var(--vx-hairline-on-dark); }
.vp-step__num { flex: none; width: 44px; font-family: mk.$display; font-size: 28px; line-height: 1; color: var(--vx-mint); }
.vp-step__title { margin-bottom: 6px; font-size: 17px; font-weight: 600; color: var(--vx-cream); }
.vp-step__body { max-width: 64ch; font-size: 15px; line-height: 1.6; color: mk.$on-dark-body; }

.vp-matrix {
    margin-top: 56px;
    padding: 28px 28px 20px;
    overflow-x: auto;
    border: 1px solid var(--vx-hairline-on-dark);
    border-radius: 16px;
    background: var(--vx-ink-2);
}

.vp-matrix__title { margin-bottom: 4px; font-size: 15px; font-weight: 600; color: var(--vx-cream); }
.vp-matrix__sub { margin-bottom: 18px; font-size: 14px; color: mk.$on-dark-body; }

.vp-matrix__table {
    width: 100%;
    min-width: 640px;
    border-collapse: collapse;
    font-size: 14px;

    th,
    td { padding: 10px 12px 10px 0; text-align: left; border-top: 1px solid var(--vx-hairline-on-dark); }

    thead th {
        border-top: 0;
        padding-bottom: 10px;
        font-family: mk.$mono;
        font-size: 12px;
        font-weight: 400;
        letter-spacing: 0.12em;
        text-transform: uppercase;
        color: mk.$on-dark-faint;
    }

    tbody th { font-weight: 500; color: var(--vx-bone); }
}

.vp-cell {
    display: inline-block;
    min-width: 64px;
    padding: 4px 10px;
    border-radius: 6px;
    text-align: center;
    font-family: mk.$mono;
    font-size: 12px;
    color: mk.$on-dark-faint;

    &--yes { background: mk.mint(14%); color: var(--vx-mint); }
}

.vp-sr {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip: rect(0, 0, 0, 0);
    white-space: nowrap;
}

// ── Audiences ─────────────────────────────────────────────────────────────────
.vp-table { margin-top: 40px; border-top: 1px solid var(--vx-ink); }

.vp-table__row {
    display: flex;
    flex-wrap: wrap;
    gap: 8px 40px;
    padding: 20px 0;
    border-bottom: 1px solid mk.$hair-soft;

    h3 { flex: 1 1 240px; font-size: 17px; font-weight: 600; color: var(--vx-ink); }
    p { flex: 2 1 420px; max-width: 68ch; font-size: 15px; line-height: 1.6; color: var(--vx-fg-muted); }
}

// ── Deploy chain ──────────────────────────────────────────────────────────────
.vp-chain {
    list-style: none;
    padding: 0;
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 10px;
    margin: 32px 0 24px;
    font-family: mk.$mono;
    font-size: 13px;
    color: var(--vx-ink);

    li:not(.vp-chain__arrow) { padding: 8px 14px; border: 1px solid mk.$hair; border-radius: 10px; background: var(--vx-white); }
}

.vp-chain__arrow { color: mk.$mint-on-light; }

.vp-chain li.vp-chain__end { background: var(--vx-ink); color: var(--vx-cream); border-color: var(--vx-ink); }

.vp-deploy__note { max-width: 64ch; }

// ── Limits, on the sand wash ──────────────────────────────────────────────────
.vp-limits { margin-top: 40px; border: 1px solid mk.$hair; border-radius: 14px; background: var(--vx-white); }

.vp-limits__row {
    display: flex;
    flex-wrap: wrap;
    gap: 8px 32px;
    padding: 20px 24px;
    border-top: 1px solid mk.$hair-soft;

    &:first-child { border-top: 0; }
    p { flex: 1 1 400px; max-width: 70ch; font-size: 15px; line-height: 1.6; color: var(--vx-ink); }
}

.vp-limits__label {
    flex: 0 0 120px;
    font-family: mk.$mono;
    font-size: 12px;
    letter-spacing: 0.12em;
    text-transform: uppercase;
    color: mk.$mint-on-light;
}
</style>
