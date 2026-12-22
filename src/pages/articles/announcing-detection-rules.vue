<script setup lang="ts">
import MkBand from '@/components/marketing/mk-band.vue'
import MkCta from '@/components/marketing/mk-cta.vue'
import MkHero from '@/components/marketing/mk-hero.vue'
import SeoPageLayout from '@/components/SeoPageLayout.vue'
import { articles } from '@shared/articles'
import { useGA4 } from '@shared/ga4-client'
import { ref } from 'vue'
import { useRouter } from 'vue-router'

const detectionRulesScreenshot = 'https://vulnes.is/marketing/images/virtual-patching-spot-v2-light.webp'

const article = articles.find(a => a.slug === `announcing-detection-rules`)

const ga4 = useGA4()
const router = useRouter()
const heroCopied = ref(false)

function copyInstall() {
    navigator.clipboard.writeText('curl -fsSL https://cli.vulnes.is/install.sh | sh')
    heroCopied.value = true
    setTimeout(() => { heroCopied.value = false }, 2000)
    ga4.trackInteraction('cli_install_copied', 'engagement', 'article_detection_rules_launch')
}

const openDemo = () => {
    ga4.trackInteraction('demo_dialog_opened', 'engagement', 'article_detection_rules_launch')
    router.push('/request-a-demo')
}

const trackVdbCta = () => {
    ga4.trackInteraction('vdb_api_cta_clicked', 'engagement', 'article_detection_rules_launch')
}

const audienceWins = [
    {
        icon: 'mdi-monitor-shimmer',
        eyebrow: 'For SOC engineers',
        title: 'Stop hand-mapping CVEs to rules',
        body: 'The daily grind of "a CVE landed in our findings. Is there a Snort rule for it? A YARA signature?" becomes a lookup. Vulnesis correlates the rules to the CVEs in your findings automatically, so the shift starts with a ranked list instead of an hour of googling rule IDs.',
    },
    {
        icon: 'mdi-shield-alert-outline',
        eyebrow: 'For AppSec',
        title: 'An answer for the vuln you cannot patch',
        body: 'Some findings have no fix: the package has no safe version, the upgrade is blocked, the vendor is gone. Detection rules are the honest next move (block or alert on the exploit traffic, hunt for the payload on disk), and Vulnesis hands you the exact rules, cross-referenced against Safe Harbour so you know when detection is the best you can do.',
    },
    {
        icon: 'mdi-file-code-outline',
        eyebrow: 'For detection engineers',
        title: 'A searchable, raw-text rule catalog',
        body: 'Every indexed Snort and YARA rule with its full parse (action, protocol, flow, classtype, signature severity, affected products, MITRE technique and tactic IDs) plus the raw text, one click or one API call from deployment into your own IDS or hunt pipeline.',
    },
]

const howSteps = [
    {
        num: 1,
        title: 'Your findings, correlated',
        body: 'Every CVE in your scanner findings is checked against the rule index. The correlated view shows only rules that matter to your estate (with the matched CVE, the rule source, and when it was created) instead of a firehose of everything.',
    },
    {
        num: 2,
        title: 'Three sources, one parse',
        body: 'Rules come from the Snort community ruleset, Emerging Threats, and Vulnesis\'s own research, normalized into one schema: action, protocol, addresses and ports, flow, classtype, confidence, signature severity, affected products, attack targets, and MITRE ATT&CK technique and tactic IDs.',
    },
    {
        num: 3,
        title: 'Ranked by real exposure',
        body: 'Each matched CVE carries its Threat Exposure Score (aggregated from 20+ enrichment sources including EPSS, CESS, CISA KEV, CrowdSec sightings, Shadowserver, ExploitDB, Metasploit and Nuclei) and its Safe Harbour status, so the rules covering exploited-and-unpatchable findings float to the top.',
    },
]

