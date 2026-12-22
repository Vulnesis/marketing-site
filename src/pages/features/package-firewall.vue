<script setup lang="ts">
import SeoPageLayout from '@/components/SeoPageLayout.vue'
import FirewallCompareSection from '@/components/firewall/FirewallCompareSection.vue'
import PackageGatewayDiagram from '@/components/firewall/PackageGatewayDiagram.vue'
import FirewallQuickstartSection from '@/components/firewall/FirewallQuickstartSection.vue'
import FirewallControlRail from '@/components/firewall/firewall-control-rail.vue'
import FirewallModeLanes from '@/components/firewall/firewall-mode-lanes.vue'
import FirewallOverridePanel from '@/components/firewall/firewall-override-panel.vue'
import FirewallPlanMap from '@/components/firewall/firewall-plan-map.vue'
import FirewallRequestSequence from '@/components/firewall/firewall-request-sequence.vue'
import FirewallResponseAnatomy from '@/components/firewall/firewall-response-anatomy.vue'
import MkBand from '@/components/marketing/mk-band.vue'
import MkCta from '@/components/marketing/mk-cta.vue'
import MkHero from '@/components/marketing/mk-hero.vue'
import { packageFirewallEcosystems, type PackageFirewallEcosystem } from '@/shared/package-firewall-config'
import { PACKAGE_FIREWALL_REGISTRY_COUNT } from '@shared/marketing-counts'
import { useGA4 } from '@shared/ga4-client'
import { computed, onMounted, onUnmounted } from 'vue'
import { useTheme } from 'vuetify'
import MarketingShowcase, { type ShowcaseShot } from '@/components/marketing/marketing-showcase.vue'
import { DOCS } from '@/shared/docs-links'
import { addonPriceLine } from '@/shared/addons'

const firewallShots: ShowcaseShot[] = [
    { name: 'package-firewall-policy-spot-v2', width: 2400, height: 1688, alt: 'The Rules page of the Package Firewall console. A threat signals list has a switch for malware, vulnerabilities on the CISA KEV list, ready-made exploits, active attacks, public proof of concept, known threat actors and packages no longer maintained, each with the HTTP status it returns and how many requests it blocked in 30 days. Score thresholds for CVSS, EPSS and CESS sit below it.' },
    { name: 'package-firewall-mirrors-spot-v2', width: 2400, height: 1688, alt: 'The Registries page of the Package Firewall console with PyPI open. A list of ecosystems sits on the left. On the right, the upstream chain has a switch for each upstream and an Add upstream button, and known public PyPI mirrors are listed below.' },
]
const { global: themeNow } = useTheme()
const shotSrc = (name: string): string => `https://vulnes.is/marketing/images/${name}-${themeNow.current.value.dark ? 'dark' : 'light'}.webp`
const ga4 = useGA4()

onMounted(() => {
    ga4.trackPageView('/features/package-firewall')

    const script = document.createElement('script')

    script.type = 'application/ld+json'
    script.textContent = JSON.stringify({
        '@context': 'https://schema.org',
        '@graph': [
            {
                '@type': 'SoftwareApplication',
                '@id': 'https://www.vulnes.is/features/package-firewall#software',
                name: 'Vulnesis Package Firewall',
                applicationCategory: 'SecurityApplication',
                operatingSystem: 'Cross-platform',
                offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD', description: 'pkg.go.dev API and AUR free on every plan; every other registry with the $125 a month add-on' },
                featureList: [
                    'CVSS threshold blocking',
                    'EPSS score blocking',
                    'Coalition ESS exploit availability blocking',
                    'Known malware blocking',
                    'End-of-life blocking',
                    'CISA KEV blocking',
                    'Weaponized exploit blocking',
                    'Active exploitation blocking',
                    'PoC exploit blocking',
                    'Bad actor blocking',
                    'Release cooldown period',
                    'Version lag requirement',
                    'Safe harbour version recommendations',
                    'GOPROXY-compatible proxy',
                    'Free pkg.go.dev API and AUR on every plan',
                ],
                creator: { '@id': 'https://www.vulnes.is/#organization' },
            },
        ],
    })
    document.head.appendChild(script)
})

onUnmounted(() => {
    const script = document.head.querySelector('script[type="application/ld+json"]')

    if (script) script.remove()
})

const ecosystemTierLabel = (eco: PackageFirewallEcosystem): string => (eco.free ? 'Free' : 'Add-on')

// The registries grouped by Free or Add-on, so it reads as a word and not only as a colour.
const ecosystemTiers = computed<{ id: string; label: string; ecosystems: PackageFirewallEcosystem[] }[]>(() => [
    { id: 'free', label: 'Free', ecosystems: packageFirewallEcosystems.filter(e => e.free) },
    { id: 'addon', label: 'Package Firewall add-on', ecosystems: packageFirewallEcosystems.filter(e => !e.free) },
])

interface GoThreat {
    pkg: string
    version: string
    cve: string
    cvss: string
    type: string
    desc: string
}

