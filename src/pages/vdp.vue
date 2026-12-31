<script setup lang="ts">
import SeoPageLayout from '@/components/SeoPageLayout.vue'

type TocEntry = { id: string; title: string }

type ListItem = { title: string; detail: string }

type OnboardingPath = {
    id: string
    title: string
    subtitle: string
    icon: string
    colour: string
    points: readonly ListItem[]
}

type WorkflowStep = { title: string; detail: string }

type AttributionOption = {
    key: string
    label: string
    subtitle: string
    icon: string
    colour: string
    facts: readonly ListItem[]
}

type FaqItem = { question: string; answer: string }

const toc: readonly TocEntry[] = [
    { id: 'scope', title: 'Scope' },
    { id: 'nexus', title: 'Australian nexus' },
    { id: 'onboarding', title: 'Onboarding' },
    { id: 'workflow', title: 'Submission workflow' },
    { id: 'report-quality', title: 'What a good report contains' },
    { id: 'attribution', title: 'Attribution' },
    { id: 'reproduction', title: 'Reproduction & verification' },
    { id: 'timeline', title: 'Disclosure timeline' },
    { id: 'not', title: 'What this program is not' },
    { id: 'faq', title: 'FAQ' },
    { id: 'contact', title: 'Contact' },
]

const inScope: readonly ListItem[] = [
    {
        title: 'Vulnerabilities in the software\'s own code',
        detail: 'Source, configuration defaults, build tooling, or published artifacts. Anything the vendor or maintainer wrote and ships.',
    },
    {
        title: 'Any distribution channel',
        detail: 'Source repositories, package registries, container images, firmware, desktop and mobile applications, and SaaS products.',
    },
    {
        title: 'Reports we can reproduce',
        detail: 'The software must be obtainable and your steps must rebuild the environment. Nothing is assigned until we have reproduced it.',
    },
    {
        title: 'Reports meeting the Australian nexus',
        detail: 'Either the reporter or the vendor qualifies. See the next section.',
    },
]

const outOfScope: readonly ListItem[] = [
    {
        title: 'Flaws whose root cause is a third-party dependency',
        detail: 'Where the defect lives in a library, framework, or base image the product consumes, the record belongs to that component\'s upstream maintainer. Our disclosure target is the owner of the software the flaw actually lives in, so a dependency defect goes through the upstream project\'s process.',
    },
    {
        title: 'Vulnesis\'s own products and infrastructure',
        detail: 'Covered by a separate program with its own scope and safe harbour. Report those through /security.',
    },
    {
        title: 'Findings with no demonstrated impact',
        detail: 'Missing headers, version banners, and raw scanner output are not reports until there is a working path to impact.',
    },
    {
        title: 'Already assigned or already public',
        detail: 'Vulnerabilities holding an identifier from another numbering authority, or already disclosed.',
    },
    {
        title: 'Anything requiring unauthorised access',
        detail: 'Systems, tenants, or accounts you neither own nor hold written authorisation for. Also excluded: social engineering, physical attacks, and denial-of-service or volumetric testing.',
    },
]

const nexusPaths: readonly OnboardingPath[] = [
    {
        id: 'reporter-nexus',
        title: 'Reporter nexus',
        subtitle: 'You are in Australia',
        icon: 'mdi-account-check',
        colour: 'primary',
        points: [
            { title: 'Who qualifies', detail: 'The researcher or organisation that found the vulnerability is based in Australia. The vendor can be anywhere.' },
            { title: 'Evidence', detail: 'An ABN or ACN for organisations. For individuals, an Australian address with one government-issued identity document, or a verifiable Australian employer or university.' },
            { title: 'When it is checked', detail: 'Once, at researcher registration. Not rechecked per report.' },
            { title: 'Availability', detail: 'Registered researchers only. This path cannot be used anonymously.' },
        ],
    },
    {
        id: 'product-nexus',
        title: 'Product nexus',
        subtitle: 'The software is Australian',
        icon: 'mdi-package-variant-closed-check',
        colour: 'secondary',
        points: [
            { title: 'Who qualifies', detail: 'The vendor, maintainer, or publishing entity is Australian: an Australian-registered company, an Australian-domiciled maintainer, or an Australian government or public-sector body.' },
            { title: 'Evidence', detail: 'ABN or ACN lookup, registry and publisher metadata, or the project\'s published entity details.' },
            { title: 'When it is checked', detail: 'Per report, by us. Nothing is required from you.' },
            { title: 'Availability', detail: 'Registered and anonymous reporters alike.' },
        ],
    },
]

