<script setup lang="ts">
import { urlFor } from '@/url-map'
// Article: closed source and transparency are compatible, with TEA.
//
// Open source tools (Vulnesis CLI, Belai) publish signed SLSA v1 provenance to
// the Transparency Exchange API on every release; Keleustes Sandbox, which is closed
// source, publishes the same kind of evidence for every image. The SSR copy is
// in src/ssr/pages.ts (closedSourceTransparencyTea) and must say the same
// things. Counts quoted in the table are from the live TEA records of
// cli v3.126.8 and belai v0.163.0. The SVG motion stops under
// prefers-reduced-motion.
import MkBand from '@/components/marketing/mk-band.vue'
import MkCta from '@/components/marketing/mk-cta.vue'
import MkHero from '@/components/marketing/mk-hero.vue'
import SeoPageLayout from '@/components/SeoPageLayout.vue'
import { articles } from '@shared/articles'
import { useGA4 } from '@shared/ga4-client'

const ga4 = useGA4()
const GA_LABEL = `article_tea_transparency`
const article = articles.find(a => a.slug === `closed-source-transparency-tea`)

const TEA_PIX_PRODUCT = `822f8618-0001-52ac-8a78-03b1203b7d07`
const TEA_CLI_PRODUCT = `54e8820d-0803-5a4f-858d-88a279486564`
const TEA_BELAI_PRODUCT = `6551da21-1ca4-5930-8cfc-b3110b1588c4`

const track = (action: string): void => {
    ga4.trackInteraction(action, `navigation`, GA_LABEL)
}

interface Repo { name: string, repo: string, href: string, licence: string, body: string, product: string }

const repos: Repo[] = [
    {
        name: `Vulnesis CLI`,
        repo: `Vulnesis/cli`,
        href: `https://github.com/Vulnesis/cli`,
        licence: `AGPL-3.0`,
        body: `One binary for SCA, SAST, secrets, IaC, containers and licences, with reachability, malscan and quality gates. It scans your code, and it is the tool that publishes our own releases to TEA.`,
        product: TEA_CLI_PRODUCT,
    },
    {
        name: `Belai`,
        repo: `Vulnesis/belai`,
        href: `https://github.com/Vulnesis/belai`,
        licence: `Apache-2.0`,
        body: `A safer LLM coding harness with sealed context, a security classifier on every untrusted tool result and fail-closed posture gates. It is the agent that runs inside every Keleustes Sandbox.`,
        product: TEA_BELAI_PRODUCT,
    },
]

const steps: { n: string, title: string, body: string }[] = [
    { n: `1`, title: `Build and hash`, body: `The release job builds every binary and writes checksums.txt, one SHA-256 line per file.` },
    { n: `2`, title: `Sign one statement`, body: `A separate job signs an in-toto SLSA v1 provenance statement. Its subjects are every line of checksums.txt plus checksums.txt itself, signed keyless with Sigstore, so no long-lived signing key exists to leak.` },
    { n: `3`, title: `Verify before naming it`, body: `cosign checks the signature, the signing workflow's identity, the transparency log entry, and that every checksum line is a subject. Only a bundle that passes is called provenance.sigstore.json.` },
    { n: `4`, title: `Publish`, body: `The bundle goes to the GitHub release and to TEA, beside the SBOM and a distribution entry for every binary, each with its digest.` },
]

const snapshot: { row: string, cli: string, belai: string }[] = [
    { row: `Licence`, cli: `AGPL-3.0`, belai: `Apache-2.0` },
    { row: `Signed provenance subjects`, cli: `10`, belai: `32` },
    { row: `Rekor transparency log entry`, cli: `Yes`, belai: `Yes` },
    { row: `TEA artifacts`, cli: `SBOM, provenance`, belai: `SBOM, provenance` },
    { row: `TEA distributions`, cli: `14`, belai: `35` },
]

