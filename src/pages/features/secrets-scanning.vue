<script setup lang="ts">
// A hashed /assets URL (cached a year, renamed when the patterns change), fetched when the page mounts.
import secretPatternsUrl from '@/assets/data/secret-patterns.json?url'
import SeoPageLayout from '@/components/SeoPageLayout.vue'
import { Icon } from '@iconify/vue'
import { useGA4 } from '@shared/ga4-client'
import { computed, nextTick, onMounted, ref, watch } from 'vue'
import MarketingShowcase, { type ShowcaseShot } from '@/components/marketing/marketing-showcase.vue'
import MkBand from '@/components/marketing/mk-band.vue'
import MkCta from '@/components/marketing/mk-cta.vue'
import MkHero from '@/components/marketing/mk-hero.vue'
import { DOCS } from '@/shared/docs-links'

const secretsShots: ShowcaseShot[] = [
    { name: 'secrets-v2', alt: 'The Secrets Scanner page in the Resolve Platform. Tiles count open and aged secret findings, a weekly chart splits them by severity, and filters by severity and triage state sit above a table that lists each secret with its rule and file.' },
]

const ga4 = useGA4()

const trackCrossLink = (target: string): void => {
    ga4.trackInteraction('cross_link_click', 'navigation', target)
}
interface SecretRule {
    id: string
    name: string
    description: string
    provider: string
    category: string
    strategy: string
    severity: string
    level: string
    pattern: string
    match_type: string
    keywords: string[]
    cwe: (string | number)[]
    languages: string[]
    tags: string[]
    help_uri: string
    source_path: string
}
interface CategoryFacet { key: string; label: string; count: number }
interface SecretDataset {
    generated_at: string
    count: number
    categories: CategoryFacet[]
    providers: string[]
    languages: string[]
    rules: SecretRule[]
}

const dataset = ref<SecretDataset | null>(null)
const loading = ref(true)
const loadError = ref<string | null>(null)

const search = ref('')
const category = ref('')
const severity = ref('')
const strategy = ref('')
const language = ref('')

const PAGE_SIZE = 30
const visible = ref(PAGE_SIZE)

const surfaces = [
    { cap: 'Regex + entropy', icon: 'mdi-file-document-outline', title: 'Source files', desc: 'Every text file under 1 MiB across the working tree.' },
    { cap: 'Strings + EXIF', icon: 'mdi-cube-scan', title: 'Binaries', desc: 'Extracted strings and image metadata from JPEG and TIFF assets.' },
    { cap: 'Full history walk', icon: 'mdi-history', title: 'Git history', desc: 'Recursively walks file changes so a rotated-out secret is still caught.' },
]

// Each category carries a redacted example of the literal token shape the
// scanner matches on: the actual artifact, not a generic provider tag.
const coverage = [
    { label: 'Cloud providers', sample: 'AKIA••••••••••••••••', items: ['AWS', 'Azure', 'GCP', 'Alibaba', 'DigitalOcean', 'OCI'] },
    { label: 'Source control', sample: 'ghp_••••••••••••••••••', items: ['GitHub PAT / App', 'GitLab', 'Bitbucket', 'Azure DevOps'] },
    { label: 'AI providers', sample: 'sk-ant-api03-••••••••', items: ['OpenAI', 'Anthropic', 'Gemini', 'Cohere', 'Mistral', 'Hugging Face'] },
    { label: 'Payments', sample: 'sk_live_••••••••••••', items: ['Stripe', 'Square', 'Shopify', 'PayPal', 'Braintree', 'Adyen'] },
    { label: 'Private keys', sample: '-----BEGIN OPENSSH••••••', items: ['RSA', 'EC', 'OpenSSH', 'PGP', 'age', 'WireGuard', 'PKCS#12'] },
    { label: 'Database URLs', sample: 'postgres://user:••••@db', items: ['Postgres', 'MySQL', 'MongoDB', 'Redis', 'Snowflake'] },
]

const SEVERITY_ORDER: Record<string, number> = { critical: 4, high: 3, medium: 2, low: 1, info: 0 }