const ruleAnatomy = [
    { source: 'Snort / Suricata',  body: 'Network IDS/IPS rules: block or alert on exploit traffic at the wire. Deploy in Snort or Suricata; every rule ships its raw text plus the parsed msg, flow, classtype and direction so you can audit before you load it.' },
    { source: 'YARA',              body: 'Threat-hunting signatures: scan files and memory for the payloads and implants a CVE\'s exploitation leaves behind. The catalog indexes hundreds of signatures matched to the CVEs they hunt.' },
    { source: 'mitreTechIds',      body: 'Every rule carries the MITRE ATT&CK techniques and tactics it detects, so coverage maps straight onto the framework your SOC already reports against.' },
    { source: 'x_threatExposure',  body: 'The per-CVE exposure level from CRITICAL (active exploitation or wormable with weaponised tools in the wild) down to NONE, the ranking signal that decides which rules deserve deployment tonight.' },
]

const surfaces = [
    { command: 'Your Correlated Rules', trigger: 'Resolve Platform · free',  icon: 'mdi-link-variant',      description: 'Every authenticated account sees the rules correlated to its own findings (matched CVE, source, Safe Harbour status and created date) the moment scan results land.' },
    { command: 'Rule Catalog',          trigger: 'Resolve Platform · Pro',   icon: 'mdi-book-search-outline', description: 'Pro, Business and Enterprise accounts search the full indexed catalog of Snort and YARA rules (by CVE, rule name or message) with the complete parse and raw text on every entry.' },
    { command: '/vulnetix:detection-rules', trigger: 'Agent',       icon: 'mdi-robot-outline',      description: 'The Strix agent skill generates the full detection package for a CVE (Snort/Suricata rules, YARA signatures, Nuclei templates and traffic filters), and it is capability-aware: no Snort installed means no Snort output.' },
]

const surfacesNote = 'The Resolve Platform surfaces Snort and YARA today; Nuclei templates and traffic-filter rules ship through the CLI and agent skill, alongside vulnesis vdb exploits which returns the whole exploit-intelligence picture (Metasploit, ExploitDB, PoCs, sightings) for any CVE in one JSON document.'

