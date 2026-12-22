<script setup lang="ts">
// Marketing page for the Transparency Exchange API implementation.
//
// Every figure quoted here is from the committed conformance report generated
// against the deployed server (docs/tea/tea-conformance-report-1.0.0.md), not from an
// aspiration. Where a claim would need evidence we do not hold, the page says
// what we do not publish instead, which is the whole argument of the feature.
import SeoPageLayout from '@/components/SeoPageLayout.vue'
import { TRANSPARENCY_EXCHANGE_PAGE } from '@shared/legacy-feature-pages'
import TeaDocBlock from '@/components/tea/TeaDocBlock.vue'
import { useGA4 } from '@shared/ga4-client'
import { nextTick, onMounted, onUnmounted } from 'vue'
import { useRouter } from 'vue-router'
import MarketingShowcase, { type ShowcaseShot } from '@/components/marketing/marketing-showcase.vue'
import GetDemoButton from '@/components/marketing/GetDemoButton.vue'
import MkBand from '@/components/marketing/mk-band.vue'
import MkCta from '@/components/marketing/mk-cta.vue'
import MkHero from '@/components/marketing/mk-hero.vue'
import { DOCS } from '@/shared/docs-links'

const teaShots: ShowcaseShot[] = [
    { name: 'tea-spot-v2', width: 2400, height: 1688, alt: 'The TEA Explorer. A count of components in the transparency log, split into those with and without a known advisory, sits above cards for open source, first party and component catalogues and for publishing.' },
    { name: 'tea-product-spot-v2', width: 2400, height: 1688, alt: 'The TEA product page for Vulnesis/belai. It shows the product with its UUID, TEI and PURL identifiers, a count of releases published, a search by version and the latest release with open and copy buttons.' },
    { name: 'tea-insights-spot-v2', width: 2400, height: 1310, alt: 'The TEA Explorer insights: five tiles for components, direct dependencies, components carrying advisories, components scored by OpenSSF and components with SLSA provenance, each with its count and the CEL predicate behind it, above bar charts of components by ecosystem and by direct versus transitive.' },
]

// ── Integration walkthrough ─────────────────────────────────────────────────
//
// Transcripts, not illustrations. Each pair below was captured from the live
// public API, so a reader can paste the request and compare what they get.
// Long arrays are truncated with an explicit marker rather than reshaped: a
// documented field that does not exist is worse than an undocumented one,
// because a reader will code against it.

// TEA's first step resolves the domain out of the identifier to the discovery
// host: A, AAAA and CNAME, per the discovery specification. It is shown as a
// transcript like every other step: a section headed "start at DNS" whose only
// transcript is an HTTP request teaches the wrong shape.
const dnsRequest = `dig +noall +answer vulnes.is A vulnes.is AAAA`

const dnsResponse = `vulnes.is.  119  IN  A     172.66.157.213
vulnes.is.  119  IN  A     104.20.37.56
vulnes.is.  284  IN  AAAA  2606:4700:10::6814:2538
vulnes.is.  284  IN  AAAA  2606:4700:10::ac42:9dd5
// Anycast addresses, so yours will differ. These are the hosts
// discovery runs against.`

const wellKnownResponse = `{
  "schemaVersion": 1,
  "endpoints": [
    {
      "url": "https://www.vulnes.is/tea",
      "versions": ["1.0.0", "0.4.0"],
      "priority": 1
    }
  ]
}`

const discoveryRequest = `curl 'https://www.vulnes.is/tea/v1.0.0/discovery\\
  ?tei=tei%3A%2F%2Fvulnes.is%2Fuuid%2F54e8820d-0803-5a4f-858d-88a279486564'`

const discoveryResponse = `[
  {
    "productReleaseUuid": "8b406807-739d-5b4b-aae6-18ffb9e56c17",
    "servers": [
      {
        "rootUrl": "https://www.vulnes.is/tea",
        "versions": ["1.0.0", "0.4.0"]
      }
    ]
  }
]`

const productsResponse = `{
  "hasNext": false,
  "nextPageToken": "",
  "results": [
    {
      "uuid": "54e8820d-0803-5a4f-858d-88a279486564",
      "name": "Vulnesis/cli",
      "identifiers": [
        {
          "idType": "TEI",
          "idValue": "urn:tei:uuid:vulnes.is:54e8820d-0803-5a4f-858d-88a279486564"
        },
        { "idType": "PURL", "idValue": "pkg:github/Vulnesis/cli" }
      ]
    }
  ]
}`

const releasesRequest = `curl 'https://www.vulnes.is/tea/v1\\
  /product/54e8820d-0803-5a4f-858d-88a279486564/releases'`

const releasesResponse = `{
  "hasNext": false,
  "nextPageToken": "",
  "results": [
    {
      "uuid": "e5fe63be-d3d0-5b7a-a3bc-39525d15cf88",
      "version": "v0.0.1",
      "releaseDate": "2026-08-02T05:55:17Z",
      "components": [
        {
          "uuid": "41714f49-4f06-5a3b-96d4-c83f7d78a270",
          "release": "3e6a317c-6027-5448-abd7-5f260cec7e4b"
        }
      ]
    }
  ]
}`

const componentReleaseRequest = `curl 'https://www.vulnes.is/tea/v1\\
  /componentRelease/3e6a317c-6027-5448-abd7-5f260cec7e4b'`

const componentReleaseResponse = `{
  "release": {
    "uuid": "3e6a317c-6027-5448-abd7-5f260cec7e4b",
    "componentName": "Vulnesis/cli",
    "version": "v0.0.1",
    "identifiers": [
      { "idType": "PURL", "idValue": "pkg:github/Vulnesis/cli@v0.0.1" }
    ],
    "distributions": [
      {
        "distributionId": "c5142319-96cc-5959-ab0b-04e05462a28d",
        "description": "vulnesis-darwin-amd64",
        "url": "https://github.com/Vulnesis/cli/releases/download/v0.0.1/vulnesis-darwin-amd64",
        "checksums": [
          {
            "algType": "SHA-256",
            "algValue": "93d9a6b3ac331b8866f494c56b2be62a2593f18e341cfed8206cf2be37e4b846"
          }
        ]
      },
      {
        "distributionId": "…",
        "description": "Homebrew: brew install vulnesis/tap/vulnesis",
        "url": "https://github.com/Vulnesis/homebrew-tap"
      }
      // 14 distributions in total: one per published binary, plus the
      // install channels that have no single file to fetch.
    ]
  },
  "latestCollection": {
    "version": 1,
    "updateReason": { "type": "INITIAL_RELEASE" },
    "artifacts": [
      {
        "name": "vulnetix.cdx.json",
        "type": "BOM",
        "formats": [
          {
            "mediaType": "application/vnd.cyclonedx+json",
            "url": "https://www.vulnes.is/tea/v1/artifact/30054fe0-f6f8-58e8-970e-8105568bcd70/1/download"
          }
        ]
      }
    ]
  }
}`