const STRATEGY_LABEL: Record<string, string> = {
    fixed_prefix: 'Fixed prefix',
    regex_only: 'Regex',
    keyword_entropy: 'Keyword + entropy',
    literal_match: 'Literal match',
    regex: 'Regex',
}

const LANG_LABEL: Record<string, string> = {
    android: 'Android', csharp: 'C#', docker: 'Dockerfile', generic: 'Generic',
    java: 'Java', javascript: 'JavaScript', python: 'Python', terraform: 'Terraform', typescript: 'TypeScript',
}

const totalRules = computed<number>(() => dataset.value?.count ?? 1092)
const categoryFacets = computed<CategoryFacet[]>(() => dataset.value?.categories ?? [])
const providerCount = computed<number>(() => dataset.value?.providers.length ?? 0)
const languages = computed<string[]>(() => dataset.value?.languages ?? [])

const severities = computed<string[]>(() => {
    if (!dataset.value) return []
    const set = new Set(dataset.value.rules.map(r => r.severity))

    return [...set].sort((a, b) => (SEVERITY_ORDER[b] ?? 0) - (SEVERITY_ORDER[a] ?? 0))
})

const strategies = computed<string[]>(() => {
    if (!dataset.value) return []

    return [...new Set(dataset.value.rules.map(r => r.strategy))].sort()
})

const filtered = computed<SecretRule[]>(() => {
    if (!dataset.value) return []
    const q = search.value.trim().toLowerCase()

    return dataset.value.rules.filter(r =>
        (!q || `${r.id} ${r.name} ${r.provider} ${r.description} ${r.keywords.join(' ')} ${r.tags.join(' ')} ${r.pattern}`.toLowerCase().includes(q))
        && (!category.value || r.category === category.value)
        && (!severity.value || r.severity === severity.value)
        && (!strategy.value || r.strategy === strategy.value)
        && (!language.value || r.languages.includes(language.value)),
    )
})

const paged = computed<SecretRule[]>(() => filtered.value.slice(0, visible.value))
const hasFilters = computed<boolean>(() => !!(search.value || category.value || severity.value || strategy.value || language.value))

watch([search, category, severity, strategy, language], () => { visible.value = PAGE_SIZE })

const resetFilters = (): void => {
    search.value = ''
    category.value = ''
    severity.value = ''
    strategy.value = ''
    language.value = ''
}

const loadMore = (): void => { visible.value += PAGE_SIZE }

const catLabel = (key: string): string => categoryFacets.value.find(c => c.key === key)?.label ?? key
const strategyLabel = (s: string): string => STRATEGY_LABEL[s] ?? s
const langLabel = (l: string): string => LANG_LABEL[l] ?? l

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

onMounted(async () => {
    ga4.trackPageView('/features/secrets-scanning')
    try {
        const response = await fetch(secretPatternsUrl)
        if (!response.ok) throw new Error(`HTTP ${response.status}`)
        dataset.value = await response.json()
    } catch (err: unknown) {
        loadError.value = err instanceof Error ? err.message : 'Failed to load secret rules'
    } finally {
        loading.value = false
        nextTick(observeReveal)
    }
})
</script>

