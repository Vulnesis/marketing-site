<script setup lang="ts">
// Public marketing page. Describes WHAT countermeasures are and HOW the
// Vulnesis Team decides what to build, never how any of it is produced.
//
// The page is built around the evidence an exploit leaves on a host: a trace in
// the hero, then a flow from format to the tool it loads into to what you can do
// with it. Static on purpose, with no scroll effects.
import DefenceFormatMark from '@/components/defences/DefenceFormatMark.vue'
import MarketingShowcase, { type ShowcaseShot } from '@/components/marketing/marketing-showcase.vue'
import MkBand from '@/components/marketing/mk-band.vue'
import MkCta from '@/components/marketing/mk-cta.vue'
import MkHero from '@/components/marketing/mk-hero.vue'
import SeoPageLayout from '@/components/SeoPageLayout.vue'
import { detectionFormat, formatsForLane } from '@/shared/detection-formats'
import { useGA4 } from '@shared/ga4-client'
import { onMounted, onUnmounted } from 'vue'
import { DOCS } from '@/shared/docs-links'

const countermeasureShots: ShowcaseShot[] = [
    { name: 'countermeasures-catalogue-spot-v2', width: 2400, height: 1688, alt: 'The Countermeasures page in the Resolve Platform. Four format groups (Sigma, YARA, STIX 2.1, OpenIOC) sit above a searchable rule list, with one YARA rule open to show its confidence, what it catches, how to start it safely, and Add to the cart, Copy rule and Download buttons.' },
    { name: 'countermeasures-yara-spot-v2', width: 2400, height: 1688, alt: 'The YARA Rules tab of Countermeasures. A searchable list of YARA rules sits beside the open rule, which shows its source repository, the CVE it is linked to, its author and source file, the rule text, and an Add to the cart button.' },
]
const ga4 = useGA4()

onMounted(() => {
    ga4.trackPageView('/features/countermeasures')

    const script = document.createElement('script')

    script.type = 'application/ld+json'
    script.textContent = JSON.stringify({
        '@context': 'https://schema.org',
        '@type': 'WebPage',
        '@id': 'https://www.vulnes.is/features/countermeasures#webpage',
        name: 'Countermeasures',
        description:
            'Detection content built from real exploits, in Sigma, YARA, STIX 2.1 and OpenIOC. For the vulnerabilities nothing at the edge can see.',
        url: 'https://www.vulnes.is/features/countermeasures',
        isPartOf: { '@id': 'https://www.vulnes.is/#website' },
        about: ['Detection engineering', 'Sigma rules', 'YARA rules', 'Threat intelligence', 'Indicators of compromise'],
    })
    document.head.appendChild(script)
})

onUnmounted(() => {
    const script = document.head.querySelector('script[type="application/ld+json"]')

    if (script) script.remove()
})

const trackCta = (action: string): void => {
    ga4.trackEvent('cta_click', { button_location: 'countermeasures_page', action })
}

const trackCrossLink = (target: string): void => {
    ga4.trackInteraction('cross_link_click', 'navigation', target)
}

const formats = formatsForLane('detect')

// What one exploit can leave behind, and the format that catches each trace. The
// time is a placeholder: the page promises the shape of the evidence, not a timeline.
const trace = [
    { event: 'process spawned', detail: '[PARENT] → [CHILD]', feedType: 'SIGMA' },
    { event: 'file written', detail: '[PATH]', feedType: 'YARA' },
    { event: 'payload resident in memory', detail: '[STRING]', feedType: 'YARA' },
    { event: 'key set', detail: '[KEY]', feedType: 'OPENIOC' },
    { event: 'outbound connection', detail: '[HOST]:[PORT]', feedType: 'STIX' },
].map(t => ({ ...t, format: detectionFormat(t.feedType)! }))

const flow = [
    { feedType: 'SIGMA', into: 'SIEM: Splunk, Microsoft Sentinel, Elastic Security, IBM QRadar, or any Sigma-capable SIEM', outcome: 'Alert on it' },
    { feedType: 'YARA', into: 'Endpoint: any YARA-capable EDR, and memory scans', outcome: 'Retro-hunt' },
    { feedType: 'STIX', into: 'Threat platforms and automation: OpenCTI, MISP, Cortex XSOAR, Tines', outcome: 'Pivot on indicators' },
    { feedType: 'OPENIOC', into: 'Host sweep tooling that reads OpenIOC documents', outcome: 'Sweep your hosts' },
].map(r => ({ ...r, format: detectionFormat(r.feedType)! }))