const pixPublishes: { tag: string, title: string, body: string }[] = [
    { tag: `bill of materials`, title: `CycloneDX and SPDX SBOMs`, body: `Every package in the image, in both formats, pinned by a lock file. Diff one image against the next.` },
    { tag: `provenance`, title: `A signed SLSA v1 bundle`, body: `Signed over the exact registry digest a sandbox launch runs, and verified with cosign in CI before it is published.` },
    { tag: `attestation`, title: `A record of the check`, body: `attestation.json states the source commit, the bundle's own hash and that the verification passed in CI.` },
    { tag: `a release per image`, title: `Named by digest`, body: `Each image is its own TEA release, image- followed by the first 12 characters of its digest, so a running sandbox maps to one record.` },
]

const controls: { tag: string, title: string, body: string }[] = [
    { tag: `identify`, title: `Start from an identifier, not a web page`, body: `A product is a TEI or a package URL. You resolve it to a server and walk to the artifact you need, instead of hunting a vendor's security page for a PDF.` },
    { tag: `gate`, title: `Check before you run`, body: `Hash what you are about to deploy and require that digest to be a subject of a statement signed by the workflow you expect. No match, no deploy. The policy is yours and it lives in your pipeline.` },
    { tag: `diff`, title: `See what changed before you adopt it`, body: `SBOMs are machine-readable per release. Compare image N with image N+1 and know which packages moved before you pin the new one.` },
    { tag: `audit`, title: `History the vendor cannot quietly edit`, body: `On our server a public release cannot be unpublished, and the open source bundles carry a public Rekor entry. A claim made in October is still checkable in March.` },
    { tag: `automate`, title: `Evidence your tooling can read`, body: `The data is JSON over HTTP. Feed it to your asset inventory, your VEX workflow or your admission controller, and stop re-keying answers into questionnaires.` },
    { tag: `chain`, title: `Follow the chain across products`, body: `The Belai and Vulnesis binaries inside a Keleustes Sandbox image are the same release binaries whose hashes are subjects of the open source provenance. One chain, three records.` },
]

const limits: { title: string, body: string }[] = [
    { title: `The source is still closed`, body: `For Keleustes Sandbox you can verify what was built, what is inside it and which workflow signed it. You cannot read its logic, and provenance is not a code review or a penetration test.` },
    { title: `Build Level 2, not Level 3`, body: `The open source builds run on our own runners and the statement says so in runner_environment. That is signed provenance of a build workflow, not an isolated builder, so we claim Level 2 and nothing higher.` },
    { title: `No Rekor entry for Keleustes Sandbox`, body: `The repository is private, so its bundles are signed without a public log entry. You verify them with the certificate and the signed timestamp, as the command below shows.` },
]

const queryCmd = `# list our products and find the three in this article
vulnesis tea products | grep -E 'cli|belai|pix-sandbox'

# read one product and its releases, then the artifacts of a release
vulnesis tea product ${TEA_PIX_PRODUCT}
vulnesis tea collection <release uuid>`

const cliVerify = `gh release download v3.126.8 --repo Vulnesis/cli \\
  --pattern provenance.sigstore.json --pattern vulnesis-linux-amd64

cosign verify-blob-attestation \\
  --bundle provenance.sigstore.json --new-bundle-format \\
  --type slsaprovenance1 \\
  --certificate-oidc-issuer https://token.actions.githubusercontent.com \\
  --certificate-identity-regexp '^https://github.com/Vulnesis/cli/\\.github/workflows/slsa-provenance\\.yml@' \\
  --digest "$(sha256sum vulnesis-linux-amd64 | cut -d' ' -f1)" --digestAlg sha256`

const pixVerify = `cosign verify-blob-attestation \\
  --bundle provenance.sigstore.json --new-bundle-format \\
  --type slsaprovenance1 --digest <image digest> --digestAlg sha256 \\
  --certificate-oidc-issuer https://token.actions.githubusercontent.com \\
  --use-signed-timestamps --insecure-ignore-tlog`
</script>