const goThreats: GoThreat[] = [
    { pkg: 'github.com/beego/beego/v2', version: 'v2.0.0', cve: 'CVE-2021-44480', cvss: '9.8', type: 'RCE', desc: 'Template injection remote code execution. CVSS 9.8 critical. One of the most widely used Go web frameworks. Still present in thousands of go.sum files.' },
    { pkg: 'golang.org/x/net', version: 'pre-v0.17.0', cve: 'CVE-2023-44487', cvss: '7.5', type: 'DoS', desc: 'HTTP/2 Rapid Reset Attack. Largest DDoS ever recorded at disclosure (398M req/s). CISA KEV listed. Any Go service exposing HTTP/2 was vulnerable.' },
    { pkg: 'github.com/hashicorp/go-getter', version: 'pre-v1.7.4', cve: 'CVE-2024-6257', cvss: '9.0', type: 'Code Injection', desc: 'Argument injection via malicious URL. Used by Terraform and many infrastructure tools. An attacker controlling a module URL can execute arbitrary commands.' },
    { pkg: 'github.com/go-git/go-git/v5', version: 'pre-v5.11.0', cve: 'CVE-2023-49568', cvss: '7.5', type: 'Path Traversal', desc: 'Arbitrary file writes during clone operations. Any Go tool that clones repositories programmatically, CI systems, IDE plugins, dependency fetchers, was affected.' },
    { pkg: 'gopkg.in/yaml.v3', version: 'pre-v3.0.1', cve: 'CVE-2022-28948', cvss: '7.5', type: 'DoS', desc: 'Panic via crafted YAML input in the Go YAML library. The pseudo-version format means most automated tooling misses the CVE match, exact version strings required.' },
    { pkg: 'github.com/golang/protobuf', version: 'pre-v1.3.2', cve: 'CVE-2021-3121', cvss: '8.6', type: 'RCE', desc: 'Integer overflow in protobuf unmarshalling leading to heap corruption. gRPC-heavy services, Kubernetes controllers, service meshes, running the old library were directly affected.' },
]

const severityOf = (cvss: string): 'critical' | 'high' => (parseFloat(cvss) >= 9 ? `critical` : `high`)
const severityLabel = (cvss: string): string => (severityOf(cvss) === `critical` ? `Critical` : `High`)

const trackCta = (location: string, text: string): void => {
    ga4.trackEvent('cta_click', { button_location: location, button_text: text, page: 'package-firewall' })
}

// The hero names the add-on price next to the pricing link; the demo ask is the closing CTA.
const FIREWALL_PRICE = addonPriceLine('package_firewall')
</script>

<template>
    <SeoPageLayout
        :title="`Package Firewall, one proxy for ${PACKAGE_FIREWALL_REGISTRY_COUNT} package registries`"
        description="Block CVEs, malware, active exploits, and risky dependency versions before they install, across npm, PyPI, Cargo, Go, Maven, NuGet, RubyGems, Homebrew, Docker/OCI, Debian, RPM, Arch/AUR and more. The pkg.go.dev API and AUR are free; every other registry is the Package Firewall add-on."
        keywords="package firewall, supply chain security, npm proxy, pypi proxy, cargo registry, go module proxy, GOPROXY, pkg.go.dev, pkgsite-cli, homebrew, brew, maven mirror, nuget, rubygems, composer, docker registry mirror, OCI, debian apt proxy, arch aur proxy, pacman paru yay mirror, malware blocking, CVSS threshold, EPSS, Coalition ESS, safe harbour versions, CISA KEV, cooldown period, vulnetix cli, Aikido SafeChain, Aikido SafeChain alternative, Socket, Socket.dev, Socket Firewall, Socket alternative, DevGuard, DevGuard alternative, JFrog Artifactory, JFrog Artifactory alternative, JFrog Curation, JFrog Xray, JFrog Curation alternative, Artifactory package blocking, Artifactory remote repository cache, package firewall comparison, malicious package blocking, dependency firewall, exploit intelligence, safe harbour autofix"
    >
        <div class="firewall-page">
            <!-- 1. Hero -->
            <MkHero
                id="hero"
                eyebrow="Vulnesis Package Firewall"
                :docs-href="DOCS.packageFirewall"
                docs-label="Package Firewall docs"
                docs-track="docs_package_firewall"
            >
                <template #title>
                    Firewall every dependency,<br>
                    <em>across every ecosystem.</em>
                </template>
                <template #lede>
                    <p class="mk-hero__lede fw-hero__lede">
                        One proxy in front of <strong>24 registries and the pkg.go.dev API</strong>: npm, PyPI, Cargo, Go, Maven, NuGet, RubyGems, Composer, Homebrew, Docker/OCI, Debian, RPM, Arch/AUR and more. Every install is checked against CVSS, EPSS, Coalition&nbsp;ESS, CISA&nbsp;KEV, malware intelligence, exploit maturity, and safe harbour guidance before it reaches your build.
                        <strong>The pkg.go.dev API and AUR are free on every plan</strong>; every other registry is the <RouterLink
                            to="/pricing"
                            class="fw-hero__link"
                        >
                            Package&nbsp;Firewall&nbsp;add-on
                        </RouterLink>.
                    </p>
                </template>
                <template #actions>
                    <RouterLink
                        to="/resolve/register"
                        class="mk-hero-btn mk-hero-btn--sand"
                        @click="trackCta('hero', 'Get Free API Key')"
                    >
                        Get free API key
                    </RouterLink>
                    <RouterLink
                        to="/pricing"
                        class="mk-hero-btn mk-hero-btn--mint"
                    >
                        See pricing, add-on {{ FIREWALL_PRICE }}
                    </RouterLink>
                </template>
                <template #visual>
                    <div class="fw-term fw-term--hero">
                        <div
                            class="fw-term__bar"
                            aria-hidden="true"
                        >
                            <i /><i /><i />
                            <span class="fw-term__url">Terminal, one firewall, every package manager</span>
                        </div>
                        <pre class="fw-term__body"><code><span class="t-dim"># Point each tool at the firewall, one command</span>
