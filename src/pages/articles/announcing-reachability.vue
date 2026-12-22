<script setup lang="ts">
import MkBand from '@/components/marketing/mk-band.vue'
import MkCta from '@/components/marketing/mk-cta.vue'
import MkHero from '@/components/marketing/mk-hero.vue'
import SeoPageLayout from '@/components/SeoPageLayout.vue'
import { articles } from '@shared/articles'
import { useGA4 } from '@shared/ga4-client'
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import MarketingShowcase, { type ShowcaseShot } from '@/components/marketing/marketing-showcase.vue'
import { DOCS } from '@/shared/docs-links'
import { VDB_SOURCES } from '@shared/marketing-counts'

const article = articles.find(a => a.slug === `announcing-reachability`)

const reachabilityShots: ShowcaseShot[] = [
    { name: 'sca-spot', width: 2400, height: 1688, alt: 'The Supply chain page in the Resolve Platform. Tiles count open software composition findings and break them out by reachable, fixable, exploitable, malware and end of life. A weekly chart of discoveries sits above the findings table.' },
    { name: 'reachability-finding-spot', width: 2400, height: 1688, alt: 'The Reachability tab of an SCA finding in the Resolve Platform. A diagram links the symbols the vulnerable PyYAML version declares as affected, such as full_load, to the matching calls in your code, and then to the functions those calls are reached from.' },
]
const ga4 = useGA4()
const router = useRouter()
const heroCopied = ref(false)

function copyInstall() {
    navigator.clipboard.writeText('curl -fsSL https://cli.vulnes.is/install.sh | sh')
    heroCopied.value = true
    setTimeout(() => { heroCopied.value = false }, 2000)
    ga4.trackInteraction('cli_install_copied', 'engagement', 'article_reachability_launch')
}

const openDemo = () => {
    ga4.trackInteraction('demo_dialog_opened', 'engagement', 'article_reachability_launch')
    router.push('/request-a-demo')
}

const trackVdbCta = () => {
    ga4.trackInteraction('vdb_api_cta_clicked', 'engagement', 'article_reachability_launch')
}

const audienceWins = [
    {
        icon: 'mdi-account-hard-hat-outline',
        eyebrow: 'For developers',
        title: 'Stop chasing dead findings',
        body: 'Most criticals never reach an execution path in your codebase. Reachability filters those out before they hit your queue. On a mature service the typical drop is 60–90% of "critical" SCA noise, leaving the small set that genuinely need a fix this sprint.',
    },
    {
        icon: 'mdi-shield-lock-outline',
        eyebrow: 'For security teams',
        title: 'Ship audit-grade VEX',
        body: 'When the affected routine isn\'t in the call path you get file-and-line evidence that drops straight into VEX analysis.detail with a defensible vulnerable_code_not_in_execute_path justification. When it is reachable, you get a precise call-site reference to hand the engineer.',
    },
    {
        icon: 'mdi-server-network-outline',
        eyebrow: 'For security vendors',
        title: 'A defensible reachability story without rebuilding the DB',
        body: 'SCA vendors already lose engineering quarters maintaining their own feed. The Vulnesis VDB API lets you skip that work entirely: consolidated CVE intelligence plus per-CVE reachability patterns, served at scale, ready to enrich your existing UI.',
    },
]

const reachabilityLanguageGroups = [
    { family: 'Web',           languages: ['JavaScript', 'TypeScript', 'TSX', 'PHP'] },
    { family: 'Systems',       languages: ['Go', 'Rust', 'C', 'C++'] },
    { family: 'JVM',           languages: ['Java', 'Kotlin', 'Scala'] },
    { family: 'Scripting',     languages: ['Python', 'Ruby', 'Lua', 'Bash'] },
    { family: 'Mobile / .NET', languages: ['Swift', 'C#'] },
]

const reachabilityLanguageCount = reachabilityLanguageGroups.reduce((n, g) => n + g.languages.length, 0)