<template>
    <SeoPageLayout
        :title="article?.title ?? ``"
        :description="article?.description ?? ``"
        :keywords="article?.keywords"
    >
        <MkHero
            eyebrow="Supply chain · Transparency Exchange"
            meta="7 min read"
            lede="Our open source tools publish signed SLSA provenance on every release. Keleustes Sandbox, which is closed source, publishes the same kind of evidence for every image. Both go through the Transparency Exchange API, and anyone can query them."
        >
            <template #title>
                Closed source does not have to mean <em>take our word for it.</em>
            </template>
        </MkHero>

        <!-- ─── Lede and the two-lane figure ──────────────────────────────── -->
        <MkBand :wrap="false">
            <div class="mk-wrap">
                <figure class="lanes">
                    <svg
                        viewBox="0 0 1100 400"
                        role="img"
                        aria-label="Illustration: two build lanes feed one public TEA record. The open source lane runs from a public repository through a build and checksums.txt to a signed SLSA bundle. The closed source lane runs from a private repository through two builds that must match and an image digest to a signed SLSA bundle. Both bundles land in the TEA record, which a consumer can query and verify."
                        class="lanes__svg"
                    >
                        <rect x="0.5" y="0.5" width="1099" height="399" rx="16" class="d-bg" />
                        <text x="40" y="48" class="d-mono d-ey" letter-spacing="1.5">TWO LANES, ONE PUBLIC RECORD</text>
                        <text x="1060" y="48" class="d-mono d-faint" font-size="12" text-anchor="end">illustrative</text>

                        <text x="40" y="96" class="d-mono d-dim" font-size="12" letter-spacing="1">OPEN SOURCE · cli, belai</text>
                        <text x="40" y="236" class="d-mono d-dim" font-size="12" letter-spacing="1">CLOSED SOURCE · Keleustes Sandbox</text>

                        <line x1="190" y1="132" x2="830" y2="132" stroke-width="2" class="d-line flowline" />
                        <line x1="190" y1="272" x2="830" y2="272" stroke-width="2" class="d-line flowline" />

                        <g class="d-mono" text-anchor="middle">
                            <g>
                                <rect x="40" y="104" width="150" height="56" rx="12" class="d-node" />
                                <text x="115" y="128" class="d-t" font-size="13">public repo</text><text x="115" y="146" class="d-dim" font-size="11">anyone can read</text>
                            </g>
                            <g>
                                <rect x="235" y="104" width="150" height="56" rx="12" class="d-node" />
                                <text x="310" y="128" class="d-t" font-size="13">build</text><text x="310" y="146" class="d-dim" font-size="11">own runners</text>
                            </g>
                            <g>
                                <rect x="430" y="104" width="150" height="56" rx="12" class="d-node" />
                                <text x="505" y="128" class="d-t" font-size="13">checksums.txt</text><text x="505" y="146" class="d-dim" font-size="11">every binary</text>
                            </g>
                            <g>
                                <rect x="625" y="104" width="150" height="56" rx="12" class="d-node d-node--ok" />
                                <text x="700" y="128" class="d-t" font-size="13">SLSA v1 bundle</text><text x="700" y="146" class="d-ok" font-size="11">signed + Rekor</text>
                            </g>

                            <g>
                                <rect x="40" y="244" width="150" height="56" rx="12" class="d-node d-node--sand" />
                                <text x="115" y="268" class="d-t" font-size="13">private repo</text><text x="115" y="286" class="d-sand" font-size="11">source stays closed</text>
                            </g>
                            <g>
                                <rect x="235" y="244" width="150" height="56" rx="12" class="d-node" />
                                <text x="310" y="268" class="d-t" font-size="13">build twice</text><text x="310" y="286" class="d-dim" font-size="11">same hash or no ship</text>
                            </g>
                            <g>
                                <rect x="430" y="244" width="150" height="56" rx="12" class="d-node" />
                                <text x="505" y="268" class="d-t" font-size="13">image digest</text><text x="505" y="286" class="d-dim" font-size="11">what a launch runs</text>
                            </g>
                            <g>
                                <rect x="625" y="244" width="150" height="56" rx="12" class="d-node d-node--ok" />
                                <text x="700" y="268" class="d-t" font-size="13">SLSA v1 bundle</text><text x="700" y="286" class="d-ok" font-size="11">signed, verified</text>
                            </g>

                            <g>
                                <rect x="830" y="96" width="230" height="216" rx="16" stroke-width="2" class="d-node d-node--tea" />
                                <text x="945" y="164" class="d-display d-ey" font-size="44">TEA</text>
                                <text x="945" y="192" class="d-t" font-size="12">SBOMs · provenance</text>
                                <text x="945" y="212" class="d-t" font-size="12">attestations · digests</text>
                                <text x="945" y="248" class="d-ok" font-size="12">public, queryable</text>
                            </g>
                        </g>

                        <g class="mover" opacity="0">
                            <circle r="7" class="d-dot" />
                            <animateMotion path="M190 132 L830 132" dur="6s" repeatCount="indefinite" />
                            <animate attributeName="opacity" dur="6s" values="0;1;1;0" keyTimes="0;0.05;0.92;1" repeatCount="indefinite" />
                        </g>
                        <g class="mover" opacity="0">
                            <circle r="7" class="d-dot d-dot--sand" />
                            <animateMotion path="M190 272 L830 272" begin="3s" dur="6s" repeatCount="indefinite" />
                            <animate attributeName="opacity" begin="3s" dur="6s" values="0;1;1;0" keyTimes="0;0.05;0.92;1" repeatCount="indefinite" />
                        </g>

                        <text x="545" y="360" class="d-mono d-dim" font-size="13" text-anchor="middle">you resolve it, then you verify it yourself</text>
                    </svg>
                </figure>
            </div>
            <div class="mk-wrap mk-wrap--prose">
                <div class="mk-prose lede">
                    <p class="lede__first">The usual line is that you cannot trust what you cannot read, so closed source and transparency are incompatible.</p>
                    <p>That folds two questions into one. Source access answers what the code does. Provenance answers a different question: is the thing I am about to run the thing that was built, from which commit, by which workflow, and what is inside it? You can answer the second without the first, and it is the one a security team has to answer before a deploy.</p>
                    <p>The Transparency Exchange API (TEA) is an OWASP standard that turns the second question into a lookup. A vendor publishes a product, its releases, and for each release the SBOMs, attestations and places to download it. A consumer starts from one identifier and walks to the exact artifact. Nothing in the model cares whether the source is open.</p>
                    <p>We use it two ways. Here is how, and then what it gives you that a security page does not.</p>
                </div>
            </div>
        </MkBand>

        <!-- ─── 01 Open source ────────────────────────────────────────────── -->
        <MkBand>
            <div class="mk-head">
                <p class="mk-ey">
                    01 · Open source
                </p>
                <h2 class="mk-h2 mk-h2--narrow">
                    Two tools, one signed statement per release.
                </h2>
                <p class="mk-lede">
                    The Vulnesis CLI and Belai are public repositories under open licences. Their release workflows publish to TEA and sign the same shape of provenance, so you can check a download against the build that made it.
                </p>
            </div>

            <div class="mk-g2">
                <div
                    v-for="r in repos"
                    :key="r.repo"
                    class="mk-card repo"
                >
                    <div class="repo__top">
                        <h3 class="repo__name">
                            {{ r.name }}
                        </h3>
                        <span class="mk-pill mk-pill--ink repo__lic">{{ r.licence }}</span>
                    </div>
                    <p class="mk-body">
                        {{ r.body }}
                    </p>
                    <div class="repo__links">
                        <a
                            :href="r.href"
                            target="_blank"
                            rel="noopener noreferrer"
                            class="mk-lk"
                            @click="track('repo_clicked')"
                        >github.com/{{ r.repo }}</a>
                        <a
                            :href="urlFor(`/resolve/tea/product/${r.product}`)"
                            class="mk-lk"
                            @click="track('tea_explorer_clicked')"
                        >Open in TEA Explorer</a>
                    </div>
                </div>
            </div>

            <h3 class="mk-h3 steps-head">
                What happens on every release.
            </h3>
            <div class="mk-g4">
                <div
                    v-for="s in steps"
                    :key="s.n"
                    class="mk-card mk-card--dark"
                >
                    <span class="mk-stat mk-stat--mint">{{ s.n }}</span>
                    <h4 class="mk-card__title">
                        {{ s.title }}
                    </h4>
                    <p class="mk-card__desc">
                        {{ s.body }}
                    </p>
                </div>
            </div>

            <p class="mk-body mk-body--lead note">
                One reusable workflow, <code>Vulnesis/cli/.github/workflows/slsa-provenance.yml</code>, does the signing for both repositories, and Belai pins it by commit. The signing identity is that file, so there is one workflow to read for both tools.
            </p>

            <div class="compare">
                <div class="compare__scroll">
                    <table class="compare__table">
                        <thead>
                            <tr>
                                <th>A release as published</th><th>cli v3.126.8</th><th>belai v0.163.0</th>
                            </tr>
                        </thead>
                        <tbody>
                            <tr
                                v-for="r in snapshot"
                                :key="r.row"
                            >
                                <td>{{ r.row }}</td><td class="compare__val">
                                    {{ r.cli }}
                                </td><td class="compare__val">
                                    {{ r.belai }}
                                </td>
                            </tr>
                        </tbody>
                    </table>
                </div>
            </div>
            <p class="caption">
                Counts are read from those two releases as published: the TEA record for the distributions, the signed bundle for the subjects. The subjects are every line of the release's checksums.txt plus checksums.txt itself.
            </p>
        </MkBand>

        <!-- ─── 02 Closed source ──────────────────────────────────────────── -->
        <MkBand tone="ink">
            <div class="mk-head">
                <p class="mk-ey mk-ey--mint">
                    02 · Closed source
                </p>
                <h2 class="mk-h2 mk-h2--on-dark mk-h2--narrow">
                    Keleustes Sandbox: you cannot read the source, you can read everything else.
                </h2>
                <p class="mk-lede mk-lede--on-dark">
                    Keleustes Sandbox is a managed machine, and its image and worker are closed source. That is a normal commercial position, and it is the case people say transparency cannot reach. For every image we build, these records are public:
                </p>
            </div>

            <div class="mk-g4">
                <div
                    v-for="c in pixPublishes"
                    :key="c.title"
                    class="mk-card mk-card--dark"
                >
                    <span class="mk-card__ey">{{ c.tag }}</span>
                    <h3 class="mk-card__title">
                        {{ c.title }}
                    </h3>
                    <p class="mk-card__desc">
                        {{ c.body }}
                    </p>
                </div>
            </div>

            <div class="mk-split mk-split--top pix-detail">
                <div class="mk-split__text">
                    <h3 class="mk-h3 mk-h3--on-dark pix-detail__title">
                        Reproducible, or it does not ship.
                    </h3>
                    <p class="mk-body mk-body--on-dark mk-body--lead">
                        The image is built with Nix on GitHub-hosted runners, built twice, and shipped only when both builds give the same hash. A sandbox also hashes every binary before Belai starts. An image that is the same twice, listed in full and signed over its digest is a claim you can test, whatever the licence on the source.
                    </p>
                    <p class="mk-body mk-body--on-dark mk-body--lead">
                        The Belai and Vulnesis binaries pinned inside the image are the release binaries from section one. Their hashes are subjects of the signed open source provenance, so the open and closed halves of the product verify against each other.
                    </p>
                </div>
                <div class="mk-split__media">
                    <span class="mk-ey mk-ey--mint mk-ey--sm">verify an image digest</span>
                    <pre class="mk-term code">{{ pixVerify }}</pre>
                    <div class="pix-detail__links">
                        <a
                            :href="urlFor(`/resolve/tea/product/${TEA_PIX_PRODUCT}`)"
                            class="mk-lk mk-lk--mint"
                            @click="track('pix_explorer_clicked')"
                        >Open Vulnesis/pix-sandbox in TEA Explorer</a>
                        <a
                            :href="`/tea/v1/product/${TEA_PIX_PRODUCT}/releases`"
                            class="mk-lk mk-lk--mint"
                            @click="track('pix_api_clicked')"
                        >Every image release, via the TEA API</a>
                    </div>
                </div>
            </div>
        </MkBand>

        <!-- ─── 03 Control ────────────────────────────────────────────────── -->
        <MkBand>
            <div class="mk-head">
                <p class="mk-ey">
                    03 · Control
                </p>
                <h2 class="mk-h2 mk-h2--narrow">
                    More control over your supply chain than you would otherwise have.
                </h2>
                <p class="mk-lede">
                    A security page asks you to believe. A TEA record gives your own tooling something to check. That moves the decision from the vendor to you, and it is why transparency matters more for closed source, not less.
                </p>
            </div>

            <div class="mk-g3">
                <div
                    v-for="c in controls"
                    :key="c.title"
                    class="mk-card"
                >
                    <span class="mk-card__ey">{{ c.tag }}</span>
                    <h3 class="mk-card__title">
                        {{ c.title }}
                    </h3>
                    <p class="mk-card__desc">
                        {{ c.body }}
                    </p>
                </div>
            </div>
        </MkBand>

        <!-- ─── 04 Try it ─────────────────────────────────────────────────── -->
        <MkBand tone="sand">
            <div class="mk-head">
                <p class="mk-ey">
                    04 · Check it yourself
                </p>
                <h2 class="mk-h2 mk-h2--narrow">
                    Every record here is public, so start querying.
                </h2>
                <p class="mk-lede">
                    No login is needed to read our catalogue. Use the Vulnesis CLI, any HTTP client, or the TEA Explorer in the Resolve Platform.
                </p>
            </div>
            <div class="mk-g2 codes">
                <div>
                    <span class="mk-ey mk-ey--sm">read the records</span>
                    <pre class="mk-term code">{{ queryCmd }}</pre>
                </div>
                <div>
                    <span class="mk-ey mk-ey--sm">verify a downloaded binary</span>
                    <pre class="mk-term code">{{ cliVerify }}</pre>
                </div>
            </div>
            <p class="caption">
                The CLI command names the binary by digest because the statement's subjects are file names, not paths. Change one byte of the download and verification fails.
            </p>
        </MkBand>

        <!-- ─── 05 Limits ─────────────────────────────────────────────────── -->
        <MkBand>
            <div class="mk-head">
                <p class="mk-ey">
                    05 · What this does not prove
                </p>
                <h2 class="mk-h2 mk-h2--narrow">
                    The claims, and where they stop.
                </h2>
                <p class="mk-lede">
                    Evidence is only worth publishing if it states its own limits. These are ours.
                </p>
            </div>
            <div class="mk-g3 limits">
                <div
                    v-for="l in limits"
                    :key="l.title"
                    class="rule-card"
                >
                    <h3 class="mk-item-title">
                        {{ l.title }}
                    </h3>
                    <p class="mk-body rule-card__body">
                        {{ l.body }}
                    </p>
                </div>
            </div>
        </MkBand>

        <!-- ─── Closing ───────────────────────────────────────────────────── -->
        <MkCta
            lede="Resolve the product, download the bundle, run cosign. If anything we say here does not hold, the record will show it."
            location="article_tea_transparency"
        >
            <template #title>
                Verify the next release <em>yourself.</em>
            </template>
            <template #actions>
                <a
                    :href="urlFor(`/resolve/tea/product/${TEA_PIX_PRODUCT}`)"
                    class="mk-cta__btn mk-cta__btn--sand"
                    @click="track('closing_explorer_clicked')"
                >Open the TEA Explorer</a>
                <RouterLink
                    to="/open-source"
                    class="mk-cta__btn mk-cta__btn--ghost"
                    @click="track('closing_open_source_clicked')"
                >
                    Our open source projects
                </RouterLink>
                <RouterLink
                    to="/features/keleustes-sandbox"
                    class="mk-cta__btn mk-cta__btn--ghost"
                    @click="track('closing_pix_sandbox_clicked')"
                >
                    Read about the Keleustes Sandbox
                </RouterLink>
            </template>
        </MkCta>
    </SeoPageLayout>
