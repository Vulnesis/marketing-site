<script setup lang="ts">
import SeoPageLayout from '@/components/SeoPageLayout.vue'

type Link = { title: string; href: string }

const cloudflareResources: readonly Link[] = [
    { title: 'Cloudflare Compliance (Trust Hub)', href: 'https://www.cloudflare.com/compliance/' },
    { title: 'Cloudflare Trust Hub – Compliance Resources', href: 'https://www.cloudflare.com/trust-hub/compliance-resources/' },
    { title: 'Cloudflare SOC 2 and ISO Certifications (portal)', href: 'https://www.cloudflare.com/trust-hub/' },
]

const githubResources: readonly Link[] = [
    { title: 'GitHub Security & Compliance', href: 'https://github.com/security' },
    { title: 'GitHub Trust Center', href: 'https://github.com/trust' },
    { title: 'GitHub SOC 2 Type II Report', href: 'https://github.com/trust/reports' },
    { title: 'GitHub ISO 27001 Certification', href: 'https://github.com/trust/security' },
]

const securityTxt: string = `Contact: mailto:security@vulnes.is\nExpires: 2050-01-01T00:00:00.000Z\nPreferred-Languages: en\nEncryption: https://www.vulnes.is/pgp-key.txt`

const vdpScope: readonly string[] = [
    'Production web applications and APIs under vulnes.is and subdomains',
    'Workers API endpoints under /api/*',
    'Cloudflare Workers AI direct prompting from user-controlled inputs; all prompts are system-initiated and cannot be triggered by end users',
    'Cloudflare R2 buckets (artifacts, webhooks) for other users as accessed through our application',
]

const vdpOutOfScope: readonly string[] = [
    'Social engineering of Vulnesis staff or customers',
    'Physical security attacks',
    'Denial of Service, volumetric or resource-exhaustion testing',
    'Browser-based attacks (e.g., XSS, CSRF) against our web application that target a user\'s local browser context or third-party services',
    'Automated scanning that degrades service for other tenants, if not coordinated in advance',
    'Use of previously leaked credentials or third-party data obtained outside Vulnesis systems',
]

const vdpSafeHarbor: readonly string[] = [
    'If you make a good-faith effort to follow this policy, we will not initiate legal action against you',
    'Confidentiality: Do not access, modify, or exfiltrate data that does not belong to you; use test accounts where possible and avoid impacting other users or service availability',
]

const vdpDisclosure: readonly string[] = [
    'Email security@vulnes.is and encrypt with our PGP key (/pgp-key.txt) to ensure delivery to a reviewer',
    'We acknowledge within 3 business days and may request additional details to assist triage',
    'Validated issues are remediated within a maximum of 90 days, prioritised by severity and customer impact',
    'Please do not publicly disclose details until we confirm a fix or 90 days have elapsed',
]

const mailtoLink: string = 'mailto:security@vulnes.is?subject=Vulnerability%20Report&body=Please%20include%20steps%20to%20reproduce%2C%20impact%2C%20and%20any%20supporting%20evidence.'
</script>