<template>
    <SeoPageLayout
        title="Secrets Scanning: Catch leaked credentials before they ship"
        description="Vulnesis secrets scanning detects hardcoded API keys, tokens and private keys across source files, binaries and git history with 1,000+ built-in Rego rules. Search every provider, see the detection pattern, and link straight to the rule docs."
        keywords="secrets scanning, secret detection, hardcoded credentials, API key detection, leaked tokens, git history secrets, AWS key, GitHub token, vulnesis secrets, secret patterns"
    >
        <div
            class="sec-page"
            itemscope
            itemtype="https://schema.org/WebPage"
        >
            <MkHero
                eyebrow="Vulnesis Code Scanner"
                :docs-href="DOCS.secrets"
                docs-label="Secret detection docs"
                docs-track="docs_secrets"
            >
                <template #title>
                    Catch leaked credentials<br>
                    <em>before they ship.</em>
                </template>
                <template #lede>
                    <p
                        class="mk-hero__lede"
                        itemprop="description"
                    >
                        Over a thousand built-in Rego rules detect hardcoded API keys, tokens and private keys
                        across source files, binaries and full git history. Wire it into the quality gate and
                        <strong class="sec-hero-strong">the build fails the moment a secret appears.</strong>
                    </p>
                </template>
                <template #actions>
                    <a
                        href="#rule-explorer"
                        class="mk-hero-btn mk-hero-btn--sand"
                        @click="ga4.trackInteraction('explore_rules_clicked', 'engagement', 'secrets_hero')"
                    >
                        Explore the rules
                    </a>
                    <RouterLink
                        to="/features/quality-gate"
                        class="mk-hero-btn mk-hero-btn--mint"
                    >
                        Add to your quality gate
                    </RouterLink>
                </template>
                <template #visual>
                    <div class="sec-hero-panel">
                        <pre class="sec-hero-cmd"><code><span class="t-prompt">$</span> vulnesis secrets <span class="t-flag">--severity</span> high</code></pre>
                        <ul
                            class="sec-hero-matches"
                            aria-label="Redacted examples of the token shapes the rules match"
                        >
                            <li
                                v-for="c in coverage"
                                :key="c.label"
                            >
                                <span class="sec-hero-matches__tag">match</span>
                                <code>{{ c.sample }}</code>
                                <span class="sec-hero-matches__label">{{ c.label }}</span>
                            </li>
                        </ul>
                    </div>
                </template>
            </MkHero>

            <!-- Product screenshots -->
            <MarketingShowcase
                id="in-the-console"
                :shots="secretsShots"
                tone="sand"
            />

            <!-- Scan surfaces -->
            <MkBand>
                <div class="mk-head">
                    <p class="mk-ey reveal-on-scroll">
                        Where it looks
                    </p>
                    <h2 class="mk-h2 reveal-on-scroll">
                        Three surfaces, one pass
                    </h2>
                    <p class="mk-lede reveal-on-scroll">
                        A single scan inspects everywhere a secret can hide.
                    </p>
                </div>
                <div class="mk-g3">
                    <div
                        v-for="s in surfaces"
                        :key="s.title"
                        class="mk-card surface-card reveal-on-scroll"
                    >
                        <span class="surface-glyph">
                            <VIcon
                                :icon="s.icon"
                                size="24"
                                class="surface-icon"
                            />
                        </span>
                        <p class="surface-cap">
                            {{ s.cap }}
                        </p>
                        <h3 class="surface-title">
                            {{ s.title }}
                        </h3>
                        <p class="surface-desc">
                            {{ s.desc }}
                        </p>
                    </div>
                </div>
            </MkBand>

            <!-- Coverage continues the surfaces topic -->
            <MkBand flush>
                <div class="mk-head">
                    <p class="mk-ey reveal-on-scroll">
                        What it catches
                    </p>
                    <h2 class="mk-h2 reveal-on-scroll">
                        Coverage across the stack
                    </h2>
                    <p class="mk-lede reveal-on-scroll">
                        From cloud roots to AI keys, the built-in rules span the providers your code actually touches.
                    </p>
                </div>
                <div class="mk-g3">
                    <div
                        v-for="c in coverage"
                        :key="c.label"
                        class="mk-card coverage-card reveal-on-scroll"
                    >
                        <h3 class="coverage-label">
                            <span class="coverage-dot" />{{ c.label }}
                        </h3>
                        <div class="coverage-chips">
                            <span
                                v-for="p in c.items"
                                :key="p"
                                class="provider-chip"
                            >{{ p }}</span>
                        </div>
                        <div class="coverage-sample">
                            <span class="coverage-sample-tag">match</span>
                            <code>{{ c.sample }}</code>
                        </div>
                    </div>
                </div>
            </MkBand>

            <!-- Interactive rule explorer -->
            <MkBand id="rule-explorer">
                <div class="mk-head">
                    <p class="mk-ey reveal-on-scroll">
                        Rule explorer
                    </p>
                    <h2 class="mk-h2 reveal-on-scroll">
                        Every secret we detect
                    </h2>
                    <p class="mk-lede reveal-on-scroll">
                        Search by provider, filter by category, severity, detection strategy or language, and open
                        any rule's documentation. The detection pattern and classification are shown for each.
                    </p>
                    <div class="explorer-stats reveal-on-scroll">
                        <div class="stat-item">
                            <span class="mk-stat">{{ totalRules.toLocaleString() }}</span><span class="stat-label">rules</span>
                        </div>
                        <div class="stat-item">
                            <span class="mk-stat">{{ categoryFacets.length }}</span><span class="stat-label">categories</span>
                        </div>
                        <div class="stat-item">
                            <span class="mk-stat">{{ providerCount.toLocaleString() }}</span><span class="stat-label">providers</span>
                        </div>
                    </div>
                </div>

                <div
                    v-if="loading"
                    class="explorer-loading"
                >
                    <VProgressCircular
                        indeterminate
                        class="explorer-spinner"
                    />
                    <p>Loading secret rules…</p>
                </div>

                <div
                    v-else-if="loadError"
                    class="explorer-error"
                >
                    <Icon
                        icon="carbon:warning-alt"
                        width="30"
                    />
                    <p>Failed to load secret rules: {{ loadError }}</p>
                </div>

                <template v-else>
                    <!-- Search -->
                    <div class="search-bar reveal-on-scroll">
                        <Icon
                            icon="carbon:search"
                            class="search-icon"
                            width="18"
                        />
                        <input
                            v-model="search"
                            type="text"
                            placeholder="Search a provider or keyword (try aws, stripe, github, openai, private key)"
                            class="search-input"
                            aria-label="Search secret rules"
                        >
                        <button
                            v-if="search"
                            type="button"
                            class="search-clear"
                            aria-label="Clear"
                            @click="search = ''"
                        >
                            <Icon
                                icon="carbon:close"
                                width="14"
                            />
                        </button>
                    </div>

                    <!-- Filters -->
                    <div class="filters-row reveal-on-scroll">
                        <label class="filter">
                            <span class="filter-label">Category</span>
                            <select v-model="category">
                                <option value="">All</option>
                                <option
                                    v-for="c in categoryFacets"
                                    :key="c.key"
                                    :value="c.key"
                                >{{ c.label }} ({{ c.count }})</option>
                            </select>
                        </label>
                        <label class="filter">
                            <span class="filter-label">Severity</span>
                            <select v-model="severity">
                                <option value="">All</option>
                                <option
                                    v-for="s in severities"
                                    :key="s"
                                    :value="s"
                                >{{ s }}</option>
                            </select>
                        </label>
                        <label class="filter">
                            <span class="filter-label">Strategy</span>
                            <select v-model="strategy">
                                <option value="">All</option>
                                <option
                                    v-for="s in strategies"
                                    :key="s"
                                    :value="s"
                                >{{ strategyLabel(s) }}</option>
                            </select>
                        </label>
                        <label class="filter">
                            <span class="filter-label">Language</span>
                            <select v-model="language">
                                <option value="">Any</option>
                                <option
                                    v-for="l in languages"
                                    :key="l"
                                    :value="l"
                                >{{ langLabel(l) }}</option>
                            </select>
                        </label>
                        <button
                            v-if="hasFilters"
                            type="button"
                            class="reset-filters"
                            @click="resetFilters"
                        >
                            <Icon
                                icon="carbon:reset"
                                width="14"
                            /><span>Reset</span>
                        </button>
                    </div>

                    <div class="explorer-count">
                        Secret rules ({{ filtered.length.toLocaleString() }})
                    </div>

                    <div
                        v-if="filtered.length === 0"
                        class="explorer-empty"
                    >
                        <Icon
                            icon="carbon:no-image"
                            width="30"
                        />
                        <p>No secret rules match your filters.</p>
                    </div>

                    <div
                        v-else
                        class="rule-grid"
                    >
                        <article
                            v-for="rule in paged"
                            :key="rule.id"
                            class="rule-card"
                        >
                            <div class="rule-card-head">
                                <div class="rule-id-wrap">
                                    <span class="rule-provider">{{ rule.provider }}</span>
                                    <span class="rule-id">{{ rule.id }}</span>
                                </div>
                                <a
                                    v-if="rule.help_uri"
                                    :href="rule.help_uri"
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    class="rule-doc-link"
                                    @click="ga4.trackInteraction('rule_doc_clicked', 'engagement', rule.id)"
                                >
                                    <span>Docs</span>
                                    <Icon
                                        icon="carbon:launch"
                                        width="13"
                                    />
                                </a>
                            </div>
                            <p class="rule-name">
                                {{ rule.name }}
                            </p>
                            <div class="rule-chips">
                                <span class="chip chip-cat">{{ catLabel(rule.category) }}</span>
                                <span
                                    class="chip chip-sev"
                                    :class="`chip-sev--${rule.severity}`"
                                ><i aria-hidden="true" />{{ rule.severity }}</span>
                                <span class="chip chip-strat">{{ strategyLabel(rule.strategy) }}</span>
                            </div>
                            <div class="rule-pattern">
                                <span class="pattern-label">{{ rule.match_type === 'literal' ? 'literal' : 'regex' }}</span>
                                <code>{{ rule.pattern }}</code>
                            </div>
                            <div
                                v-if="rule.keywords.length || rule.cwe.length"
                                class="rule-foot"
                            >
                                <div
                                    v-if="rule.keywords.length"
                                    class="rule-keywords"
                                >
                                    <span
                                        v-for="k in rule.keywords.slice(0, 4)"
                                        :key="k"
                                        class="keyword-chip"
                                    >{{ k }}</span>
                                </div>
                                <span
                                    v-if="rule.cwe.length"
                                    class="rule-cwe"
                                >CWE-{{ rule.cwe[0] }}</span>
                            </div>
                        </article>
                    </div>

                    <div
                        v-if="paged.length < filtered.length"
                        class="load-more-wrap"
                    >
                        <button
                            type="button"
                            class="mk-btn mk-btn--line"
                            @click="loadMore"
                        >
                            Load more rules
                            <Icon
                                icon="carbon:chevron-down"
                                width="14"
                            />
                        </button>
                    </div>
                </template>
            </MkBand>

            <!-- Related pages -->
            <MkBand flush>
                <p class="sec-related reveal-on-scroll">
                    Secrets rules run in the same Rego engine as
                    <RouterLink
                        to="/features/sast"
                        class="sec-inline-link"
                        @click="trackCrossLink('/features/sast')"
                    >
                        static analysis
                    </RouterLink>,
                    <RouterLink
                        to="/features/iac-scanning"
                        class="sec-inline-link"
                        @click="trackCrossLink('/features/iac-scanning')"
                    >
                        infrastructure as code
                    </RouterLink>
                    and
                    <RouterLink
                        to="/features/container-scanning"
                        class="sec-inline-link"
                        @click="trackCrossLink('/features/container-scanning')"
                    >
                        container scanning
                    </RouterLink>, which is how a credential baked into an image layer or a Kubernetes
                    Secret is caught as well as one in a source file. Every category is listed on the
                    <RouterLink
                        to="/features/code-scanner"
                        class="sec-inline-link"
                        @click="trackCrossLink('/features/code-scanner')"
                    >
                        code scanner page
                    </RouterLink>.
                </p>
                <a
                    :href="DOCS.secretsFlags"
                    target="_blank"
                    rel="noopener noreferrer"
                    class="mk-lk mk-lk--spaced"
                    @click="trackCrossLink('docs_secrets')"
                >
                    Full flag reference and exit codes &rarr;
                </a>
            </MkBand>

            <MkCta
                eyebrow="Secrets scanning"
                location="secrets_bottom"
                :docs-href="DOCS.secrets"
                docs-label="Secret detection documentation"
                docs-track="docs_secrets_footer"
            >
                <template #title>
                    Make leaked secrets <em>a build failure</em>
                </template>
                <p class="sec-cta-lede">
                    Turn secrets enforcement on through your quality gate, or load extra packs with
                    <code>vulnesis scan --rule org/repo</code>.
                </p>
                <template #actions>
                    <RouterLink
                        to="/features/quality-gate"
                        class="mk-cta__btn mk-cta__btn--sand"
                        @click="trackCrossLink('/features/quality-gate')"
                    >
                        Configure the gate
                    </RouterLink>
                    <RouterLink
                        to="/rules-registry"
                        class="mk-cta__btn mk-cta__btn--ghost"
                        @click="trackCrossLink('/rules-registry')"
                    >
                        Browse all rules
                    </RouterLink>
                </template>
            </MkCta>
        </div>
    </SeoPageLayout>
