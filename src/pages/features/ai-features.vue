<script setup lang="ts">
// The AI hub (/features/ai, also served at /ai-features), in the order a finding
// meets AI: the built-in agent fleet and Strix Call, Strix Personal Assistant (the factory on a phone call),
// the Software Factory crew on a Keleustes Sandbox, coding agents and Belai, the AI Firewall, then the
// inventory and compliance reports that prove all of it.
// The crawler copy in src/ssr/pages.ts (aiFeatures) mirrors these sections.
import AiFeaturesAgentsSection from '@/components/ai-features/AiFeaturesAgentsSection.vue'
import AiFeaturesBelaiSection from '@/components/ai-features/AiFeaturesBelaiSection.vue'
import AiFeaturesComplianceSection from '@/components/ai-features/AiFeaturesComplianceSection.vue'
import AiFeaturesHero from '@/components/ai-features/AiFeaturesHero.vue'
import AiFeaturesInventorySection from '@/components/ai-features/AiFeaturesInventorySection.vue'
import AiFeaturesPixCallSection from '@/components/ai-features/AiFeaturesPixCallSection.vue'
import AiFeaturesPixShowcase from '@/components/ai-features/AiFeaturesPixShowcase.vue'
import MkCta from '@/components/marketing/mk-cta.vue'
import SeoPageLayout from '@/components/SeoPageLayout.vue'
import { AI_LD_DESCRIPTION, AI_PAGE, AI_SANDBOX } from '@shared/ai-fleet-copy'
import { useGA4 } from '@shared/ga4-client'
import { onMounted, onUnmounted, ref } from 'vue'
import { DOCS } from '@/shared/docs-links'

interface Gate {
    name: string
    verdict: string
    tone: 'ok' | 'warn' | 'bad'
}

interface Surface {
    api: string
    clients: string
}

interface Point {
    tag: string
    body: string
}

const LD_ID = 'ai-features-ld'

const ga4 = useGA4()
const sandboxGates: Gate[] = [
    { name: 'System One', verdict: 'withheld: injection', tone: 'warn' },
    { name: 'AI Firewall', verdict: 'passed', tone: 'ok' },
    { name: 'Package Firewall', verdict: 'refused: malware', tone: 'bad' },
    { name: 'Egress', verdict: 'passed', tone: 'ok' },
]

const surfaces: Surface[] = [
    { api: 'chat', clients: 'OpenAI SDKs, LangChain, curl, most everything' },
    { api: 'responses', clients: 'Codex CLI, whose config accepts no other wire API' },
    { api: 'messages', clients: 'Anthropic SDKs, Claude Code, Claude Desktop' },
    { api: 'kiro', clients: 'Kiro IDE and CLI, signed in with a stored Kiro login instead of an API key' },
]

const firewallPoints: Point[] = [
    { tag: 'BYOK', body: 'Bring your own provider keys. They are held per organisation as KMS-encrypted ciphertext and decrypted just in time, never riding the request.' },
    { tag: 'LOGS', body: 'No prompts logged. Streaming responses are relayed untouched, as Server-Sent Events (an AWS event stream for Kiro).' },
    { tag: 'ROLLOUT', body: 'Roll a rule out as flag, then redact, then block, so nobody discovers the policy by having a build fail.' },
]

const governanceKinds = ['tool', 'MCP server', 'skill', 'client']

const trackCrossLink = (target: string): void => {
    ga4.trackInteraction('cross_link_click', 'navigation', target)
}

onMounted(() => {
    ga4.trackPageView('/features/ai')

    document.getElementById(LD_ID)?.remove()

    const script = document.createElement('script')

    script.id = LD_ID
    script.type = 'application/ld+json'
    script.textContent = JSON.stringify({
        '@context': 'https://schema.org',
        '@type': 'WebPage',
        '@id': 'https://www.vulnes.is/features/ai#webpage',
        name: 'AI features',
        url: 'https://www.vulnes.is/features/ai',
        description: AI_LD_DESCRIPTION,
        isPartOf: { '@type': 'WebSite', name: 'Vulnesis', url: 'https://www.vulnes.is' },
    })
    document.head.appendChild(script)
})