<span class="t-prompt">$</span> <span class="t-cmd">vulnesis package-firewall npm</span>
<span class="t-ok">✓ registry → https://packages.vulnes.is/npm/</span>
<span class="t-ok">✓ credentials written, npm install now protected</span>

<span class="t-dim"># npm: malicious version filtered from the packument</span>
<span class="t-prompt">$</span> <span class="t-cmd">npm install lodash</span>
<span class="t-ok">added 1 package</span> <span class="t-dim">(1 version hidden by policy: malware)</span>

<span class="t-dim"># pip: CVE release blocked at the registry</span>
<span class="t-prompt">$</span> <span class="t-cmd">pip install flask==0.5</span>
<span class="t-err">ERROR: 426 Upgrade Required, blocked by policy</span>
<span class="t-dim">  CVSS 9.8 ≥ threshold 8.0: upgrade to a fixed version</span>

<span class="t-dim"># go: optional freshness guard on a too-new release</span>
<span class="t-prompt">$</span> <span class="t-cmd">go get golang.org/x/net@v0.55.0</span>
<span class="t-err">verifying …: 425 Too Early, blocked by policy</span>
<span class="t-dim">  published 14 days ago; prefer a safe harbour version</span>

<span class="t-dim"># docker (add-on): pull gated by image policy</span>
<span class="t-prompt">$</span> <span class="t-cmd">docker pull nginx:1.20.0</span>
<span class="t-err">423 Locked, known-exploited (CISA KEV)</span></code></pre>
                    </div>
                </template>
            </MkHero>

            <!-- Product screenshots -->
            <MarketingShowcase
                id="in-the-console"
                :shots="firewallShots"
                tone="sand"
            />

            <!-- 2. The proxy, drawn -->
            <MkBand id="firewall-map">
                <div class="mk-split mk-split--top">
                    <div class="mk-split__text">
                        <p class="mk-ey">
                            The shape of it
                        </p>
                        <h2 class="mk-h2">
                            Every package manager, every registry, one policy point
                        </h2>
                        <p class="mk-lede">
                            Whatever resolves a dependency in your organization (a developer laptop, a CI runner, a
                            container build) goes through the same proxy, and the same policy engine decides before
                            a single byte of the package is fetched.
                        </p>
                        <dl class="fw-stats">
                            <div>
                                <dt class="mk-stat">
                                    {{ PACKAGE_FIREWALL_REGISTRY_COUNT }}
                                </dt>
                                <dd>Registries</dd>
                            </div>
                            <div>
                                <dt class="mk-stat">
                                    12
                                </dt>
                                <dd>Policy controls</dd>
                            </div>
                            <div>
                                <dt class="mk-stat">
                                    Free
                                </dt>
                                <dd>pkg.go.dev API and AUR, forever</dd>
                            </div>
                        </dl>
                    </div>
                    <div class="mk-split__media">
                        <div
                            class="fw-ecos"
                            aria-label="Supported package registries"
                        >
                            <div
                                v-for="group in ecosystemTiers"
                                :key="group.id"
                                class="fw-ecos__tier"
                            >
                                <span class="fw-ecos__label">{{ group.label }}</span>
                                <div class="fw-ecos__pills">
                                    <span
                                        v-for="eco in group.ecosystems"
                                        :key="eco.id"
                                        class="fw-eco"
                                        :class="`fw-eco--${eco.free ? 'free' : 'addon'}`"
                                        :title="`${eco.name}: ${ecosystemTierLabel(eco)}`"
                                    >
                                        <VIcon
                                            :icon="eco.icon"
                                            size="16"
                                        />
                                        <span>{{ eco.name }}</span>
                                    </span>
                                </div>
                            </div>
                        </div>
                        <div class="fw-cli">
                            <span class="fw-cli__label">Point any package manager at the firewall</span>
                            <div class="mk-term">
                                <b>$</b> vulnesis package-firewall npm
                            </div>
                            <span class="fw-cli__sub">or go, pypi, cargo, maven, nuget: writes the registry config and credentials, active in seconds</span>
                        </div>
                    </div>
                </div>
                <div class="mk-panel mk-panel--ink fw-diagram-panel">
                    <PackageGatewayDiagram />
                </div>
            </MkBand>

            <!-- 3. How it works: one request, start to finish -->
            <MkBand
                id="how-it-works"
                flush
            >
                <div class="mk-head">
                    <p class="mk-ey">
                        One request, start to finish
                    </p>
                    <h2 class="mk-h2">
                        One command. Transparent interception.
                    </h2>
                    <p class="mk-lede">
                        <code class="fw-code">vulnesis package-firewall go</code> writes your auth to <code class="fw-code">.netrc</code> and points GOPROXY at <code class="fw-code">packages.vulnes.is</code>. From then on every <code class="fw-code">go get</code>, <code class="fw-code">go mod tidy</code> and <code class="fw-code">go build</code> takes this path, and every decision is logged so teams can prove why a request passed, blocked or errored.
                    </p>
                </div>
                <div class="mk-panel mk-panel--ink fw-diagram-panel">
                    <FirewallRequestSequence />
                </div>
                <figure class="mk-frame fw-shot">
                    <div
                        class="mk-frame__bar"
                        aria-hidden="true"
                    >
                        <i /><i /><i /><span class="mk-frame__url">package-firewall.vulnes.is/requests</span>
                    </div>
                    <img
                        v-zoom-image
                        :src="shotSrc('package-firewall-requests-spot-v2')"
                        width="2400"
                        height="1688"
                        alt="The Requests page of the Package Firewall console: blocked npm requests, newest first, each with its time, package version and reason, and one request open with the rule that refused it and what the client saw."
                        loading="lazy"
                    >
                    <figcaption>
                        Step 7 is this log: every package request records the outcome and the policy reason behind it.
                    </figcaption>
                </figure>
                <div class="mk-term fw-setup">
                    <span><b>$</b> vulnesis package-firewall go</span>
                    <span class="fw-setup__note">Sets GOPROXY=https://packages.vulnes.is, writes .netrc, active immediately</span>
                </div>
            </MkBand>

            <!-- 4 and 5. The proof: twelve controls on one rail, then the same requests in three modes -->
            <MkBand
                id="controls"
                tone="ink"
            >
                <div class="mk-head">
                    <p class="mk-ey mk-ey--mint">
                        Twelve controls
                    </p>
                    <h2 class="mk-h2 mk-h2--on-dark">
                        Pick a control and watch it stop a request
                    </h2>
                    <p class="mk-lede mk-lede--on-dark">
                        Every enabled control is checked on every request, and any one of them can refuse it. They are grouped here by the question they ask. Each request is the real example for that control.
                    </p>
                </div>
                <FirewallControlRail />

                <div
                    id="enforcement-modes"
                    class="fw-modes"
                >
                    <p class="mk-ey mk-ey--mint">
                        Roll it out without stopping the line
                    </p>
                    <h2 class="mk-h2 mk-h2--on-dark">
                        Same four requests, three modes
                    </h2>
                    <p class="mk-lede mk-lede--on-dark">
                        The reason supply-chain controls sit switched off is rarely disagreement about the risk. It is that nobody can say what turning them on will break. Switch the mode and watch the same requests. Set it for the whole organisation or per ecosystem.
                    </p>
                    <FirewallModeLanes />
                    <div class="mk-card mk-card--dark fw-scenario">
                        <span class="mk-card__ey">What leadership gets</span>
                        <p class="mk-body mk-body--on-dark">
                            A fortnight in warn mode produces a number: how many builds a given policy would have stopped, and which teams own them. You approve enforcement against evidence rather than a projection, and the rollout stops being a negotiation with engineering.
                        </p>
                    </div>
                </div>
            </MkBand>

            <!-- 6. Allow and deny lists -->
            <MkBand id="curation">
                <div class="mk-split">
                    <div class="mk-split__text">
                        <p class="mk-ey">
                            Allow and deny lists
                        </p>
                        <h2 class="mk-h2 mk-h2--sm">
                            Your call overrides ours, in both directions
                        </h2>
                        <p class="mk-body mk-body--lead">
                            Signals decide most packages. For the rest your security team keeps a per-ecosystem deny-list and allow-list, scoped to an exact version or a whole package. A deny entry is enforced in every mode and wins if a package is on both lists. An allow entry waives policy blocks, but the escape hatch stops short of malware.
                        </p>
                        <ul class="fw-bullets">
                            <li>Every create, move, review and removal writes an append-only audit row: who, when and why</li>
                            <li>Each entry records when it last stopped or permitted real traffic, so you can prune what no longer earns its place</li>
                            <li>A review queue surfaces entries nobody has re-approved or used inside your staleness window</li>
                        </ul>
                    </div>
                    <div class="mk-split__media mk-split__media--wide">
                        <FirewallOverridePanel />
                    </div>
                </div>
            </MkBand>

            <!-- 7. Every block explains itself -->
            <MkBand id="responses">
                <div class="mk-head">
                    <p class="mk-ey">
                        Every block explains itself
                    </p>
                    <h2 class="mk-h2">
                        Read the reason even when the package manager hides it
                    </h2>
                    <p class="mk-lede">
                        Blocks return a semantic HTTP status alongside a full set of <code class="fw-code">X-Vulnetix-Firewall-*</code> headers. Homebrew downloads bottles with <code class="fw-code">curl --fail</code>, which throws away the response body, so the headers carry the reason, package, version and a docs link that <code class="fw-code">curl -v</code> and your tooling can read. Every decision also lands in the dashboard decision log, filterable by action.
                    </p>
                </div>
                <div class="mk-panel mk-panel--ink fw-diagram-panel">
                    <FirewallResponseAnatomy />
                </div>
            </MkBand>

            <!-- 8. Free Go protection -->
            <MkBand id="go-ecosystem">
                <div class="mk-head">
                    <p class="mk-ey">
                        Go protection
                    </p>
                    <h2 class="mk-h2">
                        Real Go vulnerabilities. Up and running in 30 seconds.
                    </h2>
                    <p class="mk-lede">
                        Try the Package Firewall on Go. The pkg.go.dev API is free on every plan, and the Go module proxy is part of the add-on. The CLI configures GOPROXY, writes your auth credentials, and lets you see known vulnerable modules blocked before they reach your workspace.
                    </p>
                </div>
                <div class="mk-g3 fw-threats">
                    <div
                        v-for="t in goThreats"
                        :key="t.cve"
                        class="mk-card fw-threat"
                    >
                        <div class="fw-threat__top">
                            <code class="fw-threat__pkg">{{ t.pkg }}</code>
                            <span class="mk-pill">{{ t.type }}</span>
                        </div>
                        <div class="fw-threat__meta">
                            <span>{{ t.cve }}</span>
                            <span
                                class="fw-sev"
                                :class="`fw-sev--${severityOf(t.cvss)}`"
                            >
                                <i aria-hidden="true" />{{ severityLabel(t.cvss) }} · CVSS {{ t.cvss }}
                            </span>
                            <code class="fw-threat__ver">{{ t.version }}</code>
                        </div>
                        <p class="mk-card__desc fw-threat__desc">
                            {{ t.desc }}
                        </p>
                    </div>
                </div>
                <div class="fw-term fw-term--wide">
                    <div
                        class="fw-term__bar"
                        aria-hidden="true"
                    >
                        <i /><i /><i />
                        <span class="fw-term__url">Terminal, Go setup and first block</span>
                    </div>
                    <pre class="fw-term__body"><code><span class="t-dim"># 1. Install the Vulnesis CLI</span>
