<script setup lang="ts">
import MkBand from '@/components/marketing/mk-band.vue'
import MkCta from '@/components/marketing/mk-cta.vue'
import MkHero from '@/components/marketing/mk-hero.vue'
import SeoPageLayout from '@/components/SeoPageLayout.vue'
import { articles } from '@shared/articles'
import { useGA4 } from '@shared/ga4-client'
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { DOCS } from '@/shared/docs-links'

const cbomScreenshot = 'https://vulnes.is/marketing/images/crypto-inventory-detail-spot-v2-light.webp'

const article = articles.find(a => a.slug === `announcing-cbom`)

const ga4 = useGA4()
const router = useRouter()
const heroCopied = ref(false)

function copyInstall() {
    navigator.clipboard.writeText('curl -fsSL https://cli.vulnes.is/install.sh | sh')
    heroCopied.value = true
    setTimeout(() => { heroCopied.value = false }, 2000)
    ga4.trackInteraction('cli_install_copied', 'engagement', 'article_cbom_launch')
}

const openDemo = () => {
    ga4.trackInteraction('demo_dialog_opened', 'engagement', 'article_cbom_launch')
    router.push('/request-a-demo')
}

const trackVdbCta = () => {
    ga4.trackInteraction('vdb_api_cta_clicked', 'engagement', 'article_cbom_launch')
}

const audienceWins = [
    {
        icon: 'mdi-code-braces',
        eyebrow: 'For developers & platform',
        title: 'See your cryptography without a spreadsheet',
        body: 'One command inventories every algorithm, certificate and crypto library across your source and config: TLS suites, SSH ciphers, JWT signing, X.509 certs, the lot. It runs automatically inside the scan you already run, so the inventory is never stale and never a hand-maintained register that drifts the day after you write it.',
    },
    {
        icon: 'mdi-shield-check-outline',
        eyebrow: 'For security & compliance',
        title: 'Answer the post-quantum mandate',
        body: 'Every algorithm is classified quantum-safe, quantum-vulnerable, deprecated or hybrid, with the NIST quantum-security level attached. Then a compliance lens re-scores the whole inventory against any of nine national and agency standards bodies (NIST, CNSA 2.0, BSI, NCSC and more) and computes a single post-quantum readiness percentage you can take to a steering committee.',
    },
    {
        icon: 'mdi-certificate-outline',
        eyebrow: 'For auditors & customers',
        title: 'Attestable CycloneDX evidence',
        body: 'The output is a standards-native CycloneDX 1.7 Cryptography Bill of Materials: cryptographic-asset components carrying the post-quantum posture and the per-body approval matrix as properties. Certificates are read for metadata only; key bytes never leave the host. Drop it into an audit bundle or attach it to a release.',
    },
]

const detectionPasses = [
    {
        num: 1,
        title: 'Source code',
        body: 'Per-language crypto API usage: Go crypto/*, Python hashlib and pyca, Java JCA, Node crypto, and generic call extractors. Algorithm spellings are case- and separator-insensitive and normalized to one canonical SPDX name, so SHA256, Sha256, sha-256 and SHA_256 collapse into a single asset.',
    },
    {
        num: 2,
        title: 'Config & protocols',
        body: 'TLS cipher suites and versions, SSH Ciphers / KexAlgorithms / MACs, JWT alg, OpenSSL and IPsec settings. The protocol surface most teams forget is in the inventory alongside the code.',
    },
    {
        num: 3,
        title: 'Certificates & keys',
        body: 'X.509 certificates and keys on disk: signature algorithm, key type and size, validity window, read via crypto/x509. Metadata only. The private key bytes are never read, never hashed, never uploaded.',
    },
    {
        num: 4,
        title: 'Dependencies',
        body: 'Declared crypto libraries (OpenSSL, Bouncy Castle, libsodium, liboqs, ring, Tink, pyca/cryptography and more), so a vendored or transitive crypto provider shows up even when your own code never names an algorithm directly.',
    },
]