const reachabilitySteps = [
    {
        num: 1,
        title: 'Precise patterns, pre-computed per CVE',
        body: 'The Vulnesis VDB carries precise detection patterns for every CVE with sufficient advisory and source evidence: affected function names, call-site shapes, file globs, and AST predicates. Ready to use the moment a finding lands.',
    },
    {
        num: 2,
        title: 'Evaluated locally with language-aware grammars',
        body: 'The CLI evaluates the patterns on-device using language-aware grammars for 17 languages. Matches are merged into each finding under x_reachability with file + line evidence, split into direct (your code) and transitive (vendored or fetched dep source) call-sites. Only CVE identifiers leave the host; your source never does.',
    },
    {
        num: 3,
        title: 'Cuts the queue, defends the decision',
        body: 'Developers stop chasing CVEs whose affected routine is nowhere in the call path. Security teams get file-and-line evidence that survives an audit and exports straight to VEX. Two halves of one workflow, fed by one signal.',
    },
]

const vendorPainPoints = [
    {
        source: 'NVD',
        body: 'Authoritative-feed turnaround is measured in weeks, sometimes months. A non-trivial share of CVEs sit without a CPE, CVSS, or actionable payload for an entire quarter. The "national vulnerability database" is no longer the default backbone it once was.',
    },
    {
        source: 'CVE.org',
        body: 'The CNA layer is uneven. A growing portion of records carry no real signal beyond an identifier. The format upgrade to CVE 5 has not, on its own, fixed the editorial bar problem.',
    },
    {
        source: 'GHSA',
        body: 'Despite sitting under GitHub and Microsoft, the catalogue is heavily community-curated. Coverage of private-ecosystem advisories is well-known to be patchy and the editorial bar is inconsistent. It is fine as one of many feeds, but not strong enough to anchor a product.',
    },
    {
        source: 'OSV',
        body: 'A genuinely useful aggregator that exercises almost no curation. Quality of any given record tracks whatever upstream feed contributed it. Builders need a layer above OSV; OSV itself is not that layer.',
    },
    {
        source: 'GCVE',
        body: 'Through mid-2026, barely operational. Promising as a federated model but not a viable production dependency yet.',
    },
]

const vdbEndpoints = [
    { method: 'GET',  path: '/v1/vuln/{id}',                  body: 'Enriched CVE record: CISA SSVC decision, EPSS, KEV (CISA + EU), exploit maturity (POC / ACTIVE / WEAPONISED), attack-path, affected routines, fix advice.' },
    { method: 'GET',  path: '/v1/vuln/{id}/reachability',     body: 'The per-CVE reachability-queries endpoint that powers the CLI\'s --reachability flag. Filter by language and ecosystem.' },
    { method: 'GET',  path: '/v1/exploits',                   body: 'Exploit catalogue with PoC sources, weaponisation status, and active-exploitation indicators.' },
    { method: 'GET',  path: '/v1/summary',                    body: 'Compact response for dashboards: severity, EPSS, KEV status, exploit maturity, one call per CVE.' },
    { method: 'GET',  path: '/v1/product/{name}/{version}',   body: 'Every CVE that affects a given product / version. The shape an SCA backend needs at scale.' },
    { method: 'GET',  path: '/v1/fixes',                      body: 'Concrete remediation: registry fixes, upstream commits, distribution patches, workarounds.' },
    { method: 'GET',  path: '/v1/snort-rules',                body: 'Snort / Suricata signatures per CVE for IDS / IPS deployment.' },
    { method: 'GET',  path: '/v1/yara-rules',                 body: 'YARA signatures per CVE for endpoint / artefact scanning.' },
    { method: 'GET',  path: '/gcve',                          body: 'Federated GCVE mirror, kept current where the upstream stalls.' },
    { method: 'GET',  path: '/msrc/patch-tuesdays',           body: 'Microsoft Patch Tuesday history, CVE-by-CVE, with CSAF + VEX documents.' },
]