<template>
    <SeoPageLayout
        title="Security at Vulnesis"
        description="Our security posture, Cloudflare platform assurances, ISO 27001 path, security.txt, and Vulnerability Disclosure Policy."
        keywords="security, cloudflare, iso27001, soc2, compliance, vulnerability disclosure policy, security.txt"
    >        <section class="py-12" itemscope itemtype="https://schema.org/WebPageElement">
        <VContainer>
            <header class="mb-10 text-center">
                <h1 class="text-h3 mb-2" itemprop="headline">Security at Vulnesis</h1>
                <p class="text-body-1" itemprop="description">Everything we build is designed for security first. Vulnesis runs entirely on Cloudflare's global edge with layered safeguards and independent assurance.</p>
            </header>

            <!-- Assurance at a glance (balanced layout) -->
            <VRow class="mb-6">
                <VCol cols="12" md="4">
                    <VCard class="feature-card stat-card" variant="tonal">
                        <VCardText>
                            <div class="d-flex align-center mb-2">
                                <VIcon icon="mdi-shield-lock" size="24" class="me-2" />
                                <strong>Cloudflare-native</strong>
                            </div>
                            <div class="text-body-2">Workers, D1, R2, and Workers AI at the edge.</div>
                        </VCardText>
                    </VCard>
                </VCol>
                <VCol cols="12" md="4">
                    <VCard class="feature-card stat-card" variant="tonal">
                        <VCardText>
                            <div class="d-flex align-center mb-2">
                                <VIcon icon="mdi-certificate" size="24" class="me-2" />
                                <strong>ISO 27001:2022 program</strong>
                            </div>
                            <div class="text-body-2">ISMS in place with external audit engagement.</div>
                        </VCardText>
                    </VCard>
                </VCol>
                <VCol cols="12" md="4">
                    <VCard class="feature-card stat-card" variant="tonal">
                        <VCardText>
                            <div class="d-flex align-center mb-2">
                                <VIcon icon="mdi-bug-check" size="24" class="me-2" />
                                <strong>Responsible disclosure</strong>
                            </div>
                            <div class="text-body-2">security.txt + PGP and a clear VDP.</div>
                        </VCardText>
                    </VCard>
                </VCol>
            </VRow>

            <!-- Platform details as full-width -->
            <VRow>
                <VCol cols="12">
                    <VCard elevation="6" class="mb-6 feature-card">
                        <VCardText>
                            <h2 class="text-h5 mb-3">Cloudflare Platform Assurances</h2>
                            <p class="mb-4">Our platform is Cloudflare-native end to end. Here's what that means for you:</p>
                            <ul class="mb-4">
                                <li><strong>Runtime:</strong> Runs on Cloudflare's global edge with automatic, enterprise-grade horizontal scaling per request, isolation by design, and consistently low latency. Routing, WAF, and TLS termination are handled before our app code executes.</li>
                                <li><strong>Storage:</strong> D1 (relational) and R2 (objects) are private by default and accessed only via bound Workers. Data is protected in transit with TLS and by Cloudflare-managed encryption at rest. R2 supports scoped, time-limited access via signed URLs; D1 is not exposed to the public Internet. Application-level RBAC and tenant scoping further restrict data access.</li>
                                <li><strong>AI/ML:</strong> Workers AI executes entirely inside Cloudflare's network; no model inputs or outputs leave Cloudflare. AI can be disabled per tenant. If enabled, we provide full model and response transparency for each request.</li>
                                <li><strong>Sovereignty:</strong> Compute, storage, and network transmission occur on the Cloudflare edge closest to your users, keeping processing in-network all the way to your doorstep.</li>
                            </ul>
                            <p class="mb-2">Cloudflare provides independently verified attestations and certifications (ISO 27001/27701, SOC 2, PCI DSS, and more). Explore official resources:</p>
                            <ul class="link-list">
                                <li v-for="res in cloudflareResources" :key="res.href">
                                    <a :href="res.href" target="_blank" rel="noopener noreferrer">{{ res.title }}</a>
                                </li>
                            </ul>
                        </VCardText>
                    </VCard>
                </VCol>
            </VRow>

            <!-- GitHub platform details as full-width -->
            <VRow>
                <VCol cols="12">
                    <VCard elevation="6" class="mb-6 feature-card">
                        <VCardText>
                            <h2 class="text-h5 mb-3">GitHub Platform Integration</h2>
                            <p class="mb-4">Our GitHub App integration builds on GitHub's enterprise-grade security infrastructure for repository access and webhook delivery. Here's what GitHub provides:</p>
                            <ul class="mb-4">
                                <li><strong>Authentication:</strong> OAuth 2.0 and GitHub App authentication with fine-grained permissions and token-based access controls. All API calls use short-lived tokens with minimal required scopes.</li>
                                <li><strong>Data Security:</strong> GitHub's REST and GraphQL APIs operate over TLS 1.2+ with certificate pinning. Repository data is accessed read-only with explicit user consent and organizational approval workflows.</li>
                                <li><strong>Webhook Security:</strong> Signed webhook payloads using HMAC-SHA256 for authenticity verification. All webhook events are validated and processed through our secure Workers environment.</li>
                                <li><strong>Privacy & Compliance:</strong> GitHub processes data in accordance with GDPR, SOC 2, and other compliance frameworks. Our integration respects GitHub's data residency and processing requirements.</li>
                            </ul>
                            <p class="mb-2">GitHub maintains independently verified security attestations and compliance certifications. Explore official resources:</p>
                            <ul class="link-list">
                                <li v-for="res in githubResources" :key="res.href">
                                    <a :href="res.href" target="_blank" rel="noopener noreferrer">{{ res.title }}</a>
                                </li>
                            </ul>
                        </VCardText>
                    </VCard>
                </VCol>
            </VRow>

            <!-- ISO program as full-width -->
            <VRow>
                <VCol cols="12">
                    <VCard elevation="6" class="mb-6 feature-card">
                        <VCardText>
                            <h2 class="text-h5 mb-3">ISO 27001:2022 External Audit</h2>
                            <p class="mb-4">We have engaged <a href="https://www.vanta.com/products/iso-27001/" target="_blank" rel="noopener noreferrer">Vanta</a> + <a href="https://digitechgroup.com.au/" target="_blank" rel="noopener noreferrer">Digitech Group</a> to prepare and perform an independent ISO 27001:2022 certification audit. As a startup within our first year, we are establishing an Information Security Management System (ISMS) and running internal audits to demonstrate effectiveness prior to the external Stage 1 and Stage 2 audits.</p>
                            <p class="mb-4">The audit scope includes risk assessment, control implementation, monitoring, incident response, vendor management, and secure development lifecycle. Interim status updates, corrective actions, and formal closure are tracked to evidence maturity and continuous improvement.</p>
                            <VAlert type="info" variant="tonal" border="start" class="mt-2">Our commitment: independent certification and ongoing improvement of controls.</VAlert>
                        </VCardText>
                    </VCard>
                </VCol>
            </VRow>

            <VRow class="mt-2">
                <VCol cols="12" md="6">
                    <VCard elevation="6" class="mb-6 feature-card">
                        <VCardText>
                            <div class="d-flex align-center justify-space-between flex-wrap gap-2">
                                <h2 class="text-h5">Report a Vulnerability</h2>
                                <VBtn :href="mailtoLink" color="primary" variant="elevated" prepend-icon="mdi-email-lock">Email security@vulnes.is</VBtn>
                            </div>
                            <p class="mt-3 mb-4">We welcome good-faith security research and responsible disclosure. This policy covers Vulnesis's own products and infrastructure. For vulnerabilities in <em>other</em> software, our <a href="/vdp">Vulnerability Disclosure Program</a> coordinates disclosure and assigns identifiers as GCVE GNA 110.</p>

                            <VExpansionPanels variant="accordion">
                                <VExpansionPanel title="In Scope">
                                    <VExpansionPanelText>
                                        <ul>
                                            <li v-for="item in vdpScope" :key="item">{{ item }}</li>
                                        </ul>
                                    </VExpansionPanelText>
                                </VExpansionPanel>
                                <VExpansionPanel title="Out of Scope">
                                    <VExpansionPanelText>
                                        <ul>
                                            <li v-for="item in vdpOutOfScope" :key="item">{{ item }}</li>
                                        </ul>
                                    </VExpansionPanelText>
                                </VExpansionPanel>
                                <VExpansionPanel title="Safe Harbor">
                                    <VExpansionPanelText>
                                        <ul>
                                            <li v-for="item in vdpSafeHarbor" :key="item">{{ item }}</li>
                                        </ul>
                                    </VExpansionPanelText>
                                </VExpansionPanel>
                                <VExpansionPanel title="Disclosure & Timelines">
                                    <VExpansionPanelText>
                                        <ul>
                                            <li v-for="item in vdpDisclosure" :key="item">{{ item }}</li>
                                        </ul>
                                        <p class="mt-2">We do not currently operate a public bounty program; non-monetary recognition may be provided for impactful reports.</p>
                                    </VExpansionPanelText>
                                </VExpansionPanel>
                            </VExpansionPanels>
                        </VCardText>
                    </VCard>
                </VCol>

                <VCol cols="12" md="6">
                    <VCard elevation="6" class="mb-6 feature-card">
                        <VCardText>
                            <h2 class="text-h5 mb-3">security.txt</h2>
                            <p class="mb-4">You can always find our security contact details at <a href="/.well-known/security.txt" target="_blank" rel="noopener noreferrer">/.well-known/security.txt</a>.</p>
                            <pre class="code-block security-txt">{{ securityTxt }}</pre>
                            <p class="mt-2">Our PGP public key is available at <a href="/pgp-key.txt" target="_blank" rel="noopener noreferrer">/pgp-key.txt</a>.</p>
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

.link-list {
    padding-left: 16px;
}

.code-block {
    background: var(--vx-ink-2);
    color: var(--vx-bone);
    padding: 12px 16px;
    border-radius: 10px;
    font-family: var(--font-mono);
    max-height: 280px;
    overflow: auto;
}

.security-txt {
    white-space: pre-line;
}

.edge-diagram {
    font-size: 0.9rem;
    line-height: 1.35;
    white-space: pre;
    overflow-x: auto;
}

.stat-card {
    height: 100%;
}
</style>