</template>

<style lang="scss" scoped>
@use "@styles/marketing" as mk;

.sec-page {
    @include mk.root;
    @include mk.all;
    @include mk.reveal;
}

// ── Hero panel: the command and the token shapes it matches ──────────────────
.sec-hero-strong { color: var(--vx-white); font-weight: 600; }

.sec-hero-panel {
    padding: 24px;
    border-radius: 16px;
    background: color-mix(in srgb, var(--vx-white) 3%, transparent);
    border: 1px solid color-mix(in srgb, var(--vx-white) 8%, transparent);
    box-shadow: mk.$frame-shadow;
}

.sec-hero-cmd {
    margin: 0 0 18px;
    padding: 12px 16px;
    border-radius: 10px;
    border: 1px solid mk.mint(30%);
    background: var(--vx-ink-3);
    font-family: mk.$mono;
    font-size: 14px;
    overflow-x: auto;

    code { font-family: mk.$mono; color: var(--vx-bone); background: transparent; padding: 0; }
    .t-prompt { color: mk.$on-dark-faint; }
    .t-flag { color: var(--vx-mint); }
}

.sec-hero-matches {
    display: grid;
    gap: 8px;
    margin: 0;
    padding: 0;
    list-style: none;

    li {
        display: grid;
        grid-template-columns: auto minmax(0, 1fr) auto;
        align-items: center;
        gap: 10px;
        padding: 8px 12px;
        border-radius: 10px;
        border: 1px solid var(--vx-hairline-on-dark);
        background: color-mix(in srgb, var(--vx-ink-3) 70%, transparent);
    }

    code {
        font-family: mk.$mono;
        font-size: 12px;
        color: var(--vx-mint);
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
    }

    &__tag,
    &__label {
        font-family: mk.$mono;
        font-size: 11px;
        letter-spacing: 0.12em;
        text-transform: uppercase;
        color: mk.$on-dark-faint;
    }

    &__label { letter-spacing: 0.04em; text-transform: none; color: mk.$on-dark-body; }
}

