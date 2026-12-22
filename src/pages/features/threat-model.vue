<script setup lang="ts">
const threatModelScreenshot = 'https://vulnes.is/marketing/images/threat-model-path-light.webp'
const threatModelCampaignsScreenshot = 'https://vulnes.is/marketing/images/threat-model-campaigns-screenshot.png'
const graphScreenshot = 'https://vulnes.is/marketing/images/graph-v2-light.webp'
import SeoPageLayout from '@/components/SeoPageLayout.vue'
import GetDemoButton from '@/components/marketing/GetDemoButton.vue'
import MkBand from '@/components/marketing/mk-band.vue'
import MkCta from '@/components/marketing/mk-cta.vue'
import MkFaq from '@/components/marketing/mk-faq.vue'
import MkHero from '@/components/marketing/mk-hero.vue'
import { useGA4 } from '@shared/ga4-client'
import { nextTick, onMounted, onUnmounted } from 'vue'
import { DOCS } from '@/shared/docs-links'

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
    ga4.trackPageView('/features/threat-model')
    nextTick(() => observeReveal())

    const script = document.createElement('script')

    script.type = 'application/ld+json'
    script.textContent = JSON.stringify({
        '@context': 'https://schema.org',
        '@type': 'WebPage',
        '@id': 'https://www.vulnes.is/features/threat-model#webpage',
        name: 'Threat modelling and the tech stack graph',
        description:
            'Two views of the same estate. The Tech Stack Graph answers what your stack is made of, assembled from independent single-repository scans. The threat model answers how someone would get in and what they would reach: a data-flow diagram of trust zones, entry points, data stores and third-party egress, with the threats attached to the element each one affects.',
        url: 'https://www.vulnes.is/features/threat-model',
        isPartOf: { '@id': 'https://www.vulnes.is/#website' },
        about: ['Threat modelling', 'Data-flow diagram', 'Attack path analysis', 'STRIDE', 'LINDDUN', 'DREAD', 'PASTA', 'OCTAVE', 'MITRE ATT&CK', 'Trust boundary', 'OWASP DSOMM', 'OSCAL', 'Dependency graph', 'Software supply chain', 'Blast radius', 'Software catalog'],
    })
    document.head.appendChild(script)
})

onUnmounted(() => {
    const script = document.head.querySelector('script[type="application/ld+json"]')

    if (script) script.remove()
})

/** What each repository publishes, and therefore what can join. */
const joins = [
    { label: 'Packages', body: 'What a repository publishes to a registry, and what every other repository installs. The join that answers "who ships this, and who consumes it".' },
    { label: 'Services', body: 'HTTP and RPC surfaces a repository serves, matched against the ones other repositories call.' },
    { label: 'Containers', body: 'Images built here and images pulled there, joined through the registry reference rather than a guess at the name.' },
    { label: 'Infrastructure as code', body: 'Declared cloud resources across AWS, Azure, GCP and Kubernetes, plus the Terraform modules and providers that declare them.' },
    { label: 'Helm charts', body: 'Charts a repository publishes and the ones a deployment repository depends on.' },
    { label: 'Registries', body: 'npm, Maven, Terraform, Helm and OCI registries: where artefacts come from, and the supply-chain edge a compromised upstream would travel along.' },
    { label: 'Routes and workflows', body: 'The HTTP surface a repository serves and the CI workflows that build it, so the build system is part of the picture rather than beside it.' },
    { label: 'Code and people', body: 'Files, functions, methods, classes and interfaces where a scan resolved them, plus the contributors who can change each repository.' },
]