const comparisonRows = [
    { tool: 'Manual CVE-to-rule mapping', coverage: 'Whatever the analyst finds before the shift ends', context: 'None: the CVE and the rule live in different tabs', effort: 'Hours per incident, repeated forever' },
    { tool: 'Raw ET / community feeds',   coverage: 'Everything, relevant or not', context: 'No link to your findings, your packages, or exploitability', effort: 'Your SOC filters the firehose' },
    { tool: 'SIEM content packs',         coverage: 'Vendor-selected detections', context: 'Generic: not correlated to your scanner results', effort: 'Licence-gated, opaque coverage' },
    { tool: 'Vulnesis Detection Rules',   coverage: 'Snort + YARA from three sources, indexed and parsed', context: 'Correlated to the CVEs in your findings, ranked by threat exposure, cross-referenced with Safe Harbour', effort: 'A lookup: console, API, CLI or agent', isUs: true },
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
            meta="10 May 2026"
            lede="The Vulnesis VDB now correlates Snort and YARA detection rules to the CVEs in your findings: sourced from the Snort community, Emerging Threats and Vulnesis research, parsed into one schema, mapped to MITRE ATT&CK, and ranked by real-world threat exposure. When a finding has no safe version to upgrade to, the rule that detects its exploitation is your best mitigation. Now it finds you."
        >
            <template #title>
                Detection Rules are live.<br><em>Patch what you can. Detect what you can't.</em>
            </template>
            <template #actions>
                <RouterLink
                    to="/resolve/virtual-patching"
                    class="mk-hero-btn mk-hero-btn--mint"
                >
                    Open Detection Rules
                </RouterLink>
                <RouterLink
                    to="/resolve/register"
                    class="mk-hero-btn mk-hero-btn--sand"
                >
                    Register (FREE API key)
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
                    <span class="mk-stat">2</span>
                    <span class="stats__label">Rule families: Snort/Suricata · YARA</span>
                </div>
                <div class="stats__item">
                    <span class="mk-stat">3</span>
                    <span class="stats__label">Sources: Vulnesis · Emerging Threats · Snort community</span>
                </div>
                <div class="stats__item">
                    <span class="mk-stat">20+</span>
                    <span class="stats__label">Enrichment sources behind the exposure ranking</span>
                </div>
            </div>
            <figure class="fig">
                <div class="mk-frame fig__frame">
                    <img
                        v-zoom-image
                        :src="detectionRulesScreenshot"
                        alt="The Virtual Patches tab of the Virtual Patching page in the Resolve Platform. Format groups for the edge, the sensor and the web server sit above a searchable list of blocking rules, with one Suricata rule open to show what it catches, how to start it safely, its confidence and false positive risk, and buttons to add it to the cart, copy it or download it."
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
                    The Virtual Patching page, where detection rules now live: every rule with what it
                    catches, its confidence and how to start it safely, so "is there a detection for this?" is
                    answered before anyone asks.
                </figcaption>
            </figure>
        </MkBand>

        <!-- ─── Why this matters ──────────────────────────────────────────── -->
        <MkBand>
            <div class="mk-head">
                <p class="mk-ey">
                    Why this matters
                </p>
                <h2 class="mk-h2 mk-h2--narrow">
                    The gap between "we know" and "we'd notice."
                </h2>
                <p class="mk-lede">
                    Vulnerability management tells you what is exposed. Detection engineering tells you when someone
                    tries. In most organisations those are different teams, different tools and different data. The
                    CVE that can't be patched this quarter falls into the gap between them. Correlating detection
                    rules to your actual findings closes it.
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

        <!-- ─── How it works ──────────────────────────────────────────────── -->
        <MkBand tone="ink">
            <div class="mk-head">
                <p class="mk-ey mk-ey--mint">
                    How it works
                </p>
                <h2 class="mk-h2 mk-h2--on-dark mk-h2--narrow">
                    From your findings to deployable rules.
                </h2>
            </div>
            <div class="mk-g4">
                <div
                    v-for="s in howSteps"
                    :key="s.num"
                    class="mk-card mk-card--dark"
                >
                    <div class="step-num">
                        {{ s.num }}
                    </div>
                    <h3 class="mk-card__title">
                        {{ s.title }}
                    </h3>
                    <p class="mk-card__desc">
                        {{ s.body }}
                    </p>
                </div>
            </div>
            <p class="mk-body mk-body--lead mk-body--on-dark note">
                The Safe Harbour cross-reference is the part your SOC will feel: when a matched CVE has
                <em>no safe version to upgrade to</em>, the rule is flagged as the <strong>best mitigation</strong>
                and floated to the top. Patching can't fix it, so the detection stops being a nice-to-have and
                becomes the control.
            </p>
        </MkBand>

        <!-- ─── CLI workflow ──────────────────────────────────────────────── -->
        <MkBand>
            <div class="mk-head">
                <p class="mk-ey">
                    In practice
                </p>
                <h2 class="mk-h2 mk-h2--narrow">
                    One command from CVE to rule text.
                </h2>
                <p class="mk-lede">
                    <code>vulnesis vdb snort-rules get</code> pulls every Snort rule linked to a CVE;
                    <code>vulnesis vdb snort-rules list</code> searches across all CVEs with rich filters;
                    <code>vulnesis vdb yara-rules</code> does the same for hunt signatures. Add
                    <code>vulnesis vdb attack-techniques</code> for the ATT&CK chain and
                    <code>vulnesis vdb exploits &lt;id&gt; -o json</code> for the complete exploit-intelligence
                    document. All of it scripts cleanly with <code>-o json</code>.
                </p>
            </div>
            <div class="install">
                <div class="install__meta">
                    <span class="mk-pill">Install the CLI</span>
                    <span class="install__agents">One command. Linux · macOS · WSL.</span>
                </div>
                <div class="install__row">
                    <code class="install__cmd">curl -fsSL https://cli.vulnes.is/install.sh | sh</code>
                    <button
                        class="mk-btn mk-btn--line install__copy"
                        aria-label="Copy install command"
                        @click="copyInstall"
                    >
                        {{ heroCopied ? '✓' : 'Copy' }}
                    </button>
                </div>
            </div>
            <pre class="mk-term term"><code><span class="tline tline--cmd">$ vulnesis vdb snort-rules get CVE-2024-38475</span><br><span class="tline tline--dim">Querying the Vulnesis VDB …</span><br><span class="tline tline--hdr"> SNORT RULES: CVE-2024-38475 </span><br><span class="tline tline--res"> emergingthreats  ET WEB_SPECIFIC_APPS Apache HTTP Server … mod_rewrite   web-application-attack</span><br><span class="tline tline--res"> action alert · flow to_server,established · severity major</span><br><span class="tline tline--res"> ATT&CK T1190 Exploit Public-Facing Application · TA0001 Initial Access</span><br><span class="tline tline--ok">1 rule · raw text included · safe harbour: apache, 2 clean versions available</span></code></pre>
            <p class="mk-body mk-body--lead note">
                Every command supports <code>--format</code> filters and <code>-o/--output</code> for pretty, JSON
                or file output, built for piping into the deployment tooling you already have.
            </p>
        </MkBand>

        <!-- ─── Rule anatomy (sand pull-out) ──────────────────────────────── -->
        <MkBand tone="sand">
            <div class="mk-head">
                <p class="mk-ey">
                    What's in a rule
                </p>
                <h2 class="mk-h2 mk-h2--narrow">
                    Parsed, attributed, and mapped to ATT&CK.
                </h2>
                <p class="mk-lede">
                    A rule you can't audit is a rule you won't deploy. Every entry in the index carries its full parse
                    and provenance, so the review that precedes deployment takes minutes, not a reverse-engineering
                    session.
                </p>
            </div>
            <div class="rows">
                <div
                    v-for="p in ruleAnatomy"
                    :key="p.source"
                    class="rows__row"
                >
                    <span class="rows__key">{{ p.source }}</span>
                    <p class="rows__body">
                        {{ p.body }}
                    </p>
                </div>
            </div>
            <p class="mk-body mk-body--lead note">
                Detection rules complete the loop that starts with <RouterLink to="/articles/announcing-safe-harbour">Safe Harbour</RouterLink>:
                when there is a clean version, Vulnesis recommends the smallest safe upgrade; when there
                isn't, it hands you the rules that watch the door instead. <em>Every finding gets an action</em>,
                even the unpatchable ones.
            </p>

            <div class="mk-actions">
                <RouterLink
                    to="/resolve/register"
                    class="mk-btn mk-btn--ink"
                    @click="trackVdbCta"
                >
                    Register (FREE API key)
                </RouterLink>
                <button
                    class="mk-lk"
                    @click="openDemo"
                >
                    Talk to us about SOC workflows →
                </button>
            </div>
        </MkBand>

        <!-- ─── Where it runs ─────────────────────────────────────────────── -->
        <MkBand>
            <div class="mk-head">
                <p class="mk-ey">
                    Where it runs
                </p>
                <h2 class="mk-h2 mk-h2--narrow">
                    Correlated for everyone. Searchable for Pro.
                </h2>
                <p class="mk-lede">
                    The correlated view is part of every authenticated account. If your findings are in Vulnesis, the
                    rules that cover them are already waiting. The full catalog search and the agent-side rule
                    generation sit above that.
                </p>
            </div>
            <div class="mk-g3">
                <div
                    v-for="item in surfaces"
                    :key="item.command"
                    class="mk-card"
                >
                    <div class="skill__top">
                        <VIcon
                            :icon="item.icon"
                            size="22"
                            class="card-icon card-icon--inline"
                        />
                        <div>
                            <code class="skill__cmd">{{ item.command }}</code>
                            <span class="mk-card__ey skill__trigger">{{ item.trigger }}</span>
                        </div>
                    </div>
                    <p class="mk-card__desc">
                        {{ item.description }}
                    </p>
                </div>
            </div>
            <div class="hooks">
                <VIcon
                    icon="mdi-console"
                    size="20"
                    class="card-icon card-icon--inline"
                />
                <p>{{ surfacesNote }}</p>
            </div>
        </MkBand>

        <!-- ─── How it compares ───────────────────────────────────────────── -->
        <MkBand>
            <div class="mk-head">
                <p class="mk-ey">
                    How it compares
                </p>
                <h2 class="mk-h2 mk-h2--narrow">
                    Correlation is the feature. Everything else has rules.
                </h2>
                <p class="mk-lede">
                    Detection content is not scarce. Emerging Threats alone publishes thousands of rules. What's
                    scarce is knowing which handful cover the CVEs actually present in your estate, how exploited
                    those CVEs are right now, and whether patching was ever an option.
                </p>
            </div>
            <div class="compare__table-wrap">
                <table class="compare-table">
                    <thead>
                        <tr>
                            <th class="compare-table__col-tool">
                                Approach
                            </th>
                            <th>Coverage</th>
                            <th>Context</th>
                            <th>Effort</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr
                            v-for="row in comparisonRows"
                            :key="row.tool"
                            :class="{ 'compare-table__row--us': row.isUs }"
                        >
                            <td class="compare-table__tool">
                                {{ row.tool }}
                            </td>
                            <td>{{ row.coverage }}</td>
                            <td>{{ row.context }}</td>
                            <td>{{ row.effort }}</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <p class="mk-body mk-body--lead note">
                The daily SOC pull gets the same treatment: the <code>/vulnetix:soc-triage</code> agent skill
                cross-references the exposure-ranked queue with your installed dependencies into a P1–P4 action
                list, and <code>/vulnetix:kev-watch</code> tracks CISA and EU KEV additions against your estate
                with their deadlines attached.
            </p>
        </MkBand>

        <!-- ─── What's next ───────────────────────────────────────────────── -->
        <MkBand>
            <div class="mk-head mk-head--last">
                <p class="mk-ey">
                    What's next
                </p>
                <h2 class="mk-h2 mk-h2--narrow">
                    More families. Deeper correlation.
                </h2>
                <p class="mk-lede">
                    The rule index grows continuously as sources publish. Next up: Nuclei templates surfaced in the
                    Resolve Platform alongside Snort and YARA, rule-to-reachability correlation (so a rule covering a CVE your
                    code provably reaches outranks one covering a theoretical import), and one-click export of a
                    correlated rule set for your IDS deployment pipeline. Same index, same correlation, same ranking.
                </p>
            </div>
        </MkBand>

        <MkCta
            eyebrow="Get started"
            location="article_detection_rules_launch"
            secondary-text="Register (FREE API key)"
            secondary-to="/resolve/register"
        >
            <template #title>
                See the rules <em>your findings deserve</em>.
            </template>
            <p class="cta-lede">
                <RouterLink to="/features/community">Free Community</RouterLink> API key. No card. Upload a scan and the correlated view fills itself.
            </p>
            <p class="cta-lede">
                <RouterLink to="/resolve/virtual-patching">Open Detection Rules →</RouterLink>
            </p>
        </MkCta>
    </SeoPageLayout>
</template>

<style lang="scss" scoped>
@use "@styles/marketing" as mk;

@include mk.all;

.mk-head--last { margin-bottom: 0; }

.mk-lede code,
.note code,
.hooks code {
    font-family: mk.$mono;
    font-size: 0.88em;
    padding: 2px 6px;
    border-radius: 6px;
    background: var(--vx-ink-05);
    color: var(--vx-ink);
}

.note {
    max-width: 720px;
    margin-top: 32px;

    a {
        color: mk.$mint-on-light;
        font-weight: 600;
    }
}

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
.fig { margin: 0; }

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
}