const steps = [
    {
        num: '1',
        title: 'We obtain the exploit',
        body: 'Every proof of concept, exploit script and weaponised payload published for a vulnerability is collected into the Vulnesis vulnerability database, from roughly twenty five sources.',
    },
    {
        num: '2',
        title: 'The Vulnesis Team evaluates it',
        body: 'One question is answered about each exploit: where can this actually be caught? Many leave nothing on the wire and act only on the device.',
    },
    {
        num: '3',
        title: 'That answer decides the format',
        body: 'Behaviour on a host is a Sigma rule. Content in a file or in memory is a YARA rule. Infrastructure the exploit reaches out to is an indicator your platform can pivot on.',
    },
    {
        num: '4',
        title: 'We build only what fits, and check it loads',
        body: `Each rule is validated against its target's rules before it is published. The failures that matter most are the quiet ones, where a rule converts cleanly and then matches nothing.`,
    },
]

const audiences = [
    {
        title: 'SOC detection engineering',
        body: 'A starting point for the detections tied to vulnerabilities your organisation carries, with the exploit attached so you can tune from evidence.',
    },
    {
        title: 'Threat hunting and incident response',
        body: 'A CVE lands and the question is whether it has already been used against you. A YARA rule and a set of indicators is a retro-hunt you can run this afternoon.',
    },
    {
        title: 'Threat intelligence teams',
        body: 'A bundle you import into the platform you already run, with the vulnerability and the indicators related to each other.',
    },
    {
        title: 'Endpoint and platform security',
        body: 'Coverage for what the network never sees: local privilege escalation, an exploit that only fires after the file is opened, anything downstream of a VPN.',
    },
]

const honesty = [
    'Every rule states how likely it is to misfire, and what a false positive would look like.',
    'Every rule states what it does not cover, including the variants it would miss.',
    'Detection is not prevention. These tell you it happened, which is valuable but is not the same as stopping it.',
]
</script>