// ── Surfaces ──────────────────────────────────────────────────────────────────
.surface-card {
    display: flex;
    flex-direction: column;
    height: 100%;

    &:hover { transform: translateY(-2px); box-shadow: var(--shadow-pop); }

    @media (prefers-reduced-motion: reduce) { &:hover { transform: none; } }
}

.surface-glyph {
    display: grid;
    place-items: center;
    width: 52px;
    height: 52px;
    margin-bottom: 18px;
    border-radius: 14px;
    background: var(--vx-ink);
}

.surface-icon { color: var(--vx-mint); }

.surface-cap {
    margin: 0 0 8px;
    font-family: mk.$mono;
    font-size: 12px;
    letter-spacing: 0.12em;
    text-transform: uppercase;
    color: mk.$mint-on-light;
}

.surface-title { margin: 0 0 6px; font-size: 16px; font-weight: 600; color: var(--vx-ink); }
.surface-desc { margin: 0; font-size: 15px; line-height: 1.6; color: var(--vx-fg-muted); }

// ── Coverage ──────────────────────────────────────────────────────────────────
.coverage-card {
    display: flex;
    flex-direction: column;
    gap: 14px;
    min-width: 0;
    height: 100%;

    &:hover { transform: translateY(-2px); box-shadow: var(--shadow-pop); }

    @media (prefers-reduced-motion: reduce) { &:hover { transform: none; } }
}