// ── Cards ─────────────────────────────────────────────
.card-icon {
    margin-bottom: 12px;
    color: var(--vx-mint-strong);

    &--inline { margin-bottom: 0; flex-shrink: 0; }
}

.mk-card .mk-card__ey { display: block; }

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

.mk-card--dark .mk-card__title { margin-top: 0; }

// ── Install and terminal ──────────────────────────────
.install {
    max-width: 720px;
    margin-bottom: 20px;
}

.install__meta {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 12px;
    margin-bottom: 10px;
}

.install__agents {
    font-size: 14px;
    color: var(--vx-fg-muted);
}

.install__row {
    display: flex;
    align-items: center;
    gap: 12px;
}

.install__cmd {
    flex: 1;
    min-width: 0;
    overflow-x: auto;
    padding: 12px 16px;
    border-radius: 10px;
    font-family: mk.$mono;
    font-size: 14px;
    white-space: nowrap;
    color: var(--vx-bone);
    background: var(--vx-ink-3);
}

.install__copy { flex-shrink: 0; }

.term {
    margin: 0;
    white-space: pre;
}

.tline--cmd { color: var(--vx-cream); }
.tline--dim { color: mk.$on-dark-faint; }
.tline--hdr { color: var(--vx-mint); }
.tline--res { color: mk.$on-dark-body; }
.tline--ok { color: var(--vx-mint-light); }