onUnmounted(() => {
    document.getElementById(LD_ID)?.remove()
})
</script>

<template>
    <SeoPageLayout
        :title="AI_PAGE.title"
        :description="AI_PAGE.description"
        :keywords="AI_PAGE.keywords"
    >
        <div class="aif">
            <AiFeaturesHero />

            <AiFeaturesPixShowcase />
            <AiFeaturesPixCallSection />

            <!-- Software Factory on a Keleustes Sandbox: the crew that works a finding to a draft pull request. -->
            <section
                id="pix-sandbox"
                class="mk-section mk-section--sand"
                data-band="sand"
            >
                <div class="fr-wrap">
                    <div class="fr-split">
                        <div class="aif__sandbox-copy">
                            <p class="fr-ey fr-ey--teal">
                                Software Factory
                            </p>
                            <h2 class="fr-h2 fr-h2--sm">
                                {{ AI_SANDBOX.h2 }}
                            </h2>
                            <p class="fr-mut aif__p16">
                                {{ AI_SANDBOX.body }}
                            </p>
                            <div class="fr-links aif__links-light">
                                <RouterLink
                                    to="/features/software-factory"
                                    @click="trackCrossLink('ai_features_software_factory')"
                                >
                                    Software Factory
                                </RouterLink>
                                <RouterLink
                                    to="/features/keleustes-sandbox"
                                    @click="trackCrossLink('ai_features_pix_sandbox')"
                                >
                                    Keleustes Sandbox
                                </RouterLink>
                                <RouterLink
                                    to="/articles/announcing-keleustes-sandbox"
                                    @click="trackCrossLink('ai_features_pix_sandbox_article')"
                                >
                                    Read the launch article
                                </RouterLink>
                            </div>
                        </div>
                        <ul
                            class="aif__gates"
                            aria-label="Gate decisions on one tool call"
                        >
                            <li
                                v-for="g in sandboxGates"
                                :key="g.name"
                                class="fr-cell aif__gate"
                            >
                                <span>{{ g.name }}</span>
                                <span :class="`aif__verdict aif__verdict--${g.tone}`">{{ g.verdict }}</span>
                            </li>
                        </ul>
                    </div>
                </div>
            </section>

            <AiFeaturesAgentsSection />
            <AiFeaturesBelaiSection />

            <!-- AI Firewall: one gateway, one policy, every client. -->
            <section
                id="ai-firewall"
                class="mk-section mk-section--ink"
                data-band="ink"
            >
                <div class="fr-wrap">
                    <div>
                        <span class="fr-pill fr-pill--mint">New · Gateway free on every plan</span>
                        <h2 class="fr-h2 fr-h2--light fr-h2--md">
                            Govern every LLM call without touching a client library
                        </h2>
                        <p class="fr-mutd aif__p16 aif__fw-lede">
                            One gateway in front of OpenAI, Anthropic, Mistral, Groq and nine more providers, 13 in all. Your engineers change <code>base_url</code> and nothing else. Model allowlists, regex guardrails and PII redaction apply identically whether the call came from a curl, a Codex turn, a Kiro session or a Claude Code tool result. The gateway and your key vault are free at every tier; policy is included on Pro and guardrails on Business.
                        </p>
                        <ul class="fr-g4 aif__surfaces">
                            <li
                                v-for="s in surfaces"
                                :key="s.api"
                                class="fr-cell"
                            >
                                <span class="aif__api">{{ s.api }}</span>
                                <p class="fr-mutd aif__clients">
                                    {{ s.clients }}
                                </p>
                            </li>
                        </ul>
                        <div class="fr-split fr-split--top aif__fw-row">
                            <ul class="aif__fw-points">
                                <li
                                    v-for="p in firewallPoints"
                                    :key="p.tag"
                                    class="fr-pt"
                                >
                                    <b>{{ p.tag }}</b><span>{{ p.body }}</span>
                                </li>
                            </ul>
                            <div class="aif__fw-gov">
                                <p class="fr-ey fr-ey--sand">
                                    Agent governance · Business
                                </p>
                                <p class="fr-mutd aif__gov-body">
                                    Rules for the tools, MCP servers, skills and clients your agents carry. The strip action removes one tool from a request, so the model is never offered it and the session keeps working.
                                </p>
                                <ul class="fr-chips">
                                    <li
                                        v-for="k in governanceKinds"
                                        :key="k"
                                        class="fr-pill fr-pill--line"
                                    >
                                        {{ k }}
                                    </li>
                                    <li class="fr-pill fr-pill--sand">
                                        strip
                                    </li>
                                </ul>
                            </div>
                        </div>
                        <RouterLink
                            to="/features/ai-firewall"
                            class="fr-link fr-link--mint aif__fw-link"
                            @click="trackCrossLink('ai_features_ai_firewall')"
                        >
                            Explore the AI Firewall
                        </RouterLink>
                    </div>
                </div>
            </section>

            <AiFeaturesInventorySection />
            <AiFeaturesComplianceSection />

            <MkCta
                location="ai_features_footer"
                :docs-href="DOCS.pix"
                docs-label="Strix documentation"
                docs-track="docs_ai_features_footer"
            >
                <template #title>
                    Transparent and auditable: <em>metadata only</em>, every decision on the record.
                </template>
            </MkCta>
        </div>
    </SeoPageLayout>