.coverage-label {
    display: flex;
    align-items: center;
    gap: 10px;
    margin: 0;
    font-size: 16px;
    font-weight: 600;
    color: var(--vx-ink);
}

.coverage-dot {
    flex-shrink: 0;
    width: 8px;
    height: 8px;
    border-radius: 999px;
    background: var(--vx-mint-strong);
}

.coverage-chips { display: flex; flex-wrap: wrap; gap: 6px; }

.provider-chip {
    padding: 3px 10px;
    border-radius: 999px;
    border: 1px solid mk.$hair;
    font-family: mk.$mono;
    font-size: 12px;
    color: var(--vx-fg-muted);
    white-space: nowrap;
}

.coverage-sample,
.rule-pattern {
    display: flex;
    align-items: stretch;
    min-width: 0;
    max-width: 100%;
    overflow: hidden;
    border-radius: 10px;
    background: var(--vx-ink-3);
    border: 1px solid mk.mint(20%);

    .coverage-sample-tag,
    .pattern-label {
        display: inline-flex;
        flex-shrink: 0;
        align-items: center;
        padding: 0 10px;
        border-right: 1px solid var(--vx-hairline-on-dark);
        font-family: mk.$mono;
        font-size: 11px;
        letter-spacing: 0.12em;
        text-transform: uppercase;
        color: mk.$on-dark-faint;
    }

    code {
        flex: 1;
        min-width: 0;
        padding: 7px 12px;
        overflow-x: auto;
        background: transparent;
        font-family: mk.$mono;
        font-size: 12px;
        line-height: 1.5;
        color: var(--vx-mint);
        white-space: nowrap;
    }
}