// ── Catalog ───────────────────────────────────────────
.catalog {
    display: grid;
    grid-template-columns: 220px minmax(0, 1fr);
    gap: 40px;
    align-items: start;

    @media (max-width: mk.$bp-md) { grid-template-columns: minmax(0, 1fr); gap: 24px; }
}

.catalog__count { font-size: 72px; }

.catalog__headline {
    margin: 10px 0 0;
    font-size: 15px;
    line-height: 1.5;
    color: var(--vx-fg-muted);
}

.catalog__groups {
    display: flex;
    flex-direction: column;
    gap: 18px;
}

.catalog__family {
    display: block;
    margin-bottom: 8px;
    font-family: mk.$mono;
    font-size: 12px;
    letter-spacing: 0.12em;
    text-transform: uppercase;
    color: mk.$mint-on-light;
}

.catalog__tiles {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
}

.catalog__tile {
    padding: 6px 12px;
    border-radius: 10px;
    font-family: mk.$mono;
    font-size: 13px;
    color: var(--vx-ink);
    background: var(--vx-white);
    border: 1px solid mk.$hair-soft;
}

// ── Keyed rows ────────────────────────────────────────
.rows {
    max-width: 1040px;
    border-top: 1px solid mk.$hair-soft;
}

.rows__row {
    display: grid;
    grid-template-columns: 10rem 1fr;
    gap: 20px;
    padding: 14px 0;
    border-bottom: 1px solid mk.$hair-soft;

    @media (max-width: mk.$bp-sm) { grid-template-columns: minmax(0, 1fr); gap: 4px; }
}