</template>

<style scoped lang="scss">
@use "@styles/feature-redesign" as fr;
@use "@styles/marketing" as mk;

.aif {
    @include fr.root;
    @include fr.type;
    @include fr.layout;
    @include fr.parts;
    @include mk.section;
}

.aif__p16 {
    font-size: 16px;
    line-height: 1.65;
    margin: 14px 0 0;
}

// The links sit on the sand band, so they take the light-band mint.
.aif .aif__links-light a {
    color: mk.$mint-on-light;

    &:hover { color: var(--vx-ink); }
}

.aif__sandbox-copy { flex: 1 1 0; }

.aif__gates {
    flex: 0 1 380px;
    display: flex;
    flex-direction: column;
    gap: 8px;
    margin: 0;
    padding: 16px;
    border-radius: 16px;
    background: var(--vx-ink);
    color: var(--vx-bone);
    list-style: none;
    font-family: fr.$mono;
    font-size: 12px;
}

.aif__gate {
    display: flex;
    justify-content: space-between;
    gap: 12px;
}

.aif__verdict {
    &--ok { color: var(--vx-mint); }
    &--warn { color: var(--vx-sand-amber); }
    &--bad { color: var(--vx-coral); }
}

.aif__fw-lede {
    max-width: 860px;

    code {
        font-family: fr.$mono;
        color: var(--vx-mint);
    }
}

.aif__surfaces {
    margin: 28px 0 0;
    padding: 0;
    list-style: none;
}

.aif__api {
    font-family: fr.$mono;
    color: var(--vx-mint);
}

.aif__clients {
    font-size: 13px;
    line-height: 1.5;
    margin: 6px 0 0;
}

.aif__fw-row {
    margin-top: 28px;
    gap: 40px;
}

.aif__fw-points {
    flex: 1 1 0;
    display: flex;
    flex-direction: column;
    gap: 12px;
    margin: 0;
    padding: 0;
    list-style: none;
}

.aif__fw-gov { flex: 1 1 0; }

.aif__gov-body {
    font-size: 15px;
    line-height: 1.6;
    margin: 8px 0 12px;
}

.aif .aif__fw-link { margin-top: 26px; }
</style>