const pixSkills = [
    { command: '/vulnetix:soc-triage',            trigger: 'Daily SOC pull',  icon: 'mdi-clipboard-list-outline', description: 'Reachability narrows the daily backlog before it hits the engineer. Findings whose affected routine is provably not in the call path drop to a lower tier automatically.' },
    { command: '/vulnetix:code-review-security',  trigger: 'PR review',       icon: 'mdi-source-pull',           description: 'PR reviews now distinguish "reachable in the diff" from "package-only" findings. Critical-tier reachable findings block; package-only criticals annotate.' },
    { command: '/vulnetix:fix',                   trigger: 'On demand',       icon: 'mdi-wrench-outline',         description: 'Fix proposals fire on findings whose affected routine is in the call path. Avoids waking the dev to bump a transitive that nothing in the project actually calls.' },
    { command: '/vulnetix:remediation',           trigger: 'Post-patch',      icon: 'mdi-check-decagram-outline', description: 'Verification step re-runs reachability after the bump and attests that the previously-matched call-site no longer appears under x_reachability. Closes the loop on the VEX statement.' },
    { command: '/vulnetix:dep-add-guard',         trigger: 'Manifest edit',   icon: 'mdi-shield-plus-outline',    description: 'Pre-add gate checks whether the candidate dependency would expose a reachable CVE in the project\'s languages before the install runs.' },
    { command: '/vulnetix:vuln',                  trigger: 'On demand',       icon: 'mdi-magnify',                description: 'Single-CVE lookup now surfaces per-language reachability patterns inline alongside the affected routines list and the SSVC decision.' },
]

const pixHookNote = 'Strix\'s six always-on hooks (manifest-edit gate, post-install scan, pre-commit scan, session dashboard, stop reminder, context injection) feed reachability state into every interaction. The agent sees not just "this dep has a CVE" but "this dep has a CVE whose affected routine is reachable at src/x.ts:42".'