const onboardingPaths: readonly OnboardingPath[] = [
    {
        id: 'identified',
        title: 'Identified researcher',
        subtitle: 'Register a Vulnesis account',
        icon: 'mdi-shield-account',
        colour: 'primary',
        points: [
            { title: 'Register', detail: 'Create an account, then complete researcher verification: identity, the nexus you claim, and optionally the PGP key you sign reports with.' },
            { title: 'Qualifies via', detail: 'Reporter nexus or product nexus. Either is enough.' },
            { title: 'Attribution', detail: 'Your name and optional affiliation, or a pseudonymous handle you control. Your legal identity stays with Vulnesis.' },
            { title: 'Correspondence', detail: 'A verified address we can reach during reproduction, and where the assignment reference and publication date are sent.' },
            { title: 'Your own writeup', detail: 'Publish on or after the publication date. We link it from the record and any Research Lab entry.' },
        ],
    },
    {
        id: 'anonymous',
        title: 'Anonymous submission',
        subtitle: 'No account, PGP only',
        icon: 'mdi-incognito',
        colour: 'secondary',
        points: [
            { title: 'Register', detail: 'Nothing to register. Send a PGP-signed, encrypted report using the workflow below.' },
            { title: 'Qualifies via', detail: 'Product nexus only. An anonymous reporter cannot be verified as Australian, so reporter nexus is unavailable here.' },
            { title: 'Attribution', detail: 'Vulnesis Research. There is no verified party to credit, and a pseudonymous handle requires registration.' },
            { title: 'Proof it was yours', detail: 'Every report is checksummed on receipt and the hash is published in the record. Keep the exact submission you sent and you can prove authorship later, even with no name on the record.' },
            { title: 'Correspondence', detail: 'Only if you supply a reply channel, such as a PGP key we can encrypt back to. Without one we cannot come back with reproduction questions.' },
            { title: 'Your own writeup', detail: 'Sign with a key you keep. That signature and the published hash are what let you claim the report later.' },
        ],
    },
]

const workflowSteps: readonly WorkflowStep[] = [
    {
        title: 'Fetch our contact details and key at submission time',
        detail: 'The reporting address and the location of our PGP public key live in /.well-known/security.txt. Fetch it fresh, because a cached copy may be stale. It carries its own PGP signature, so you can check it has not been tampered with before trusting what it points at.',
    },
    {
        title: 'Verify the key before you trust it',
        detail: 'Confirm the fingerprint of the key at /pgp-key.txt matches the key that signed security.txt. If they disagree, stop and reach us on a separate channel.',
    },
    {
        title: 'Encrypt the whole report',
        detail: 'Writeup, proof of concept, screenshots, packet captures: all of it goes inside the encrypted payload. Keep the subject line clear of anything naming the target or the flaw.',
    },
    {
        title: 'Sign it',
        detail: 'Registered researchers sign with the key on their account, which binds the report to their verified identity and chosen attribution. Anonymous reporters should still sign with a key they keep, so later messages on the thread prove the same sender.',
    },
    {
        title: 'Keep the copy you sent',
        detail: 'We checksum every report on receipt and publish the hash in the record. Hold onto the exact submission and you can prove it was yours at any point, whatever attribution the record carries.',
    },
    {
        title: 'Include a reply channel if you want one',
        detail: 'Registered researchers get theirs by default, the verified address on the account. Anonymous reporters should include a public key we can encrypt a response to. Without one the submission is one-shot, so make it complete.',
    },
    {
        title: 'Send, and expect the reply on the same thread',
        detail: 'We acknowledge on the encrypted thread you opened. Registered researchers may send low-sensitivity correspondence in plaintext from their verified address, but working exploit code is always encrypted.',
    },
]