<span class="t-prompt">$</span> <span class="t-cmd">curl -fsSL https://cli.vulnes.is/install.sh | sh</span>
<span class="t-ok">✓ Vulnesis CLI installed</span>

<span class="t-dim"># 2. Authenticate</span>
<span class="t-prompt">$</span> <span class="t-cmd">vulnesis auth login</span>
<span class="t-ok">✓ Authenticated as user@example.com</span>
<span class="t-ok">✓ Organisation: my-org (Package Firewall add-on active)</span>

<span class="t-dim"># 3. Enable Package Firewall for Go (needs the add-on)</span>
<span class="t-prompt">$</span> <span class="t-cmd">vulnesis package-firewall go</span>
<span class="t-ok">✓ GOPROXY=https://packages.vulnes.is,https://proxy.golang.org,direct</span>
<span class="t-ok">✓ Credentials written to ~/.netrc</span>
<span class="t-ok">✓ Package Firewall active, all go get requests now protected</span>

<span class="t-dim"># 4. Set a policy, then try a known vulnerable module</span>
<span class="t-prompt">$</span> <span class="t-cmd">vulnesis config set package-firewall --cvss-threshold 8.0 --block-malware true</span>
<span class="t-ok">✓ Policies updated: cvssThreshold=8.0 blockMalware=true</span>

