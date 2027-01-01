<script setup lang="ts">
import AiGatewayDiagram from '@/components/ai-firewall/AiGatewayDiagram.vue'
import SeoPageLayout from '@/components/SeoPageLayout.vue'
import { useGA4 } from '@shared/ga4-client'
import { nextTick, onMounted, onUnmounted } from 'vue'
import MarketingShowcase, { type ShowcaseShot } from '@/components/marketing/marketing-showcase.vue'
import MkBand from '@/components/marketing/mk-band.vue'
import MkCta from '@/components/marketing/mk-cta.vue'
import MkHero from '@/components/marketing/mk-hero.vue'
import { DOCS } from '@/shared/docs-links'

const aiFirewallShots: ShowcaseShot[] = [
    { name: 'ai-firewall-v3', alt: 'The Models page of the AI Firewall console. A table lists 13 providers with the number of models each offers, whether it is open, on an allow list or denied, whether a key is stored, how many requests it served and refused, and a Default, Allow or Deny choice.' },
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
    }, { threshold: 0.1, rootMargin: '0px 0px -50px 0px' })

    document.querySelectorAll('.reveal-on-scroll').forEach(el => observer.observe(el))
}

onMounted(() => {
    ga4.trackPageView('/features/ai-firewall')
    nextTick(() => observeReveal())

    const script = document.createElement('script')

    script.type = 'application/ld+json'
    script.textContent = JSON.stringify({
        '@context': 'https://schema.org',
        '@graph': [
            {
                '@type': 'SoftwareApplication',
                '@id': 'https://www.vulnes.is/features/ai-firewall#software',
                name: 'Vulnesis AI Firewall',
                applicationCategory: 'SecurityApplication',
                operatingSystem: 'Cross-platform',
                offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD', description: 'Gateway, BYOK vault and AI inventory free on the Community plan; provider and model policy from Pro; content and agent rules from Business' },
                featureList: [
                    'OpenAI-compatible LLM gateway (Chat Completions and Responses)',
                    'Anthropic Messages API: firewall Claude Code and Claude Desktop',
                    'Kiro models in Belai through a stored Kiro sign-in, no API key to hand out',
                    'Four request surfaces: OpenAI Chat, OpenAI Responses, Anthropic Messages and Kiro',
                    'Coding agents wired in one command: Claude Code, Codex, Continue, Aider',
                    'Provider allow / deny policies',
                    'Model allowlists and denylists',
                    'Regex content guardrails (RE2)',
                    'PII redaction (email, card, SSN, phone)',
                    'Guardrails screen agent tool results: file contents and command output',
                    'Conversation length caps',
                    'Block, redact, strip, and flag actions',
                    'Agent tool allow / deny policy: govern which tools an agent offers the model',
                    'MCP server allow / deny policy, including remote MCP by URL',
                    'Skill and client allow / deny policy',
                    'Hold a new tool or MCP server for a person to approve',
                    'Custom providers: your own endpoint behind the same policy',
                    'Strip a tool or MCP server from a request without breaking the session',
                    'Runtime AI inventory: every tool, MCP server, skill and client your agents actually use',
                    'Client identification: Claude Code, Codex CLI, Cursor, Claude Desktop, SDKs',
                    'Bring-your-own-key vault: provider keys encrypted with AWS KMS',
                    'Single Vulnesis API key for every provider',
                    'Zero prompt and completion logging',
                    'Streaming supported',
                    'Gateway, BYOK vault and AI inventory free on every plan',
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

const providers = [
    'OpenAI',
    'Anthropic',
    'Mistral',
    'Groq',
    'DeepSeek',
    'xAI',
    'OpenRouter',
    'Together AI',
    'Fireworks AI',
    'Alibaba Cloud',
    'Moonshot AI',
    'MiniMax',
    'Kiro',
]
</script>

<template>
    <SeoPageLayout
        title="AI Firewall, one free gateway for every LLM provider"
        description="Govern every LLM call your organization makes: provider allow/deny, model allowlists, regex guardrails, PII redaction, and policy over the tools and MCP servers your coding agents carry. Includes a runtime AI inventory of every tool, MCP server and client your agents actually use. Bring your own keys, held in a KMS-encrypted vault. Zero prompts logged. The gateway and BYOK vault are free on Community; policy is included on Pro and guardrails on Business."
        keywords="AI firewall, LLM gateway, LLM guardrails, AI gateway free, PII redaction proxy, prompt firewall, model allowlist, model denylist, OpenAI compatible proxy, LLM policy enforcement, AI governance, shadow AI, shadow MCP, MCP governance, MCP security, agent tool allowlist, tool allowlist LLM, AI inventory, AI asset inventory, agentic AI security, OWASP LLM06 excessive agency, ISO 42001 AI inventory, NIST AI RMF, EU AI Act record keeping, Claude Code security, Codex CLI security, LLM proxy, guardrails gateway, block prompts regex, redact PII prompts, LiteLLM alternative, Portkey alternative, AI usage policy, bring your own key LLM, BYOK vault, KMS encrypted API keys"
    >
        <div class="firewall-page">
            <!-- 1. Hero -->
            <MkHero eyebrow="Vulnesis AI Firewall">
                <template #title>
                    Firewall every LLM call,<br>
                    <span class="text-accent">across every provider.</span>
                </template>
                <template #lede>
                    <p class="mk-hero__lede hero-sub">
                        One gateway in front of <strong>13 LLM providers</strong> over <strong>4 request surfaces</strong>: OpenAI, Anthropic, Mistral, Groq, DeepSeek, xAI, OpenRouter, Together&nbsp;AI, Fireworks&nbsp;AI, Alibaba&nbsp;Cloud, Moonshot&nbsp;AI, MiniMax, and Kiro. Your apps carry <strong>one Vulnesis API key</strong>; each provider key (for Kiro, a stored sign-in) is stored once in a <strong>KMS-encrypted vault</strong> and injected by the gateway after every request clears your provider, model, content and <strong>agent-capability</strong> policies, with <strong>zero prompts logged</strong>. It tells you which <strong>MCP servers</strong> your developers have wired into Claude Code, and refuses the ones you have not approved.
                        <strong>The gateway and the key vault are <RouterLink to="/features/community" class="free-tier-link">free on every plan</RouterLink></strong>, across all 13 providers. Policy is included on Pro, and guardrails and agent governance on Business.
                    </p>
                    <div
                        class="hero-ecosystems"
                        aria-label="Supported LLM providers"
                    >
                        <span
                            v-for="p in providers"
                            :key="p"
                            class="eco-pill"
                            :title="`${p}: Free`"
                        >{{ p }}</span>
                    </div>
                    <div class="hero-cli">
                        <span class="hero-cli-label">Point any OpenAI SDK at the gateway</span>
                        <div class="hero-cli-cmd">
                            <code>base_url = "https://guardrails.vulnes.is/openai/&lt;org-uuid&gt;/v1"</code>
                        </div>
                        <span class="hero-cli-sub">one line in any SDK, your keys stay in the vault, every call gets policy-checked</span>
                    </div>
                </template>
                <template #actions>
                    <RouterLink
                        to="/resolve/register"
                        class="mk-hero-btn mk-hero-btn--sand"
                        @click="ga4.trackEvent('cta_click', { button_location: 'hero', button_text: 'Get Free API Key', page: 'ai-firewall' })"
                    >
                        Get Free API Key
                    </RouterLink>
                    <a
                        :href="DOCS.aiFirewall"
                        target="_blank"
                        rel="noopener noreferrer"
                        class="mk-hero-btn mk-hero-btn--mint"
                        @click="ga4.trackEvent('cta_click', { button_location: 'hero', button_text: 'Read the Docs', page: 'ai-firewall' })"
                    >
                        Read the Docs
                    </a>
                </template>
                <template #visual>
                    <div class="mk-frame mk-frame--dark hero-term">
                        <div class="mk-frame__bar">
                            <i /><i /><i />
                            <span class="mk-frame__url">Terminal, one gateway, every LLM client</span>
                        </div>
                        <pre class="term-body"><code><span class="t-dim"># One-time: store your OpenAI key in the BYOK vault (dashboard)
# Then: same SDK, one Vulnesis key: swap one URL</span>
<span class="t-prompt">$</span> <span class="t-cmd">export OPENAI_BASE_URL=https://guardrails.vulnes.is/openai/&lt;org-uuid&gt;/v1</span>
<span class="t-prompt">$</span> <span class="t-cmd">export OPENAI_API_KEY=$VULNESIS_API_KEY</span>

<span class="t-prompt">$</span> <span class="t-cmd">python chat.py "summarise our Q3 incident report"</span>
<span class="t-ok">✓ 200 OK, forwarded to api.openai.com with your vaulted key</span>

<span class="t-dim"># Customer email in the prompt → pii_redact guardrail</span>
<span class="t-prompt">$</span> <span class="t-cmd">python chat.py "email jane.doe@acme.com about the outage"</span>
<span class="t-warn">→ forwarded as "email [REDACTED] about the outage"</span>

<span class="t-dim"># Model denied by org policy</span>
<span class="t-prompt">$</span> <span class="t-cmd">python chat.py --model gpt-4o "hello"</span>
<span class="t-err">✗ 403 Forbidden</span>
{
  <span class="t-key">"error"</span>: {
    <span class="t-key">"message"</span>: <span class="t-str">"model gpt-4o is denied by organisation policy"</span>,
    <span class="t-key">"type"</span>: <span class="t-str">"policy_violation"</span>,
    <span class="t-key">"code"</span>: <span class="t-str">"model_denied"</span>
  }
}</code></pre>
                    </div>
                </template>
            </MkHero>

            <!-- Product screenshots -->
            <MarketingShowcase
                id="in-the-console"
                :shots="aiFirewallShots"
                tone="sand"
            />

            <!-- 2. The gateway, drawn -->
            <MkBand
                id="gateway-map"
                tone="ink"
            >
                <div class="mk-head mk-head--center">
                    <span class="mk-ey mk-ey--mint reveal-on-scroll">The shape of it</span>
                    <h2 class="mk-h2 mk-h2--on-dark reveal-on-scroll">
                        Every client, every provider, one policy point
                    </h2>
                    <p class="mk-lede mk-lede--on-dark reveal-on-scroll">
                        Whatever speaks to an LLM in your organization (an SDK, an agent framework, a coding
                        assistant, a shell script) resolves through the same gateway, and the same policy stack
                        runs before the request reaches a provider.
                    </p>
                </div>
                <AiGatewayDiagram />
                <div class="pf-stats reveal-on-scroll">
                    <div class="pf-stat">
                        <span class="mk-stat mk-stat--mint">{{ providers.length }}</span>
                        <span class="pf-stat__label">Providers, every plan</span>
                    </div>
                    <div class="pf-stat">
                        <span class="mk-stat mk-stat--mint">4</span>
                        <span class="pf-stat__label">Request surfaces</span>
                    </div>
                    <div class="pf-stat">
                        <span class="mk-stat mk-stat--mint">0</span>
                        <span class="pf-stat__label">Prompts logged</span>
                    </div>
                </div>
            </MkBand>

            <!-- 3. How it works -->
            <MkBand id="how-it-works">
                <div class="mk-head">
                    <span class="mk-ey reveal-on-scroll">Zero friction</span>
                    <h2 class="mk-h2 reveal-on-scroll">
                        One base_url. Transparent enforcement.
                    </h2>
                    <p class="mk-lede reveal-on-scroll">
                        The gateway at <code class="inline-code">guardrails.vulnes.is</code> speaks the OpenAI API, so every SDK, agent framework, and LLM client works unchanged, streaming included. Requests authenticate with your Vulnesis API key, are evaluated against your organization's provider, model, and guardrail policies, then forwarded upstream with your own provider key, decrypted just-in-time from your vault.
                    </p>
                </div>
                <ol class="mk-g4 how-flow reveal-on-scroll">
                    <li class="mk-card how-step">
                        <span class="how-num">1</span>
                        <h3 class="mk-item-title">
                            Vault your provider keys
                        </h3>
                        <p class="mk-item-desc">
                            Paste each provider's API key once in the dashboard. It is encrypted with AWS KMS and never shown again, not even to you.
                        </p>
                    </li>
                    <li class="mk-card how-step">
                        <span class="how-num">2</span>
                        <h3 class="mk-item-title">
                            Set the base_url
                        </h3>
                        <p class="mk-item-desc">
                            One line in any SDK: <code class="inline-code">https://guardrails.vulnes.is/{provider}/{org-uuid}/v1</code>, with your Vulnesis API key as <code class="inline-code">api_key</code>. No custom headers, no wrapper library.
                        </p>
                    </li>
                    <li class="mk-card how-step">
                        <span class="how-num">3</span>
                        <h3 class="mk-item-title">
                            Policies evaluated
                        </h3>
                        <p class="mk-item-desc">
                            Provider policy, model allow/deny lists, and content guardrails run in priority order. Blocks return an OpenAI-shaped 403 your SDK understands.
                        </p>
                    </li>
                    <li class="mk-card how-step">
                        <span class="how-num">4</span>
                        <h3 class="mk-item-title">
                            Forwarded with your key
                        </h3>
                        <p class="mk-item-desc">
                            Clean requests stream from the upstream provider, signed with your own provider key, <strong>decrypted just-in-time</strong> from the vault, never pooled and never resold.
                        </p>
                    </li>
                </ol>
            </MkBand>

            <!-- 4. Provider policy -->
            <MkBand
                id="providers"
                flush
            >
                <div class="mk-split pf-row">
                    <div class="mk-split__text">
                        <span class="mk-ey reveal-on-scroll">Providers</span>
                        <h2 class="mk-h2 mk-h2--sm reveal-on-scroll">
                            Decide which AI vendors your org may use
                        </h2>
                        <p class="mk-body mk-body--lead reveal-on-scroll">
                            Every provider defaults to <strong>Allow</strong>, so teams can start immediately with no setup. When legal or security needs to fence off a vendor, one click denies it for the whole organization: every request through that provider returns 403, regardless of which key or model was used.
                        </p>
                        <ul class="pf-bullets reveal-on-scroll">
                            <li><strong>Default (allow)</strong>: providers with no explicit policy are usable by everyone</li>
                            <li><strong>Deny</strong>: blocks every request through the provider with <code>provider_denied</code></li>
                            <li><strong>Allow</strong>: an explicit pin that survives future policy tightening</li>
                            <li>Applies org-wide, enforced on every request, changed instantly from the dashboard</li>
                        </ul>
                        <div class="pf-scenario reveal-on-scroll">
                            <span class="pf-scenario__label">Real-world scenario</span>
                            <p>Your data-processing agreement doesn't cover a specific vendor. Security sets that provider to <strong>Deny</strong> in the dashboard, and every SDK, script, and agent in the org gets a clean 403 with the reason, so nobody hunts down API keys across teams.</p>
                        </div>
                    </div>
                    <div class="mk-split__media">
                        <div class="mk-frame mk-frame--dark reveal-on-scroll">
                            <div class="mk-frame__bar">
                                <i /><i /><i />
                                <span class="mk-frame__url">Provider deny, enforced org-wide</span>
                            </div>
                            <pre class="term-body"><code><span class="t-dim"># Provider allowed (default), Mistral key in the vault, request passes</span>
<span class="t-prompt">$</span> <span class="t-cmd">curl https://guardrails.vulnes.is/mistral/&lt;org-uuid&gt;/v1/chat/completions \
  -H "Authorization: Bearer $VULNESIS_API_KEY" \
  -d '{"model":"mistral-small-latest","messages":[…]}'</span>
<span class="t-ok">✓ 200 OK, forwarded to api.mistral.ai with your vaulted key</span>

<span class="t-dim"># Security denies the provider in the dashboard</span>

<span class="t-prompt">$</span> <span class="t-cmd">curl https://guardrails.vulnes.is/mistral/&lt;org-uuid&gt;/v1/chat/completions …</span>
<span class="t-err">✗ 403 Forbidden</span>
{
  <span class="t-key">"error"</span>: {
    <span class="t-key">"message"</span>: <span class="t-str">"provider mistral is denied by organisation policy"</span>,
    <span class="t-key">"type"</span>: <span class="t-str">"policy_violation"</span>,
    <span class="t-key">"code"</span>: <span class="t-str">"provider_denied"</span>
  }
}</code></pre>
                        </div>
                    </div>
                </div>
            </MkBand>

            <!-- 5. Model allow / deny -->
            <MkBand id="models">
                <div class="mk-split pf-row">
                    <div class="mk-split__text">
                        <span class="mk-ey reveal-on-scroll">Models</span>
                        <h2 class="mk-h2 mk-h2--sm reveal-on-scroll">
                            Pin the vendors and the models
                        </h2>
                        <p class="mk-body mk-body--lead reveal-on-scroll">
                            Approving a provider doesn't mean approving all of its models. Deny entries always block a model; adding a single allow entry flips that provider into allowlist mode, where only listed models pass. The gateway's <code class="inline-code">/v1/models</code> endpoint is policy-filtered too, so autodiscovering clients never even see what they can't use.
                        </p>
                        <ul class="pf-bullets reveal-on-scroll">
                            <li><strong>Deny list</strong>: always blocks, returns <code>model_denied</code></li>
                            <li><strong>Allow list</strong>: first entry switches the provider to allowlist-only</li>
                            <li><strong>Bulk select</strong>: allow or deny several of a provider's models in one action</li>
                            <li><code>/v1/models</code> returns only the models your policy permits, in the OpenAI list shape</li>
                        </ul>
                        <div class="pf-scenario reveal-on-scroll">
                            <span class="pf-scenario__label">Real-world scenario</span>
                            <p>Finance approves a fixed per-token budget for <code>gpt-4o-mini</code>. One allow entry pins the org to it, so a developer's agent framework that "helpfully" upgrades itself to a frontier model gets a 403 instead of a surprise invoice.</p>
                        </div>
                    </div>
                    <div class="mk-split__media">
                        <div class="mk-frame mk-frame--dark reveal-on-scroll">
                            <div class="mk-frame__bar">
                                <i /><i /><i />
                                <span class="mk-frame__url">Model allowlist mode, /v1/models filtered</span>
                            </div>
                            <pre class="term-body"><code><span class="t-dim"># Org allowlist for OpenRouter: gpt-4o-mini only</span>
<span class="t-prompt">$</span> <span class="t-cmd">curl https://guardrails.vulnes.is/openrouter/&lt;org-uuid&gt;/v1/models \
  -H "Authorization: Bearer $VULNESIS_API_KEY"</span>
{
  <span class="t-key">"object"</span>: <span class="t-str">"list"</span>,
  <span class="t-key">"data"</span>: [ { <span class="t-key">"id"</span>: <span class="t-str">"openai/gpt-4o-mini"</span>, … } ]
}
<span class="t-dim"># Clients that pick models dynamically only ever see allowed ones</span>

<span class="t-dim"># A model outside the allowlist</span>
<span class="t-prompt">$</span> <span class="t-cmd">… -d '{"model":"anthropic/claude-opus-4","messages":[…]}'</span>
<span class="t-err">✗ 403 Forbidden</span>
{
  <span class="t-key">"error"</span>: {
    <span class="t-key">"message"</span>: <span class="t-str">"model anthropic/claude-opus-4 is not in the
                organisation allowlist"</span>,
    <span class="t-key">"code"</span>: <span class="t-str">"model_not_allowed"</span>
  }
}</code></pre>
                        </div>
                    </div>
                </div>
            </MkBand>

            <!-- 6. Blocked patterns -->
            <MkBand
                id="blocked-patterns"
                tone="ink"
            >
                <div class="mk-split pf-row">
                    <div class="mk-split__text">
                        <span class="mk-ey mk-ey--mint reveal-on-scroll">Blocked patterns</span>
                        <h2 class="mk-h2 mk-h2--sm mk-h2--on-dark reveal-on-scroll">
                            Stop secrets leaving in prompts
                        </h2>
                        <p class="mk-body mk-body--lead mk-body--on-dark reveal-on-scroll">
                            <code class="inline-code">blocked_pattern</code> guardrails run a regex over every message in every proxied request. Match an internal hostname, a credential shape, or a project codename and the request never reaches the provider. Rules run in priority order, lowest first, so cheap broad filters can sit in front of precise ones.
                        </p>
                        <ul class="pf-bullets reveal-on-scroll">
                            <li><strong>Go RE2 syntax</strong>: linear-time matching, no catastrophic backtracking</li>
                            <li>Pair with the <strong>Block</strong> action for a hard 403, or <strong>Flag</strong> to observe first</li>
                            <li>Priority-ordered evaluation across all enabled guardrails</li>
                            <li>Managed from the dashboard, applied to the next request instantly</li>
                        </ul>
                        <div class="pf-scenario reveal-on-scroll">
                            <span class="pf-scenario__label">Real-world scenario</span>
                            <p>An engineer pastes a connection string into a debugging prompt. A <code>(?i)postgres://\S+</code> blocked-pattern rule rejects the request with a 403 naming the guardrail, and the secret never leaves your network.</p>
                        </div>
                        <p class="mk-body mk-body--on-dark reveal-on-scroll">
                            For keys that an agent needs at other services,
                            <RouterLink to="/articles/announcing-non-human-identities" class="mk-lk mk-lk--on-dark">Secret Shield adds the key without giving it to the agent</RouterLink>.
                        </p>
                    </div>
                    <div class="mk-split__media">
                        <div class="mk-frame mk-frame--dark reveal-on-scroll">
                            <div class="mk-frame__bar">
                                <i /><i /><i />
                                <span class="mk-frame__url">blocked_pattern, hard block on a credential shape</span>
                            </div>
                            <pre class="term-body"><code><span class="t-dim"># Guardrail: name "No connection strings"
#   ruleType blocked_pattern · action block · priority 10
#   pattern  (?i)postgres://\S+</span>

<span class="t-prompt">$</span> <span class="t-cmd">python chat.py "why does postgres://svc:hunter2@db:5432/prod time out?"</span>
<span class="t-err">✗ 403 Forbidden</span>
{
  <span class="t-key">"error"</span>: {
    <span class="t-key">"message"</span>: <span class="t-str">"request blocked by AI firewall policy:
                guardrail 'No connection strings' matched"</span>,
    <span class="t-key">"type"</span>: <span class="t-str">"policy_violation"</span>,
    <span class="t-key">"code"</span>: <span class="t-str">"request_blocked"</span>,
    <span class="t-key">"blocked_by"</span>: [<span class="t-str">"No connection strings"</span>]
  }
}

<span class="t-dim"># Reworded without the secret: passes</span>
<span class="t-prompt">$</span> <span class="t-cmd">python chat.py "why would a postgres connection from our service time out?"</span>
<span class="t-ok">✓ 200 OK</span></code></pre>
                        </div>
                    </div>
                </div>
            </MkBand>

            <!-- 7. PII redaction -->
            <MkBand id="pii-redaction">
                <div class="mk-split pf-row">
                    <div class="mk-split__text">
                        <span class="mk-ey reveal-on-scroll">PII redaction</span>
                        <h2 class="mk-h2 mk-h2--sm reveal-on-scroll">
                            Redact personal data in-flight
                        </h2>
                        <p class="mk-body mk-body--lead reveal-on-scroll">
                            A <code class="inline-code">pii_redact</code> guardrail rewrites matches to <code class="inline-code">[REDACTED]</code> and forwards the sanitized prompt. The request still succeeds, the model still answers, but the personal data never reaches the provider. Use the built-in detectors or supply your own regex for domain-specific identifiers.
                        </p>
                        <ul class="pf-bullets reveal-on-scroll">
                            <li><strong>Built-in detectors</strong>: email, credit card, SSN, phone number</li>
                            <li><strong>Custom regex</strong>: employee IDs, account numbers, internal ticket formats</li>
                            <li>Redaction is inline: no round-trip, streaming still works</li>
                            <li>Combine with <strong>Block</strong> instead when redaction isn't enough</li>
                        </ul>
                        <div class="pf-scenario reveal-on-scroll">
                            <span class="pf-scenario__label">Real-world scenario</span>
                            <p>Support agents summarise tickets with an LLM. Tickets contain customer emails and phone numbers. With PII redaction on, the workflow keeps working unchanged, and your DPA stays intact because the identifiers are stripped at the gateway.</p>
                        </div>
                    </div>
                    <div class="mk-split__media">
                        <div class="mk-frame mk-frame--dark reveal-on-scroll">
                            <div class="mk-frame__bar">
                                <i /><i /><i />
                                <span class="mk-frame__url">pii_redact, sanitized before it leaves</span>
                            </div>
                            <pre class="term-body"><code><span class="t-dim"># Guardrail: ruleType pii_redact · action redact
# Built-in detectors: email, credit card, SSN, phone</span>

<span class="t-dim"># Prompt sent by the client:</span>
<span class="t-cmd">"Draft a follow-up to jane.doe@acme.com, card ending
 4242 4242 4242 4242, callback +1 415 555 0100"</span>

<span class="t-dim"># Prompt the provider actually receives:</span>
<span class="t-warn">"Draft a follow-up to [REDACTED], card ending
 [REDACTED], callback [REDACTED]"</span>

<span class="t-ok">✓ 200 OK, response streams back as normal</span>
<span class="t-dim"># The model answers, and the provider never saw the PII</span></code></pre>
                        </div>
                    </div>
                </div>
            </MkBand>

            <!-- 8. Limits & actions -->
            <MkBand
                id="limits-actions"
                flush
            >
                <div class="mk-split pf-row">
                    <div class="mk-split__text">
                        <span class="mk-ey reveal-on-scroll">Limits &amp; actions</span>
                        <h2 class="mk-h2 mk-h2--sm reveal-on-scroll">
                            Cap conversations. Pick the response.
                        </h2>
                        <p class="mk-body mk-body--lead reveal-on-scroll">
                            <code class="inline-code">max_messages</code> caps how long a conversation can grow, guarding against runaway agent loops and context-stuffing abuse. And every guardrail carries one of three actions, so the same rule engine covers hard enforcement, silent sanitisation, and observe-only rollout.
                        </p>
                        <ul class="pf-bullets reveal-on-scroll">
                            <li><strong>Block</strong>: reject with an OpenAI-shaped 403 naming the guardrail</li>
                            <li><strong>Redact</strong>: rewrite matches to <code>[REDACTED]</code> and forward</li>
                            <li><strong>Flag</strong>: allow the request, log the match for review</li>
                            <li><strong>max_messages: 40</strong> blocks any request whose conversation exceeds 40 messages</li>
                        </ul>
                        <div class="pf-scenario reveal-on-scroll">
                            <span class="pf-scenario__label">Real-world scenario</span>
                            <p>An autonomous agent gets stuck in a retry loop, appending to the same conversation on every attempt. At message 41 the <code>max_messages</code> guardrail cuts it off with a 403 instead of burning tokens all weekend.</p>
                        </div>
                    </div>
                    <div class="mk-split__media">
                        <div class="mk-frame mk-frame--dark reveal-on-scroll">
                            <div class="mk-frame__bar">
                                <i /><i /><i />
                                <span class="mk-frame__url">Roll out safely: flag → redact → block</span>
                            </div>
                            <pre class="term-body"><code><span class="t-dim"># Week 1: observe only</span>
<span class="t-cmd">action: flag</span>     <span class="t-dim">requests pass, matches are logged</span>
<span class="t-ok">✓ 200 OK</span>  <span class="t-dim">(guardrail 'ticket-ids' flagged 37 times)</span>

<span class="t-dim"># Week 2: sanitise without breaking anyone</span>
<span class="t-cmd">action: redact</span>   <span class="t-dim">matches rewritten to [REDACTED]</span>
<span class="t-ok">✓ 200 OK</span>  <span class="t-dim">(prompt forwarded sanitized)</span>

<span class="t-dim"># Week 3: enforce</span>
<span class="t-cmd">action: block</span>    <span class="t-dim">matches now reject outright</span>
<span class="t-err">✗ 403 policy_violation · request_blocked</span>

<span class="t-dim"># Agent loop capped by max_messages: 40</span>
<span class="t-prompt">$</span> <span class="t-cmd">python agent.py --resume long-running-task</span>
<span class="t-err">✗ 403: conversation exceeds 40 messages</span></code></pre>
                        </div>
                    </div>
                </div>
            </MkBand>

            <!-- 9. Agent capability policy -->
            <MkBand id="agent-capability">
                <div class="mk-split pf-row">
                    <div class="mk-split__text">
                        <span class="mk-ey reveal-on-scroll">Tools &amp; MCP</span>
                        <h2 class="mk-h2 mk-h2--sm reveal-on-scroll">
                            Govern the model and the tools it calls.
                        </h2>
                        <p class="mk-body mk-body--lead reveal-on-scroll">
                            Every request an AI coding agent makes carries the full list of tools it is offering the model: its own <code class="inline-code">Bash</code> and <code class="inline-code">Read</code>, every tool from every MCP server the developer wired in, and any remote MCP server the provider is being asked to call. These APIs are stateless, so that list is re-sent on <strong>every turn</strong>. The firewall reads it, and can refuse it.
                        </p>
                        <ul class="pf-bullets reveal-on-scroll">
                            <li><strong>Four families</strong>: tools, MCP servers, skills, and which client is driving</li>
                            <li><strong>Strip</strong>: remove a tool from the request so the model is never offered it, and the session keeps working</li>
                            <li><strong>Block</strong> or <strong>flag</strong>: refuse the request, or record it and allow</li>
                            <li>Patterns are globs, so <code>mcp__github__*</code> covers one server and <code>Bash</code> means exactly <code>Bash</code></li>
                            <li>One <strong>allow</strong> entry flips that family to allowlist mode, exactly like the model lists</li>
                        </ul>
                        <div class="pf-scenario reveal-on-scroll">
                            <span class="pf-scenario__label">Real-world scenario</span>
                            <p>A developer wires an MCP server holding a production database token into their local agent config. It is in every prompt from then on, in no manifest, and in no change ticket. A <code>strip</code> rule takes it out of the request without breaking their session, and the inventory shows you who else has it.</p>
                        </div>
                    </div>
                    <div class="mk-split__media">
                        <div class="mk-frame mk-frame--dark reveal-on-scroll">
                            <div class="mk-frame__bar">
                                <i /><i /><i />
                                <span class="mk-frame__url">Take a capability away without breaking the session</span>
                            </div>
                            <pre class="term-body"><code><span class="t-dim"># What the agent declared, every single turn</span>
<span class="t-cmd">tools:</span> Bash, Read, Edit, Task, WebFetch,
       mcp__github__create_pull_request,
       <span class="t-err">mcp__prod_db__query</span>

<span class="t-dim"># One rule, and the model is never offered it</span>
<span class="t-cmd">tool_deny  mcp__prod_db__*  action: strip</span>
<span class="t-ok">✓ 200 OK</span>  <span class="t-dim">(tool removed, session continues)</span>

<span class="t-dim"># Or refuse the whole request instead</span>
<span class="t-cmd">tool_deny  mcp__prod_db__*  action: block</span>
<span class="t-err">✗ 403 policy_violation · tool_denied</span>
<span class="t-dim">  blocked_by: no-prod-db</span></code></pre>
                        </div>
                    </div>
                </div>
            </MkBand>

            <!-- 10. Runtime AI inventory -->
            <MkBand
                id="ai-inventory"
                tone="ink"
            >
                <div class="mk-split pf-row">
                    <div class="mk-split__text">
                        <span class="mk-ey mk-ey--mint reveal-on-scroll">AI inventory</span>
                        <h2 class="mk-h2 mk-h2--sm mk-h2--on-dark reveal-on-scroll">
                            You cannot govern what nobody has listed.
                        </h2>
                        <p class="mk-body mk-body--lead mk-body--on-dark reveal-on-scroll">
                            A repository scan finds the AI that is <em>written down</em>. It cannot find the MCP server a developer added to a local config on Tuesday with a token for the issue tracker: there is no pull request, no procurement, no asset register entry. The one place it is unavoidably visible is the request. The firewall is already reading that.
                        </p>
                        <ul class="pf-bullets reveal-on-scroll">
                            <li>Every tool, MCP server, skill and client your agents actually use</li>
                            <li>One click from an observed capability to a policy about it</li>
                            <li>Marked <strong>declared</strong>, <strong>invoked</strong> or <strong>inferred</strong>, so evidence strength is never guessed at</li>
                            <li>Configuration, not usage: it records that a capability exists, never that anyone used it</li>
                            <li><strong>Free on every plan</strong>: it is the list your rules are written against</li>
                        </ul>
                        <div class="pf-scenario reveal-on-scroll">
                            <span class="pf-scenario__label">Pairs with AI-BOM</span>
                            <p>Vulnesis <RouterLink to="/articles/announcing-ai-bom" class="pf-link">AI-BOM</RouterLink> scans your repositories for declared AI. The firewall watches the wire for what ran. Static discovery plus runtime observation is a complete AI asset inventory, the shape ISO 42001, the NIST AI RMF and EU AI Act record-keeping all actually ask for. Either alone is not.</p>
                        </div>
                    </div>
                    <div class="mk-split__media">
                        <div class="mk-frame mk-frame--dark reveal-on-scroll">
                            <div class="mk-frame__bar">
                                <i /><i /><i />
                                <span class="mk-frame__url">vulnesis ai-firewall inventory</span>
                            </div>
                            <pre class="term-body"><code><span class="t-dim">KIND        NAME                        CLIENT       EVIDENCE</span>
tool        Bash                        claude-code  <span class="t-err">invoked</span>
tool        Read                        claude-code  declared
tool        mcp__github__create_pr      claude-code  declared
tool        <span class="t-err">mcp__prod_db__query</span>         claude-code  <span class="t-err">invoked</span>
mcp_server  jira                        codex-cli    declared
            <span class="t-dim">https://mcp.atlassian.com/v1/sse</span>
skill       deploy                      claude-code  inferred
tool        local_shell                 codex-cli    declared
tool        apply_patch                 <span class="t-err">unknown</span>      declared

<span class="t-dim"># 3 clients · 2 MCP servers · 24 tools</span>
<span class="t-dim"># One row nobody expected is the usual result.</span></code></pre>
                        </div>
                    </div>
                </div>
            </MkBand>

            <!-- 11. Key privacy -->
            <MkBand id="key-privacy">
                <div class="mk-split pf-row">
                    <div class="mk-split__text">
                        <span class="mk-ey reveal-on-scroll">Key vault · zero logs</span>
                        <h2 class="mk-h2 mk-h2--sm reveal-on-scroll">
                            Your keys, encrypted. Your prompts, never logged.
                        </h2>
                        <p class="mk-body mk-body--lead reveal-on-scroll">
                            Provider keys belong in one place, not scattered across every repo, CI runner, and laptop that talks to an LLM. Store each one once: it is encrypted with AWS KMS under a context bound to your organization and that provider, decrypted only in the request path, and never returned by any API, not to your dashboard and not to anyone. Your apps carry a single Vulnesis API key you can rotate at will.
                        </p>
                        <ul class="pf-bullets reveal-on-scroll">
                            <li><strong>KMS-encrypted at rest</strong>: bound to your org and provider; a stolen ciphertext decrypts nowhere else</li>
                            <li><strong>Write-only</strong>: a stored key can be replaced or removed, never read back</li>
                            <li><strong>Zero content logging</strong>: prompts and completions are never written to disk or logs</li>
                            <li>Even <strong>Flag</strong> records only that a rule matched, never what matched</li>
                            <li>Keep your provider billing, quotas, and org controls unchanged, with no token markup</li>
                        </ul>
                        <div class="pf-scenario reveal-on-scroll">
                            <span class="pf-scenario__label">Why it matters</span>
                            <p>Most LLM gateways pool your keys, log your prompts, or resell tokens with a markup. This one does none of the three: your keys stay yours in an encrypted vault, your prompts are never stored, and you keep billing direct with the provider, which is exactly why it can be free. Revoke a leaked Vulnesis key and every app is cut off at once, without touching a single provider console.</p>
                        </div>
                    </div>
                    <div class="mk-split__media">
                        <div class="mk-frame mk-frame--dark reveal-on-scroll">
                            <div class="mk-frame__bar">
                                <i /><i /><i />
                                <span class="mk-frame__url">Bring your own key, sealed in your vault</span>
                            </div>
                            <pre class="term-body"><code><span class="t-dim"># One-time, in the dashboard: add your Groq key.
# Encrypted with AWS KMS, bound to your org + that provider.</span>
<span class="t-ok">✓ key stored. It cannot be read back, only replaced or removed</span>

<span class="t-dim"># Your apps only ever carry the Vulnesis API key:</span>
<span class="t-prompt">$</span> <span class="t-cmd">curl https://guardrails.vulnes.is/groq/&lt;org-uuid&gt;/v1/chat/completions \
  -H "Authorization: Bearer $VULNESIS_API_KEY" \
  -d '{"model":"llama-3.3-70b-versatile","messages":[…]}'</span>

<span class="t-dim"># Gateway: authenticate → evaluate policy → decrypt → forward</span>
<span class="t-ok">✓ policy check passed</span>
<span class="t-ok">✓ Groq key decrypted just-in-time, attached upstream</span>
<span class="t-ok">✓ response streamed back</span>

<span class="t-dim"># What the gateway keeps:</span>
<span class="t-dim">  provider keys .............. </span><span class="t-ok">KMS-encrypted, never returned by any API</span>
<span class="t-dim">  prompts logged ............. </span><span class="t-ok">0</span>
<span class="t-dim">  completions logged ......... </span><span class="t-ok">0</span>
<span class="t-dim">  billing relationship ....... </span><span class="t-ok">yours, direct with the provider</span></code></pre>
                        </div>
                    </div>
                </div>
            </MkBand>

            <!-- 12. What each plan includes -->
            <MkBand
                id="plans"
                tone="ink"
            >
                <div class="mk-head mk-head--center">
                    <span class="mk-ey mk-ey--mint reveal-on-scroll">By plan</span>
                    <h2 class="mk-h2 mk-h2--on-dark reveal-on-scroll">
                        The gateway is free. Policy is what you pay for.
                    </h2>
                    <p class="mk-lede mk-lede--on-dark reveal-on-scroll">
                        Every provider is available on every plan, and your keys stay in the KMS-encrypted vault whatever you pay. A firewall you cannot route through is not a product, so routing is never the thing behind the paywall. What a paid plan buys is <strong>policy</strong>: deciding what may pass, and screening what does.
                    </p>
                </div>
                <div class="mk-g4 reveal-on-scroll">
                    <div class="mk-card mk-card--dark plan-cell">
                        <span class="mk-stat mk-stat--mint">Community</span>
                        <span class="mk-card__desc">The gateway across 13 providers, BYOK vault, and the AI inventory of every tool and MCP server your agents carry</span>
                    </div>
                    <div class="mk-card mk-card--dark plan-cell">
                        <span class="mk-stat mk-stat--mint">Pro</span>
                        <span class="mk-card__desc">+ provider and model allow / deny lists, custom providers, and inference logging (metadata only, never prompts)</span>
                    </div>
                    <div class="mk-card mk-card--dark plan-cell">
                        <span class="mk-stat mk-stat--mint">Business</span>
                        <span class="mk-card__desc">+ content guardrails for secrets and PII, agent governance over tools, MCP servers, skills and clients, and approval for new ones</span>
                    </div>
                    <div class="mk-card mk-card--dark plan-cell">
                        <span class="mk-stat mk-stat--mint">Enterprise</span>
                        <span class="mk-card__desc">Everything in Business, with the Package Firewall included on every supported registry</span>
                    </div>
                </div>
                <div class="mk-actions mk-actions--center reveal-on-scroll">
                    <RouterLink
                        to="/pricing"
                        class="mk-btn mk-btn--ghost"
                    >
                        Compare plans →
                    </RouterLink>
                </div>
            </MkBand>

            <!-- 13. Quickstart -->
            <MkBand id="quickstart">
                <div class="mk-head">
                    <span class="mk-ey reveal-on-scroll">Quickstart</span>
                    <h2 class="mk-h2 reveal-on-scroll">
                        Works with any OpenAI-compatible client
                    </h2>
                    <p class="mk-lede reveal-on-scroll">
                        Add each provider key once on the <RouterLink to="/resolve/ai-firewall-connect" class="pf-link">Connect page</RouterLink> (for Kiro, a Kiro sign-in instead of a key), then swap the base URL and use your Vulnesis API key. Your org UUID and API key are both on the <RouterLink to="/resolve/ai-firewall" class="pf-link">AI Firewall dashboard</RouterLink> after you sign in.
                    </p>
                </div>
                <div class="mk-g4">
                    <div class="mk-frame mk-frame--dark reveal-on-scroll">
                        <div class="mk-frame__bar">
                            <i /><i /><i />
                            <span class="mk-frame__url">Python</span>
                        </div>
                        <pre class="term-body"><code><span class="t-cmd">from openai import OpenAI</span>

client = OpenAI(
  <span class="t-key">base_url</span>=<span class="t-str">"https://guardrails
    .vulnes.is/openai
    /&lt;org-uuid&gt;/v1"</span>,
  <span class="t-key">api_key</span>=os.environ[
    <span class="t-str">"VULNESIS_API_KEY"</span>],
)</code></pre>
                    </div>
                    <div class="mk-frame mk-frame--dark reveal-on-scroll">
                        <div class="mk-frame__bar">
                            <i /><i /><i />
                            <span class="mk-frame__url">Node.js</span>
                        </div>
                        <pre class="term-body"><code><span class="t-cmd">import OpenAI from "openai"</span>

const client = new OpenAI({
  <span class="t-key">baseURL</span>: <span class="t-str">"https://guardrails
    .vulnes.is/openrouter
    /&lt;org-uuid&gt;/v1"</span>,
  <span class="t-key">apiKey</span>: process.env
    .<span class="t-cmd">VULNESIS_API_KEY</span>,
})</code></pre>
                    </div>
                    <div class="mk-frame mk-frame--dark reveal-on-scroll">
                        <div class="mk-frame__bar">
                            <i /><i /><i />
                            <span class="mk-frame__url">curl</span>
                        </div>
                        <pre class="term-body"><code><span class="t-prompt">$</span> <span class="t-cmd">curl https://guardrails
  .vulnes.is/anthropic
  /&lt;org-uuid&gt;/v1/messages \
  -H "x-api-key: $VULNESIS_API_KEY" \
  -d '{"model":"claude-sonnet-5",
       "max_tokens":1024,
       "messages":[…]}'</span></code></pre>
                    </div>
                    <div class="mk-frame mk-frame--dark reveal-on-scroll">
                        <div class="mk-frame__bar">
                            <i /><i /><i />
                            <span class="mk-frame__url">Kiro</span>
                        </div>
                        <pre class="term-body"><code><span class="t-prompt">$</span> <span class="t-cmd">vulnesis ai-firewall \
  kiro login</span>
<span class="t-dim"># AWS Builder ID sign-in, stored
# in the vault: no API key</span>

<span class="t-dim"># Kiro sends only your Vulnesis
# API key, to:</span>
<span class="t-str">https://guardrails
  .vulnes.is/kiro
  /&lt;org-uuid&gt;/v1</span></code></pre>
                    </div>
                </div>
            </MkBand>

            <!-- 14. CTA -->
            <MkCta
                id="get-started"
                eyebrow="Vulnesis AI Firewall"
                lede="Sign in, add a provider key, point your SDK at the gateway. Every provider is available on every plan, with your keys sealed in a KMS-encrypted vault and zero prompts logged. Provider and model policy activate on Pro; content guardrails and agent governance on Business."
                location="ai_firewall_bottom"
                :docs-href="DOCS.aiFirewall"
                docs-label="AI Firewall documentation"
                docs-track="docs_ai_firewall_footer"
            >
                <template #title>
                    Govern every LLM call <em>today</em>
                </template>
                <div class="cta-install">
                    <code>base_url = "https://guardrails.vulnes.is/{provider}/{org-uuid}/v1"</code>
                </div>
                <template #actions>
                    <RouterLink
                        to="/resolve/register"
                        class="mk-cta__btn mk-cta__btn--sand"
                        @click="ga4.trackEvent('cta_click', { button_location: 'bottom', button_text: 'Get Free API Key', page: 'ai-firewall' })"
                    >
                        Get Free API Key
                    </RouterLink>
                    <RouterLink
                        to="/resolve/ai-firewall"
                        class="mk-cta__btn mk-cta__btn--ghost"
                    >
                        Configure AI Firewall
                    </RouterLink>
                    <RouterLink
                        to="/request-a-demo"
                        class="mk-cta__btn mk-cta__btn--ghost"
                        @click="ga4.trackEvent('cta_click', { button_location: 'bottom', button_text: 'Request Demo', page: 'ai-firewall' })"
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
    @include mk.reveal;
}

// ── Hero ─────────────────────────────────────────────────────────────────────
.hero-sub {
    strong { color: var(--vx-mint); font-weight: 600; }
}

.free-tier-link {
    color: inherit;
    text-decoration: underline;
    text-decoration-color: mk.mint(50%);
    text-underline-offset: 3px;
}

.hero-ecosystems {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    max-width: 560px;
    margin: -8px 0 28px;
}

.eco-pill {
    display: inline-block;
    padding: 4px 10px;
    border-radius: 999px;
    font-family: mk.$mono;
    font-size: 11px;
    letter-spacing: 0.04em;
    white-space: nowrap;
    color: var(--vx-cream);
    background: mk.mint(10%);
    border: 1px solid mk.mint(40%);
}

.hero-cli { margin-bottom: 32px; }

.hero-cli-label {
    display: block;
    margin-bottom: 8px;
    font-family: mk.$mono;
    font-size: 12px;
    letter-spacing: 0.12em;
    text-transform: uppercase;
    color: var(--vx-mint);
}

.hero-cli-cmd {
    display: inline-block;
    max-width: 100%;
    overflow-x: auto;
    margin-bottom: 8px;
    padding: 14px 20px;
    border-radius: 10px;
    background: var(--vx-ink-3);
    border: 1px solid mk.mint(30%);

    code {
        font-family: mk.$mono;
        font-size: 14px;
        color: var(--vx-mint);
        white-space: nowrap;
    }
}

.hero-cli-sub {
    display: block;
    font-family: mk.$mono;
    font-size: 12px;
    color: mk.$on-dark-faint;
}

.hero-term {
    @media (max-width: mk.$bp-md) { display: none; }
}

// ── Terminals (dark frames on every band) ───────────────────────────────────
.term-body {
    margin: 0;
    padding: 20px 24px;
    overflow-x: auto;
    white-space: pre;
    font-family: mk.$mono;
    font-size: 12.5px;
    line-height: 1.55;
    color: mk.$on-dark-body;

    code {
        font: inherit;
        color: inherit;
        background: transparent;
        padding: 0;
    }
}

.t-prompt { color: mk.$on-dark-faint; }
.t-cmd { color: var(--vx-cream); }
.t-dim { color: mk.$on-dark-faint; }
.t-ok { color: var(--vx-mint-light); }
.t-err { color: var(--vx-coral); }
.t-warn { color: var(--vx-sand-amber); }
.t-key { color: var(--vx-sand); }
.t-str { color: var(--vx-mint); }

// ── Inline code ──────────────────────────────────────────────────────────────
.inline-code,
.pf-bullets code,
.pf-scenario code {
    font-family: mk.$mono;
    font-size: 0.86em;
    padding: 2px 6px;
    border-radius: 6px;
    background: var(--vx-ink-05);
    color: var(--vx-ink);
}

.mk-section--ink {
    .inline-code,
    .pf-bullets code,
    .pf-scenario code {
        background: mk.bone(10%);
        color: var(--vx-mint);
    }
}

.pf-link {
    color: mk.$mint-on-light;
    font-weight: 600;
    text-decoration: underline;
    text-decoration-color: mk.mint(50%);
    text-underline-offset: 3px;

    &:hover { color: var(--vx-ink); }
}

.mk-section--ink .pf-link {
    color: var(--vx-mint);

    &:hover { color: var(--vx-cream); }
}

// ── Gateway map ──────────────────────────────────────────────────────────────
.pf-stats {
    display: flex;
    justify-content: center;
    flex-wrap: wrap;
    gap: 56px;
    margin-top: 48px;
    text-align: center;
}

.pf-stat__label {
    display: block;
    margin-top: 8px;
    font-size: 14px;
    color: mk.$on-dark-faint;
}

// ── How it works ─────────────────────────────────────────────────────────────
.how-flow {
    list-style: none;
    margin: 0;
    padding: 0;
}

.how-num {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 44px;
    height: 44px;
    margin-bottom: 16px;
    border-radius: 999px;
    background: var(--vx-ink);
    color: var(--vx-mint);
    font-family: mk.$display;
    font-size: 22px;
}

.how-step .mk-item-desc strong { color: var(--vx-ink); }

// ── Protection rows ─────────────────────────────────────────────────────────
.pf-row { align-items: flex-start; }

.pf-row .mk-split__media { position: sticky; top: 96px; }

@media (max-width: mk.$bp-md) {
    .pf-row .mk-split__media { position: static; }
}

.pf-row .mk-body--lead strong { color: var(--vx-ink); }
.mk-section--ink .pf-row .mk-body--lead strong { color: var(--vx-cream); }

.pf-bullets {
    list-style: none;
    padding: 0;
    margin: 24px 0 28px;

    li {
        display: flex;
        align-items: flex-start;
        gap: 10px;
        margin-bottom: 12px;
        font-size: 15px;
        line-height: 1.55;
        color: var(--vx-fg-muted);

        &::before {
            content: '✓';
            flex-shrink: 0;
            font-weight: 600;
            color: mk.$mint-on-light;
        }
    }

    strong { color: var(--vx-ink); font-weight: 600; }
}

.mk-section--ink .pf-bullets {
    li { color: mk.$on-dark-body; &::before { color: var(--vx-mint); } }
    strong { color: var(--vx-cream); }
}

.pf-scenario {
    padding: 20px 22px;
    border-radius: 14px;
    background: var(--vx-white);
    border: 1px solid mk.$hair-soft;

    p {
        margin: 0;
        font-size: 15px;
        line-height: 1.6;
        color: var(--vx-fg-muted);
    }

    strong { color: var(--vx-ink); }
}

.pf-scenario__label {
    display: block;
    margin-bottom: 8px;
    font-family: mk.$mono;
    font-size: 11px;
    letter-spacing: 0.12em;
    text-transform: uppercase;
    color: mk.$mint-on-light;
}

.mk-section--ink .pf-scenario {
    background: var(--vx-ink-2);
    border-color: var(--vx-hairline-on-dark);

    p { color: mk.$on-dark-body; }
    strong { color: var(--vx-cream); }

    .pf-scenario__label { color: var(--vx-mint); }
}

// ── Plans ────────────────────────────────────────────────────────────────────
.plan-cell {
    display: flex;
    flex-direction: column;
    gap: 10px;

    .mk-stat { font-size: 34px; }
    .mk-card__desc { margin-top: 0; font-size: 14px; }
}

// ── Quickstart ───────────────────────────────────────────────────────────────
#quickstart .term-body { font-size: 12px; padding: 16px 18px; }

// ── CTA ──────────────────────────────────────────────────────────────────────
.cta-install {
    display: inline-block;
    max-width: 100%;
    overflow-x: auto;
    margin-top: 24px;
    padding: 14px 22px;
    border-radius: 10px;
    background: var(--vx-ink-3);
    border: 1px solid mk.mint(20%);

    code {
        font-family: mk.$mono;
        font-size: 14px;
        color: var(--vx-mint);
        white-space: nowrap;
    }
}
</style>
