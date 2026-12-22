<script setup lang="ts">
// Launch article for Virtual Patching and Countermeasures.
//
// Marketing surface: describes the shape of the evaluation and the products
// that come out of it, never how any of it is produced. Authorship is the
// Vulnesis Team.
import MkBand from '@/components/marketing/mk-band.vue'
import MkCta from '@/components/marketing/mk-cta.vue'
import MkHero from '@/components/marketing/mk-hero.vue'
import SeoPageLayout from '@/components/SeoPageLayout.vue'
import { articles } from '@shared/articles'
import { useGA4 } from '@shared/ga4-client'
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import MarketingShowcase, { type ShowcaseShot } from '@/components/marketing/marketing-showcase.vue'

const virtualPatchingShots: ShowcaseShot[] = [
    { name: 'virtual-patching-spot-v2', width: 2400, height: 1688, alt: 'The Virtual Patches tab of the Virtual Patching page in the Resolve Platform. Format groups for the edge, the sensor and the web server sit above a searchable list of blocking rules, with one Suricata rule open to show what it catches, how to start it safely, its confidence and false positive risk, and buttons to add it to the cart, copy it or download it.' },
]
const article = articles.find(a => a.slug === `announcing-virtual-patching`)

const ga4 = useGA4()
const router = useRouter()
const heroCopied = ref(false)

function copyInstall() {
    navigator.clipboard.writeText('curl -fsSL https://cli.vulnes.is/install.sh | sh')
    heroCopied.value = true
    setTimeout(() => { heroCopied.value = false }, 2000)
    ga4.trackInteraction('cli_install_copied', 'engagement', 'article_virtual_patching_launch')
}

const openDemo = () => {
    ga4.trackInteraction('demo_dialog_opened', 'engagement', 'article_virtual_patching_launch')
    router.push('/request-a-demo')
}

const trackVdbCta = () => {
    ga4.trackInteraction('vdb_api_cta_clicked', 'engagement', 'article_virtual_patching_launch')
}

const audienceWins = [
    {
        icon: 'mdi-server-network',
        eyebrow: 'Platform and network operations',
        title: 'Something to deploy before the deploy window',
        body: 'A critical advisory lands on a Friday. The fix needs a release. What you can do today is put a rule in front of it, and now that rule already exists, written for the sensor or the edge you already run.',
    },
    {
        icon: 'mdi-monitor-dashboard',
        eyebrow: 'SOC detection engineering',
        title: 'A starting point, not a blank editor',
        body: 'The detections you have not written yet are the ones tied to vulnerabilities nobody has exploited near you. These arrive with the exploit attached, so you tune from evidence rather than from a paragraph of prose.',
    },
    {
        icon: 'mdi-clipboard-check-outline',
        eyebrow: 'Risk, GRC and audit',
        title: 'An exception with a real control behind it',
        body: 'A deployed rule with named coverage limits is a far stronger artifact than a promise to patch next quarter, and it is the artifact an auditor asks for when a remediation deadline slips.',
    },
]

const howSteps = [
    {
        num: '1',
        title: 'We already hold the exploits',
        body: 'Vulnesis collects every proof of concept, exploit script and weaponised payload published for a vulnerability, from roughly twenty five sources. Until now that was the end of the road: you could read the exploit and nothing more happened.',
    },
    {
        num: '2',
        title: 'The Vulnesis Team evaluates each one',
        body: 'For every exploit we answer one question: where can this actually be caught? Some leave a signature on the wire, in a request an edge or a sensor can inspect. Some act only on the device, leaving a process, a file, a key or a payload in memory. Some do both. Some leave nothing observable at all.',
    },
    {
        num: '3',
        title: 'That answer decides the format',
        body: 'An exploit carried in an HTTP request admits a WAF rule. One speaking a raw protocol admits a packet signature and not a WAF rule. A local privilege escalation admits neither, and admits a Sigma rule instead. We build what the exploit actually supports and nothing else.',
    },
    {
        num: '4',
        title: 'And when the answer is nothing, we say so',
        body: 'A logic flaw with no signature, an authenticated action indistinguishable from ordinary use, a proof of concept too thin to build from: these are recorded as admitting no defence. A rule that never fires reads to a customer as coverage they do not have, which is worse than telling them there is none.',
    },
]