<span class="t-prompt">$</span> <span class="t-cmd">NETRC=.netrc go get github.com/beego/beego/v2@v2.0.0</span>
<span class="t-err">go: github.com/beego/beego/v2@v2.0.0: verifying module: 403 Forbidden</span>
<span class="t-dim">  CVE-2021-44480, CVSS 9.8, blocked before download</span></code></pre>
                </div>
            </MkBand>

            <!-- Per-ecosystem quickstart playbooks -->
            <FirewallQuickstartSection tone="sand" />

            <!-- CLI configuration -->
            <MkBand id="cli-config">
                <div class="mk-head">
                    <p class="mk-ey">
                        CLI configuration
                    </p>
                    <h2 class="mk-h2">
                        Drive every policy from the terminal
                    </h2>
                    <p class="mk-lede">
                        Manage the same controls as the dashboard with <code class="fw-code">vulnesis config set package-firewall</code>, then read the whole configuration back for CI with <code class="fw-code">vulnesis config get package-firewall</code>. Every <code class="fw-code">set</code> is a partial update, only the flags you pass change, and the org is resolved from your authenticated session.
                    </p>
                </div>
                <figure class="mk-frame fw-shot fw-shot--rules">
                    <div
                        class="mk-frame__bar"
                        aria-hidden="true"
                    >
                        <i /><i /><i /><span class="mk-frame__url">package-firewall.vulnes.is/rules</span>
                    </div>
                    <img
                        v-zoom-image
                        :src="shotSrc('package-firewall-thresholds-spot-v2')"
                        width="2400"
                        height="1340"
                        alt="The Rules page of the Package Firewall console: CVSS, EPSS and CESS score thresholds, a waiting period for new releases set to three days, and a version lag control."
                        loading="lazy"
                    >
                    <figcaption>
                        The console sets the same policy as the CLI: score thresholds, how long to wait before trusting a new release, and how far to stay behind the newest version.
                    </figcaption>
                </figure>
                <div class="mk-g2 fw-terms">
                    <div class="fw-term">
                        <div
                            class="fw-term__bar"
                            aria-hidden="true"
                        >
                            <i /><i /><i />
                            <span class="fw-term__url">Terminal, policy + mirrors + read-back</span>
                        </div>
                        <pre class="fw-term__body"><code><span class="t-dim"># Org-wide policy, partial update, repeatable</span>
