<script setup lang="ts">
// Public marketing page for `vulnesis sast`. Shares its diagrams with the code
// scanner page (`src/components/code-scanner/`): rule anatomy, suppression drift,
// test-code detection and the custom-rule flow (`.repo/code-scanner-page.md`).
import SeoPageLayout from '@/components/SeoPageLayout.vue'
import MarketingShowcase, { type ShowcaseShot } from '@/components/marketing/marketing-showcase.vue'
import MkBand from '@/components/marketing/mk-band.vue'
import MkCta from '@/components/marketing/mk-cta.vue'
import MkHero from '@/components/marketing/mk-hero.vue'
import CsCustomRuleFlow from '@/components/code-scanner/cs-custom-rule-flow.vue'
import CsRuleAnatomy from '@/components/code-scanner/cs-rule-anatomy.vue'
import CsSuppressionDrift from '@/components/code-scanner/cs-suppression-drift.vue'
import CsTestCodeTree from '@/components/code-scanner/cs-test-code-tree.vue'
import { useGA4 } from '@shared/ga4-client'
import { onMounted, onUnmounted, ref } from 'vue'
import { RouterLink } from 'vue-router'
import { DOCS } from '@/shared/docs-links'

const sastShots: ShowcaseShot[] = [
    { name: 'sast', alt: 'The Static Analysis page in the Resolve Platform. Tiles count open findings, aged findings and findings in test code. A weekly chart of SAST findings discovered sits above a table listing each finding with its severity, rule, location and repository.' },
]

const ga4 = useGA4()

const trackCrossLink = (target: string): void => {
    ga4.trackInteraction('cross_link_click', 'navigation', target)
}

const trackCta = (target: string): void => {
    ga4.trackInteraction('cta_click', 'engagement', target)
}

const classification: string[] = [
    'CWE identifiers, so a finding maps to the weakness catalogue your policy is written against',
    'CAPEC identifiers, so it maps to the attack pattern it enables',
    'MITRE ATT&CK techniques, so it maps to behaviour a detection team already tracks',
    'A CWSS 1.0 vector, so the scoring is a published method rather than a vendor number',
]

const suppression: string[] = [
    'A suppression relocates when the code around it moves',
    'A suppression deactivates when the snippet it was written for is gone',
    'Drift is recorded rather than silently ignored, so a stale suppression is visible',
    'The result is a suppression list you can review, not one that quietly grows',
]

const ruleFlags: { flag: string, body: string }[] = [
    { flag: '--rule org/repo', body: 'Load external rule packs from any Git repository.' },
    { flag: '--rule-registry', body: 'Point at a self-hosted registry, GitLab, Bitbucket or SSH.' },
    { flag: '--rule-id <ID>', body: 'Run a single rule while you tune it.' },
    { flag: '--disable-default-rules', body: 'Drop the built-in corpus entirely.' },
]

const limits: string[] = [
    'vulnesis sast runs source rules only. Secrets, container and infrastructure rules are their own commands and their own rule kinds, so a SAST run costs what a SAST run should.',
    'Rules that cannot apply to a file are skipped by language before evaluation, so a Python-only rule never spends time on your Go tree.',
    'Detection is conservative. A missed finding is preferred over a wrong one, and absence of a finding is not verified absence of a weakness.',
]

onMounted(() => {
    ga4.trackPageView('/features/sast')

    const script = document.createElement('script')

    script.type = 'application/ld+json'
    script.textContent = JSON.stringify({
        '@context': 'https://schema.org',
        '@type': 'SoftwareApplication',
        '@id': 'https://www.vulnes.is/features/sast#software',
        name: 'Vulnesis SAST',
        applicationCategory: 'SecurityApplication',
        operatingSystem: 'Cross-platform',
        offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD', description: 'Free tier available' },
        featureList: [
            'Rego based static analysis',
            'CWE, CAPEC, MITRE ATT&CK and CWSS classification per rule',
            'SARIF 2.1.0 output',
            'Snippet anchored suppression with drift tracking',
            'Test suite detection',
            'Custom and third party rule packs',
        ],
    })
    document.head.appendChild(script)
})

onUnmounted(() => {
    const script = document.head.querySelector('script[type="application/ld+json"]')

    if (script) script.remove()
})
</script>