// ── Screenshots ─────────────────────────────────────────────────────────────
//
// Captures of the console against the live transparency log, not mockups. The
// figures they belong to carry a caption each, because on this page a
// screenshot is an exhibit: the argument in the section above it is either
// visible in the picture or it is not being made.
const SHOTS = 'https://vulnes.is/marketing/images'

const explorerShot = `${SHOTS}/tea-explorer-screenshot.png`
const celShot = `${SHOTS}/cel-expression-screenshot.png`
const ossShot = `${SHOTS}/tea-explorer-oss-screenshot.png`
const releaseShot = `${SHOTS}/tea-explorer-release-screenshot.png`
const componentShot = `${SHOTS}/tea-explorer-component-screenshot.png`
const publishShot = `${SHOTS}/tea-publishing-screenshot.png`

const specLinks = [
    {
        href: 'https://github.com/CycloneDX/transparency-exchange-api',
        text: 'CycloneDX/transparency-exchange-api',
        note: 'the OWASP TEA working group repository, where the consumption OpenAPI document lives. We serve 1.0.0, and 0.4.0 for clients that pin it.',
    },
    {
        href: 'https://github.com/CycloneDX/transparency-exchange-api/blob/main/spec/openapi.yaml',
        text: 'spec/openapi.yaml',
        note: 'the consumption specification itself, and the contract every response on this page is validated against.',
    },
    {
        href: 'https://github.com/0x73746F66/transparency-exchange-api/blob/main/spec/publisher/openapi.yaml',
        text: 'spec/publisher/openapi.yaml',
        note: 'the publication operations, generated from the consumption document so the two cannot drift. Not yet upstream.',
    },
]
const ga4 = useGA4()

const observeReveal = (): void => {
    const observer = new IntersectionObserver(entries => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.classList.add('revealed')
                observer.unobserve(entry.target)
            }
        })
    }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' })

    document.querySelectorAll('.reveal-on-scroll').forEach(el => observer.observe(el))
}

onMounted(() => {
    ga4.trackPageView('/features/transparency-exchange')
    nextTick(() => observeReveal())

    const script = document.createElement('script')

    script.type = 'application/ld+json'
    script.textContent = JSON.stringify({
        '@context': 'https://schema.org',
        '@type': 'WebPage',
        '@id': 'https://www.vulnes.is/features/transparency-exchange#webpage',
        name: 'Transparency Exchange API',
        description:
            'A conformant OWASP Transparency Exchange API (TEA) server and client. Publish SBOMs, CBOMs, AI-BOMs, VEX, SARIF, OpenSSF Scorecard results and SLSA provenance against a standard object graph any consumer can resolve from an identifier, and browse anyone else\'s TEA endpoint from the same TEA Explorer.',
        url: 'https://www.vulnes.is/features/transparency-exchange',
        isPartOf: { '@id': 'https://www.vulnes.is/#website' },
        about: [
            'Transparency Exchange API',
            'TEA',
            'CycloneDX',
            'SBOM',
            'CBOM',
            'AI-BOM',
            'VEX',
            'Software transparency',
            'TEI',
            'Common Lifecycle Enumeration',
            'CLE',
            'OpenSSF Scorecard',
            'SLSA provenance',
            'EU Cyber Resilience Act',
            'SSDF',
        ],
    })
    document.head.appendChild(script)
})

onUnmounted(() => {
    const script = document.head.querySelector('script[type="application/ld+json"]')

    if (script) script.remove()
})

const trackCta = (action: string): void => {
    ga4.trackEvent('cta_click', { button_location: 'transparency_exchange', action })
}

const router = useRouter()

const requestDemo = (): void => {
    trackCta('demo_footer')
    router.push('/request-a-demo')
}

/** The object graph, in the order a consumer walks it. */
const objects = [
    {
        kind: 'Product',
        title: 'What you ship',
        body: 'A lineage, not a version. Addressed by a stable UUID and by Package URL, so the same product resolves whichever identifier a consumer happens to hold.',
    },
    {
        kind: 'Release',
        title: 'A point in that lineage',
        body: 'Carries both the tag and the commit purl, so a release stays reachable by the name a human used and by the one CI recorded.',
    },
    {
        kind: 'Component',
        title: 'What it is made of',
        body: 'The same object type as a product. A component here is somebody else\'s product, which is the point of the standard.',
    },
    {
        kind: 'Collection',
        title: 'What was published, and why it changed',
        body: 'Versioned sets of artifacts with an update reason, so a consumer can tell a re-issue from a correction.',
    },
    {
        kind: 'Artifact',
        title: 'The evidence itself',
        body: 'Each format with its own media type, download URL and checksums. A transparency claim you cannot verify is one you should not act on.',
    },
]

/** What we actually publish as artifacts. */
const artifacts = [
    { label: 'SBOM', body: 'CycloneDX software bills of materials from every scanned build.' },
    { label: 'CBOM', body: 'Cryptographic inventory: algorithms, key lengths and protocols in use.' },
    { label: 'AI-BOM', body: 'AI agents, SDKs and the models a repository actually invokes.' },
    { label: 'VEX', body: 'Exploitability statements, so a consumer knows which advisories apply.' },
    { label: 'SARIF', body: 'Static analysis, secrets, IaC and container findings in the open format.' },
    { label: 'OpenSSF Scorecard', body: 'Supply-chain posture scores for the projects that carry them.' },
    { label: 'SLSA provenance', body: 'Build attestations recorded against a release.' },
    { label: 'Release notes', body: 'The published notes for a release, alongside the machine-readable evidence.' },
]