<span class="t-prompt">$</span> <span class="t-cmd">vulnesis config set package-firewall --cvss-threshold 8.0 --block-malware true --block-kev true</span>
<span class="t-ok">✓ Policy updated</span>

<span class="t-dim"># A later call leaves the earlier fields intact</span>
<span class="t-prompt">$</span> <span class="t-cmd">vulnesis config set package-firewall --block-kev true</span>
<span class="t-ok">✓ Policy updated</span>

<span class="t-dim"># Add an ecosystem mirror (priority auto-increments per ecosystem)</span>
<span class="t-prompt">$</span> <span class="t-cmd">vulnesis config set package-firewall npm https://registry.npmjs.org</span>
<span class="t-ok">✓ Mirror saved, ecosystem=npm priority=0 active=true</span>

<span class="t-dim"># Disable a mirror by ecosystem + url (priority unchanged)</span>
<span class="t-prompt">$</span> <span class="t-cmd">vulnesis config set package-firewall npm https://registry.npmjs.org --disable</span>
<span class="t-ok">✓ Mirror saved, ecosystem=npm priority=0 active=false</span>

<span class="t-dim"># Read back the full configuration across all ecosystems</span>
<span class="t-prompt">$</span> <span class="t-cmd">vulnesis config get package-firewall</span>
<span class="t-dim">Package Firewall policy</span>
  CVSS threshold             8
  Block malware              Yes
  Block KEV                  Yes
  Cooldown days              Disabled
<span class="t-dim">Mirrors</span>
  Ecosystem   Priority   Active   URL
  go          0          Yes      https://proxy.golang.org
  npm         0          No       https://registry.npmjs.org</code></pre>
                    </div>
                    <div class="fw-term">
                        <div
                            class="fw-term__bar"
                            aria-hidden="true"
                        >
                            <i /><i /><i />
                            <span class="fw-term__url">Flag reference</span>
                        </div>
                        <pre class="fw-term__body"><code><span class="t-dim"># Policy flags (org-wide): config set package-firewall [flags]</span>
<span class="t-cmd">--cvss-threshold &lt;0-10&gt;</span>                  <span class="t-dim"># block when the max CVSS &gt;= value</span>
<span class="t-cmd">--epss-threshold &lt;0-1&gt;</span>                   <span class="t-dim"># block when EPSS &gt;= value</span>
<span class="t-cmd">--cess-threshold &lt;0-1&gt;</span>                   <span class="t-dim"># block when Coalition ESS/EAP &gt;= value</span>
<span class="t-cmd">--block-malware &lt;true|false&gt;</span>             <span class="t-dim"># block known-malicious packages</span>
<span class="t-cmd">--block-eol &lt;true|false&gt;</span>                 <span class="t-dim"># block end-of-life releases</span>
<span class="t-cmd">--block-kev &lt;true|false&gt;</span>                 <span class="t-dim"># block CISA KEV vulnerabilities</span>
<span class="t-cmd">--block-weaponized-exploits &lt;true|false&gt;</span> <span class="t-dim"># block weaponized exploits</span>
<span class="t-cmd">--block-active-exploits &lt;true|false&gt;</span>     <span class="t-dim"># block actively exploited CVEs</span>
<span class="t-cmd">--block-poc-exploits &lt;true|false&gt;</span>        <span class="t-dim"># block proof-of-concept exploits</span>
<span class="t-cmd">--block-bad-actors &lt;true|false&gt;</span>          <span class="t-dim"># block threat-actor-linked packages</span>
<span class="t-cmd">--cooldown-days &lt;n&gt;</span>                      <span class="t-dim"># optional freshness delay, not proof of safety</span>
<span class="t-cmd">--version-lag &lt;n&gt;</span>                        <span class="t-dim"># optional release-count delay</span>