<template>
    <SeoPageLayout
        title="Countermeasures: detection content for the exploits nothing at the edge can see"
        description="Sigma, YARA, STIX 2.1 and OpenIOC built from the real exploits published for your vulnerabilities, for your SIEM, your EDR and your threat platform."
        keywords="detection engineering, Sigma rules, YARA rules, STIX 2.1, OpenIOC, indicators of compromise, SIEM detection content, threat hunting, EDR"
    >
        <div class="cm">
            <MkHero
                eyebrow="Countermeasures · Detect on the host"
                lede="A local privilege escalation, a weaponised document, a payload that only unpacks in memory. No firewall rule will ever see them. The endpoint and the log can, and turning that into an alert takes a detection somebody has to write. Vulnesis writes it from the exploit itself."
                :docs-href="DOCS.virtualPatchingFeeds"
                docs-label="Detection rule docs"
                docs-track="docs_countermeasures"
            >
                <template #title>
                    Some exploits never touch a network <em>you can inspect.</em>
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
                        to="/features/virtual-patching"
                        class="mk-hero-btn mk-hero-btn--mint"
                        @click="trackCrossLink('virtual-patching')"
                    >
                        See the blocking side →
                    </RouterLink>
                </template>
                <template #visual>
                    <div class="cm-trace">
                        <p class="cm-trace__head">
                            What one exploit leaves behind
                        </p>
                        <ul class="cm-trace__list">
                            <li
                                v-for="t in trace"
                                :key="t.event"
                                class="cm-trace__row"
                            >
                                <span class="cm-trace__line">
                                    <span class="cm-trace__time">[hh:mm:ss]</span> {{ t.event }}<br>
                                    <span class="cm-trace__detail">{{ t.detail }}</span>
                                </span>
                                <span class="cm-trace__pill">
                                    <DefenceFormatMark
                                        :feed-type="t.feedType"
                                        :size="24"
                                        variant="solid"
                                        round
                                    />
                                    {{ t.format.name }}
                                </span>
                            </li>
                        </ul>
                    </div>
                </template>
            </MkHero>

            <MarketingShowcase
                id="in-the-console"
                :shots="countermeasureShots"
                tone="sand"
            />

            <MkBand id="flow">
                <h2 class="mk-h2">
                    From exploit to alert
                </h2>
                <p class="mk-lede">
                    Each kind of evidence becomes a different format, loads into a different tool and answers a
                    different question.
                </p>
                <div class="cm-flow__head">
                    <span class="cm-flow__col cm-flow__col--a">Format</span>
                    <span class="cm-flow__col cm-flow__col--b">Loads into</span>
                    <span class="cm-flow__col cm-flow__col--c">You can</span>
                </div>
                <ul class="cm-flow">
                    <li
                        v-for="r in flow"
                        :key="r.feedType"
                        class="cm-flow__row"
                    >
                        <span class="cm-flow__col cm-flow__col--a cm-flow__format">
                            <DefenceFormatMark
                                :feed-type="r.feedType"
                                :size="40"
                                variant="solid"
                            />
                            {{ r.format.name }}
                        </span>
                        <span class="cm-flow__col cm-flow__col--b cm-flow__into">
                            <span
                                class="cm-flow__arrow"
                                aria-hidden="true"
                            >→</span>{{ r.into }}
                        </span>
                        <span class="cm-flow__col cm-flow__col--c cm-flow__out">
                            <span
                                class="cm-flow__arrow"
                                aria-hidden="true"
                            >→</span>
                            <span class="cm-flow__outcome">{{ r.outcome }}</span>
                        </span>
                    </li>
                </ul>
            </MkBand>

            <MkBand id="formats">
                <h2 class="mk-h2">
                    Four formats for four kinds of evidence
                </h2>
                <p class="mk-lede">
                    Bracketed values stand in for the exploit's own.
                </p>
                <div class="cm-cards mk-g4">
                    <article
                        v-for="f in formats"
                        :key="f.feedType"
                        class="cm-card"
                    >
                        <!-- External brand color: each format's mark colour comes from detection-formats.ts -->
                        <header
                            class="cm-card__band"
                            :style="{ background: f.color }"
                        >
                            <h3>{{ f.name }}</h3>
                            <span class="cm-card__mono">{{ f.mono }}</span>
                        </header>
                        <div class="cm-card__body">
                            <p class="cm-card__native">
                                {{ f.native }}
                            </p>
                            <p class="cm-card__text">
                                {{ f.summary }}
                            </p>
                            <code class="cm-card__code">{{ f.sample }}</code>
                        </div>
                    </article>
                </div>
            </MkBand>

            <MkBand
                id="evaluation"
                tone="ink"
            >
                <h2 class="mk-h2 mk-h2--on-dark">
                    How we decide what to build
                </h2>
                <p class="mk-lede mk-lede--on-dark">
                    A detection is only worth deploying if it fires on the attack and on very little else.
                    Working out which vulnerabilities admit one is the whole job, done before anything is
                    written.
                </p>
                <ol class="cm-steps">
                    <li
                        v-for="s in steps"
                        :key="s.num"
                    >
                        <div class="cm-step__rail">
                            <span class="cm-step__num">{{ s.num }}</span>
                            <span class="cm-step__line" />
                        </div>
                        <h3 class="cm-step__title">
                            {{ s.title }}
                        </h3>
                        <p class="cm-step__body">
                            {{ s.body }}
                        </p>
                    </li>
                </ol>
            </MkBand>

            <MkBand id="audiences">
                <h2 class="mk-h2">
                    Who reaches for this
                </h2>
                <div class="cm-audiences">
                    <div
                        v-for="a in audiences"
                        :key="a.title"
                    >
                        <h3 class="cm-audiences__title">
                            {{ a.title }}
                        </h3>
                        <p class="cm-audiences__body">
                            {{ a.body }}
                        </p>
                    </div>
                </div>
            </MkBand>

            <MkBand
                id="deploy"
                flush
            >
                <div class="cm-deploy mk-panel">
                    <h2 class="mk-h2 mk-h2--sm">
                        Subscribe to a feed instead of pasting rules
                    </h2>
                    <p class="mk-lede">
                        Curate the detections you want into a feed, publish it, and point your SIEM or your
                        threat platform at the URL. Sigma publishes as a document stream your tooling reads
                        directly. STIX publishes as one bundle. Detections you are not ready to run are
                        published inert and switch on when you are.
                    </p>
                    <p class="mk-lede">
                        You can also take them one at a time. The Resolve Platform, the API and the CLI all hand you the
                        rule body in its native format, named the way its tool wants it.
                    </p>
                    <div class="mk-actions">
                        <RouterLink
                            to="/integrations/stix"
                            class="mk-btn mk-btn--ink"
                            @click="trackCrossLink('stix-integrations')"
                        >
                            See the STIX integrations →
                        </RouterLink>
                    </div>
                </div>
            </MkBand>

            <MkBand
                id="honesty"
                tone="sand"
            >
                <h2 class="mk-h2">
                    What we will always tell you
                </h2>
                <div class="cm-honesty__grid mk-g3">
                    <p
                        v-for="h in honesty"
                        :key="h"
                        class="cm-honesty__item"
                    >
                        {{ h }}
                    </p>
                </div>
            </MkBand>

            <MkCta
                eyebrow="Countermeasures"
                location="countermeasures_bottom"
                :docs-href="DOCS.virtualPatchingFeeds"
                docs-label="Detection rule documentation"
                docs-track="docs_countermeasures_footer"
            >
                <template #title>
                    Detection content for the exploits <em>nothing at the edge can see</em>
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
                        to="/features/virtual-patching"
                        class="mk-cta__btn mk-cta__btn--ghost"
                        @click="trackCrossLink('virtual-patching')"
                    >
                        See the blocking side →
                    </RouterLink>
                </template>
            </MkCta>
        </div>
    </SeoPageLayout>