/** Conformance figures, quoted from the committed TEA 1.0.0 report. */
const conformance = [
    { value: '28 / 28', label: 'Specification operations exercised' },
    { value: '212 / 212', label: 'Test cases passed, own catalogue' },
    { value: '213 / 213', label: 'Test cases passed, open-source catalogue' },
    { value: '27 / 27', label: 'Insights API test cases passed' },
    { value: '0', label: 'Failures' },
    { value: '91 ms', label: 'Cold start, index not yet built' },
]

/** CEL examples that run as written against the Insights API. */
const celExamples = [
    { expr: 'component.direct', body: 'Everything declared by a manifest rather than pulled in transitively.' },
    { expr: 'size(component.vulnerabilities) > 0', body: 'Every component carrying at least one known advisory.' },
    { expr: 'component.scorecard.score > 0', body: 'Components with an OpenSSF Scorecard result on record.' },
    { expr: 'size(component.provenance) > 0', body: 'Components with build provenance attestations.' },
    { expr: 'component.licenseType == "Copyleft"', body: 'Licence obligations, answered as a CycloneDX document.' },
]
</script>

<template>
    <SeoPageLayout
        :title="TRANSPARENCY_EXCHANGE_PAGE.title"
        :description="TRANSPARENCY_EXCHANGE_PAGE.description"
        :keywords="TRANSPARENCY_EXCHANGE_PAGE.keywords"
    >
        <div class="tea">
            <!-- Hero -->
            <MkHero
                class="tea-hero"
                eyebrow="Transparency Exchange API"
                :docs-href="DOCS.tea"
                docs-label="TEA docs"
                docs-track="docs_tea"
            >
                <template #title>
                    Publishing an SBOM is not the same as <em>being transparent.</em>
                </template>
                <template #lede>
                    <p class="mk-hero__lede tea-lede">
                        An SBOM emailed to a customer answers one question, once, for one person.
                        The <strong>OWASP Transparency Exchange API</strong> makes it an endpoint
                        instead: a consumer starts from a single identifier, resolves it through
                        DNS, and walks a standard object graph to the exact artifact they need,
                        without asking you for anything.
                    </p>
                    <p class="mk-hero__lede tea-lede">
                        Vulnesis analyses millions of open-source packages across dozens of
                        ecosystems, and serves TEA 1.0.0, and 0.4.0 for clients that pin it, over your own
                        software and over the open-source projects it depends on, through the same API. It also
                        ships a client, so you can browse your suppliers' endpoints the same way
                        they browse yours.
                    </p>
                </template>
                <template #actions>
                    <GetDemoButton location="transparency_exchange_hero" />
                    <a
                        class="mk-hero-btn mk-hero-btn--mint"
                        href="https://github.com/CycloneDX/transparency-exchange-api"
                        target="_blank"
                        rel="noopener noreferrer"
                        @click="trackCta('spec')"
                    >
                        Read the specification
                    </a>
                </template>
                <template #visual>
                    <div class="tea-chain">
                        <p class="tea-chain-title">
                            From identifier to evidence
                        </p>
                        <ol class="tea-chain-list">
                            <li>
                                <code>tei://vulnes.is/uuid/…</code>
                                <span>An identifier, from anywhere.</span>
                            </li>
                            <li>
                                <code>dig vulnes.is</code>
                                <span>The domain part is the authority. A, AAAA or CNAME names the discovery host.</span>
                            </li>
                            <li>
                                <code>/.well-known/tea</code>
                                <span>Which endpoints exist, and which versions.</span>
                            </li>
                            <li>
                                <code>/tea/v1.0.0/discovery?tei=…</code>
                                <span>Resolve the identifier to the object.</span>
                            </li>
                            <li>
                                <code>…/collection/latest</code>
                                <span>The artifacts, with checksums.</span>
                            </li>
                        </ol>
                        <p class="tea-chain-foot">
                            No portal. No support ticket. No spreadsheet of contacts.
                        </p>
                    </div>
                </template>
            </MkHero>

            <!-- Product screenshots -->
            <MarketingShowcase
                id="in-the-console"
                :shots="teaShots"
                eyebrow="In the Resolve Platform"
                headline="Browse the catalogue, then follow one product to its releases"
                lede="The TEA explorer counts what the transparency log holds, then lets you open a product, see every release and copy the identifiers a consumer needs."
                tone="sand"
            />

            <!-- The principle -->
            <MkBand
                id="principle"
                tone="ink"
            >
                <div class="mk-head reveal-on-scroll">
                    <span class="mk-ey mk-ey--mint">The principle</span>
                    <h2 class="mk-h2 mk-h2--on-dark">
                        There is no third party.
                    </h2>
                    <p class="mk-lede mk-lede--on-dark">
                        Most tools split software into "ours" and "theirs" and then model the two
                        differently. One gets a full record, the other gets a row in a dependency
                        table. TEA does not, and neither do we. A component in your SBOM is somebody
                        else's product, published against the same schema, reachable through the same
                        operations.
                    </p>
                </div>
                <div class="mk-g2">
                    <div class="mk-card mk-card--dark reveal-on-scroll">
                        <span class="mk-card__ey">Same API</span>
                        <h3 class="mk-card__title">
                            Two catalogues, one implementation
                        </h3>
                        <p class="mk-card__desc tea-card-body">
                            Your own software and the open-source projects you depend on are served
                            by the same router, the same schemas and the same conformance suite.
                            A consumer cannot tell from a response which one they are reading,
                            which is exactly the point.
                        </p>
                        <p class="tea-scale">
                            <strong>3.2M+</strong> open-source packages analysed across
                            <strong>37</strong> ecosystems.
                        </p>
                    </div>
                    <div class="mk-card mk-card--dark reveal-on-scroll">
                        <span class="mk-card__ey">Perspective, not schema</span>
                        <h3 class="mk-card__title">
                            "Third party" is a reporting view
                        </h3>
                        <p class="mk-card__desc tea-card-body">
                            Whether something counts as third-party depends entirely on who is
                            asking. That belongs in a report, not in the data model, so the
                            transparency log stays one log, and the perspective is applied when
                            somebody reads it.
                        </p>
                    </div>
                </div>

                <figure class="tea-figure reveal-on-scroll">
                    <div class="mk-frame mk-frame--dark">
                        <img
                            :src="ossShot"
                            alt="The TEA Explorer showing release 0.0.1 of the open-source project spatie/regex: its TEI and Package URL identifiers, the component release it is assembled from, two versioned collections holding release notes and an OpenSSF Scorecard attestation, and a lifecycle timeline recording that it was released and later superseded"
                            loading="lazy"
                            decoding="async"
                            width="3822"
                            height="2184"
                        >
                    </div>
                    <figcaption class="tea-figcaption tea-figcaption--on-dark">
                        <code>spatie/regex</code> is not our software and we did not ask its
                        maintainers for anything. It is rendered by the same screen, served by
                        the same operations and validated against the same schemas as the
                        products we publish ourselves. That is what "there is no third party"
                        looks like when it is a data model rather than a slogan.
                    </figcaption>
                </figure>
            </MkBand>

            <!-- Object graph -->
            <MkBand id="object-graph">
                <div class="mk-head reveal-on-scroll">
                    <span class="mk-ey">The object graph</span>
                    <h2 class="mk-h2">
                        Five object types, and a path between any two
                    </h2>
                    <p class="mk-lede">
                        The specification defines the shape; every response is validated against it.
                        Nothing here is a Vulnesis extension a consumer would have to learn.
                    </p>
                </div>
                <div class="mk-g3">
                    <div
                        v-for="o in objects"
                        :key="o.kind"
                        class="mk-card reveal-on-scroll"
                    >
                        <span class="mk-card__ey">{{ o.kind }}</span>
                        <h3 class="mk-card__title">
                            {{ o.title }}
                        </h3>
                        <p class="mk-card__desc tea-card-body">
                            {{ o.body }}
                        </p>
                    </div>
                </div>

                <figure class="tea-figure reveal-on-scroll">
                    <div class="mk-frame">
                        <img
                            :src="releaseShot"
                            alt="Release v3.82.2 of Vulnesis/cli in the TEA Explorer: two TEI identifiers and a Package URL, the component release it is assembled from, a version 1 collection holding a CycloneDX bill of materials with its SHA-256 checksum, and a lifecycle timeline showing the release being observed and then superseded"
                            loading="lazy"
                            decoding="async"
                            width="3822"
                            height="2184"
                        >
                    </div>
                    <figcaption class="tea-figcaption">
                        One release, with every object type on the same screen: the identifiers a
                        consumer might arrive holding, the component release underneath it, the
                        collection and the artifact inside that, and the checksum which decides
                        whether the artifact is worth acting on.
                    </figcaption>
                </figure>
            </MkBand>

            <!-- Artifacts -->
            <MkBand
                id="artifacts"
                flush
            >
                <div class="mk-head reveal-on-scroll">
                    <span class="mk-ey">What gets published</span>
                    <h2 class="mk-h2">
                        Every format your scans already produce
                    </h2>
                    <p class="mk-lede">
                        These are not re-generated for TEA. They are the artifacts your builds and
                        scans already emitted, indexed and served through a standard interface, each
                        with the checksums that make it verifiable.
                    </p>
                </div>
                <div class="mk-g4">
                    <div
                        v-for="a in artifacts"
                        :key="a.label"
                        class="mk-card tea-artifact reveal-on-scroll"
                    >
                        <span class="tea-artifact-label">{{ a.label }}</span>
                        <p class="mk-card__desc">
                            {{ a.body }}
                        </p>
                    </div>
                </div>
            </MkBand>

            <!-- Conformance -->
            <MkBand
                id="conformance"
                tone="ink"
            >
                <div class="mk-head reveal-on-scroll">
                    <span class="mk-ey mk-ey--mint">Evidence</span>
                    <h2 class="mk-h2 mk-h2--on-dark">
                        Conformance we measured, not conformance we claim
                    </h2>
                    <p class="mk-lede mk-lede--on-dark">
                        "Supports TEA" is unfalsifiable. So the suite replays every operation the
                        specification declares against the deployed server, validates each response
                        against the published JSON Schema, and writes a report. The report is in the
                        repository, and it is regenerated from a real run, not hand-written.
                    </p>
                </div>

                <div class="mk-g3 tea-stats reveal-on-scroll">
                    <div
                        v-for="c in conformance"
                        :key="c.label"
                        class="tea-stat"
                    >
                        <span class="mk-stat mk-stat--mint tea-stat-value">{{ c.value }}</span>
                        <span class="tea-stat-label">{{ c.label }}</span>
                    </div>
                </div>

                <div class="tea-measure reveal-on-scroll">
                    <p class="mk-body mk-body--lead mk-body--on-dark">
                        The suite also runs negative controls. An unauthenticated request must be
                        refused, a malformed page token must be rejected, a published URL must not be
                        plaintext. A test that only proves the happy path proves very little.
                    </p>
                    <p class="mk-body mk-body--lead mk-body--on-dark">
                        The figures are for TEA 1.0.0, the version a client uses by default. At 1.0.0
                        the suite also checks the headers the specification now requires, such as the
                        Bearer challenge on a refusal and the validators on a download, and it follows
                        a page token it was given and expects a mismatched one to be refused. The 0.4.0
                        report is published beside it, because 0.4.0 is still served.
                    </p>
                    <p class="mk-body mk-body--lead mk-body--on-dark">
                        The open-source run replays the suite against a fixed 300-project sample, so the
                        result is reproducible between runs. That figure is the size of the sample, not
                        the size of the catalogue.
                    </p>
                </div>

                <div class="mk-actions">
                    <a
                        class="mk-btn mk-btn--sand"
                        :href="DOCS.teaConformance"
                        target="_blank"
                        rel="noopener noreferrer"
                        @click="trackCta('report')"
                    >
                        Read the conformance report
                    </a>
                    <a
                        class="mk-btn mk-btn--ghost"
                        :href="DOCS.teaConsume"
                        target="_blank"
                        rel="noopener noreferrer"
                        @click="trackCta('catalogue')"
                    >
                        The conformance sample
                    </a>
                </div>
            </MkBand>

            <!-- Insights -->
            <MkBand id="insights">
                <div class="mk-head reveal-on-scroll">
                    <span class="mk-ey">Insights API</span>
                    <h2 class="mk-h2">
                        Ask a question, get a CycloneDX document
                    </h2>
                    <p class="mk-lede">
                        A separate specification with its own interface: you send a
                        <strong>CEL predicate</strong> evaluated over every product-and-component pair,
                        and the answer comes back as a CycloneDX fragment. The expression <em>is</em> the
                        query, and there is no bespoke filter syntax to learn, and no result you cannot
                        reproduce.
                    </p>
                </div>
                <div class="mk-g2">
                    <div
                        v-for="e in celExamples"
                        :key="e.expr"
                        class="mk-card tea-cel reveal-on-scroll"
                    >
                        <code class="tea-cel-expr">{{ e.expr }}</code>
                        <p class="mk-card__desc">
                            {{ e.body }}
                        </p>
                    </div>
                </div>

                <figure class="tea-figure reveal-on-scroll">
                    <div class="mk-frame">
                        <img
                            :src="celShot"
                            alt="The CEL query console in the Vulnesis TEA Explorer: an expression bar holding size(component.provenance) greater than zero, a rail of grouped example predicates, and the CycloneDX response with the match count, HTTP status and elapsed time above it"
                            loading="lazy"
                            decoding="async"
                            width="3822"
                            height="2184"
                        >
                    </div>
                    <figcaption class="tea-figcaption">
                        The Resolve Platform names the predicate it ran in the response metadata, so an
                        answer carries the question that produced it. The rail on the left is the
                        language taught by example, and the Fields tab lists every path an
                        expression can address.
                    </figcaption>
                </figure>

                <p class="mk-body mk-body--lead tea-measure">
                    Responses are CycloneDX 1.6 by default, because that is what the Insights
                    specification pins, with 1.7 available by content negotiation for consumers
                    that want it.
                </p>
            </MkBand>

            <!-- Lifecycle -->
            <MkBand id="lifecycle">
                <div class="mk-head reveal-on-scroll">
                    <span class="mk-ey">Lifecycle</span>
                    <h2 class="mk-h2">
                        "Should I still be running this?"
                    </h2>
                    <p class="mk-lede">
                        The Common Lifecycle Enumeration feed answers the question a version number
                        cannot. Three kinds of statement, kept distinct because they carry different
                        authority.
                    </p>
                </div>
                <div class="mk-g3">
                    <div class="mk-card reveal-on-scroll">
                        <span class="tea-swatch tea-swatch--mint" />
                        <span class="mk-card__ey">First-hand</span>
                        <h3 class="mk-card__title">
                            Released
                        </h3>
                        <p class="mk-card__desc tea-card-body">
                            This server observed this version at this instant. An observation we
                            made ourselves, and can stand behind.
                        </p>
                    </div>
                    <div class="mk-card reveal-on-scroll">
                        <span class="tea-swatch tea-swatch--ink" />
                        <span class="mk-card__ey">Derived</span>
                        <h3 class="mk-card__title">
                            Superseded by
                        </h3>
                        <p class="mk-card__desc tea-card-body">
                            A release with a newer sibling is superseded by it. No policy is
                            invented. The only claim is that a later version exists, which the
                            same feed already demonstrates.
                        </p>
                    </div>
                    <div class="mk-card reveal-on-scroll">
                        <span class="tea-swatch tea-swatch--sand" />
                        <span class="mk-card__ey">Cited</span>
                        <h3 class="mk-card__title">
                            End of support, end of life
                        </h3>
                        <p class="mk-card__desc tea-card-body">
                            Upstream's own dates, matched to the version cycle they cover, each
                            linking the vendor's published policy so you can check the claim at
                            its source instead of taking ours for it.
                        </p>
                    </div>
                </div>

                <div class="mk-panel tea-note reveal-on-scroll">
                    <h3 class="mk-item-title tea-note-title">
                        What we deliberately do not publish
                    </h3>
                    <p class="mk-body">
                        No manufactured support policy for your own repositories. Nothing in a scan
                        record establishes when support for a commit ends, and a guess in a
                        machine-readable feed is worse than a silence, because a consumer may act on it.
                        Where there is no upstream policy on record, the feed says so rather than
                        filling the gap.
                    </p>
                </div>
            </MkBand>

            <!-- Publishing -->
            <MkBand id="publishing">
                <div class="mk-head reveal-on-scroll">
                    <span class="mk-ey">Publishing</span>
                    <h2 class="mk-h2">
                        Two answers, and the graph builds itself
                    </h2>
                    <p class="mk-lede">
                        Publishing to TEA means creating a product, a release, a collection, an
                        artifact, a format, a signature and a distribution, in that order. That is
                        the specification's shape and it is right. It is not a form somebody should
                        have to fill in, so we ask which software and which version, and derive the
                        rest.
                    </p>
                    <p class="mk-lede">
                        A release workflow that writes a GitHub attestation and a TEA release from the same bytes is on
                        <RouterLink to="/features/github-scanning#provenance">
                            GitHub scanning
                        </RouterLink>.
                    </p>
                </div>

                <figure class="tea-figure reveal-on-scroll">
                    <div class="mk-frame">
                        <img
                            :src="publishShot"
                            alt="The publish-a-release composer in the Resolve Platform: a repository picker that has filled in the Package URL, a version with patch, minor and major bump buttons, a drop zone for evidence files, install-channel templates for GitHub, containers, npm, PyPI and Homebrew, a derived update reason, and a panel naming every object the release will create"
                            loading="lazy"
                            decoding="async"
                            width="3822"
                            height="2184"
                        >
                    </div>
                    <figcaption class="tea-figcaption">
                        Picking a repository Vulnesis already scans fills in the Package URL.
                        The version is bumped from the last release you published. Dropped files
                        classify themselves, so an SBOM arrives as a <code>BOM</code> with the
                        right media type without anyone consulting the specification. The panel
                        along the bottom names every object before the button is pressed.
                    </figcaption>
                </figure>

                <div class="mk-g3 tea-rows">
                    <div class="tea-row reveal-on-scroll">
                        <h3 class="mk-item-title">
                            Derived, never assumed
                        </h3>
                        <p class="mk-item-desc">
                            Every inferred value lands in a field you can overwrite, and it
                            stops following the version the moment you do. A wrong guess in a
                            transparency log is worse than a blank, because a consumer will
                            act on it.
                        </p>
                    </div>
                    <div class="tea-row reveal-on-scroll">
                        <h3 class="mk-item-title">
                            Signatures recorded, not invented
                        </h3>
                        <p class="mk-item-desc">
                            The signature location is proposed from the convention cosign
                            already follows and the scheme is read from the suffix, so a
                            consumer verifies rather than guesses. We record where you
                            publish it. We never fetch it, and we never sign on your behalf.
                        </p>
                    </div>
                    <div class="tea-row reveal-on-scroll">
                        <h3 class="mk-item-title">
                            Private until you say otherwise
                        </h3>
                        <p class="mk-item-desc">
                            Objects are created private and made public in a separate,
                            confirmed step. Nothing published while a release was half-built
                            is readable, and going public is treated as irreversible, because
                            whatever was fetched stays fetched.
                        </p>
                    </div>
                </div>
            </MkBand>

            <!-- Explorer -->
            <MkBand id="explorer">
                <div class="mk-head reveal-on-scroll">
                    <span class="mk-ey">The other direction</span>
                    <h2 class="mk-h2">
                        A client as well as a server
                    </h2>
                    <p class="mk-lede">
                        Transparency is only worth anything if it travels both ways. The TEA Explorer
                        in the Resolve Platform reads <em>any</em> conformant endpoint: ours, your
                        suppliers', a project you depend on.
                    </p>
                </div>
                <div class="mk-g2 tea-cols">
                    <div class="reveal-on-scroll">
                        <h3 class="mk-h3 tea-h3">
                            Verified before it is trusted
                        </h3>
                        <p class="mk-body mk-body--lead">
                            Adding a provider resolves the domain, reads its discovery document,
                            checks whether it wants a credential and whether yours is accepted, then
                            walks the object graph to see which operations it really implements. You
                            see that report before anything is saved.
                        </p>
                        <p class="mk-body mk-body--lead">
                            Credentials are encrypted under a key bound to your organisation and
                            never returned to the browser. Requests to a supplier's endpoint go
                            through a guarded server-side path that refuses to connect to anything
                            but a public address.
                        </p>
                    </div>
                    <div class="reveal-on-scroll">
                        <h3 class="mk-h3 tea-h3">
                            Show your working
                        </h3>
                        <p class="mk-body mk-body--lead">
                            Every screen has a drawer that shows the OpenAPI operation behind it, the
                            response model with each field's meaning, the raw JSON that came back,
                            and a curl command that reproduces the call against whichever provider
                            you have selected.
                        </p>
                        <p class="mk-body mk-body--lead">
                            Insights over the Vulnesis transparency log is available on the free
                            tier with real data, not a sample. Registering and querying other
                            organisations' endpoints is a Pro feature.
                        </p>
                    </div>
                </div>

                <figure class="tea-figure reveal-on-scroll">
                    <div class="mk-frame">
                        <img
                            :src="explorerShot"
                            alt="The TEA Explorer home in the Resolve Platform: a provider selector showing the endpoint root, specification version and auth scheme, five Insights tiles each labelled with the CEL predicate that produces its number, and charts breaking the transparency log down by ecosystem, by direct versus transitive and by declared licence"
                            loading="lazy"
                            decoding="async"
                            width="3822"
                            height="2188"
                        >
                    </div>
                    <figcaption class="tea-figcaption">
                        The provider bar names whose endpoint you are reading, which version it
                        speaks and whether it offers Insights. Every tile carries the CEL
                        predicate behind its number, so a figure on this screen is a query you
                        can run, read and disagree with.
                    </figcaption>
                </figure>
            </MkBand>

            <!-- Why it matters -->
            <MkBand
                id="why-now"
                tone="sand"
            >
                <div class="mk-head reveal-on-scroll">
                    <span class="mk-ey">Why now</span>
                    <h2 class="mk-h2">
                        The obligation is arriving whether the tooling is ready or not
                    </h2>
                </div>
                <div class="mk-g3 tea-rows">
                    <div class="tea-row reveal-on-scroll">
                        <h3 class="mk-item-title">
                            Regulators want continuity
                        </h3>
                        <p class="mk-item-desc">
                            The EU Cyber Resilience Act and SSDF expect an SBOM to be kept current
                            and available across a product's supported life, not produced once
                            for an audit. An endpoint does that; an email attachment does not.
                        </p>
                    </div>
                    <div class="tea-row reveal-on-scroll">
                        <h3 class="mk-item-title">
                            Customers are asking
                        </h3>
                        <p class="mk-item-desc">
                            Security questionnaires are becoming machine-readable requests. Being
                            able to answer "here is the endpoint, resolve it yourself" removes an
                            entire category of manual work from your team.
                        </p>
                    </div>
                    <div class="tea-row reveal-on-scroll">
                        <h3 class="mk-item-title">
                            Standards beat portals
                        </h3>
                        <p class="mk-item-desc">
                            A vendor portal locks your transparency data inside one supplier. TEA
                            is an open specification with an open conformance surface, so what you
                            publish stays portable and what you consume stays comparable.
                        </p>
                    </div>
                </div>
            </MkBand>

            <!-- Integration guide: everything a peer TEA provider needs. -->
            <MkBand id="integration-guide">
                <div class="mk-head reveal-on-scroll">
                    <span class="mk-ey">For other TEA providers</span>
                    <h2 class="mk-h2">
                        Consume our server the way we consume yours
                    </h2>
                    <p class="mk-lede">
                        Every request below is public and unauthenticated. Nothing here needs an
                        account, an API key or an agreement with us. That is what makes it an
                        exchange rather than a portal. Copy any of these into a terminal and you
                        will get the response shown.
                    </p>
                </div>

                <div class="tea-guide">
                    <h3 class="mk-h3 tea-step">
                        1 · Start at DNS
                    </h3>
                    <p class="mk-body tea-guide-body">
                        Resolution begins with a domain. Take the domain out of whatever
                        identifier you hold, whether a TEI, a purl or a vendor contact, and query
                        it. What
                        you are looking for is the <em>discovery host</em>: the specification
                        defines the domain in a TEI as the one that
                        <a
                            href="https://github.com/CycloneDX/transparency-exchange-api/blob/main/discovery/readme.md#the-tei-urn-an-extensible-identifier"
                            target="_blank"
                            rel="noopener noreferrer"
                        >"resolves into a web server, which may not be the API host"</a>.
                    </p>
                    <TeaDocBlock
                        :request="dnsRequest"
                        :response="dnsResponse"
                    />
                    <p class="mk-body tea-guide-body">
                        Take the <code>A</code>, <code>AAAA</code> and <code>CNAME</code> records
                        the domain publishes: those hosts are the ones authorised to answer for
                        every identifier in that namespace. Connect over HTTPS and validate the
                        certificate against the domain out of the TEI, because that is the step
                        binding the identifier to whoever is about to answer for it.
                    </p>
                    <p class="mk-body tea-guide-body">
                        Then append <code>/.well-known/tea</code> to that host and fetch it. The
                        discovery host's job is to hand back the list of API servers, so expect the
                        API itself to live elsewhere: a different host, a different port, a
                        different operator. Read the endpoints out of the document and go there.
                    </p>
                    <TeaDocBlock
                        request="curl -sL https://vulnes.is/.well-known/tea"
                        :response="wellKnownResponse"
                    />
                    <p class="mk-body tea-guide-body">
                        Follow redirects, which is what <code>-L</code> is doing. The domain in our
                        TEIs is the apex, <code>vulnes.is</code>, which answers with a
                        <code>301</code> to <code>www</code>. Start where the identifier tells you
                        to start and let the redirect take you, exactly as a browser would.
                    </p>
                    <p class="mk-body tea-guide-body">
                        <code>versions</code> lists the specification versions we serve:
                        <strong>1.0.0</strong> and <strong>0.4.0</strong>. <code>url</code> is the API
                        base, without a version. Select the greatest version you and the server both
                        support, then append <code>/v</code> and that version to get the base for every
                        call below, <code>https://www.vulnes.is/tea/v1.0.0</code>. The stable alias
                        <code>/tea/v1</code> serves 1.0.0 too, and 0.4.0 is at
                        <code>/tea/v0.4.0</code>. Where a server advertises several endpoints,
                        <code>priority</code> orders them once the versions are equal.
                    </p>

                    <h3 class="mk-h3 tea-step">
                        2 · Resolve an identifier
                    </h3>
                    <p class="mk-body tea-guide-body">
                        If you already hold a TEI, hand it to <code>/discovery</code> and it will
                        tell you the product release it names and which servers can answer for it.
                        This is the step that lets a consumer arrive knowing one string and nothing
                        else.
                    </p>
                    <TeaDocBlock
                        :request="discoveryRequest"
                        :response="discoveryResponse"
                    />

                    <h3 class="mk-h3 tea-step">
                        3 · List what we publish
                    </h3>
                    <p class="mk-body tea-guide-body">
                        A server that will not say what it publishes cannot be exchanged with, so
                        the catalogue is readable with no credential. Only objects their publisher
                        marked public appear here.
                    </p>
                    <TeaDocBlock
                        request="curl 'https://www.vulnes.is/tea/v1/products?pageSize=2'"
                        :response="productsResponse"
                    />

                    <h3 class="mk-h3 tea-step">
                        4 · Walk to a release
                    </h3>
                    <p class="mk-body tea-guide-body">
                        A product holds releases; a product release points at the component
                        releases it is assembled from. Follow <code>components[].release</code>,
                        that is where the downloads and the evidence live.
                    </p>
                    <TeaDocBlock
                        :request="releasesRequest"
                        :response="releasesResponse"
                    />

                    <h3 class="mk-h3 tea-step">
                        5 · Take the evidence and the downloads
                    </h3>
                    <p class="mk-body tea-guide-body">
                        The component release read returns two things at once:
                        <code>distributions</code>, which is how the release is obtained, and
                        <code>latestCollection</code>, which is the evidence published about it.
                        They are different questions and TEA keeps them apart. An SBOM is not an
                        answer to "where do I download this".
                    </p>
                    <TeaDocBlock
                        :request="componentReleaseRequest"
                        :response="componentReleaseResponse"
                    />
                    <p class="mk-body tea-guide-body">
                        Artifact <code>url</code> values are direct downloads and need no
                        credential either. Distribution checksums are the publisher's assertion
                        about bytes we do not host, so verify them against the file you fetch.
                    </p>

                    <figure class="tea-figure">
                        <div class="mk-frame">
                            <img
                                :src="componentShot"
                                alt="The component release view for Vulnesis/cli v3.82.2, listing fourteen distributions: an install script, macOS, Linux and Windows binaries for each architecture with a SHA-256 checksum beside every one, and the Homebrew and Scoop install channels that have no single file to fetch"
                                loading="lazy"
                                decoding="async"
                                width="3822"
                                height="2184"
                            >
                        </div>
                        <figcaption class="tea-figcaption">
                            The same <code>componentRelease</code> read, rendered. Fourteen
                            distributions: one per published binary with the checksum you verify it
                            against, plus the install channels that have nothing to download, which
                            is why a distribution carries a description as well as a URL.
                        </figcaption>
                    </figure>

                    <h3 class="mk-h3 tea-step">
                        Authentication, and when it applies
                    </h3>
                    <p class="mk-body tea-guide-body">
                        On the Vulnesis root, authentication is optional and only widens what you
                        can see: a credential gets you objects shared with your organisation in
                        addition to the public ones, and you need none to read a public record. If
                        you do send a credential it must be valid. An unrecognised one is refused
                        with <code>401</code> rather than quietly downgraded to anonymous, so a
                        stale key fails loudly instead of silently hiding your private releases.
                        The open-source catalogue at <code>/tea/public</code> is the exception: it
                        asks for an API key, and any plan will do, including the
                        <RouterLink
                            to="/features/community"
                            class="free-tier-link"
                        >
                            free community tier
                        </RouterLink>.
                    </p>

                    <h3 class="mk-h3 tea-step">
                        The specifications
                    </h3>
                    <p class="mk-body tea-guide-body">
                        TEA is an OWASP project. The consumption specification is developed in the
                        open and we track it rather than extending it:
                    </p>
                    <ul class="tea-links">
                        <li
                            v-for="link in specLinks"
                            :key="link.href"
                        >
                            <a
                                :href="link.href"
                                target="_blank"
                                rel="noopener noreferrer"
                            >{{ link.text }}</a>
                            <span class="tea-links__note">{{ link.note }}</span>
                        </li>
                    </ul>
                </div>
            </MkBand>

            <!-- CTA -->
            <MkCta
                eyebrow="Transparency Exchange API"
                lede="Conformance, methodology and results are published in full, so you can check every claim on this page before you talk to us."
                location="transparency_exchange_footer"
            >
                <template #title>
                    Make your software <em>answerable.</em>
                </template>
                <template #actions>
                    <button
                        type="button"
                        class="mk-cta__btn mk-cta__btn--sand get-demo"
                        @click="requestDemo"
                    >
                        Request a demo
                    </button>
                    <a
                        class="mk-cta__btn mk-cta__btn--ghost"
                        :href="DOCS.tea"
                        target="_blank"
                        rel="noopener noreferrer"
                        @click="trackCta('docs')"
                    >
                        Implementation notes
                    </a>
                </template>
            </MkCta>
        </div>
    </SeoPageLayout>