<span class="t-dim"># Mirror form: config set package-firewall &lt;ecosystem&gt; &lt;url&gt; [flags]</span>
<span class="t-cmd">--priority &lt;n&gt;</span>                           <span class="t-dim"># order within an ecosystem (auto n+1 if omitted)</span>
<span class="t-cmd">--enable</span> <span class="t-dim">/</span> <span class="t-cmd">--disable</span>                      <span class="t-dim"># toggle a mirror by ecosystem + url</span>

<span class="t-dim"># Read form: config get package-firewall [-o json]</span></code></pre>
                    </div>
                </div>
            </MkBand>

            <!-- Ecosystems by plan -->
            <MkBand id="roadmap">
                <div class="mk-head">
                    <p class="mk-ey">
                        Ecosystems
                    </p>
                    <h2 class="mk-h2">
                        One firewall across your dependency surface.
                    </h2>
                    <p class="mk-lede">
                        The pkg.go.dev API and AUR are <RouterLink
                            to="/features/community"
                            class="fw-inline-link"
                        >
                            free on every plan
                        </RouterLink>. Every other registry, from language to container, OS and infrastructure, is the Package Firewall add-on at $125 a month, and Enterprise includes it.
                    </p>
                    <RouterLink
                        to="/pricing"
                        class="mk-lk mk-lk--spaced"
                    >
                        See the add-on price →
                    </RouterLink>
                </div>
                <FirewallPlanMap />
            </MkBand>

            <!-- Competitor comparison (parity with SSR renderFirewallCompare) -->
            <FirewallCompareSection />

            <!-- Closing CTA -->
            <MkCta
                id="get-started"
                location="package_firewall_footer"
                lede="pkg.go.dev API and AUR are free on every plan. One command to configure. 12 policy controls active immediately, blocking malware, critical CVEs, active exploits, and fast-follow attacks before they reach your machine."
            >
                <template #title>
                    Protect your dependencies <em>today</em>
                </template>
                <div class="mk-term fw-cta-install">
                    curl -fsSL https://cli.vulnes.is/install.sh | sh
                </div>
                <template #actions>
                    <RouterLink
                        to="/resolve/register"
                        class="mk-cta__btn mk-cta__btn--sand"
                        @click="trackCta('bottom', 'Get Free API Key')"
                    >
                        Get free API key
                    </RouterLink>
                    <a
                        :href="DOCS.packageFirewall"
                        target="_blank"
                        rel="noopener noreferrer"
                        class="mk-cta__btn mk-cta__btn--ghost"
                    >Package Firewall docs</a>
                    <RouterLink
                        to="/request-a-demo"
                        class="mk-cta__btn mk-cta__btn--ghost get-demo"
                        @click="trackCta('bottom', 'Request Demo')"
                    >
                        Request a demo
                    </RouterLink>
                </template>
            </MkCta>
        </div>
    </SeoPageLayout>
</template>

<style lang="scss" scoped>
@use "@styles/marketing" as mk;

.firewall-page {
    @include mk.root;
    @include mk.all;
}

// ─── Hero ────────────────────────────────────────────────────────────────────
.fw-hero__lede strong { color: var(--vx-mint); font-weight: 600; }

.fw-hero__link {
    color: var(--vx-mint);
    text-decoration: none;
    border-bottom: 1px solid mk.mint(50%);

    &:hover { border-bottom-color: var(--vx-mint); }
}

// ─── Terminals ───────────────────────────────────────────────────────────────
.fw-term {
    min-width: 0;
    border-radius: 12px;
    overflow: hidden;
    background: var(--vx-ink-3);
    border: 1px solid var(--vx-mint-30);
    box-shadow: 0 26px 70px color-mix(in srgb, var(--vx-black) 45%, transparent);
    font-family: mk.$mono;
    font-size: 13px;
    line-height: 1.55;

    &--hero { box-shadow: var(--shadow-pop); }
    &--wide { margin-top: 40px; }
}

.fw-term__bar {
    display: flex;
    align-items: center;
    gap: 6px;
    height: 30px;
    padding: 0 12px;
    background: var(--vx-ink-2);

    i { display: block; width: 9px; height: 9px; border-radius: 50%; background: mk.bone(25%); }
}

.fw-term__url {
    margin-left: 8px;
    font-size: 11px;
    color: mk.bone(65%);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
}

.fw-term__body {
    margin: 0;
    padding: 20px 24px;
    color: var(--vx-bone);
    overflow-x: auto;
    white-space: pre;

    code { color: inherit; background: transparent; padding: 0; border-radius: 0; font-size: inherit; }
}