const reportChecklist: readonly string[] = [
    'Affected software, exact versions, and where you obtained it: registry URL, image digest, or repository commit',
    'The vendor or maintainer, plus any advisory or security contact page you found',
    'Vulnerability class, a CWE identifier if you have one, and where the defect sits in the code',
    'Reproduction steps precise enough for us to rebuild your environment from scratch',
    'A working proof of concept, or the minimum input that triggers the behaviour',
    'Observed impact and what it depends on: authentication, network position, non-default configuration',
    'Your severity assessment, with a CVSS v4.0 vector if you calculated one',
    'Whether you have contacted the vendor, when, and any reference they gave you',
    'The attribution option you want',
    'Whether you intend to publish your own writeup',
]

const attributionOptions: readonly AttributionOption[] = [
    {
        key: 'named',
        label: 'Named researcher',
        subtitle: 'Account required',
        icon: 'mdi-account-star',
        colour: 'primary',
        facts: [
            { title: 'Identity', detail: 'Verified and known to Vulnesis.' },
            { title: 'Credit in the record', detail: 'Your name, and your affiliation if you want it shown.' },
            { title: 'Research Lab entry', detail: 'Optional, under your byline.' },
            { title: 'Your own writeup', detail: 'Linked from the record once published.' },
        ],
    },
    {
        key: 'handle',
        label: 'Pseudonymous handle',
        subtitle: 'Account required',
        icon: 'mdi-drama-masks',
        colour: 'primary',
        facts: [
            { title: 'Identity', detail: 'Verified and known to Vulnesis, never published.' },
            { title: 'Credit in the record', detail: 'Your handle alone.' },
            { title: 'Research Lab entry', detail: 'Optional, under the handle.' },
            { title: 'Your own writeup', detail: 'Linked from the record once published.' },
        ],
    },
    {
        key: 'vulnetix',
        label: 'Vulnetix-attributed',
        subtitle: 'No account needed',
        icon: 'mdi-shield-search',
        colour: 'secondary',
        facts: [
            { title: 'Identity', detail: 'Not known to Vulnesis.' },
            { title: 'Credit in the record', detail: 'Vulnesis Research.' },
            { title: 'Proof it was yours', detail: 'The report checksum published in the record. Your original submission matches that hash and nothing else does.' },
            { title: 'Research Lab entry', detail: 'Ours, written and published by Vulnesis.' },
            { title: 'Your own writeup', detail: 'Not applicable. There is no verified author to link.' },
        ],
    },
]

const attributionRules: readonly string[] = [
    'Nothing publishes before the assignment\'s publication date, your own writeup included.',
    'Anonymous submissions credit Vulnesis Research, because there is no verified party to name.',
    'Every report is checksummed on receipt and the hash goes in the published record, so authorship stays provable to whoever holds the original submission, credited or not.',
    'Registering lets you hold a pseudonymous handle instead. Your legal identity never leaves Vulnesis.',
    'A handle can become a named credit later. The reverse is impossible once a record is public.',
    'We may publish a Research Lab entry for any reproduced report on or after the publication date. Where you publish your own, we link it, alongside our entry or in place of one.',
]

const reproductionPoints: readonly ListItem[] = [
    {
        title: 'We reproduce before anything else happens',
        detail: 'No identifier is assigned and no vendor is contacted on the strength of a report alone. We rebuild your environment from your steps and confirm the behaviour ourselves.',
    },
    {
        title: 'If we cannot reproduce it, we come back to you',
        detail: 'We tell you what failed and what we would need. The report stays open, and one failed attempt does not close it. This is why a reply channel matters on anonymous submissions.',
    },
    {
        title: 'Once reproduced, coordination begins',
        detail: 'An identifier is reserved without publishing, and we open contact with the software\'s owner or maintainer on your behalf.',
    },
    {
        title: 'If the vendor disputes it',
        detail: 'Our reproduction is the record of fact. We document the vendor\'s position alongside it.',
    },
]