</template>

<style scoped lang="scss">
@use "@styles/marketing" as mk;

.tea {
    @include mk.root;
    @include mk.all;
    @include mk.reveal;
}

.tea-lede strong { color: var(--vx-cream); font-weight: 600; }

// The resolution chain: the shape of the whole feature, as the hero figure.
.tea-chain {
    padding: 28px;
    border-radius: 16px;
    background: color-mix(in srgb, var(--vx-white) 3%, transparent);
    border: 1px solid color-mix(in srgb, var(--vx-white) 8%, transparent);
    box-shadow: 0 26px 70px color-mix(in srgb, var(--vx-black) 35%, transparent);
    color: var(--vx-bone);
}

.tea-chain-title {
    margin: 0 0 20px;
    font-family: mk.$mono;
    font-size: 12px;
    letter-spacing: 0.12em;
    text-transform: uppercase;
    color: var(--vx-mint);
}

.tea-chain-list { margin: 0; padding: 0; list-style: none; counter-reset: chain; }

.tea-chain-list li {
    counter-increment: chain;
    position: relative;
    padding: 0 0 18px 30px;
    border-inline-start: 1px solid var(--vx-hairline-on-dark);
    margin-inline-start: 9px;

    &:last-child { padding-bottom: 0; border-inline-start-color: transparent; }

    &::before {
        content: counter(chain);
        position: absolute;
        inset-inline-start: -10px;
        top: 0;
        inline-size: 20px;
        block-size: 20px;
        display: grid;
        place-items: center;
        border-radius: 999px;
        background: var(--vx-mint);
        color: var(--vx-ink);
        font-family: mk.$mono;
        font-size: 11px;
    }
}