/** The graph capabilities that are not obvious from a screenshot. */
const graphFeatures = [
    {
        label: 'Rewind the whole estate',
        body: 'Pick an instant and every panel resolves each repository to the run it had then. The canvas, the side panel and the drawers are guaranteed to describe the same moment, so "what did this look like before the incident" is a question with one answer rather than a mix of a snapshot and head.',
    },
    {
        label: 'Scales by not loading what you have not opened',
        body: 'The graph loads as a repository-level skeleton and fetches a repository interior only when you open it. An estate with tens of thousands of nodes still opens in a browser tab.',
    },
    {
        label: 'Twenty-five node kinds, filtered to taste',
        body: 'Which kinds you show is your preference, persisted per user. A kind you turned off stays off even when a later release adds new ones, because the preference records what you were offered, not a delta from a default that can move underneath you.',
    },
    {
        label: 'Every number opens the records behind it',
        body: 'A metric that says 23 opens the 23 things it counted, each expandable to the full record. SARIF findings render with their code snippets, and graph elements locate back onto the canvas. A datum that exists but cannot be seen is a datum nobody trusts.',
    },
    {
        label: 'Browse what nothing cited',
        body: 'The records drawer holds everything the scan stored, not only what a metric happened to count. Coverage you can check is the difference between a report and an assertion.',
    },
    {
        label: 'Trends over time',
        body: 'Any metric can be shown across every run, so a number that moved reads as a movement. The same view answers "is this getting better" without exporting anything.',
    },
    {
        label: 'Metrics no single repository can compute',
        body: 'Orphaned repositories, the organisation bus factor and shared-library fan-out are computed hourly across the whole estate and land as ordinary metrics beside the rest.',
    },
    {
        label: 'Third parties are part of the stack',
        body: 'The hosts your code reaches out to are structural nodes, not security trivia. Egress is what turns a dependency list into a picture of where data goes.',
    },
    {
        label: 'Ownership is a first-class edge',
        body: 'Contributors are nodes. A repository nobody has touched in a year with a bus factor of one is an architecture risk, and the graph is where it becomes visible.',
    },
    {
        label: 'One repository failing does not blank the page',
        body: 'A scan error is scoped to the repository it happened in. Only a failure of the graph itself is allowed to cover the canvas, because a security tool that hides everything when one thing breaks trains people to ignore it.',
    },
    {
        label: 'No catalog to maintain',
        body: 'There is no YAML file describing your services that somebody has to keep current. The edges exist because a scan found a declaration on both sides.',
    },
    {
        label: 'The whole run is on the page',
        body: 'Tool, window, collectors, diagnostics, truncation and history. If the scan stopped early or skipped something, the page says so instead of quietly reporting a smaller number.',
    },
]

/** What people actually open the graph to answer. */
const graphUseCases = [
    { label: 'Blast radius', body: 'A vulnerable package in one repository is a question about every repository that consumes it. Follow the join instead of grepping for a string across an organisation.' },
    { label: 'Supply-chain exposure', body: 'Which registries you pull from, which base images you build on, and which repositories inherit them. That is the path a compromised upstream would travel.' },
    { label: 'Incident scoping', body: 'A CVE lands on a Friday. The graph turns "are we affected" into a traversal, and the evidence drawer produces the records to attach to the ticket.' },
    { label: 'Ownership and continuity', body: 'Orphaned repositories, single-maintainer services and fan-out on a library nobody owns. Continuity risk is visible before it becomes an incident.' },
    { label: 'Architecture review and onboarding', body: 'A new engineer, an auditor or an acquirer can see how the estate fits together without a workshop, and time-shift to see how it got that way.' },
    { label: 'Inventory that stands up in an audit', body: 'Every node traces to a scan run with a timestamp, a tool and a collector. The inventory has provenance, not just contents.' },
]

/** The four columns a diagram is read across, outside-in. */
const zones = [
    {
        name: 'Internet',
        tint: 'var(--vx-coral)',
        body: 'Outside every boundary you control. The ordinary user at the end of a route, the outside contributors who can change the code, and the third parties your code sends data to.',
    },
    {
        name: 'Entry points',
        tint: 'var(--vx-sand-amber)',
        body: 'What accepts a request from outside. Every HTTP route the analyzer found, plus the load balancers, gateways, CDNs, WAFs and tunnels it recognises. Every flow into this column crosses a boundary.',
    },
    {
        name: 'Internal',
        tint: 'var(--vx-mint-strong)',
        body: 'Reachable only once something in the entry column has been used. Services, container images, compute and the repositories themselves.',
    },
    {
        name: 'Data and secrets',
        tint: 'var(--vx-ink)',
        body: 'What an attacker is actually after. Databases, buckets, queues and caches, and the secret stores that front them.',
    },
]

/** One switcher, five faces. */
const methodologies = [
    {
        key: 'STRIDE',
        kind: 'Category',
        body: 'Spoofing, Tampering, Repudiation, Information disclosure, Denial of service, Elevation of privilege. Mapped through the attacker-capability vocabulary that already drives the rest of the product, so the classification stays consistent with how findings are scored.',
    },
    {
        key: 'LINDDUN',
        kind: 'Privacy',
        body: 'Deliberately sparse. LINDDUN classifies threats to a data subject, and most application CVEs are not privacy threats; the common answer is Unmapped and it stays that way.',
    },
    {
        key: 'DREAD',
        kind: 'Rating',
        body: 'Five axes, each derived from measurements already held: the CVSS vector, CWSS, EPSS, KEV membership and whether a public exploit exists, rather than scored by a person in a room. Every axis reports where its number came from.',
    },
    {
        key: 'PASTA',
        kind: 'Process',
        body: 'A seven-stage process rather than a taxonomy. Stages 1 to 3 are business activities no scan can evidence, and the legend says so; stages 4 to 7 map onto the attack-path stage a threat was correlated into.',
    },
    {
        key: 'OCTAVE',
        kind: 'Asset',
        body: 'Asset-driven: the face names the trust zone of the element at risk, because a data-store threat and an edge threat are different risks to the organisation even when they are the same CVE.',
    },
]