</template>

<style scoped lang="scss">
@use "@styles/marketing" as mk;

.cm {
    @include mk.root;
    @include mk.all;
}

// :where keeps these resets from outranking the class rules below. Vuetify sets a
// colour on every h1-h6 directly, so each heading names its own colour.
.cm :where(h2, h3) { margin: 0; }
.cm :where(p, ol, ul) { margin: 0; }

// ── Hero: what one exploit leaves on a host, each line tagged with its format ─
.cm-trace {
    padding: 22px 22px 14px;
    border-radius: 16px;
    background: color-mix(in srgb, var(--vx-white) 3%, transparent);
    border: 1px solid color-mix(in srgb, var(--vx-white) 8%, transparent);
    box-shadow: 0 24px 60px color-mix(in srgb, var(--vx-black) 30%, transparent);
    color: var(--vx-bone);
}

.cm-trace__head {
    margin-bottom: 14px;
    font-family: mk.$mono;
    font-size: 12px;
    letter-spacing: 0.12em;
    text-transform: uppercase;
    color: var(--vx-mint);
}

.cm-trace__list { list-style: none; padding: 0; }

.cm-trace__row {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 8px 14px;
    padding: 12px 0;
    border-top: 1px solid var(--vx-hairline-on-dark);
}

.cm-trace__line { flex: 1 1 200px; min-width: 0; font-family: mk.$mono; font-size: 13px; line-height: 1.5; }
.cm-trace__time { color: var(--vx-mint); }
.cm-trace__detail { color: mk.$on-dark-faint; }

.cm-trace__pill {
    flex: none;
    display: inline-flex;
    align-items: center;
    gap: 8px;
    padding: 4px 12px 4px 4px;
    border-radius: 999px;
    background: var(--vx-cream);
    color: var(--vx-ink);
    font-size: 13px;
    font-weight: 500;
}

// ── Flow rows: format, the tool it loads into, what you can do ────────────────
.cm-flow__head {
    display: flex;
    flex-wrap: wrap;
    gap: 8px 16px;
    margin-top: 40px;
    padding-bottom: 10px;
    font-family: mk.$mono;
    font-size: 12px;
    letter-spacing: 0.12em;
    text-transform: uppercase;
    color: mk.$mint-on-light;
}

.cm-flow { list-style: none; padding: 0; border-top: 1px solid var(--vx-ink); }

.cm-flow__row {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 14px 16px;
    padding: 20px 0;
    border-bottom: 1px solid mk.$hair-soft;
}