<template>
    <SeoPageLayout
        title="SAST: static analysis with rules you can read, fork and own"
        description="Vulnesis SAST runs Open Policy Agent rules over your source and returns SARIF 2.1.0. Every rule carries CWE, CAPEC, MITRE ATT&amp;CK and a CWSS vector. Suppressions are anchored to the snippet, test suite findings are graded separately, and you can load your own rule packs."
        keywords="SAST, static application security testing, Rego, Open Policy Agent, SARIF, CWE, CAPEC, MITRE ATT&amp;CK, CWSS, custom security rules, code scanning, vulnesis sast"
    >
        <div class="cs">
            <!-- Hero -->
            <MkHero
                eyebrow="Static analysis"
                lede="Vulnesis SAST is an Open Policy Agent engine over your source tree. Every rule is a Rego module you can open, and every finding arrives with the weakness, the attack pattern and the technique already attached."
            >
                <template #title>
                    Rules you can read. <em>Findings you can act on.</em>
                </template>
                <template #actions>
                    <RouterLink
                        to="/rules-registry"
                        class="mk-hero-btn mk-hero-btn--sand"
                        @click="trackCrossLink('/rules-registry')"
                    >
                        Browse the rule registry
                    </RouterLink>
                    <a
                        :href="DOCS.sastFlags"
                        target="_blank"
                        rel="noopener noreferrer"
                        class="mk-hero-btn mk-hero-btn--mint"
                        @click="trackCrossLink('docs_sast')"
                    >Read the command reference</a>
                </template>
                <template #visual>
                    <div class="cs-term">
                        <div class="cs-term__bar">
                            <i /><i /><i /><span>vulnesis sast</span>
                        </div>
                        <pre class="cs-term__body"><span class="c">$ vulnesis sast</span> --severity high

<span class="hi">HIGH</span>  <span class="f">internal/api/handler.go</span>:<span class="n">142</span>  VNX-GO-014
      SQL query built by string concatenation
<span class="d">      CWE-89 · CAPEC-66 · T1190 · CWSS 84.2</span>

<span class="cr">CRIT</span>  <span class="f">web/src/render.ts</span>:<span class="n">88</span>   VNX-NODE-007
      User input reaches innerHTML without sanitisation
<span class="d">      CWE-79 · CAPEC-63 · T1059.007 · CWSS 91.0</span>