/** What the diagram is assembled from, and where each piece comes from. */
const derived = [
    { label: 'Trust zones', body: 'Classified from the graph on the first build, then owned by you. Rename a column, add a DMZ, a partner network or a second VPC, and a rescan will not undo it.' },
    { label: 'Entry points', body: 'HTTP routes the analyzer found, collapsed into one sorted table per repository rather than sixty boxes, plus anything matching the public-ingress catalogue: load balancers, API gateways, CloudFront, Apigee, ingress controllers, WAFs, network firewalls, proxies, tunnels, function URLs and AI gateways.' },
    { label: 'Data stores', body: 'Databases, object storage, queues, streams, caches and secret managers recognised across AWS, Azure, GCP and Kubernetes. Exposure wins over storage: a public bucket is drawn on the boundary, not behind it.' },
    { label: 'Third parties', body: 'Where your code actually calls out, taken from outbound calls found in code rather than every hostname mentioned in a config file. That is the difference between six real destinations and five hundred blocklist entries.' },
    { label: 'Threats', body: 'Open findings placed on the element they affect, ranked so malware, KEV membership and published exploits surface first, wearing the face of whichever methodology is selected.' },
    { label: 'Attack paths', body: 'An overlay, never a rearrangement. Selecting a path lights what it correlates and dims the rest; picking a different one never moves a box.' },
    { label: 'Secrets and sensitivity', body: 'Whether a repository manages its credentials in a vault or carries them in the tree, derived from the secret-store catalogue and the secrets scanner, and drawn on the element it belongs to.' },
    { label: 'Expected against unintended', body: 'A login page somebody meant to expose and a function URL nobody asked for are different facts. Intent is asserted by a person, exposure is derived from evidence, and the diagram keeps the two apart.' },
]

/** The canvas is a real editor, not a rendered picture. */
const canvasFeatures = [
    { label: 'Your layout survives the rescan', body: 'Zones, positions, sizes, flows and annotations are stored. A rebuild adds what is new and dates what is gone. It never moves, renames or deletes your work, and nothing is destroyed, only archived.' },
    { label: 'Columns you can move and resize', body: 'A zone is a rectangle you drag and stretch. Four fixed columns cannot describe a real estate with a DMZ, a partner network and several VPCs, so zones are yours to shape and name.' },
    { label: 'Draw the flows a scanner cannot see', body: 'Connect from any side of any element, drag either endpoint later, and label the line. The batch job that reads the database at midnight is real even though no scan will ever find it.' },
    { label: 'Citable reference numbers', body: 'Every shape and every line carries a stable sequential id. An assessor writes "the flow at &12 crosses the boundary without authentication" and everyone is looking at the same thing.' },
    { label: 'Undo that goes back far enough', body: 'Two hundred steps of geometry, connections and labels, kept locally with the usual keyboard shortcuts. Rearranging a diagram is exploratory work and should be safe.' },
    { label: 'A tray for what is not placed yet', body: 'Newly discovered elements arrive in a tray rather than being scattered onto your diagram. You decide what belongs on the canvas and where it goes.' },
    { label: 'Inference is drawn as inference', body: 'Anything derived rather than observed is hollow and dashed. Your annotation overrules it in both directions, including a human saying this is not exposed.' },
    { label: 'One model, or one per system', body: 'Save as many models as you have systems to describe, each with its own zones, annotations and attack path. Archive the ones that have served their purpose.' },
    { label: 'Rebuild a repository at a time', body: 'An estate too large for one request rebuilds per repository, so a model of two hundred services is refreshed without a long-running job.' },
    { label: 'Only seven groups reach the canvas', body: 'A threat model is not an inventory. The vocabulary that would bury an attack path in ten thousand dependency nodes is never requested from the server, not merely hidden in the browser.' },
]

/** Why a team opens the threat model. */
const modelUseCases = [
    { label: 'Design review without a workshop', body: 'The diagram already exists and already carries the current findings, so the review starts at the argument rather than at the drawing.' },
    { label: 'Evidence for an assessor', body: 'OWASP DSOMM asks for annotated diagrams with the identified threats, recorded where the team can find them. Export the model as OSCAL or as an evidence pack and the request is answered.' },
    { label: 'Prioritise by what the thing is', body: 'The same CVE on a public gateway and on an internal batch worker are different risks. Zone membership is the context that makes that judgement without a meeting.' },
    { label: 'Scope a penetration test', body: 'Hand the tester the entry points, the trust boundaries and the third parties in one picture, with the reference numbers to quote in their report.' },
    { label: 'Run a tabletop against a real campaign', body: 'Load a documented MITRE ATT&CK campaign, see which stages your architecture satisfies, and argue about the ones it does.' },
    { label: 'Show that the boundary is where you say it is', body: 'Every flow crossing a zone edge is recorded. Segmentation claims stop being architectural intent and become something on a diagram you can point at.' },
]