.coverage-sample { margin-top: auto; }

// ── Explorer ──────────────────────────────────────────────────────────────────
.explorer-stats {
    display: flex;
    flex-wrap: wrap;
    gap: 40px;
    margin-top: 28px;

    .stat-item { display: flex; align-items: baseline; gap: 8px; }
    .stat-label { font-size: 15px; color: var(--vx-fg-muted); }
}

.explorer-loading,
.explorer-error,
.explorer-empty {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 14px;
    padding: 64px 16px;
    color: var(--vx-fg-muted);

    p { margin: 0; font-size: 15px; }
}

.explorer-spinner { color: var(--vx-mint-strong); }
.explorer-error { color: var(--vx-ink); }
.explorer-error :deep(svg) { color: var(--vx-coral); }

.search-bar {
    display: flex;
    align-items: center;
    gap: 10px;
    margin: 0 0 16px;
    padding: 10px 14px;
    border-radius: 10px;
    border: 1px solid mk.$hair;
    background: var(--vx-white);
    transition: border-color 0.2s, box-shadow 0.2s;

    &:focus-within { border-color: var(--vx-mint-strong); box-shadow: 0 0 0 3px mk.mint(25%); }
}

.search-icon { flex-shrink: 0; color: var(--vx-fg-muted); }

.search-input {
    flex: 1;
    border: none;
    outline: none;
    background: transparent;
    font: inherit;
    font-size: 15px;
    color: var(--vx-ink);

    &::placeholder { color: mk.ink(45%); }
}

.search-clear {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 22px;
    height: 22px;
    border: none;
    border-radius: 999px;
    background: var(--vx-ink-05);
    color: var(--vx-fg-muted);
    cursor: pointer;

    &:hover { background: mk.ink(12%); color: var(--vx-ink); }
}

.filters-row {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: flex-end;
    gap: 8px;
    margin-bottom: 24px;

    @media (max-width: mk.$bp-md) { justify-content: flex-start; }
}

.filter {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    font-size: 14px;
    color: var(--vx-fg-muted);

    select {
        appearance: none;
        padding: 6px 28px 6px 10px;
        border-radius: 6px;
        border: 1px solid mk.$hair;
        background-color: var(--vx-white);
        background-image:
            linear-gradient(45deg, transparent 50%, currentColor 50%),
            linear-gradient(135deg, currentColor 50%, transparent 50%);
        background-position: calc(100% - 14px) 52%, calc(100% - 10px) 52%;
        background-size: 4px 4px;
        background-repeat: no-repeat;
        font: inherit;
        font-size: 14px;
        color: var(--vx-ink);
        text-transform: capitalize;
        cursor: pointer;

        &:focus { outline: none; border-color: var(--vx-mint-strong); box-shadow: 0 0 0 3px mk.mint(25%); }
    }
}

.filter-label { font-weight: 500; }