.tea-chain-list code {
    display: block;
    margin-bottom: 2px;
    padding: 0;
    background: none;
    font-family: mk.$mono;
    font-size: 13px;
    color: var(--vx-mint);
    word-break: break-all;
}

.tea-chain-list span { font-size: 14px; color: mk.$on-dark-body; }

.tea-chain-foot {
    margin: 18px 0 0;
    padding-top: 14px;
    border-top: 1px solid var(--vx-hairline-on-dark);
    font-size: 14px;
    color: mk.$on-dark-faint;
}

.tea-card-body { font-size: 14px; line-height: 1.6; }

.tea-scale {
    margin: 14px 0 0;
    padding-top: 12px;
    border-top: 1px solid var(--vx-hairline-on-dark);
    font-size: 14px;
    color: mk.$on-dark-body;

    strong { color: var(--vx-mint); font-weight: 600; font-variant-numeric: tabular-nums; }
}

.tea-artifact-label {
    display: block;
    font-family: mk.$mono;
    font-size: 12px;
    letter-spacing: 0.12em;
    text-transform: uppercase;
    color: mk.$mint-on-light;
}

.tea-stats { margin: 8px 0 40px; }

.tea-stat {
    padding: 22px;
    border-radius: 14px;
    background: var(--vx-ink-2);
    border: 1px solid var(--vx-hairline-on-dark);
}