.rows__key {
    padding-top: 2px;
    font-family: mk.$mono;
    font-size: 13px;
    color: mk.$mint-on-light;
}

.rows__body {
    margin: 0;
    font-size: 15px;
    line-height: 1.6;
    color: var(--vx-fg-muted);
}

button.mk-lk {
    padding: 0;
    border: 0;
    background: none;
    font: inherit;
    font-weight: 600;
    cursor: pointer;
}

// ── Runs in the scan ──────────────────────────────────
.skill__top {
    display: flex;
    align-items: flex-start;
    gap: 12px;
    margin-bottom: 12px;
}

.skill__cmd {
    display: block;
    font-family: mk.$mono;
    font-size: 13px;
    word-break: break-all;
    color: var(--vx-ink);
}

.skill__trigger { margin-top: 4px; }

.hooks {
    display: flex;
    align-items: flex-start;
    gap: 12px;
    max-width: 880px;
    margin-top: 32px;

    p {
        margin: 0;
        font-size: 15px;
        line-height: 1.6;
        color: var(--vx-fg-muted);
    }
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

// ── CTA extras ────────────────────────────────────────
.cta-lede {
    max-width: 640px;
    margin: 18px auto 0;
    font-size: 18px;
    line-height: 1.65;
    color: mk.$on-dark-body;

    a { color: var(--vx-mint); font-weight: 600; }

    code {
        font-family: mk.$mono;
        font-size: 0.88em;
        color: var(--vx-mint);
    }
}
</style>