</template>

<style lang="scss" scoped>
@use "@styles/marketing" as mk;

@include mk.all;
@include mk.prose;

// ── Two-lane figure ───────────────────────────────────
.lanes { margin: 0 0 64px; }
.lanes__svg { display: block; width: 100%; height: auto; }

.d-bg { fill: var(--vx-ink-3); stroke: mk.mint(18%); }
.d-mono { font-family: mk.$mono; }
.d-display { font-family: mk.$display; }
.d-ey { fill: var(--vx-mint); font-size: 13px; }
.d-display.d-ey { font-size: 44px; }
.d-faint { fill: mk.bone(45%); }
.d-dim { fill: mk.bone(60%); }
.d-t { fill: var(--vx-cream); }
.d-ok { fill: var(--vx-mint-light); }
.d-sand { fill: var(--vx-sand); }
.d-line { stroke: mk.mint(55%); }
.d-node { fill: var(--vx-ink-2); stroke: mk.mint(60%); }
.d-node--ok { stroke: var(--vx-mint-light); }
.d-node--sand { stroke: color-mix(in srgb, var(--vx-sand) 60%, transparent); }
.d-node--tea { stroke: var(--vx-mint); }
.d-dot { fill: var(--vx-mint); }
.d-dot--sand { fill: var(--vx-sand); }