.t-prompt { color: var(--vx-mint-light); }
.t-cmd { color: var(--vx-mint); font-weight: 500; }
.t-dim { color: mk.$on-dark-faint; }
.t-ok { color: var(--vx-mint-light); }
.t-err { color: var(--vx-coral); }

.mk-term b { color: var(--vx-mint); font-weight: 400; }

// ─── Registries ──────────────────────────────────────────────────────────────
.fw-stats {
    display: flex;
    gap: 40px;
    flex-wrap: wrap;
    margin: 36px 0 0;

    dd { margin: 6px 0 0; font-size: 14px; color: var(--vx-fg-muted); }
}

.fw-ecos { display: grid; gap: 16px; }

.fw-ecos__label {
    display: block;
    margin-bottom: 8px;
    font-family: mk.$mono;
    font-size: 12px;
    letter-spacing: 0.12em;
    text-transform: uppercase;
    color: var(--vx-fg-muted);
}

.fw-ecos__pills { display: flex; flex-wrap: wrap; gap: 6px; }

.fw-eco {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    padding: 4px 10px;
    border-radius: 999px;
    font-size: 13px;
    font-weight: 500;
    line-height: 1.3;
    color: var(--vx-ink);
    background: var(--vx-white);
    border: 1px solid mk.$hair-soft;

    &--free { border-color: var(--vx-mint-strong); background: mk.mint(14%); }
}

.fw-cli { margin-top: 28px; }

.fw-cli__label {
    display: block;
    margin-bottom: 8px;
    font-family: mk.$mono;
    font-size: 12px;
    letter-spacing: 0.12em;
    text-transform: uppercase;
    color: mk.$mint-on-light;
}

.fw-cli__sub {
    display: block;
    margin-top: 8px;
    font-family: mk.$mono;
    font-size: 12px;
    color: var(--vx-fg-muted);
}

// ─── Diagrams and captures ───────────────────────────────────────────────────
.fw-diagram-panel { margin-top: 48px; }
.mk-head + .fw-diagram-panel { margin-top: 0; }

.fw-shot {
    margin-top: 40px;

    // Each crop ends on the edge of a row or card in its capture.
    img { aspect-ratio: 1600 / 838; object-fit: cover; object-position: left top; }
    &--rules img { aspect-ratio: 1600 / 798; }

    figcaption {
        padding: 14px 18px;
        border-top: 1px solid mk.$hair-soft;
        font-size: 14px;
        line-height: 1.5;
        color: var(--vx-fg-muted);
    }
}

.fw-setup {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px 24px;
    flex-wrap: wrap;
    margin-top: 24px;
}

.fw-setup__note { font-size: 12px; color: mk.$on-dark-faint; }

.fw-code {
    font-family: mk.$mono;
    font-size: 0.88em;
    padding: 2px 6px;
    border-radius: 6px;
    background: var(--vx-ink-05);
    color: var(--vx-ink);
}

// ─── The ink proof band ──────────────────────────────────────────────────────
.fw-modes { margin-top: 104px; }

.fw-scenario {
    margin-top: 32px;

    .mk-body { margin-top: 8px; }
}

// ─── Allow and deny lists ────────────────────────────────────────────────────
.fw-bullets {
    list-style: none;
    margin: 24px 0 0;
    padding: 0;

    li {
        position: relative;
        padding: 6px 0 6px 24px;
        font-size: 15px;
        line-height: 1.6;
        color: var(--vx-fg-muted);

        &::before { content: '✓'; position: absolute; left: 0; color: mk.$mint-on-light; font-weight: 600; }
    }
}

// ─── Go threats ──────────────────────────────────────────────────────────────
.fw-threat__top {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: 12px;
    margin-bottom: 10px;
}

.fw-threat__pkg {
    font-family: mk.$mono;
    font-size: 13px;
    color: var(--vx-ink);
    word-break: break-all;
}

.fw-threat__meta {
    display: flex;
    align-items: center;
    gap: 12px;
    flex-wrap: wrap;
    font-family: mk.$mono;
    font-size: 12px;
    color: var(--vx-fg-muted);
}

.fw-threat__ver { font-family: mk.$mono; font-size: 12px; word-break: break-all; }
.fw-threat__desc { font-size: 14px; }

.fw-sev {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    color: var(--vx-ink);

    i { display: block; width: 8px; height: 8px; border-radius: 50%; }

    &--critical i { background: var(--vx-coral); }
    &--high i { background: var(--vx-sand-amber); }
}

// ─── Plans ───────────────────────────────────────────────────────────────────
.fw-inline-link {
    color: mk.$mint-on-light;
    font-weight: 600;
    text-decoration: none;

    &:hover { color: var(--vx-ink); }
}

// ─── Closing CTA ─────────────────────────────────────────────────────────────
.fw-cta-install {
    display: inline-block;
    margin-top: 28px;
}

@media (max-width: 640px) {
    .fw-shot img, .fw-shot--rules img { aspect-ratio: 4 / 3; }
}
</style>