const blockFormats = [
    ['Snort', 'The sensors already watching your north-south traffic'],
    ['Suricata', 'Application-layer aware rules using Suricata’s own protocol parsers'],
    ['ModSecurity', 'SecRule directives in an id range that cannot shadow the OWASP Core Rule Set'],
    ['nginx', 'A snippet included inside an existing server block, never its own context'],
    ['AWS WAF', 'One WAFv2 Rule object that merges into your WebACL instead of replacing it'],
    ['Cloudflare WAF', 'One expression in the Rules language, ready for a custom rule'],
    ['Layer 7 regex', 'The underlying pattern, checked so hostile input cannot turn it into a denial of service'],
]

const detectFormats = [
    ['Sigma', 'Splunk, Microsoft Sentinel, Elastic Security, IBM QRadar, and anything else that converts Sigma'],
    ['YARA', 'Any YARA-capable EDR, for files on disk and for memory'],
    ['STIX 2.1', 'OpenCTI, MISP, Cortex XSOAR, Tines, and any TAXII consumer'],
    ['OpenIOC', 'Host sweeps, with real artifact terms rather than free text'],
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
            meta="9 September 2026"
            lede="Knowing an exploit exists for your vulnerability has never been the hard part. The hard part is the weeks between that and a patch reaching production. Vulnesis now evaluates every exploit it ingests for where the attack can actually be caught, and builds the defence that fits: a blocking rule at the edge, a detection on the endpoint, or an honest statement that this one admits neither."
        >
            <template #title>
                Every exploit we hold is now a defence you can deploy.<br>
                <em>Virtual Patching and Countermeasures are live.</em>
            </template>
            <template #actions>
                <RouterLink
                    to="/resolve/register"
                    class="mk-hero-btn mk-hero-btn--mint"
                    @click="trackVdbCta"
                >
                    Get a Free API Key
                </RouterLink>
                <button
                    type="button"
                    class="mk-hero-btn mk-hero-btn--sand get-demo"
                    @click="openDemo"
                >
                    Request a demo
                </button>
            </template>
        </MkHero>

        <!-- Product screenshots -->
        <MarketingShowcase
            id="in-the-console"
            :shots="virtualPatchingShots"
            tone="sand"
        />

        <MkBand
            class="why"
            :wrap="false"
        >
            <div class="mk-wrap">
                <div class="stats">
                    <div class="stats__item">
                        <span class="mk-stat">11</span>
                        <span class="stats__label">Output formats across both families</span>
                    </div>
                    <div class="stats__item">
                        <span class="mk-stat">2</span>
                        <span class="stats__label">Lanes: block at the edge · detect on the device</span>
                    </div>
                    <div class="stats__item">
                        <span class="mk-stat">25+</span>
                        <span class="stats__label">Exploit sources behind every rule</span>
                    </div>
                </div>
            </div>
            <div class="mk-wrap mk-wrap--prose">
                <div class="mk-prose">
                    <h2>The gap nobody owns</h2>
                    <p>
                        Ask a security team what they do about a critical vulnerability with a public exploit
                        and no available patch, and you will usually hear a version of the same answer: someone
                        will write a WAF rule. Sometimes that happens. Usually it does not, because writing one
                        means reading the exploit, working out what it looks like on the wire, and knowing the
                        quirks of whichever product sits at the edge. That is a specialist afternoon per
                        vulnerability, and nobody has one per vulnerability.
                    </p>
                    <p>
                        So the gap sits open. The advisory is triaged, the ticket is filed, the fix is scheduled,
                        and for the weeks in between there is nothing in front of the vulnerable code at all.
                    </p>
                    <p>
                        We were already holding the one thing that closes it. Every exploit published for a
                        vulnerability is in the Vulnesis database, because we collect them for exploit
                        intelligence. What was missing was the step that turns an exploit into something
                        deployable.
                    </p>
                </div>
            </div>
        </MkBand>

        <MkBand
            class="how"
            flush
            :wrap="false"
        >
            <div class="mk-wrap mk-wrap--prose">
                <div class="mk-prose">
                    <h2>How it works</h2>
                </div>
                <ol class="steps">
                    <li
                        v-for="s in howSteps"
                        :key="s.num"
                        class="step"
                    >
                        <span class="step__num">{{ s.num }}</span>
                        <div>
                            <h3 class="step__title">
                                {{ s.title }}
                            </h3>
                            <p class="step__body">
                                {{ s.body }}
                            </p>
                        </div>
                    </li>
                </ol>
            </div>
        </MkBand>

        <MkBand
            tone="ink"
            class="formats"
        >
            <div class="mk-head">
                <p class="mk-ey mk-ey--mint">
                    Formats
                </p>
                <h2 class="mk-h2 mk-h2--on-dark">
                    Two families, eleven formats
                </h2>
            </div>
            <div class="mk-g2 fmt-grid">
                <div>
                    <h3 class="mk-h3 mk-h3--on-dark fmt-title">
                        Virtual patches stop it before it lands
                    </h3>
                    <table class="fmt">
                        <tbody>
                            <tr
                                v-for="row in blockFormats"
                                :key="row[0]"
                            >
                                <th>{{ row[0] }}</th>
                                <td>{{ row[1] }}</td>
                            </tr>
                        </tbody>
                    </table>
                </div>
                <div>
                    <h3 class="mk-h3 mk-h3--on-dark fmt-title">
                        Countermeasures catch it once it has
                    </h3>
                    <table class="fmt">
                        <tbody>
                            <tr
                                v-for="row in detectFormats"
                                :key="row[0]"
                            >
                                <th>{{ row[0] }}</th>
                                <td>{{ row[1] }}</td>
                            </tr>
                        </tbody>
                    </table>
                </div>
            </div>
            <p class="mk-body mk-body--on-dark mk-body--lead fmt-note">
                Each one is written for its own target rather than translated into it, and checked
                against that target's own rules before it is published. The failures that matter most
                are the quiet ones: a rule the tool accepts and then never matches on. Those are what
                we check for hardest.
            </p>
        </MkBand>

        <MkBand class="audience">
            <div class="mk-head">
                <p class="mk-ey">
                    Audience
                </p>
                <h2 class="mk-h2">
                    Who this is for
                </h2>
            </div>
            <div class="mk-g3">
                <div
                    v-for="w in audienceWins"
                    :key="w.title"
                    class="mk-card"
                >
                    <VIcon
                        :icon="w.icon"
                        size="22"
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

        <MkBand
            class="use"
            flush
            :wrap="false"
        >
            <div class="mk-wrap mk-wrap--prose">
                <div class="mk-prose">
                    <h2>Three ways to use it</h2>
                    <p>
                        <strong>On the finding.</strong> Every finding in the Resolve Platform now has a Defence tab.
                        It lists what can be deployed for that vulnerability, in which mode it is safe to start,
                        and what it will not catch.
                    </p>
                    <p>
                        <strong>As a feed.</strong> Curate the rules you want, publish, and point your sensor,
                        your edge or your SIEM at the URL. It fetches the file it expects with a checksum beside
                        it. Rules you are not ready to enforce publish inert and switch on when you are.
                    </p>
                    <p>
                        <strong>From the command line.</strong> The CLI hands you any rule in its native
                        format, named the way its tool wants it.
                    </p>
                </div>
                <div class="cli">
                    <pre class="mk-term"><code>vulnesis vdb virtual-patches get CVE-2021-44228 --format modsecurity -o modsec.conf
vulnesis vdb countermeasures get CVE-2021-44228 --format sigma -o rules.yml</code></pre>
                    <button
                        type="button"
                        class="mk-btn mk-btn--line"
                        @click="copyInstall"
                    >
                        {{ heroCopied ? 'Copied' : 'Copy the CLI installer' }}
                    </button>
                </div>
            </div>
        </MkBand>

        <MkBand
            tone="sand"
            class="honest"
            :wrap="false"
        >
            <div class="mk-wrap mk-wrap--prose">
                <div class="mk-prose">
                    <h2>What we will always tell you</h2>
                    <ul>
                        <li>Every rule states the mode it is safe to start in. If we think it could misfire, it arrives recommending log only, and says why.</li>
                        <li>Every rule states what it does not cover, including evasions and variants it would miss.</li>
                        <li>A virtual patch is a control, not a fix, and a detection is not a prevention. Both buy you time to patch properly. Neither replaces patching.</li>
                        <li>Where an exploit admits no defence, we record that rather than publishing something that would never fire.</li>
                    </ul>
                </div>
            </div>
        </MkBand>

        <MkCta
            eyebrow="Pro plan and above"
            location="article_virtual_patching_launch"
            lede="Virtual Patching and Countermeasures are included from Pro, in the Resolve Platform, the API and the CLI. The count of what exists for any vulnerability is visible on every plan, because knowing a defence is available for something you are running is a safety message and not a paid feature."
        >
            <template #title>
                Available <em>now</em>
            </template>
            <template #actions>
                <RouterLink
                    to="/features/virtual-patching"
                    class="mk-cta__btn mk-cta__btn--sand"
                >
                    Virtual Patching
                </RouterLink>
                <RouterLink
                    to="/features/countermeasures"
                    class="mk-cta__btn mk-cta__btn--ghost"
                >
                    Countermeasures
                </RouterLink>
                <RouterLink
                    to="/pricing"
                    class="mk-cta__btn mk-cta__btn--ghost"
                >
                    Pricing
                </RouterLink>
            </template>
        </MkCta>
    </SeoPageLayout>
</template>

<style scoped lang="scss">
@use "@styles/marketing" as mk;

@include mk.all;
@include mk.prose;

.mk-prose strong { font-weight: 600; }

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

// ── Steps ─────────────────────────────────────────────
.steps {
    list-style: none;
    margin: 0;
    padding: 0;
    display: grid;
    gap: 14px;
}

.step {
    display: grid;
    grid-template-columns: 40px minmax(0, 1fr);
    gap: 16px;
    padding: 22px;
    border-radius: 14px;
    background: var(--vx-white);
    border: 1px solid mk.$hair-soft;
}

.step__num {
    font-family: mk.$display;
    font-size: 34px;
    line-height: 1;
    color: mk.$mint-on-light;
}

.step__title {
    margin: 0 0 6px;
    font-size: 16px;
    font-weight: 600;
    color: var(--vx-ink);
}

.step__body {
    margin: 0;
    font-size: 15px;
    line-height: 1.6;
    color: var(--vx-fg-muted);
}

// ── Formats (ink) ─────────────────────────────────────
.fmt-grid { gap: 40px; }

.fmt-title { margin-top: 0; }

.fmt {
    width: 100%;
    border-collapse: collapse;

    th,
    td {
        padding: 12px 0;
        border-top: 1px solid var(--vx-hairline-on-dark);
        text-align: left;
        vertical-align: top;
        font-size: 15px;
        line-height: 1.55;
    }

    th {
        width: 34%;
        padding-right: 16px;
        font-family: mk.$mono;
        font-size: 13px;
        font-weight: 400;
        color: var(--vx-mint);
    }

    td { color: mk.$on-dark-body; }
}

.fmt-note {
    max-width: 720px;
    margin-top: 32px;
}

// ── Cards ─────────────────────────────────────────────
.card-icon {
    display: block;
    margin-bottom: 14px;
    color: var(--vx-mint-strong);
}

// ── CLI ───────────────────────────────────────────────
.cli {
    display: grid;
    gap: 14px;
    justify-items: start;

    pre { margin: 0; width: 100%; white-space: pre; }

    code { font-family: mk.$mono; }
}
</style>