const timeline: readonly ListItem[] = [
    { title: 'Received (T+0)', detail: 'Your submission lands on the encrypted thread and is checksummed on arrival.' },
    { title: 'Acknowledged, within 3 business days', detail: 'We confirm receipt on the same thread, quoting the report hash.' },
    { title: 'Triaged, within 10 business days', detail: 'Scope, Australian nexus, and whether the report duplicates something known.' },
    { title: 'Reproduction, on acceptance', detail: 'How long this takes tracks how hard the environment is to build. We report progress as we go.' },
    { title: 'Assigned and coordinated, on reproduction', detail: 'An identifier is reserved, and we contact the owner or maintainer.' },
    { title: 'Standard window, 90 days from first vendor contact', detail: 'Extended where a fix is genuinely in flight. Shortened where the vulnerability is being exploited.' },
    { title: 'Unreachable vendor', detail: 'After documented contact attempts across 30 days, we publish at the end of the standard window.' },
    { title: 'Publication', detail: 'On the vendor\'s fix release, on mutual agreement, or at the end of the window, whichever comes first.' },
]

const notThisProgram: readonly ListItem[] = [
    {
        title: 'Not a bug bounty',
        detail: 'There is no payment. You get attribution, a published record, and the coordination work carried on your behalf.',
    },
    {
        title: 'Not authorisation to test',
        detail: 'Taking part grants no permission against any system, product, or account you do not own. Obtaining authorisation is yours to do, before you test.',
    },
    {
        title: 'Not a replacement for the vendor\'s own process',
        detail: 'Where a vendor runs a working disclosure program, going to them directly is usually faster. We coordinate where a vendor is unreachable or unresponsive, or where you want a third party to carry the disclosure.',
    },
]

const faq: readonly FaqItem[] = [
    {
        question: 'Do I have to be in Australia?',
        answer: 'Not if the affected software\'s vendor or maintainer is, because product nexus covers you. Reporter nexus is the only path that requires you to be Australian. Anonymous submissions qualify on product nexus only.',
    },
    {
        question: 'What identifier will the vulnerability receive?',
        answer: 'A GCVE identifier under GNA 110, in the form GCVE-110-YYYY-NNNNNNNNN. Our CVE Program CNA application is pending; once granted, in-scope reports will also receive a CVE ID.',
    },
    {
        question: 'Where are GCVE records published?',
        answer: 'A GCVE-110 identifier resolves in the Vulnesis Vulnerability Database once its record is published. As part of the name change from Vulnetix to Vulnesis, all records were renumbered on 31 December 2026; earlier numbers are no longer valid. Once a record has been reviewed, it is also published to the public GitHub repository Vulnesis/advisory-database in three formats: CVE JSON 5 (cvelistv5), OSV, and the Vulnesis advisory schema, which lives in the same repository. Corrections are made at the source and republished. When we withdraw a record, it stays in the repository, marked REJECTED or withdrawn. The one exception was the renumbering of 31 December 2026, when we removed the detections of our own that we had withdrawn before.',
    },
    {
        question: 'Can I report a vulnerability in Vulnesis itself?',
        answer: 'Yes, through a different program. Vulnesis\'s own products and infrastructure are covered on our /security page, which has its own scope and safe harbour terms.',
    },
    {
        question: 'I already reported this to the vendor and heard nothing back.',
        answer: 'Say so, and include what you sent and when. Unresponsive vendors are what this program exists for, and your earlier attempts become part of the coordination record.',
    },
    {
        question: 'Can I publish my own writeup?',
        answer: 'Yes, on or after the publication date. Tell us in the report so we can link it from the record and any Research Lab entry.',
    },
    {
        question: 'Do you accept scanner output?',
        answer: 'Not on its own. A finding becomes a report when there is a demonstrated path to impact we can reproduce.',
    },
    {
        question: 'Can I use an LLM or an AI agent to find the vulnerability?',
        answer: 'Yes. Reports are assessed on merit. If the impact reproduces from a real vulnerability, how you found it changes nothing. We have no way to infer whether an AI system was involved in discovery, and we do not try.',
    },
    {
        question: 'Can AI write the report, or generate the proof of concept?',
        answer: 'Yes, provided the submission meets the same bar as any other: exact affected versions, reproduction steps precise enough for us to rebuild your environment, and a clear statement of impact. A generated report that asserts impact without demonstrating it fails on those grounds. The proof of concept must be benign, proving the consequence and stopping short of causing one.',
    },
    {
        question: 'Do I have to declare that AI was involved?',
        answer: 'No. It is not required, and it changes neither acceptance nor credit. If you volunteer it, we record it as structured data. See the next answer.',
    },
    {
        question: 'What happens to AI provenance if I do supply it?',
        answer: 'The Vulnesis Vulnerability Database carries a schema for AI-assisted research: the model or AI system, the agent harness, the named researchers, the research program behind the effort (Project Glasswing and its peers), whether a human assisted, and the discovery date. Supply those and they are accepted as structured data in our ADP container on the cvelistv5 enrichment record, served through the Vulnesis VDB product and API, so the provenance travels with the advisory. The AI-discovered vulnerabilities tracker shows the shape of that data.',
    },
    {
        question: 'Is the discovery methodology worth writing up at all, then?',
        answer: 'Worth writing up, though it carries little weight in triage. Methodology earns its place in a Research Lab article: the harness you built, the prompts or fuzzing strategy, the dead ends before the finding. That is the part other researchers learn from, and an advisory record cannot hold it.',
    },
    {
        question: 'What happens if two researchers report the same vulnerability?',
        answer: 'The first complete, reproducible report takes the credit. Where a later report adds materially to the finding, both are credited.',
    },
    {
        question: 'Can I stay anonymous and still be credited?',
        answer: 'Register and choose a pseudonymous handle. Your identity stays with Vulnesis and the handle is what appears publicly. Fully anonymous submissions are attributed to Vulnesis Research, with the report checksum published in the record so the work stays provably yours.',
    },
    {
        question: 'If the record credits Vulnesis Research, how do I prove the report was mine?',
        answer: 'Every report is checksummed on receipt and the hash is published in the record. The submission you kept matches that hash and no other document does. Sign it with a key you keep and the same key proves you sent it.',
    },
    {
        question: 'What does it cost, and do you pay?',
        answer: 'Nothing, and no. Participation is free and there is no bounty.',
    },
]