.tea-stat-value { font-variant-numeric: tabular-nums; }

.tea-stat-label {
    display: block;
    margin-top: 10px;
    font-size: 14px;
    line-height: 1.5;
    color: mk.$on-dark-body;
}

.tea-measure {
    max-width: 64ch;

    .mk-body + .mk-body { margin-top: 14px; }
}

.tea-cel-expr {
    display: block;
    margin-bottom: 6px;
    padding: 0;
    background: none;
    font-family: mk.$mono;
    font-size: 13px;
    color: mk.$mint-on-light;
    word-break: break-all;
}

.tea-swatch {
    display: block;
    inline-size: 32px;
    block-size: 4px;
    border-radius: 999px;
    margin-bottom: 14px;

    &--mint { background: var(--vx-mint-strong); }
    &--ink { background: var(--vx-ink); }
    &--sand { background: var(--vx-sand-amber); }
}

.mk-card__ey + .mk-card__title { margin-top: 8px; }

// Exhibits. A caption is not optional here: the screenshot is evidence for the claim
// in the section above it, and a reader should be told what to check in the picture.
.tea-figure { margin: 56px 0 0; }

.tea-figcaption {
    margin: 16px 0 0;
    max-inline-size: 74ch;
    font-size: 14px;
    line-height: 1.6;
    color: var(--vx-fg-muted);

    code {
        font-family: mk.$mono;
        font-size: 13px;
        padding: 1px 6px;
        border-radius: 6px;
        background: var(--vx-ink-05);
    }

    &--on-dark {
        color: mk.$on-dark-body;

        code { background: mk.bone(10%); color: var(--vx-mint); }
    }
}

.tea-note {
    margin-top: 40px;
    max-width: 80ch;
}

.tea-note-title { margin-bottom: 8px; }

.tea-rows { gap: 28px 48px; }

.tea-row {
    padding-top: 18px;
    border-top: 1px solid mk.$hair-soft;
}

.tea-cols { gap: 28px 56px; }

.tea-h3 { margin-top: 0; }

.tea-cols .mk-body + .mk-body { margin-top: 14px; }

.tea-guide { max-width: 1100px; }

.tea-step { margin: 56px 0 12px; }

.tea-guide-body {
    max-width: 72ch;

    & + & { margin-top: 14px; }

    code {
        font-family: mk.$mono;
        font-size: 0.88em;
        padding: 1px 6px;
        border-radius: 6px;
        background: var(--vx-ink-05);
    }

    a { color: mk.$mint-on-light; text-decoration: underline; text-underline-offset: 3px; }
}

.tea-links {
    margin: 14px 0 0;
    padding-left: 18px;
    font-size: 15px;
    line-height: 1.6;
    color: var(--vx-fg-muted);

    li + li { margin-top: 10px; }

    a { font-weight: 600; color: mk.$mint-on-light; }
}

.tea-links__note { display: block; }
</style>