/** Honest, category-level comparison. */
const comparisons = [
    {
        label: 'Diagram-first threat modelling tools',
        vendors: 'IriusRisk, ThreatModeler, SD Elements, OWASP Threat Dragon, Microsoft Threat Modeling Tool',
        body: 'These start from a drawing or a questionnaire that somebody keeps current, and generate threats from a curated library. Vulnesis starts from your scans: the elements are what was found, and the threats are your actual open findings with their CVSS, EPSS, KEV and exploit evidence attached. If you need a governance questionnaire and a countermeasure library mapped to a control framework, those tools do that and this does not.',
    },
    {
        label: 'Threat modelling as code',
        vendors: 'Threagile, pytm, STRIDE-GPT',
        body: 'A YAML or Python description of the architecture, versioned with the code. The idea is right and the maintenance is the catch: the file is only as accurate as the last person to update it. Here the architecture comes out of the same scan that produces the SBOM, and the parts a scan cannot know stay editable by hand.',
    },
    {
        label: 'Cloud security graphs',
        vendors: 'Wiz, Orca, Tenable, XM Cyber, RedSeal',
        body: 'These read the running estate through cloud APIs, agents and network configuration, and are very good at it. Vulnesis reads what your repositories declare and ship, which means it works before anything is deployed, inside CI, and for infrastructure that is code today and cloud tomorrow. It needs no cloud credentials, no agent and no network access to your production account.',
    },
    {
        label: 'ASPM risk graphs',
        vendors: 'Apiiro, Cycode, OX Security, ArmorCode, Snyk AppRisk',
        body: 'The nearest neighbours: correlate code, build and cloud into one graph and rank the toxic combinations. The difference is what you get out. Here it is a real data-flow diagram you can edit, annotate and hand to an assessor as OSCAL, and every number on it opens the records it counted rather than ending at a score.',
    },
    {
        label: 'Developer portals and software catalogs',
        vendors: 'Backstage, Cortex, OpsLevel, Port',
        body: 'A catalog is a set of YAML files describing services, kept current by the people who remember to update them. The Tech Stack Graph is assembled from scans, so it cannot drift from the code. It is not a portal: there are no scaffolder templates and no service scorecards for engineering standards.',
    },
    {
        label: 'Attack path and exposure management',
        vendors: 'XM Cyber, RedSeal, Skybox, Tenable One, Cymulate',
        body: 'Network-layer path analysis across a live estate, usually with an appliance or agents. Attack paths here are sequences of MITRE ATT&CK vectors correlated against your architecture and findings, and the same path definitions drive risk prioritisation, so what the diagram calls critical and what the queue calls critical are the same rule.',
    },
]

/** Answers to the questions people arrive with. */
const faqs = [
    {
        q: 'Do I have to draw the diagram?',
        a: 'No. The first build derives zones, elements and flows from your scans and places them. From then on it is yours: move anything, add the flows a scanner cannot see, rename the zones. A rebuild adds what is new and dates what is gone, and never undoes an edit.',
    },
    {
        q: 'Is this an alternative to IriusRisk, ThreatModeler or SD Elements?',
        a: 'For teams whose threat models go stale because nobody maintains the drawing, yes. The trade is deliberate: you give up a curated countermeasure library and questionnaire-driven governance, and you get a diagram that is derived from evidence and carries your real findings.',
    },
    {
        q: 'How is this different from a cloud security graph like Wiz or Orca?',
        a: 'Those model the running cloud through cloud APIs and agents. This models what your repositories declare and ship, so it works before deployment and inside CI, with no cloud credentials, no agent and no access to your production network. They answer what is exposed right now; this answers what your architecture is and where the threats sit in it.',
    },
    {
        q: 'Does it replace Backstage, Cortex or a service catalog?',
        a: 'It replaces the part of a catalog that goes out of date, because the graph is assembled from scans rather than from YAML somebody maintains. It is not an internal developer portal: no scaffolder, no golden paths, no engineering scorecards.',
    },
    {
        q: 'Which threat modelling methodologies are supported?',
        a: 'STRIDE, LINDDUN, DREAD, PASTA and OCTAVE. Switching one changes the face of each threat card and nothing else, so a diagram you have arranged is never rearranged to answer a question in another vocabulary. Where a methodology genuinely has nothing to say, the card reads Unmapped rather than inventing a category.',
    },
    {
        q: 'Can I export something an auditor will accept?',
        a: 'Two things. OSCAL assessment results, where each correlated attack vector is an observation and each annotation is a finding, and an evidence pack carrying the rendered diagram alongside the records behind it. Re-exporting an unchanged model is byte-comparable, which is what makes it usable as evidence.',
    },
    {
        q: 'Where do the attack paths come from?',
        a: 'MITRE ATT&CK, loaded from the published STIX bundles. A path is a sequence of vectors correlated against your architecture and findings. Paths whose techniques a named group or documented campaign has actually used are marked, so a plausible path and an observed one are never the same claim.',
    },
    {
        q: 'What does it need to run?',
        a: 'The Vulnesis CLI in your pipeline. The graph is assembled from independent single-repository scans, so there is nothing central to install and no inventory to seed. Adding a repository to the estate means scanning it.',
    },
]
</script>