const mailtoLink: string = 'mailto:security@vulnes.is?subject=VDP%20Submission&body=Encrypt%20this%20report%20to%20the%20PGP%20key%20published%20at%20https%3A%2F%2Fwww.vulnes.is%2Fpgp-key.txt%20before%20sending.'
</script>

<template>
    <SeoPageLayout
        title="Vulnerability Disclosure Program"
        description="Vulnesis coordinates ethical disclosure and assigns vulnerability identifiers as GCVE GNA 110 for software with an Australian nexus. Researcher onboarding, anonymous submissions, attribution, and disclosure timelines."
        keywords="vulnerability disclosure program, VDP, CNA, GCVE, GNA 110, coordinated disclosure, responsible disclosure, security researcher, Australia, CVE assignment"
    >
        <section class="py-12" itemscope itemtype="https://schema.org/WebPageElement">
            <VContainer>
                <header class="mb-10 text-center">
                    <h1 class="text-h3 mb-2" itemprop="headline">Vulnerability Disclosure Program</h1>
                    <p class="text-body-1" itemprop="description">We reproduce what you report, assign an identifier, and carry the disclosure to the software's owner or maintainer for you. Open to any software with an Australian nexus, yours or the vendor's.</p>
                </header>

                <VRow>
                    <!-- Contents rail -->
                    <VCol cols="12" md="3">
                        <div class="toc-rail">
                            <VCard elevation="2" class="feature-card">
                                <VCardText>
                                    <h2 class="text-subtitle-1 font-weight-bold mb-3">Contents</h2>
                                    <nav aria-label="Page contents">
                                        <ul class="toc-list">
                                            <li v-for="entry in toc" :key="entry.id">
                                                <a :href="`#${entry.id}`">{{ entry.title }}</a>
                                            </li>
                                        </ul>
                                    </nav>
                                    <VDivider class="my-3" />
                                    <div class="text-caption mb-1"><strong>GCVE GNA 110</strong> (VVD)</div>
                                    <div class="text-caption mb-3">Identifiers issued as <code>GCVE-110-YYYY-NNNNNNNNN</code>. CVE Program CNA authorisation pending.</div>
                                    <VBtn :href="mailtoLink" color="primary" variant="elevated" size="small" block prepend-icon="mdi-email-lock">Submit a report</VBtn>
                                </VCardText>
                            </VCard>
                        </div>
                    </VCol>

                    <VCol cols="12" md="9">
                        <!-- Scope -->
                        <VCard id="scope" elevation="6" class="mb-6 feature-card section-anchor">
                            <VCardText>
                                <h2 class="text-h5 mb-3">Scope</h2>
                                <p class="mb-4">We assign identifiers and publish records only for vulnerabilities reported through this program, where either the reporting researcher or organisation, or the affected software's vendor or maintainer, has an Australian nexus. Disclosure goes to the software's owner or maintainer on your behalf, after we have independently reproduced the vulnerability.</p>

                                <h3 class="text-subtitle-1 font-weight-bold mb-2">In scope</h3>
                                <ul class="detail-list mb-5">
                                    <li v-for="item in inScope" :key="item.title">
                                        <strong>{{ item.title }}.</strong> {{ item.detail }}
                                    </li>
                                </ul>

                                <h3 class="text-subtitle-1 font-weight-bold mb-2">Out of scope</h3>
                                <ul class="detail-list">
                                    <li v-for="item in outOfScope" :key="item.title">
                                        <strong>{{ item.title }}.</strong> {{ item.detail }}
                                    </li>
                                </ul>
                            </VCardText>
                        </VCard>

                        <!-- Australian nexus -->
                        <VCard id="nexus" elevation="6" class="mb-6 feature-card section-anchor">
                            <VCardText>
                                <h2 class="text-h5 mb-3">Australian nexus</h2>
                                <p class="mb-4">A report qualifies on either path. One is enough.</p>

                                <VRow>
                                    <VCol v-for="path in nexusPaths" :key="path.id" cols="12" md="6">
                                        <VCard variant="tonal" class="feature-card path-card">
                                            <VCardText>
                                                <div class="d-flex align-center mb-1">
                                                    <VIcon :icon="path.icon" :color="path.colour" size="24" class="me-2" />
                                                    <strong>{{ path.title }}</strong>
                                                </div>
                                                <div class="text-body-2 text-medium-emphasis mb-3">{{ path.subtitle }}</div>
                                                <ul class="detail-list">
                                                    <li v-for="point in path.points" :key="point.title">
                                                        <strong>{{ point.title }}.</strong> {{ point.detail }}
                                                    </li>
                                                </ul>
                                            </VCardText>
                                        </VCard>
                                    </VCol>
                                </VRow>

                                <p class="mt-4 mb-0"><strong>Anonymous submissions qualify on product nexus only.</strong> An anonymous reporter cannot be verified as Australian, so the report must concern software whose vendor or maintainer we can independently prove is Australian. To qualify as the reporter, register.</p>
                            </VCardText>
                        </VCard>

                        <!-- Onboarding -->
                        <VCard id="onboarding" elevation="6" class="mb-6 feature-card section-anchor">
                            <VCardText>
                                <h2 class="text-h5 mb-3">Onboarding</h2>
                                <p class="mb-4">Two ways in. Registering buys attribution under your own name or handle, a channel we can reach you on, and the reporter-nexus path. Anonymous submission costs nothing and reveals nothing, and the published report checksum still proves the work was yours.</p>

                                <VRow>
                                    <VCol v-for="path in onboardingPaths" :key="path.id" cols="12" md="6">
                                        <VCard variant="tonal" class="feature-card path-card">
                                            <VCardText>
                                                <div class="d-flex align-center mb-1">
                                                    <VIcon :icon="path.icon" :color="path.colour" size="24" class="me-2" />
                                                    <strong>{{ path.title }}</strong>
                                                </div>
                                                <div class="text-body-2 text-medium-emphasis mb-3">{{ path.subtitle }}</div>
                                                <ul class="detail-list">
                                                    <li v-for="point in path.points" :key="point.title">
                                                        <strong>{{ point.title }}.</strong> {{ point.detail }}
                                                    </li>
                                                </ul>
                                            </VCardText>
                                        </VCard>
                                    </VCol>
                                </VRow>

                                <div class="d-flex flex-wrap gap-3 mt-4">
                                    <VBtn to="/resolve/register" color="primary" variant="elevated" prepend-icon="mdi-account-plus">Register as a researcher</VBtn>
                                    <VBtn :href="mailtoLink" color="primary" variant="outlined" prepend-icon="mdi-incognito">Submit anonymously</VBtn>
                                </div>
                            </VCardText>
                        </VCard>

                        <!-- Submission workflow -->
                        <VCard id="workflow" elevation="6" class="mb-6 feature-card section-anchor">
                            <VCardText>
                                <h2 class="text-h5 mb-3">Submission workflow</h2>
                                <p class="mb-4">Both paths submit the same way. The reporting address and our PGP key are published at <a href="/.well-known/security.txt" target="_blank" rel="noopener noreferrer">/.well-known/security.txt</a> and <a href="/pgp-key.txt" target="_blank" rel="noopener noreferrer">/pgp-key.txt</a>, which are the source of truth for those values. The process around them:</p>

                                <ol class="workflow-list">
                                    <li v-for="step in workflowSteps" :key="step.title">
                                        <strong>{{ step.title }}.</strong> {{ step.detail }}
                                    </li>
                                </ol>
                            </VCardText>
                        </VCard>

                        <!-- Report quality -->
                        <VCard id="report-quality" elevation="6" class="mb-6 feature-card section-anchor">
                            <VCardText>
                                <h2 class="text-h5 mb-3">What a good report contains</h2>
                                <p class="mb-4">Reproduction is the gate everything else waits behind. Anonymous submissions without a reply channel get one attempt, so completeness matters most there.</p>
                                <ul class="detail-list">
                                    <li v-for="item in reportChecklist" :key="item">{{ item }}</li>
                                </ul>
                            </VCardText>
                        </VCard>

                        <!-- Attribution -->
                        <VCard id="attribution" elevation="6" class="mb-6 feature-card section-anchor">
                            <VCardText>
                                <h2 class="text-h5 mb-3">Attribution</h2>
                                <p class="mb-4">You choose how the finding is credited when you submit it. Whichever you pick, the report checksum is published in the record, so authorship stays provable.</p>

                                <VRow class="mb-2">
                                    <VCol v-for="option in attributionOptions" :key="option.key" cols="12" md="4">
                                        <VCard variant="tonal" class="feature-card path-card">
                                            <VCardText>
                                                <div class="d-flex align-center mb-1">
                                                    <VIcon :icon="option.icon" :color="option.colour" size="24" class="me-2" />
                                                    <strong>{{ option.label }}</strong>
                                                </div>
                                                <div class="text-body-2 text-medium-emphasis mb-3">{{ option.subtitle }}</div>
                                                <ul class="detail-list">
                                                    <li v-for="fact in option.facts" :key="fact.title">
                                                        <strong>{{ fact.title }}.</strong> {{ fact.detail }}
                                                    </li>
                                                </ul>
                                            </VCardText>
                                        </VCard>
                                    </VCol>
                                </VRow>

                                <ul class="detail-list">
                                    <li v-for="rule in attributionRules" :key="rule">{{ rule }}</li>
                                </ul>
                            </VCardText>
                        </VCard>

                        <!-- Reproduction -->
                        <VCard id="reproduction" elevation="6" class="mb-6 feature-card section-anchor">
                            <VCardText>
                                <h2 class="text-h5 mb-3">Reproduction &amp; verification</h2>
                                <ul class="detail-list">
                                    <li v-for="item in reproductionPoints" :key="item.title">
                                        <strong>{{ item.title }}.</strong> {{ item.detail }}
                                    </li>
                                </ul>
                            </VCardText>
                        </VCard>

                        <!-- Timeline -->
                        <VCard id="timeline" elevation="6" class="mb-6 feature-card section-anchor">
                            <VCardText>
                                <h2 class="text-h5 mb-3">Disclosure timeline</h2>
                                <VTimeline side="end" density="compact" truncate-line="both" class="mt-2">
                                    <VTimelineItem
                                        v-for="stage in timeline"
                                        :key="stage.title"
                                        dot-color="primary"
                                        size="x-small"
                                    >
                                        <div class="font-weight-bold">{{ stage.title }}</div>
                                        <div class="text-body-2">{{ stage.detail }}</div>
                                    </VTimelineItem>
                                </VTimeline>
                            </VCardText>
                        </VCard>

                        <!-- What this is not -->
                        <VCard id="not" elevation="6" class="mb-6 feature-card section-anchor">
                            <VCardText>
                                <h2 class="text-h5 mb-3">What this program is not</h2>
                                <ul class="detail-list">
                                    <li v-for="item in notThisProgram" :key="item.title">
                                        <strong>{{ item.title }}.</strong> {{ item.detail }}
                                    </li>
                                </ul>
                            </VCardText>
                        </VCard>

                        <!-- FAQ -->
                        <VCard id="faq" elevation="6" class="mb-6 feature-card section-anchor">
                            <VCardText>
                                <h2 class="text-h5 mb-3">Frequently asked questions</h2>
                                <VExpansionPanels variant="accordion">
                                    <VExpansionPanel v-for="item in faq" :key="item.question" :title="item.question">
                                        <VExpansionPanelText>{{ item.answer }}</VExpansionPanelText>
                                    </VExpansionPanel>
                                </VExpansionPanels>
                            </VCardText>
                        </VCard>

                        <!-- Contact -->
                        <VCard id="contact" elevation="6" class="mb-6 feature-card section-anchor">
                            <VCardText>
                                <div class="d-flex align-center justify-space-between flex-wrap gap-2 mb-3">
                                    <h2 class="text-h5">Contact</h2>
                                    <VBtn :href="mailtoLink" color="primary" variant="elevated" prepend-icon="mdi-email-lock">Email security@vulnes.is</VBtn>
                                </div>
                                <ul class="detail-list">
                                    <li>Reporting address and current key location: <a href="/.well-known/security.txt" target="_blank" rel="noopener noreferrer">/.well-known/security.txt</a></li>
                                    <li>PGP public key: <a href="/pgp-key.txt" target="_blank" rel="noopener noreferrer">/pgp-key.txt</a></li>
                                    <li>Numbering authority record: <a href="https://gcve.eu/" target="_blank" rel="noopener noreferrer">GCVE GNA 110, Vulnesis Vulnerability Database (VVD)</a></li>
                                    <li>Reviewed GCVE records (cvelistv5, OSV and Vulnesis formats) and the Vulnesis advisory schema: <a href="https://github.com/Vulnesis/advisory-database" target="_blank" rel="noopener noreferrer">github.com/Vulnetix/advisory-database</a></li>
                                    <li>Published records and research: <RouterLink to="/vdb">Vulnesis Vulnerability Database</RouterLink> and the <RouterLink to="/articles">Research Lab</RouterLink></li>
                                    <li>AI-assisted research provenance, and the schema we record it in: <RouterLink to="/articles/ai-discovered-vulnerabilities">AI-discovered vulnerabilities tracker</RouterLink></li>
                                    <li>Vulnerabilities in Vulnesis's own products or infrastructure: <RouterLink to="/security">Security at Vulnesis</RouterLink></li>
                                </ul>
                            </VCardText>
                        </VCard>
                    </VCol>
                </VRow>
            </VContainer>
        </section>
    </SeoPageLayout>
</template>

<style scoped lang="scss">
.feature-card {
    border-radius: 14px;
}

.path-card {
    height: 100%;
}

.section-anchor {
    scroll-margin-top: 96px;
}

.toc-rail {
    position: sticky;
    top: 96px;
}

.toc-list {
    list-style: none;
    padding-left: 0;
    margin: 0;

    li {
        margin-bottom: 6px;
    }

    a {
        text-decoration: none;
        font-size: 0.9rem;
    }

    a:hover {
        text-decoration: underline;
    }
}

.detail-list {
    padding-left: 18px;

    li {
        margin-bottom: 10px;
    }

    li:last-child {
        margin-bottom: 0;
    }
}

.workflow-list {
    padding-left: 18px;

    li {
        margin-bottom: 12px;
    }

    li:last-child {
        margin-bottom: 0;
    }
}

@media (max-width: 959px) {
    .toc-rail {
        position: static;
    }
}
</style>