.cm-flow__col {
    &--a { flex: 1 1 200px; }
    &--b { flex: 2 1 320px; }
    &--c { flex: 1 1 160px; }
}

.cm-flow__format { display: flex; align-items: center; gap: 12px; font-size: 17px; font-weight: 600; color: var(--vx-ink); }

.cm-flow__into,
.cm-flow__out { display: flex; align-items: center; gap: 16px; }

.cm-flow__into { font-size: 15px; line-height: 1.6; color: var(--vx-fg-muted); }
.cm-flow__arrow { flex: none; font-size: 18px; color: mk.$mint-on-light; }

.cm-flow__outcome {
    padding: 6px 16px;
    border-radius: 999px;
    background: var(--vx-ink);
    color: var(--vx-mint);
    font-size: 14px;
    font-weight: 600;
}

// ── Format cards ──────────────────────────────────────────────────────────────
.cm-cards { margin-top: 40px; }

.cm-card {
    display: flex;
    flex-direction: column;
    overflow: hidden;
    border: 1px solid mk.$hair-soft;
    border-radius: 14px;
    background: var(--vx-white);
}

.cm-card__band {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 18px 22px;
    color: var(--vx-white);

    h3 { font-family: mk.$display; font-size: 30px; font-weight: 400; line-height: 1; color: var(--vx-white); }
}

.cm-card__mono { font-family: mk.$mono; font-size: 15px; opacity: 0.9; }

.cm-card__body { display: flex; flex: 1; flex-direction: column; gap: 12px; padding: 20px 22px 22px; }

.cm-card__native {
    font-family: mk.$mono;
    font-size: 12px;
    letter-spacing: 0.12em;
    text-transform: uppercase;
    color: mk.$mint-on-light;
}

.cm-card__text { flex: 1; font-size: 14px; line-height: 1.6; color: var(--vx-fg-muted); }

.cm-card__code {
    display: block;
    padding: 12px 14px;
    border-radius: 10px;
    background: var(--vx-ink-3);
    font-family: mk.$mono;
    font-size: 12px;
    line-height: 1.55;
    color: var(--vx-bone);
    white-space: pre-wrap;
    overflow-wrap: anywhere;
}

// ── Steps as a timeline, on ink ───────────────────────────────────────────────
.cm-steps {
    list-style: none;
    padding: 0;
    margin-top: 48px;
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
    gap: 32px;

    @media (max-width: mk.$bp-md) { grid-template-columns: repeat(2, minmax(0, 1fr)); }
    @media (max-width: mk.$bp-sm) { grid-template-columns: minmax(0, 1fr); }
}

.cm-step__rail { display: flex; align-items: center; gap: 12px; margin-bottom: 16px; }

.cm-step__num {
    flex: none;
    display: grid;
    place-items: center;
    width: 40px;
    height: 40px;
    border-radius: 999px;
    background: var(--vx-mint);
    color: var(--vx-ink);
    font-family: mk.$mono;
    font-size: 14px;
    font-weight: 500;
}

.cm-step__line { flex: 1; height: 1px; background: mk.mint(40%); }
.cm-step__title { margin-bottom: 8px; font-size: 17px; font-weight: 600; color: var(--vx-cream); }
.cm-step__body { font-size: 15px; line-height: 1.6; color: mk.$on-dark-body; }

// ── Audiences ─────────────────────────────────────────────────────────────────
.cm-audiences {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 36px 56px;
    margin-top: 40px;

    @media (max-width: mk.$bp-sm) { grid-template-columns: minmax(0, 1fr); }
}

.cm-audiences__title { margin-bottom: 10px; font-family: mk.$display; font-size: 30px; font-weight: 400; line-height: 1.1; color: var(--vx-ink); }
.cm-audiences__body { max-width: 56ch; font-size: 15px; line-height: 1.6; color: var(--vx-fg-muted); }

// ── Deploy panel ──────────────────────────────────────────────────────────────
.cm-deploy .mk-lede { margin-top: 18px; }

// ── Honesty, on the sand wash ─────────────────────────────────────────────────
.cm-honesty__grid { margin-top: 40px; }

.cm-honesty__item {
    padding-top: 18px;
    border-top: 1px solid var(--vx-ink);
    font-size: 16px;
    line-height: 1.65;
    color: var(--vx-ink);
}
</style>