<template>
    <SeoPageLayout
        title="Threat modelling and the tech stack graph: a DFD built from your evidence"
        description="Automated threat modelling and a code-to-cloud tech stack graph, built from your own scans. The graph answers what your stack is made of, assembled from independent single-repository scans that join on what each provides and consumes. The threat model answers how someone would get in: trust zones, entry points, data stores and third-party egress, with open findings attached to the element each affects, MITRE ATT&CK attack paths, and OSCAL evidence. An alternative to maintaining diagrams in IriusRisk, ThreatModeler or a Backstage catalog."
        keywords="threat modelling, threat model, automated threat modeling, threat modeling tool, data flow diagram, DFD, trust boundary, STRIDE, LINDDUN, DREAD, PASTA, OCTAVE, MITRE ATT&CK, attack path analysis, attack graph, ATT&CK campaign, toxic combinations, external entity, data store, entry point, egress, OSCAL, OWASP DSOMM, IriusRisk alternative, ThreatModeler alternative, SD Elements alternative, OWASP Threat Dragon, Microsoft Threat Modeling Tool, Threagile, pytm, threat modeling as code, tech stack graph, security graph, risk graph, code to cloud, ASPM, Wiz alternative, Orca Security, XM Cyber, RedSeal, Skybox, Tenable One, Apiiro, Cycode, OX Security, ArmorCode, Snyk AppRisk, software catalog, service catalog, Backstage alternative, Cortex, OpsLevel, Port, internal developer portal, dependency graph, software supply chain, monorepo, microservices, SBOM, blast radius, exposure management, CTEM, Vulnesis"
    >
        <div class="tmf">
            <!-- Hero -->
            <MkHero
                class="tmf-hero"
                eyebrow="Threat modelling and tech stack graph"
                :docs-href="DOCS.assets"
                docs-label="Threat model docs"
                docs-track="docs_threat_model"
            >
                <template #title>
                    Two questions about <em>one estate.</em>
                </template>
                <template #lede>
                    <p class="mk-hero__lede tmf-lede">
                        <strong>What is my stack made of?</strong> The Tech Stack Graph answers that,
                        assembled from independent single-repository scans. <strong>How would someone
                            get in, and what would they reach?</strong> The threat model answers that,
                        built from the same evidence into a data-flow diagram with your open findings
                        attached to the element each one affects.
                    </p>
                    <p class="mk-hero__lede tmf-lede">
                        Neither is a whiteboard exercise that goes stale the week after the workshop,
                        and neither is a YAML file somebody has to remember to update. Both are derived
                        from what your scans actually found, and both stay yours once you edit them.
                    </p>
                </template>
                <template #actions>
                    <GetDemoButton location="threat_model_hero" />
                </template>
                <template #visual>
                    <figure class="mk-frame tmf-hero-shot">
                        <div class="mk-frame__bar">
                            <i /><i /><i />
                            <span class="mk-frame__url">resolve.vulnes.is/threat-model</span>
                        </div>
                        <img
                            :src="threatModelScreenshot"
                            alt="The Threat Model page in the Resolve Platform: a list of six attack paths beside the generated diagram, with trust-zone columns for entry points and internal assets, threat badges on each element, a highlighted attack path, and STRIDE, LINDDUN, DREAD, attack stage and OCTAVE lenses above"
                            loading="eager"
                            width="2880"
                            height="2000"
                        >
                    </figure>
                </template>
            </MkHero>

            <!-- Part one: the graph -->
            <MkBand id="tech-stack-graph">
                <div class="mk-head reveal-on-scroll">
                    <span class="mk-ey">Part one</span>
                    <h2 class="mk-h2">
                        The Tech Stack Graph
                    </h2>
                    <p class="mk-lede">
                        Every repository is scanned on its own and knows nothing about the others. Each
                        publishes what it provides and what it consumes, and an edge forms wherever one
                        repository's consumes meets another's provides. The estate assembles itself,
                        without a central inventory anyone has to maintain.
                    </p>
                </div>

                <div class="mk-split reveal-on-scroll">
                    <div class="mk-split__media">
                        <figure class="mk-frame">
                            <div class="mk-frame__bar">
                                <i /><i /><i />
                                <span class="mk-frame__url">resolve.vulnes.is/graph</span>
                            </div>
                            <img
                                :src="graphScreenshot"
                                alt="The Vulnesis tech stack graph: node type filters and organisation metrics above a canvas of linked nodes, with a panel open on one repository showing its branch, commit, what the graph holds for it and its metrics"
                                loading="lazy"
                                width="2880"
                                height="1800"
                            >
                        </figure>
                    </div>
                    <div class="mk-split__text">
                        <p class="mk-body mk-body--lead">
                            An edge is never inferred from a name that looks similar. It exists because
                            one repository declared it provides something and another declared it
                            consumes the same thing, which is why the graph holds up on a monorepo and
                            on two hundred services alike.
                        </p>
                        <p class="mk-body mk-body--lead">
                            A datum that exists but cannot be seen is a datum nobody trusts, so the
                            canvas is the keystone and every other view hangs off it. Click a repository
                            for its run detail and every metric by family; click a node for every field
                            it carries, the repositories it crosses into, the metrics that cite it and
                            its connections. A metric opens the evidence behind it, down to the
                            individual record, with SARIF findings rendered alongside their code
                            snippets. A trend shows the same metric across every run, so a number that
                            moved reads as a movement rather than as a new value.
                        </p>
                    </div>
                </div>

                <h3 class="mk-h3 tmf-h3 reveal-on-scroll">
                    The joins that make one graph out of many scans
                </h3>
                <div class="mk-g4">
                    <div
                        v-for="j in joins"
                        :key="j.label"
                        class="mk-card reveal-on-scroll"
                    >
                        <h4 class="mk-card__title tmf-card-title">
                            {{ j.label }}
                        </h4>
                        <p class="mk-card__desc">
                            {{ j.body }}
                        </p>
                    </div>
                </div>
            </MkBand>

            <!-- Graph capabilities -->
            <MkBand
                id="graph-capabilities"
                tone="ink"
            >
                <div class="mk-head reveal-on-scroll">
                    <span class="mk-ey mk-ey--mint">Tech Stack Graph</span>
                    <h2 class="mk-h2 mk-h2--on-dark">
                        What the graph does that a diagram cannot
                    </h2>
                    <p class="mk-lede mk-lede--on-dark">
                        A picture of your architecture is the least of it. The graph is a queryable,
                        time-aware record of every scan your organisation has ever run, and every claim on
                        it is one click from the evidence underneath.
                    </p>
                </div>
                <div class="mk-g3">
                    <div
                        v-for="f in graphFeatures"
                        :key="f.label"
                        class="mk-card mk-card--dark reveal-on-scroll"
                    >
                        <h3 class="mk-card__title tmf-card-title">
                            {{ f.label }}
                        </h3>
                        <p class="mk-card__desc">
                            {{ f.body }}
                        </p>
                    </div>
                </div>
            </MkBand>

            <!-- Graph use cases -->
            <MkBand id="graph-use-cases">
                <div class="mk-head reveal-on-scroll">
                    <span class="mk-ey">Use cases</span>
                    <h2 class="mk-h2">
                        What teams open it to answer
                    </h2>
                </div>
                <div class="mk-g2 tmf-rows">
                    <div
                        v-for="u in graphUseCases"
                        :key="u.label"
                        class="tmf-row reveal-on-scroll"
                    >
                        <h3 class="mk-item-title">
                            {{ u.label }}
                        </h3>
                        <p class="mk-item-desc">
                            {{ u.body }}
                        </p>
                    </div>
                </div>
            </MkBand>

            <!-- Part two: the threat model -->
            <MkBand
                id="threat-model"
                tone="sand"
            >
                <div class="mk-head reveal-on-scroll">
                    <span class="mk-ey">Part two</span>
                    <h2 class="mk-h2">
                        The threat model
                    </h2>
                    <p class="mk-lede">
                        A zone is a column, a column is a side of a trust boundary, and a flow that
                        crosses one is where the threats are. The diagram reads left to right, from the
                        people outside to the things worth stealing.
                    </p>
                </div>
                <div class="mk-g4">
                    <div
                        v-for="z in zones"
                        :key="z.name"
                        class="mk-card reveal-on-scroll"
                    >
                        <i
                            class="tmf-swatch"
                            :style="{ background: z.tint }"
                        />
                        <h3 class="mk-card__title tmf-card-title">
                            {{ z.name }}
                        </h3>
                        <p class="mk-card__desc">
                            {{ z.body }}
                        </p>
                    </div>
                </div>
            </MkBand>

            <!-- What is derived -->
            <MkBand id="derived">
                <div class="mk-head reveal-on-scroll">
                    <span class="mk-ey">Derivation</span>
                    <h2 class="mk-h2">
                        Assembled from evidence, not from memory
                    </h2>
                    <p class="mk-lede">
                        Every element on the canvas traces back to something a scan observed. Where the
                        product infers rather than observes, it says so: inference is drawn hollow and
                        dashed, and your annotation always overrules it. An entry point somebody meant to
                        expose and one nobody asked for are different facts, and the diagram keeps them
                        apart.
                    </p>
                </div>
                <div class="mk-g2 tmf-rows">
                    <div
                        v-for="d in derived"
                        :key="d.label"
                        class="tmf-row reveal-on-scroll"
                    >
                        <h3 class="mk-item-title">
                            {{ d.label }}
                        </h3>
                        <p class="mk-item-desc">
                            {{ d.body }}
                        </p>
                    </div>
                </div>
            </MkBand>

            <!-- Canvas -->
            <MkBand
                id="canvas"
                flush
            >
                <div class="mk-head reveal-on-scroll">
                    <span class="mk-ey">The canvas</span>
                    <h2 class="mk-h2">
                        A real editor, not a rendered picture
                    </h2>
                    <p class="mk-lede">
                        Derivation gets you the first draft. Everything after that is judgement, and
                        judgement needs somewhere to live that a rescan will not overwrite.
                    </p>
                </div>
                <div class="mk-g3">
                    <div
                        v-for="c in canvasFeatures"
                        :key="c.label"
                        class="mk-card reveal-on-scroll"
                    >
                        <h3 class="mk-card__title tmf-card-title">
                            {{ c.label }}
                        </h3>
                        <p class="mk-card__desc">
                            {{ c.body }}
                        </p>
                    </div>
                </div>
            </MkBand>

            <!-- Methodologies -->
            <MkBand id="methodologies">
                <div class="mk-head reveal-on-scroll">
                    <span class="mk-ey">Methodologies</span>
                    <h2 class="mk-h2">
                        One diagram, five vocabularies
                    </h2>
                    <p class="mk-lede">
                        Switching methodology changes the face of each threat card and nothing else. An
                        analyst who has arranged a diagram never has to rearrange it to answer an
                        assessor's question in a different vocabulary. Where a methodology genuinely has
                        nothing to say about a threat, the card reads Unmapped: a fabricated privacy
                        category on an evidence diagram is worse than a blank one.
                    </p>
                </div>
                <div class="mk-g3">
                    <div
                        v-for="m in methodologies"
                        :key="m.key"
                        class="mk-card reveal-on-scroll"
                    >
                        <span class="mk-card__ey">{{ m.kind }}</span>
                        <h3 class="mk-card__title tmf-card-title">
                            {{ m.key }}
                        </h3>
                        <p class="mk-card__desc">
                            {{ m.body }}
                        </p>
                    </div>
                </div>
            </MkBand>

            <!-- ATT&CK -->
            <MkBand
                id="attack-paths"
                tone="ink"
            >
                <div class="mk-split reveal-on-scroll">
                    <div class="mk-split__text">
                        <span class="mk-ey mk-ey--mint">MITRE ATT&amp;CK</span>
                        <h2 class="mk-h2 mk-h2--on-dark">
                            Attack paths from intrusions that really happened
                        </h2>
                        <p class="mk-body mk-body--lead mk-body--on-dark">
                            An attack path is a sequence of MITRE ATT&amp;CK vectors, and selecting one
                            lights the elements in your architecture that satisfy each stage. Paths whose
                            techniques a named group or ATT&amp;CK campaign has actually used carry a
                            marker, so a plausible path and an observed one are not the same claim.
                        </p>
                        <p class="mk-body mk-body--lead mk-body--on-dark">
                            Start from a blank stage if you like, or load a real campaign: MITRE's
                            documented intrusions are projected onto stages in kill-chain order, with
                            whatever did not fit stated rather than dropped. Edit it, save it, and it
                            becomes your organisation's own.
                        </p>
                        <p class="mk-body mk-body--lead mk-body--on-dark">
                            The same path definitions drive
                            <RouterLink
                                to="/features/risk-prioritization"
                                class="tmf-inline-link"
                            >
                                risk prioritisation
                            </RouterLink>, so a finding the diagram lights up and a finding the queue
                            puts at the top are the same rule, evaluated twice rather than argued about
                            twice.
                        </p>
                    </div>
                    <div class="mk-split__media">
                        <figure class="mk-frame mk-frame--dark">
                            <div class="mk-frame__bar">
                                <i /><i /><i />
                                <span class="mk-frame__url">resolve.vulnes.is/threat-model</span>
                            </div>
                            <img
                                :src="threatModelCampaignsScreenshot"
                                alt="Loading a MITRE ATT&CK campaign as an attack-path template, showing the stages it produces and the tactics that were left out"
                                loading="lazy"
                                width="1600"
                                height="900"
                            >
                        </figure>
                    </div>
                </div>
            </MkBand>

            <!-- Threat model use cases -->
            <MkBand id="model-use-cases">
                <div class="mk-head reveal-on-scroll">
                    <span class="mk-ey">Use cases</span>
                    <h2 class="mk-h2">
                        What the model is for
                    </h2>
                </div>
                <div class="mk-g2 tmf-rows">
                    <div
                        v-for="u in modelUseCases"
                        :key="u.label"
                        class="tmf-row reveal-on-scroll"
                    >
                        <h3 class="mk-item-title">
                            {{ u.label }}
                        </h3>
                        <p class="mk-item-desc">
                            {{ u.body }}
                        </p>
                    </div>
                </div>
            </MkBand>

            <!-- Evidence -->
            <MkBand
                id="evidence"
                flush
            >
                <div class="mk-head reveal-on-scroll">
                    <span class="mk-ey">Evidence</span>
                    <h2 class="mk-h2">
                        Evidence an assessor can read
                    </h2>
                    <p class="mk-lede">
                        OWASP DSOMM asks for annotated diagrams with the identified threats, recorded
                        where the team can find them. A diagram with zones and no threats on it is
                        architecture, not threat modelling, so the export carries both.
                    </p>
                </div>
                <div class="mk-g3">
                    <div class="mk-card reveal-on-scroll">
                        <h3 class="mk-card__title tmf-card-title">
                            OSCAL
                        </h3>
                        <p class="mk-card__desc">
                            The model as an assessment result, each correlated vector an observation
                            and each annotation a finding: what we saw, and what somebody judged.
                            Deterministic, so re-exporting an unchanged model is byte-comparable.
                        </p>
                    </div>
                    <div class="mk-card reveal-on-scroll">
                        <h3 class="mk-card__title tmf-card-title">
                            Evidence pack
                        </h3>
                        <p class="mk-card__desc">
                            The rendered canvas alongside the underlying records and a manifest, so
                            the picture and the data behind it travel together.
                        </p>
                    </div>
                    <div class="mk-card reveal-on-scroll">
                        <h3 class="mk-card__title tmf-card-title">
                            It persists
                        </h3>
                        <p class="mk-card__desc">
                            Zones, positions, flows and annotations are stored. A rescan adds what is
                            new and dates what is gone; it never moves, renames or deletes your work.
                        </p>
                    </div>
                </div>
            </MkBand>

            <!-- Comparison -->
            <MkBand id="comparison">
                <div class="mk-head reveal-on-scroll">
                    <span class="mk-ey">Comparison</span>
                    <h2 class="mk-h2">
                        How this compares
                    </h2>
                    <p class="mk-lede">
                        Six categories of tool overlap with some part of this, and each is better than
                        Vulnesis at something. Here is where the line falls, including where it falls
                        against us.
                    </p>
                </div>
                <div class="mk-g2">
                    <div
                        v-for="c in comparisons"
                        :key="c.label"
                        class="mk-card reveal-on-scroll"
                    >
                        <h3 class="mk-card__title tmf-card-title">
                            {{ c.label }}
                        </h3>
                        <p class="tmf-vendors">
                            {{ c.vendors }}
                        </p>
                        <p class="mk-card__desc tmf-card-body">
                            {{ c.body }}
                        </p>
                    </div>
                </div>
            </MkBand>

            <!-- FAQ -->
            <MkFaq
                :items="faqs"
                eyebrow="FAQ"
                title="Questions people arrive with"
            />

            <MkCta
                eyebrow="Threat modelling and tech stack graph"
                location="threat_model_footer"
                :docs-href="DOCS.assets"
                docs-label="Threat model documentation"
                docs-track="docs_threat_model_footer"
            >
                <template #title>
                    See both views on <em>your own estate</em>
                </template>
            </MkCta>
        </div>
    </SeoPageLayout>