<span class="d">suppressed</span>  <span class="n">3</span> <span class="d">·</span> <span class="d">test suite</span>  <span class="n">11</span> <span class="d">·</span> <span class="d">drifted</span>  <span class="n">1</span>
<span class="o">SARIF</span> .vulnesis/sast.sarif</pre>
                    </div>
                </template>
            </MkHero>

            <!-- Classification -->
            <MkBand id="classification">
                <p class="cs-eb">
                    Classification
                </p>
                <h2 class="cs-h2">
                    Every rule arrives already classified
                </h2>
                <p class="cs-lead">
                    A finding that only says "insecure deserialization" leaves the triage work to you. Each built-in
                    rule carries the taxonomy a reviewer and an auditor both need. Pick a finding to see its four
                    classifications.
                </p>
                <CsRuleAnatomy />
                <ul class="cs-flags">
                    <li
                        v-for="c in classification"
                        :key="c"
                    >
                        <p>{{ c }}</p>
                    </li>
                </ul>
            </MkBand>

            <!-- Output -->
            <MkBand
                id="output"
                tone="ink"
            >
                <div class="cs-two cs-two--center">
                    <div>
                        <p class="cs-eb">
                            Output
                        </p>
                        <h2 class="cs-h2">
                            SARIF 2.1.0, with the snippet that caused it
                        </h2>
                        <p class="cs-lead">
                            Findings land in <code class="cs-i">.vulnesis/sast.sarif</code>, which GitHub code
                            scanning, GitLab, your editor and every SARIF viewer already understand. Snippet width is
                            yours to set with <code class="cs-i">--snippet-context</code>, including turning snippets
                            off when the report travels somewhere source should not.
                        </p>
                    </div>
                    <ul class="cs-flags cs-flags--one">
                        <li>
                            <code>.vulnesis/sast.sarif</code>
                            <p>One SARIF 2.1.0 file per run, with the rule, location, classification and snippet on each result.</p>
                        </li>
                        <li>
                            <code>GitHub code scanning · GitLab</code>
                            <p>Upload it as it is. Both read SARIF without conversion.</p>
                        </li>
                        <li>
                            <code>Your editor · any SARIF viewer</code>
                            <p>Open the same file locally to jump to each finding.</p>
                        </li>
                        <li>
                            <code>--snippet-context</code>
                            <p>Widen, narrow or turn off the snippet when the report leaves the building.</p>
                        </li>
                    </ul>
                </div>
            </MkBand>

            <!-- Product screenshots -->
            <MarketingShowcase
                id="in-the-console"
                :shots="sastShots"
                eyebrow="In the Resolve Platform"
                headline="Static analysis findings by rule and location"
                lede="Findings from every SAST tool sit in one table with the rule, the file and line, and the repository, under the weekly trend of what scans discovered."
                tone="sand"
            />

            <!-- The second run -->
            <MkBand id="capabilities">
                <p class="cs-eb">
                    What makes it usable
                </p>
                <h2 class="cs-h2">
                    Most SAST tools fail on the second run
                </h2>
                <p class="cs-lead">
                    The first scan is easy. The problem is the hundredth, once suppressions have gone stale,
                    test fixtures dominate the report, and nobody remembers why a rule fires.
                </p>
                <CsSuppressionDrift />
                <ul class="cs-tech">
                    <li
                        v-for="(s, i) in suppression"
                        :key="s"
                    >
                        <span>{{ String(i + 1).padStart(2, '0') }}</span>
                        <p>{{ s }}</p>
                    </li>
                </ul>
                <div class="cs-two cs-mt cs-two--center">
                    <div>
                        <p class="cs-eb">
                            Test code
                        </p>
                        <h3 class="cs-h3">
                            A finding in a fixture is not a finding in production
                        </h3>
                        <p class="cs-lead cs-lead--sm">
                            Test suites are full of hardcoded values, weak ciphers and deliberately broken input.
                            Vulnesis detects the test suite and grades those findings accordingly instead of drowning
                            the report. Findings keep their evidence, so nothing is thrown away.
                        </p>
                    </div>
                    <CsTestCodeTree />
                </div>
            </MkBand>

            <!-- Your rules -->
            <MkBand
                id="your-rules"
                tone="ink"
            >
                <p class="cs-eb">
                    Your rules
                </p>
                <h2 class="cs-h2">
                    The engine is Rego, and the rules are yours
                </h2>
                <p class="cs-lead">
                    The built-in corpus is a starting point, not a walled garden. Rules are Open Policy Agent modules,
                    so you can read them, fork them, or write new ones against your own conventions.
                </p>
                <CsCustomRuleFlow />
                <ul class="cs-flags">
                    <li
                        v-for="f in ruleFlags"
                        :key="f.flag"
                    >
                        <code>{{ f.flag }}</code>
                        <p>{{ f.body }}</p>
                    </li>
                </ul>
            </MkBand>

            <!-- Boundaries -->
            <MkBand id="boundaries">
                <p class="cs-eb">
                    Boundaries
                </p>
                <h2 class="cs-h2">
                    What this command does not do
                </h2>
                <ul class="cs-tech cs-tech--3">
                    <li
                        v-for="(l, i) in limits"
                        :key="l"
                    >
                        <span>{{ String(i + 1).padStart(2, '0') }}</span>
                        <p>{{ l }}</p>
                    </li>
                </ul>
                <p class="cs-cap cs-mt-s">
                    The same Rego engine runs
                    <RouterLink
                        to="/features/secrets-scanning"
                        @click="trackCrossLink('/features/secrets-scanning')"
                    >
                        secrets detection
                    </RouterLink>,
                    <RouterLink
                        to="/features/container-scanning"
                        @click="trackCrossLink('/features/container-scanning')"
                    >
                        container build file rules
                    </RouterLink>
                    and
                    <RouterLink
                        to="/features/iac-scanning"
                        @click="trackCrossLink('/features/iac-scanning')"
                    >
                        infrastructure as code rules
                    </RouterLink>. One engine, one SARIF, four rule kinds.
                </p>
            </MkBand>

            <!-- CTA -->
            <MkCta
                lede="One binary, no server, no project setup. Findings in SARIF, and an exit code your pipeline can act on."
                location="sast_bottom"
            >
                <template #title>
                    Run it on <em>the branch you are on</em>
                </template>
                <template #actions>
                    <RouterLink
                        to="/resolve/register"
                        class="mk-cta__btn mk-cta__btn--sand"
                        @click="trackCta('sast_bottom')"
                    >
                        Get a free API key
                    </RouterLink>
                    <RouterLink
                        to="/features/code-scanner"
                        class="mk-cta__btn mk-cta__btn--ghost"
                        @click="trackCrossLink('/features/code-scanner')"
                    >
                        See every scanner category
                    </RouterLink>
                </template>
                <a
                    :href="DOCS.sastFlags"
                    target="_blank"
                    rel="noopener noreferrer"
                    class="cs-cta__docs"
                    @click="trackCrossLink('docs_sast_footer')"
                >Full flag reference and exit codes</a>
            </MkCta>
        </div>
    </SeoPageLayout>
</template>

<style scoped lang="scss">
@use "@/components/code-scanner/cs-page" as page;

.cs { @include page.page; }
</style>