@keyframes flow { to { stroke-dashoffset: -40; } }
.flowline { stroke-dasharray: 6 14; animation: flow 1.2s linear infinite; }

// ── Lede ──────────────────────────────────────────────
.lede__first {
    font-family: mk.$display;
    font-size: 26px;
    line-height: 1.4;
}

// ── 01 repos, steps and table ─────────────────────────
.repo {
    display: flex;
    flex-direction: column;
    gap: 14px;
}

.repo__top {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
}

.repo__name {
    margin: 0;
    font-family: mk.$display;
    font-weight: 400;
    font-size: 30px;
}

.repo__lic { text-transform: none; letter-spacing: 0.04em; }

.repo__links {
    display: flex;
    flex-wrap: wrap;
    gap: 8px 20px;
}

.steps-head { margin: 56px 0 20px; }

.note {
    max-width: 780px;
    margin-top: 32px;
}

.note code {
    font-family: mk.$mono;
    font-size: 0.88em;
    padding: 2px 6px;
    border-radius: 6px;
    background: var(--vx-ink-05);
}

.compare {
    margin-top: 40px;
    border-radius: 14px;
    overflow: hidden;
    border: 1px solid mk.$hair;
}

.compare__scroll { overflow-x: auto; }

.compare__table {
    width: 100%;
    min-width: 560px;
    border-collapse: collapse;
    font-size: 16px;
    background: var(--vx-white);

    thead tr { background: var(--vx-ink); color: var(--vx-cream); text-align: left; }
    th { padding: 16px 22px; font-weight: 600; }
    td { padding: 14px 22px; }
    tbody tr { border-top: 1px solid mk.$hair-soft; }
}

.compare__val {
    font-family: mk.$mono;
    font-size: 14px;
    color: mk.$mint-on-light;
}

.caption {
    max-width: 780px;
    margin: 14px 0 0;
    font-size: 14px;
    line-height: 1.6;
    color: var(--vx-fg-muted);
}

// ── 02 closed source ──────────────────────────────────
.pix-detail { margin-top: 64px; }
.pix-detail__title { margin-top: 0; }

.pix-detail__links {
    display: flex;
    flex-direction: column;
    gap: 8px;
    margin-top: 16px;
}

.code {
    margin: 10px 0 0;
    font-size: 12px;
    white-space: pre;
}

// ── 04 and 05 ─────────────────────────────────────────
.codes { align-items: start; }
.limits { gap: 32px 24px; }

.rule-card {
    padding-top: 20px;
    border-top: 2px solid var(--vx-ink);
}

.rule-card__body { margin-top: 8px; }

@media (prefers-reduced-motion: reduce) {
    .flowline { animation: none !important; }
    .mover { display: none; }
}
</style>