const comparisonRows = [
    { tool: 'Dependabot',  tier: 'Tier 1: package-level',                       mechanism: 'Manifest match against feeds',                                                          upload: 'No upload',          languages: 'Whatever the registry reports' },
    { tool: 'osv-scanner', tier: 'Tier 1: package-level',                       mechanism: 'Manifest match against OSV',                                                            upload: 'No upload',          languages: 'Tier-1 only, language-agnostic' },
    { tool: 'Grype',       tier: 'Tier 1: package-level',                       mechanism: 'Manifest match. Linkage check is a manual Tier-1.5 step.',                              upload: 'No upload',          languages: 'Tier-1 only' },
    { tool: 'Trivy',       tier: 'Tier 1: package-level',                       mechanism: 'Manifest match. Same shape as Grype.',                                                  upload: 'No upload',          languages: 'Tier-1 only' },
    { tool: 'CodeQL',      tier: 'Tier 2: call-graph + taint',                  mechanism: 'Interprocedural call-graph. Misses framework auto-wiring by default; needs hand-written queries per framework.', upload: 'Source upload to GitHub-hosted analysis', languages: 'Per-language QL packs' },
    { tool: 'Snyk SAST',   tier: 'Tier 2: taint codeFlow',                      mechanism: 'Interprocedural taint. Misses framework auto-wiring by default.',                       upload: 'Source upload to Snyk cloud', languages: 'Multi-language' },
    { tool: 'Vulnesis',    tier: 'Tier 3: call-graph + semantic / intent-to-use', mechanism: 'Per-CVE precision patterns, evaluated against language-aware grammars locally. Captures framework auto-config, reflection, DI, plugin-system wiring.', upload: 'No source upload', languages: '17 languages', isUs: true },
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
            meta="17 May 2026"
        >
            <template #title>
                Reachability is live.<br><em>Find the code that actually matters.</em>
            </template>
            <template #lede>
                <p class="mk-hero__lede">
                    The Vulnesis Code Scanner now answers the question traditional SCA tools have been ducking for decades:
                    is the affected routine actually in your call path? On-device. Across 17 languages.
                    No source leaves your machine. No reliance on NVD enrichment. Audit-grade evidence ready for VEX.
                </p>
                <div class="install">
                    <div class="install__meta">
                        <span class="install__badge">Install the CLI</span>
                        <span class="install__agents">One command. Linux · macOS · WSL.</span>
                    </div>
                    <div class="install__row">
                        <code class="install__cmd">curl -fsSL https://cli.vulnes.is/install.sh | sh</code>
                        <button
                            type="button"
                            class="install__copy"
                            aria-label="Copy install command"
                            @click="copyInstall"
                        >
                            {{ heroCopied ? '✓' : 'Copy' }}
                        </button>
                    </div>
                </div>
            </template>
            <template #actions>
                <RouterLink
                    to="/features/sca#reachability"
                    class="mk-hero-btn mk-hero-btn--mint"
                >
                    Read the feature page
                </RouterLink>
                <a
                    :href="DOCS.cli"
                    target="_blank"
                    rel="noopener noreferrer"
                    class="mk-hero-btn mk-hero-btn--sand"
                >Browse the CLI docs</a>
            </template>
        </MkHero>

        <!-- Product screenshots -->
        <MarketingShowcase
            id="in-the-console"
            :shots="reachabilityShots"
            tone="sand"
        />

        <!-- ─── Why this matters ──────────────────────────────────────────── -->
        <MkBand>
            <div class="stats">
                <div class="stats__item">
                    <span class="mk-stat">17</span>
                    <span class="stats__label">Languages with installed grammars</span>
                </div>
                <div class="stats__item">
                    <span class="mk-stat">Tier 3</span>
                    <span class="stats__label">call-graph + Semantic / intent-to-use evidence</span>
                </div>
                <div class="stats__item">
                    <span class="mk-stat">60–90%</span>
                    <span class="stats__label">Typical noise reduction on mature codebases</span>
                </div>
            </div>
            <div class="mk-head">
                <p class="mk-ey">
                    Why this matters
                </p>
                <h2 class="mk-h2 mk-h2--narrow">
                    Three audiences. One signal.
                </h2>
                <p class="mk-lede">
                    Reachability isn't a feature for one team. The same per-CVE evidence cuts a developer's queue,
                    closes a security team's VEX statement, and gives a security vendor a defensible product
                    differentiator, all from the same scan.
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
                    Three steps. Nothing leaves your machine but a CVE ID.
                </h2>
            </div>
            <div class="mk-g3">
                <div
                    v-for="s in reachabilitySteps"
                    :key="s.num"
                    class="mk-card mk-card--dark"
                >
                    <span class="step-num">{{ s.num }}</span>
                    <h3 class="mk-card__title">
                        {{ s.title }}
                    </h3>
                    <p class="mk-card__desc">
                        {{ s.body }}
                    </p>
                </div>
            </div>
        </MkBand>

        <!-- ─── CLI workflow ──────────────────────────────────────────────── -->
        <MkBand>
            <div class="mk-head">
                <p class="mk-ey">
                    In practice
                </p>
                <h2 class="mk-h2 mk-h2--narrow">
                    One flag on the scan you already run.
                </h2>
                <p class="mk-lede prose-code">
                    Reachability is a single flag on the existing scan command. <code>--reachability</code> accepts
                    <code>direct</code> (your code only), <code>transitive</code> (walks dep source where available),
                    <code>both</code> (the default), or <code>off</code> (fall back to package-presence findings only).
                    Evidence merges into the SARIF artefact at <code>properties.x_reachability</code> for downstream
                    consumption: CI dashboards, ticket fields, VEX exports, jq pipelines.
                </p>
            </div>
            <pre class="mk-term cli-term"><code><span class="tline tline--cmd">$ vulnesis scan --reachability=both --severity high</span><br><span class="tline tline--dim">Scanning 1,067 packages…</span><br><span class="tline tline--hdr"> REACHABILITY </span><br><span class="tline tline--res"> CVE-2021-44228   log4j-core@2.14.1</span><br><span class="tline tline--res">   direct      src/api/Logger.java:47        matches JndiLookup.lookup call shape</span><br><span class="tline tline--res">   transitive  vendor/spring-jcl/.../LogAdapter.java:118</span><br><span class="tline tline--dim">Reachability merged into SARIF under properties.x_reachability</span></code></pre>
            <p class="mk-body note prose-code">
                Full reference (every mode, performance characteristics, the on-disk
                <code>.vulnesis/memory.yaml</code> schema, language-by-language coverage, and CI tuning)
                lives in the <a :href="DOCS.reachabilityOutput" target="_blank" rel="noopener noreferrer">reachability section of the CLI docs</a>.
            </p>
        </MkBand>

        <!-- ─── Languages ─────────────────────────────────────────────────── -->
        <MkBand flush>
            <div class="mk-head">
                <p class="mk-ey">
                    Coverage
                </p>
                <h2 class="mk-h2 mk-h2--narrow">
                    Grammar-aware analysis, on-device.
                </h2>
                <p class="mk-lede">
                    Every match is computed locally against the same source the CLI scans for SCA, SAST, and secrets.
                    The grammars ship with the binary: no extra install, no network round-trip per match.
                </p>
            </div>
            <div class="mk-panel langs">
                <div class="langs__count">
                    <span class="mk-stat">{{ reachabilityLanguageCount }}</span>
                    <p class="langs__headline">
                        Languages
                    </p>
                </div>
                <div class="langs__groups">
                    <div
                        v-for="g in reachabilityLanguageGroups"
                        :key="g.family"
                        class="langs__group"
                    >
                        <span class="langs__family">{{ g.family }}</span>
                        <div class="langs__tiles">
                            <span
                                v-for="lang in g.languages"
                                :key="lang"
                                class="langs__tile"
                            >{{ lang }}</span>
                        </div>
                    </div>
                </div>
            </div>
        </MkBand>

        <!-- ─── For security vendors ──────────────────────────────────────── -->
        <MkBand>
            <div class="mk-head">
                <p class="mk-ey">
                    For security vendors
                </p>
                <h2 class="mk-h2 mk-h2--narrow">
                    A better backbone than NVD, GHSA, OSV, or GCVE.
                </h2>
                <p class="mk-lede">
                    Every SCA, SBOM, and posture-management vendor builds on a vulnerability database. The default
                    options in mid-2026 are quietly broken in different ways:
                </p>
            </div>
            <div class="rows">
                <div
                    v-for="p in vendorPainPoints"
                    :key="p.source"
                    class="rows__row"
                >
                    <span class="rows__source">{{ p.source }}</span>
                    <p class="rows__body">
                        {{ p.body }}
                    </p>
                </div>
            </div>
            <p class="bridge">
                The Vulnesis VDB consolidates {{ VDB_SOURCES }} authoritative feeds and adds the layer the others don't:
                KEV cross-references (CISA + EU), EPSS, exploit maturity (POC / ACTIVE / WEAPONISED), attack-path,
                maintainer-health, and now per-CVE reachability patterns. Same JSON shape every endpoint.
                Same auth model. Ready to slot under your existing UI.
            </p>

            <h3 class="mk-h3">
                Integration surface
            </h3>
            <div class="endpoints">
                <div
                    v-for="e in vdbEndpoints"
                    :key="e.path"
                    class="endpoint-row"
                >
                    <span class="endpoint-row__method">{{ e.method }}</span>
                    <code class="endpoint-row__path">{{ e.path }}</code>
                    <p class="endpoint-row__body">
                        {{ e.body }}
                    </p>
                </div>
            </div>

            <p class="mk-body auth prose-code">
                <strong>Auth</strong>
                <span>JWT exchange via <code>/auth/token</code>, then <code>ApiKey {orgId}:{hexDigest}</code> on every request. Free Community tier; paid Pro / Business tiers for higher rate limits and SLA-backed turnaround.</span>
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
                    type="button"
                    class="mk-lk link-button"
                    @click="openDemo"
                >
                    Talk to us about the Business tier →
                </button>
            </div>
        </MkBand>

        <!-- ─── For Strix users ─────────────────────────────────────────────── -->
        <MkBand>
            <div class="mk-head">
                <p class="mk-ey">
                    For Strix users
                </p>
                <h2 class="mk-h2 mk-h2--narrow">
                    Reachability flows in without changing your loop.
                </h2>
                <p class="mk-lede">
                    Strix, the AI coding assistant plugin for Claude Code, Cursor, Windsurf, and every other agent that
                    supports SKILLS.md, already sits in the dev loop. Reachability state is now another input the
                    existing skills consume automatically. No new commands to learn.
                </p>
            </div>
            <div class="mk-g3">
                <div
                    v-for="skill in pixSkills"
                    :key="skill.command"
                    class="mk-card pix-skill"
                >
                    <div class="pix-skill__top">
                        <VIcon
                            :icon="skill.icon"
                            size="22"
                            class="card-icon"
                        />
                        <div>
                            <code class="pix-skill__cmd">{{ skill.command }}</code>
                            <span class="pix-skill__trigger">{{ skill.trigger }}</span>
                        </div>
                    </div>
                    <p class="mk-card__desc">
                        {{ skill.description }}
                    </p>
                </div>
            </div>
            <div class="hooks">
                <VIcon
                    icon="mdi-link-variant"
                    size="20"
                    class="card-icon"
                />
                <p>{{ pixHookNote }}</p>
            </div>
        </MkBand>

        <!-- ─── How it compares ───────────────────────────────────────────── -->
        <MkBand>
            <div class="mk-head">
                <p class="mk-ey">
                    How it compares
                </p>
                <h2 class="mk-h2 mk-h2--narrow">
                    Tier 1 stops at the lockfile. Tier 2 misses a lot of use cases. Tier 3 closes the gap.
                </h2>
                <p class="mk-lede">
                    The three-tier model for reachability evidence is well established: Tier 1 reads the manifest,
                    Tier 2 only builds a call-graph, Tier 3 reasons about how frameworks, DI containers, and reflection
                    wire your code together at runtime with a enriched call graph. Today's mainstream tools sit at Tier 1 or Tier 2.
                </p>
            </div>
            <div class="compare__table-wrap">
                <table class="compare-table">
                    <thead>
                        <tr>
                            <th class="compare-table__col-tool">
                                Tool
                            </th>
                            <th>Tier</th>
                            <th>Mechanism</th>
                            <th>Source upload</th>
                            <th>Language coverage</th>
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
                            <td>{{ row.tier }}</td>
                            <td>{{ row.mechanism }}</td>
                            <td>{{ row.upload }}</td>
                            <td>{{ row.languages }}</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <p class="mk-body note">
                Vulnesis is the only mainstream Tier-3 option in mid-2026, and it complements rather than
                replaces the Tier-2 tools. If the question is a precise call-edge between two methods in pure
                application code, CodeQL or Snyk SAST will still answer it more sharply. If the question
                involves Spring auto-config, Quarkus extensions, Rails autoloading, .NET DI, ServiceLoader, or
                a plugin system, Vulnesis is the only tool that sees the wiring at all.
            </p>
        </MkBand>

        <!-- ─── What's next ───────────────────────────────────────────────── -->
        <MkBand flush>
            <div class="mk-head">
                <p class="mk-ey">
                    What's next
                </p>
                <h2 class="mk-h2 mk-h2--narrow">
                    More grammars. Deeper transitive scoring. Verified closure.
                </h2>
                <p class="mk-lede prose-code">
                    Additional language grammars are under evaluation: Elixir, Haskell, Zig, and OCaml first on the
                    list. Transitive scoring is being extended to weight the depth of the dep chain into the
                    confidence value. And <code>verify-fix</code> is gaining a reachability re-run that attests
                    closure post-patch by confirming the previously-matched call-site no longer appears in
                    <code>x_reachability</code>. All of this lands on the same CLI, same VDB endpoint, same JSON shape.
                </p>
            </div>
        </MkBand>

        <MkCta
            eyebrow="Get started"
            location="article_reachability_launch"
            secondary-text="Register (FREE API key)"
            secondary-to="/resolve/register"
        >
            <template #title>
                Try <em>reachability</em> today.
            </template>
            <p class="cta-lede">
                <RouterLink to="/features/community" class="cta-link">Free Community</RouterLink> API key. No card. Install the CLI and run a scan in under five minutes.
            </p>
            <p class="cta-lede">
                <a :href="DOCS.cli" target="_blank" rel="noopener noreferrer" class="cta-link">Browse the CLI docs →</a>
            </p>
        </MkCta>
    </SeoPageLayout>
</template>

<style lang="scss" scoped>
@use "@styles/marketing" as mk;

@include mk.all;

// ── Hero install command ──────────────────────────────
.install {
    max-width: 560px;
    margin: -8px 0 32px;
}

.install__meta {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 8px 14px;
    margin-bottom: 10px;
}

.install__badge {
    font-family: mk.$mono;
    font-size: 12px;
    letter-spacing: 0.12em;
    text-transform: uppercase;
    color: var(--vx-mint);
}

.install__agents {
    font-size: 13px;
    color: mk.$on-dark-faint;
}

.install__row {
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 12px 14px;
    border-radius: 12px;
    background: var(--vx-ink-3);
    border: 1px solid mk.mint(20%);
}

.install__cmd {
    flex: 1;
    min-width: 0;
    overflow-x: auto;
    white-space: nowrap;
    font-family: mk.$mono;
    font-size: 13px;
    color: var(--vx-bone);
    background: none;
}

.install__copy {
    flex-shrink: 0;
    padding: 6px 12px;
    border-radius: 6px;
    border: 1px solid var(--vx-mint-40);
    background: transparent;
    font: inherit;
    font-size: 13px;
    font-weight: 600;
    color: var(--vx-mint);
    cursor: pointer;

    &:hover { background: var(--vx-mint-12); }
    &:focus-visible { outline: 2px solid var(--vx-mint); outline-offset: 2px; }
}

// ── Figures, moved out of the hero ─────────────────────
.stats {
    display: flex;
    flex-wrap: wrap;
    gap: 24px 56px;
    margin-bottom: 72px;
    padding-bottom: 40px;
    border-bottom: 1px solid mk.$hair-soft;
}

.stats__item {
    display: flex;
    flex-direction: column;
    gap: 8px;
    max-width: 240px;
}

.stats__label {
    font-size: 14px;
    color: var(--vx-fg-muted);
}

// ── Cards ─────────────────────────────────────────────
.card-icon {
    display: block;
    margin-bottom: 14px;
    color: var(--vx-mint-strong);
}

.mk-card__desc {
    font-size: 14px;
    line-height: 1.6;
}

.mk-card .mk-card__title { margin-top: 0; }

.step-num {
    display: block;
    margin-bottom: 12px;
    font-family: mk.$display;
    font-size: 34px;
    line-height: 1;
    color: var(--vx-mint);
}

// Inline code inside light prose.
.prose-code code {
    font-family: mk.$mono;
    font-size: 0.88em;
    padding: 2px 6px;
    border-radius: 6px;
    background: var(--vx-ink-05);
    color: var(--vx-ink);
}

.note {
    max-width: 720px;
    margin-top: 26px;

    a {
        color: mk.$mint-on-light;
        font-weight: 600;
    }
}

// ── CLI sample ────────────────────────────────────────
.cli-term {
    margin: 0;
    padding: 20px 22px;
}

.tline { display: inline; white-space: pre; }
.tline--cmd { color: var(--vx-cream); }
.tline--dim { color: mk.$on-dark-faint; }
.tline--res { color: mk.$on-dark-body; }

.tline--hdr {
    padding: 0 4px;
    border-radius: 6px;
    background: var(--vx-mint);
    color: var(--vx-ink);
}

// ── Languages ─────────────────────────────────────────
.langs {
    display: grid;
    grid-template-columns: 200px 1fr;
    gap: 40px;
    align-items: start;

    @media (max-width: mk.$bp-md) { grid-template-columns: 1fr; gap: 24px; }
}

.langs__count .mk-stat { font-size: 72px; }

.langs__headline {
    margin: 8px 0 0;
    font-family: mk.$mono;
    font-size: 12px;
    letter-spacing: 0.12em;
    text-transform: uppercase;
    color: mk.$mint-on-light;
}

.langs__groups {
    display: flex;
    flex-direction: column;
    gap: 18px;
}

.langs__family {
    display: block;
    margin-bottom: 8px;
    font-family: mk.$mono;
    font-size: 12px;
    letter-spacing: 0.12em;
    text-transform: uppercase;
    color: var(--vx-fg-muted);
}

.langs__tiles {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
}

.langs__tile {
    padding: 6px 12px;
    border-radius: 10px;
    background: var(--vx-cream);
    border: 1px solid mk.$hair-soft;
    font-size: 14px;
    font-weight: 600;
    color: var(--vx-ink);
}

// ── Vendors ───────────────────────────────────────────
.rows {
    display: flex;
    flex-direction: column;
    gap: 12px;
    margin-bottom: 32px;
}

.rows__row {
    display: grid;
    grid-template-columns: 10rem 1fr;
    gap: 20px;
    align-items: start;
    padding: 18px 22px;
    border-radius: 14px;
    background: var(--vx-white);
    border: 1px solid mk.$hair-soft;

    @media (max-width: mk.$bp-sm) { grid-template-columns: 1fr; gap: 6px; }
}

.rows__source {
    padding-top: 2px;
    font-family: mk.$mono;
    font-size: 12px;
    letter-spacing: 0.12em;
    text-transform: uppercase;
    color: mk.$mint-on-light;
}

.rows__body {
    margin: 0;
    font-size: 15px;
    line-height: 1.6;
    color: var(--vx-fg-muted);
}

.bridge {
    max-width: 720px;
    margin: 0 0 56px;
    font-size: 17px;
    line-height: 1.7;
    color: var(--vx-ink);
}

.endpoints {
    margin: 20px 0 32px;
    border-radius: 14px;
    overflow: hidden;
    background: var(--vx-white);
    border: 1px solid mk.$hair-soft;
}

.endpoint-row {
    display: grid;
    grid-template-columns: 3.5rem minmax(0, 18rem) 1fr;
    gap: 16px;
    align-items: baseline;
    padding: 14px 20px;
    border-bottom: 1px solid mk.$hair-soft;

    &:last-child { border-bottom: 0; }

    @media (max-width: mk.$bp-md) { grid-template-columns: 3.5rem 1fr; }
}

.endpoint-row__method {
    font-family: mk.$mono;
    font-size: 12px;
    letter-spacing: 0.12em;
    color: mk.$mint-on-light;
}

.endpoint-row__path {
    font-family: mk.$mono;
    font-size: 13px;
    color: var(--vx-ink);
    word-break: break-all;
}

.endpoint-row__body {
    margin: 0;
    font-size: 14px;
    line-height: 1.55;
    color: var(--vx-fg-muted);

    @media (max-width: mk.$bp-md) { grid-column: 1 / -1; }
}

.auth {
    max-width: 720px;
    margin-bottom: 8px;

    strong {
        margin-right: 8px;
        color: var(--vx-ink);
    }
}

.link-button {
    padding: 0;
    border: 0;
    background: none;
    font: inherit;
    font-weight: 600;
    cursor: pointer;
}

// ── Strix skills ────────────────────────────────────────
.pix-skill__top {
    display: flex;
    align-items: flex-start;
    gap: 12px;
    margin-bottom: 10px;

    .card-icon { margin-bottom: 0; }
}

.pix-skill__cmd {
    display: block;
    font-family: mk.$mono;
    font-size: 13px;
    color: var(--vx-ink);
    word-break: break-all;
}

.pix-skill__trigger {
    display: block;
    margin-top: 4px;
    font-family: mk.$mono;
    font-size: 11px;
    letter-spacing: 0.12em;
    text-transform: uppercase;
    color: mk.$mint-on-light;
}

.hooks {
    display: flex;
    gap: 14px;
    align-items: flex-start;
    max-width: 820px;
    margin-top: 32px;

    .card-icon { margin: 3px 0 0; flex-shrink: 0; }

    p {
        margin: 0;
        font-size: 15px;
        line-height: 1.65;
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
    min-width: 820px;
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

// ── Closing CTA extras ────────────────────────────────
.cta-lede {
    max-width: 640px;
    margin: 18px auto 0;
    font-size: 18px;
    line-height: 1.65;
    color: mk.$on-dark-body;
}

.cta-link {
    color: var(--vx-mint);
    font-weight: 600;

    &:hover { color: var(--vx-cream); }
}
</style>