.reset-filters {
    display: inline-flex;
    align-items: center;
    gap: 5px;
    padding: 6px 10px;
    border-radius: 6px;
    border: 1px solid mk.$hair;
    background: transparent;
    font: inherit;
    font-size: 13px;
    color: var(--vx-fg-muted);
    cursor: pointer;

    &:hover { border-color: var(--vx-ink); color: var(--vx-ink); }
}

.explorer-count {
    margin: 0 0 16px;
    padding-bottom: 8px;
    border-bottom: 1px solid mk.$hair-soft;
    font-family: mk.$mono;
    font-size: 12px;
    letter-spacing: 0.12em;
    text-transform: uppercase;
    color: var(--vx-fg-muted);
}

.rule-grid {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 16px;

    @media (max-width: mk.$bp-md) { grid-template-columns: minmax(0, 1fr); }
}

.rule-card {
    display: flex;
    flex-direction: column;
    gap: 10px;
    min-width: 0;
    padding: 18px 20px;
    border-radius: 14px;
    border: 1px solid mk.$hair-soft;
    background: var(--vx-white);
    transition: box-shadow 0.2s ease;

    &:hover { box-shadow: var(--shadow-pop); }
}

.rule-card-head { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
.rule-id-wrap { display: inline-flex; align-items: baseline; gap: 8px; min-width: 0; }
.rule-provider { font-size: 16px; font-weight: 600; color: var(--vx-ink); }
.rule-id { font-family: mk.$mono; font-size: 12px; color: var(--vx-fg-muted); white-space: nowrap; }

.rule-doc-link {
    display: inline-flex;
    flex-shrink: 0;
    align-items: center;
    gap: 4px;
    font-size: 13px;
    font-weight: 600;
    color: mk.$mint-on-light;
    text-decoration: none;

    &:hover { color: var(--vx-ink); text-decoration: underline; }
}

.rule-name { margin: 0; font-size: 14px; line-height: 1.5; color: var(--vx-fg-muted); }
.rule-chips { display: flex; flex-wrap: wrap; gap: 6px; }

.chip {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    padding: 2px 8px;
    border-radius: 6px;
    font-size: 12px;
    font-weight: 600;
    color: var(--vx-ink);
    text-transform: capitalize;
}

.chip-cat { background: mk.mint(22%); }
.chip-strat { background: var(--vx-ink-05); color: var(--vx-fg-muted); }

// Severity: a word plus a coloured mark, never colour alone.
.chip-sev {
    background: var(--vx-ink-05);

    i { display: block; width: 8px; height: 8px; border-radius: 999px; background: mk.ink(35%); }

    &--critical i { background: var(--vx-coral); }
    &--high i { background: var(--vx-sand-amber); }
    &--medium i { background: var(--vx-mint); }
    &--low i { background: var(--vx-mint-light); }
}

.rule-pattern code { white-space: pre; }

.rule-foot { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 6px; margin-top: auto; }
.rule-keywords { display: flex; flex-wrap: wrap; gap: 5px; }

.keyword-chip {
    padding: 2px 6px;
    border-radius: 6px;
    background: var(--vx-ink-05);
    font-family: mk.$mono;
    font-size: 12px;
    color: var(--vx-fg-muted);
}

.rule-cwe { font-family: mk.$mono; font-size: 12px; color: var(--vx-fg-muted); }

.load-more-wrap { display: flex; justify-content: center; margin-top: 28px; }

// ── Related ───────────────────────────────────────────────────────────────────
.sec-related {
    max-width: 64ch;
    margin: 0;
    font-size: 18px;
    line-height: 1.65;
    color: var(--vx-fg-muted);
}

.sec-inline-link {
    font-weight: 600;
    color: mk.$mint-on-light;
    text-decoration: underline;
    text-decoration-color: mk.mint(50%);
    text-underline-offset: 3px;

    &:hover { color: var(--vx-ink); }
}

// ── CTA lede, which carries an inline command ─────────────────────────────────
.sec-cta-lede {
    max-width: 640px;
    margin: 18px auto 0;
    font-size: 18px;
    line-height: 1.65;
    color: mk.$on-dark-body;

    code {
        padding: 2px 6px;
        border-radius: 6px;
        background: mk.mint(12%);
        font-family: mk.$mono;
        font-size: 0.88em;
        color: var(--vx-mint);
    }
}
</style>