const pqcFamilyGroups = [
    { family: 'NIST PQC standards',  algos: ['ML-KEM', 'ML-DSA', 'SLH-DSA'] },
    { family: 'Additional PQC',      algos: ['FN-DSA / Falcon', 'HQC', 'FrodoKEM', 'Classic McEliece', 'LMS / HSS', 'XMSS'] },
    { family: 'KpqC (South Korea)',  algos: ['HAETAE', 'AIMer', 'SMAUG-T', 'NTRU+'] },
    { family: 'Hybrid groups',       algos: ['X25519MLKEM768', 'SecP256r1MLKEM768', 'SecP384r1MLKEM1024'] },
    { family: 'Quantum-vulnerable',  algos: ['RSA', 'ECDSA', 'ECDH', 'Ed25519', 'X25519', 'DSA'] },
    { family: 'Deprecated',          algos: ['DES', '3DES', 'MD5', 'RC4', 'SHA-1'] },
]

const standardsBodies = [
    { source: 'NIST',     body: 'United States · the reference quantum-security levels and the PQC standards (ML-KEM, ML-DSA, SLH-DSA). The default lens.' },
    { source: 'CNSA 2.0', body: 'United States · NSA, the strictest commercial-national-security profile. Disallows much of the classical set on an aggressive timeline.' },
    { source: 'BSI',      body: 'Germany · the Bundesamt für Sicherheit in der Informationstechnik. Treats several classical algorithms as transitional rather than already deprecated.' },
    { source: 'NCSC',     body: 'United Kingdom · National Cyber Security Centre guidance on migration-ready and to-be-retired primitives.' },
    { source: 'AIVD',     body: 'Netherlands · the General Intelligence and Security Service PQC migration position.' },
    { source: 'ACSC',     body: 'Australia · the Australian Signals Directorate / ACSC approved-algorithm set.' },
    { source: 'CCCS',     body: 'Canada · the Canadian Centre for Cyber Security guidance.' },
    { source: 'NÚKIB',    body: 'Czechia · the national cyber and information security authority position.' },
    { source: 'KpqC',     body: 'South Korea · the Korean PQC competition selections, including HAETAE, AIMer, SMAUG-T and NTRU+.' },
]

const comparisonRows = [
    { tool: 'Package SBOM (Syft / Trivy)', sees: 'Dependencies only: no algorithms, certificates or protocols', pqc: 'None', lenses: 'None', privacy: 'N/A' },
    { tool: 'Manual crypto register',      sees: 'Whatever someone remembers to list', pqc: 'Hand-maintained, drifts immediately', lenses: 'Manual mapping', privacy: 'N/A' },
    { tool: 'Generic CBOM exporters',      sees: 'Algorithms from a single language or source', pqc: 'Partial or none', lenses: 'None', privacy: 'Varies' },
    { tool: 'Vulnesis',                    sees: 'Source + config + certificates + crypto libraries, normalized', pqc: 'quantum-safe / vulnerable / deprecated / hybrid, with NIST Q-level', lenses: '9 national & agency bodies', privacy: 'Metadata only: no source, no key bytes', isUs: true },
]

const runsInScan = [
    { command: 'vulnesis scan',          trigger: 'Automatic',   icon: 'mdi-radar',                 description: 'CBOM runs inside the scan you already run. No extra step, no separate command in CI. Turn it off with --no-cbom if you ever need to.' },
    { command: '/resolve/crypto-inventory',  trigger: 'Resolve Platform',     icon: 'mdi-shield-key-outline',    description: 'Authenticated scans upload the CBOM to the Crypto Inventory page in the Resolve Platform, grouped by repository with a per-repo post-quantum readiness bar and drift over time.' },
    { command: 'cbom.cdx.json',          trigger: 'Bring your own', icon: 'mdi-upload-outline',      description: 'Already have a CycloneDX CBOM from another tool? Drag-and-drop it into the Resolve Platform to classify it against the same nine compliance lenses.' },
]