</template>

<style scoped lang="scss">
@use "@styles/marketing" as mk;

.tmf {
    @include mk.root;
    @include mk.all;
    @include mk.reveal;
}

.tmf-lede strong { color: var(--vx-cream); font-weight: 600; }

.tmf-hero-shot {
    border-color: mk.mint(30%);
    box-shadow: 0 26px 70px color-mix(in srgb, var(--vx-black) 45%, transparent);
}

.tmf-h3 { margin: 64px 0 24px; }

.tmf-card-title { margin: 0 0 6px; }

.mk-card__ey + .tmf-card-title { margin-top: 8px; }

.tmf .mk-card__desc { font-size: 14px; line-height: 1.6; }

.tmf-swatch {
    display: block;
    inline-size: 32px;
    block-size: 4px;
    border-radius: 999px;
    margin-bottom: 14px;
}

.tmf-rows { gap: 28px 48px; }

.tmf-row {
    padding-top: 18px;
    border-top: 1px solid mk.$hair-soft;
}

.tmf-vendors {
    margin: 0 0 8px;
    font-family: mk.$mono;
    font-size: 12px;
    line-height: 1.5;
    color: mk.$mint-on-light;
}

.tmf-inline-link {
    color: var(--vx-mint);
    text-decoration: underline;
    text-underline-offset: 3px;

    &:hover { color: var(--vx-cream); }
}
</style>