const runsNote = 'Authenticated upload posts to POST /v2/cli.cbom and lands in the Crypto Inventory at /resolve/crypto-inventory: the same per-algorithm post-quantum classification, certificate metadata and standards matrix the CLI computes, now tracked across every repository so you can watch readiness climb as the migration lands.'
</script>


<template>
    <SeoPageLayout
        :title="article?.title ?? ``"
        :description="article?.description ?? ``"
        :keywords="article?.keywords"
    >
        <MkHero
            eyebrow="Product announcement"
            meta="30 June 2026"
            lede="The Vulnesis Code Scanner now emits a CycloneDX Cryptography Bill of Materials: every algorithm, certificate and crypto library across your code and config, each classified for post-quantum readiness and scored against nine national standards bodies. On-device. Metadata only. No source, no key bytes leave your machine."
        >
            <template #title>
                Cryptography inventory is live.<br><em>Know your post-quantum exposure.</em>
            </template>
            <template #actions>
                <RouterLink
                    to="/features/code-scanner"
                    class="mk-hero-btn mk-hero-btn--mint"
                >
                    Read the feature page
                </RouterLink>
                <a
                    :href="DOCS.cbom"
                    target="_blank"
                    rel="noopener noreferrer"
                    class="mk-hero-btn mk-hero-btn--sand"
                >Browse the CBOM docs</a>
            </template>
        </MkHero>

        <!-- ─── Product showcase ──────────────────────────────────────────── -->
        <MkBand
            class="showcase"
            aria-labelledby="showcase-caption"
        >
            <div class="stats">
                <div class="stats__item">
                    <span class="mk-stat">41</span>
                    <span class="stats__label">Algorithms classified for PQC posture</span>
                </div>
                <div class="stats__item">
                    <span class="mk-stat">9</span>
                    <span class="stats__label">National & agency compliance lenses</span>
                </div>
                <div class="stats__item">
                    <span class="mk-stat">CycloneDX 1.7</span>
                    <span class="stats__label">Native CBOM output, audit-ready</span>
                </div>
            </div>
            <figure class="fig">
                <div class="mk-frame fig__frame">
                    <img
                        v-zoom-image
                        :src="cbomScreenshot"
                        alt="A cryptography inventory snapshot for one repository in the Resolve Platform. A post-quantum readiness bar sits above counts of quantum-vulnerable, deprecated, hybrid and quantum-safe assets and a row of national compliance lenses, with the detected algorithms listed below."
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
                    The Crypto Inventory page: a live post-quantum readiness score, the nine-body compliance lens,
                    and per-algorithm evidence, tracked across every repository you scan.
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
                    "Harvest now, decrypt later" is already a budget line.
                </h2>
                <p class="mk-lede">
                    Regulators and standards bodies have set post-quantum migration deadlines, and adversaries are
                    recording encrypted traffic today to break it once quantum hardware arrives. You cannot migrate
                    what you cannot see. CBOM turns "where is our quantum-vulnerable crypto?" from a quarter-long
                    survey into a command. The same evidence serves developers, compliance, and your auditors.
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
                    Four passes. The inventory leaves; the secrets never do.
                </h2>
            </div>
            <div class="mk-g4">
                <div
                    v-for="s in detectionPasses"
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
        </MkBand>

        <!-- ─── CLI workflow ──────────────────────────────────────────────── -->
        <MkBand>
            <div class="mk-head">
                <p class="mk-ey">
                    In practice
                </p>
                <h2 class="mk-h2 mk-h2--narrow">
                    One command. A gate when you want one.
                </h2>
                <p class="mk-lede">
                    <code>vulnesis cbom</code> writes a CycloneDX CBOM to <code>.vulnetix/cbom.cdx.json</code> and prints
                    a post-quantum posture rollup. Add <code>-o cyclonedx-json</code> to stream the BOM to stdout, or
                    <code>--fail-on quantum-vulnerable</code> (or <code>deprecated</code>) to turn it into a CI gate that
                    exits non-zero. Each pass is independently skippable: <code>--no-certs</code>, <code>--no-deps</code>,
                    <code>--no-config</code>, <code>--no-source</code>.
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
            <pre class="mk-term term"><code><span class="tline tline--cmd">$ vulnesis cbom --fail-on quantum-vulnerable</span><br><span class="tline tline--dim">Scanning ./service …</span><br><span class="tline tline--hdr"> CRYPTOGRAPHY BILL OF MATERIALS </span><br><span class="tline tline--res"> RSA-2048      src/tls/server.go:41        quantum-vulnerable  Q0</span><br><span class="tline tline--res"> ECDSA-P256    internal/jwt/sign.go:88     quantum-vulnerable  Q0</span><br><span class="tline tline--res"> AES-256-GCM   internal/store/seal.go:23   quantum-safe        Q1</span><br><span class="tline tline--res"> ML-KEM-768    internal/kex/hybrid.go:15   quantum-safe        Q5</span><br><span class="tline tline--res"> X.509 cert    deploy/tls/server.crt       SHA256-RSA · expires 2027-02</span><br><span class="tline tline--ok">PQC readiness 38% · 2 quantum-vulnerable · written to .vulnetix/cbom.cdx.json</span><br><span class="tline tline--dim">exit status 1  (quantum-vulnerable crypto present)</span></code></pre>
            <p class="mk-body mk-body--lead note">
                Full reference (every flag, the catalog format, the <code>cryptoProperties</code> emitted per asset,
                and the certificate metadata model) lives in the
                <a :href="DOCS.cbom" target="_blank" rel="noopener noreferrer">CBOM section of the CLI docs</a>.
            </p>
        </MkBand>

        <!-- ─── PQC posture / coverage (sand pull-out) ────────────────────── -->
        <MkBand tone="sand">
            <div class="mk-head">
                <p class="mk-ey">
                    Post-quantum posture
                </p>
                <h2 class="mk-h2 mk-h2--narrow">
                    Every algorithm gets a quantum-security level.
                </h2>
                <p class="mk-lede">
                    The builtin catalog (version 2026.06.1) classifies 41 algorithms and 12 crypto libraries. Each is
                    tagged quantum-safe, quantum-vulnerable, deprecated or hybrid and carries a NIST quantum-security
                    level. Readiness is simply (quantum-safe + hybrid) ÷ assessed: green at 67%, amber at 34%, red below.
                </p>
            </div>
            <div class="catalog">
                <div class="catalog__hero">
                    <span class="mk-stat catalog__count">41</span>
                    <p class="catalog__headline">
                        Algorithms,<br>PQC-classified
                    </p>
                </div>
                <div class="catalog__groups">
                    <div
                        v-for="g in pqcFamilyGroups"
                        :key="g.family"
                        class="catalog__group"
                    >
                        <span class="catalog__family">{{ g.family }}</span>
                        <div class="catalog__tiles">
                            <span
                                v-for="a in g.algos"
                                :key="a"
                                class="catalog__tile"
                            >{{ a }}</span>
                        </div>
                    </div>
                </div>
            </div>
        </MkBand>

        <!-- ─── Compliance lenses ─────────────────────────────────────────── -->
        <MkBand>
            <div class="mk-head">
                <p class="mk-ey">
                    Compliance lenses
                </p>
                <h2 class="mk-h2 mk-h2--narrow">
                    One inventory. Nine national rulebooks.
                </h2>
                <p class="mk-lede">
                    Post-quantum guidance is not universal: RSA is transitional for BSI, disallowed for CNSA 2.0 and
                    already deprecated by NIST. The compliance lens switches the whole inventory between the
                    post-quantum view and any single standards body, re-classifying and re-sorting every algorithm by
                    that body's published approval status, with an "only non-compliant" filter for the migration list.
                </p>
            </div>
            <div class="rows">
                <div
                    v-for="p in standardsBodies"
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
                Approval statuses bucket into compliance classes: approved / recommended / allowed are good,
                selected / transitional are conditional, deprecated / disallowed are bad. One snapshot answers
                "are we compliant with CNSA 2.0?" and "what must we migrate first?" at the same time, per repository.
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
                    Talk to us about a post-quantum readiness review →
                </button>
            </div>
        </MkBand>

        <!-- ─── Runs inside your scan ─────────────────────────────────────── -->
        <MkBand>
            <div class="mk-head">
                <p class="mk-ey">
                    No new workflow
                </p>
                <h2 class="mk-h2 mk-h2--narrow">
                    It rides the scan you already run.
                </h2>
                <p class="mk-lede">
                    CBOM is not a separate tool to schedule. It runs inside <code>vulnesis scan</code>, uploads to the
                    Resolve Platform when authenticated, and accepts CBOMs from other tools so a mixed estate still rolls up to
                    one readiness number.
                </p>
            </div>
            <div class="mk-g3">
                <div
                    v-for="item in runsInScan"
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
                    icon="mdi-link-variant"
                    size="20"
                    class="card-icon card-icon--inline"
                />
                <p>{{ runsNote }}</p>
            </div>
        </MkBand>

        <!-- ─── How it compares ───────────────────────────────────────────── -->
        <MkBand>
            <div class="mk-head">
                <p class="mk-ey">
                    How it compares
                </p>
                <h2 class="mk-h2 mk-h2--narrow">
                    Package SBOMs list your libraries. A CBOM lists your cryptography.
                </h2>
                <p class="mk-lede">
                    An SBOM tells you which packages you ship. It does not tell you that a service signs JWTs with
                    ECDSA-P256, terminates TLS with an RSA-2048 certificate, or has already adopted ML-KEM in a hybrid
                    key exchange. That is a different inventory, and post-quantum migration runs on it.
                </p>
            </div>
            <div class="compare__table-wrap">
                <table class="compare-table">
                    <thead>
                        <tr>
                            <th class="compare-table__col-tool">
                                Tool
                            </th>
                            <th>What it inventories</th>
                            <th>Post-quantum classification</th>
                            <th>Compliance lenses</th>
                            <th>Source / key privacy</th>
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
                            <td>{{ row.sees }}</td>
                            <td>{{ row.pqc }}</td>
                            <td>{{ row.lenses }}</td>
                            <td>{{ row.privacy }}</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <p class="mk-body mk-body--lead note">
                The CBOM is CycloneDX-native, so it sits alongside the SBOM, VEX and SARIF the same scan already
                produces: one bundle, one upload, one place to prove your cryptographic posture to an auditor.
            </p>
        </MkBand>

        <!-- ─── What's next ───────────────────────────────────────────────── -->
        <MkBand>
            <div class="mk-head mk-head--last">
                <p class="mk-ey">
                    What's next
                </p>
                <h2 class="mk-h2 mk-h2--narrow">
                    More algorithms. More protocols. Drift alerts.
                </h2>
                <p class="mk-lede">
                    The catalog grows as standards bodies publish: newly selected PQC algorithms and updated approval
                    matrices land without a CLI upgrade. Protocol coverage is being extended past TLS and SSH into more
                    application-layer crypto, and the Resolve Platform is gaining readiness-regression alerts so a pull request
                    that introduces a <code>quantum-vulnerable</code> algorithm is flagged before it merges. Same CLI,
                    same CycloneDX shape, same nine lenses.
                </p>
            </div>
        </MkBand>

        <MkCta
            eyebrow="Get started"
            location="article_cbom_launch"
            secondary-text="Register (FREE API key)"
            secondary-to="/resolve/register"
        >
            <template #title>
                Inventory <em>your cryptography</em> today.
            </template>
            <p class="cta-lede">
                <RouterLink to="/features/community">Free Community</RouterLink> API key. No card. Install the CLI and run <code>vulnesis cbom</code> in under five minutes.
            </p>
            <p class="cta-lede">
                <a :href="DOCS.cbom" target="_blank" rel="noopener noreferrer">Browse the CBOM docs →</a>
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
