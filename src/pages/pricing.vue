<script setup lang="ts">
import NavigationHeader from '@/components/NavigationHeader.vue'
import SiteFooter from '@/components/SiteFooter.vue'
import EmbeddedCTAForm from '@/components/EmbeddedCTAForm.vue'
import PricingPersonaSelector from '@/components/pricing/PricingPersonaSelector.vue'
import PricingPlanTable from '@/components/pricing/PricingPlanTable.vue'
import PricingProductCard from '@/components/pricing/PricingProductCard.vue'
import PixSandboxBuyDialog from '@/components/pricing/PixSandboxBuyDialog.vue'
import { checkoutProductFor, usePricing } from '@/composables/usePricing'
import {
    ENTERPRISE_ADDONS_RULE,
    addonProducts,
    comparisonRowsFor,
    consoleTiers,
    personaById,
    productBySlug,
    type PricingProduct,
} from '@shared/pricing-catalogue'
import { useGA4 } from '@shared/ga4-client'
import { PRICING_CAPACITY, PRICING_HERO, pricingFaqFor, sandboxCapacityCards, type PricingFaq } from '@shared/pricing-faq'
import { computed, nextTick, onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'

const ga4 = useGA4()
const route = useRoute()
const router = useRouter()

const { stripeEnabled, checkoutLoading, checkoutError, perKeyCents, loadConfig, decorate, runCta } = usePricing()

// ── Persona selection & decorated product lists ─────────────────────────────
const selectedPersona = ref<string>('all')

const decoratedTiers = computed<PricingProduct[]>(() => consoleTiers.map(decorate))
const decoratedAddons = computed<PricingProduct[]>(() => addonProducts.map(decorate))

// The table and the questions quote the Pro key price the config API reports.
const tableRows = computed(() => comparisonRowsFor(perKeyCents.value))

const recommended = computed<PricingProduct[]>(() =>
    (personaById(selectedPersona.value)?.recommendedProducts ?? [])
        .map(slug => productBySlug(slug))
        .filter((p): p is PricingProduct => !!p)
        .map(decorate),
)

// ── CTA routing ─────────────────────────────────────────────────────────────
// The Keleustes Sandbox is sold in sizes: its CTA opens the size picker, which goes
// on to Stripe Checkout (through sign-in when needed).
const sandboxPicker = ref(false)

async function onCta(p: PricingProduct) {
    if (p.slug === 'pix-sandbox') {
        ga4.trackInteraction('pricing_sandbox_sizes', 'conversion', p.slug)
        sandboxPicker.value = true

        return
    }
    if (p.ctaKind === 'contact' || p.ctaKind === 'eoi') {
        ga4.trackInteraction(p.ctaKind === 'eoi' ? 'pricing_eoi' : 'pricing_contact', 'conversion', p.slug)
        openContact(p.contactSource ?? `pricing-${p.slug}`, p.name)

        return
    }
    await runCta(p)
}

// ── Lead-capture form (contact / EOI CTAs scroll here) ──────────────────────
const contactSource = ref('pricing-contact')
const contactPrefill = ref('')
const contactFormSection = ref<HTMLElement | null>(null)

async function openContact(source: string, product: string) {
    contactSource.value = source
    contactPrefill.value = `I'm interested in: ${product}.`
    await nextTick()
    contactFormSection.value?.scrollIntoView({ behavior: 'smooth' })
}

const isReseller = computed(() => contactSource.value === 'reseller-eoi')
const contactTitle = computed(() => isReseller.value ? 'Become a Vulnesis reseller' : 'Talk to our team')

const contactSubtitle = computed(() =>
    isReseller.value
        ? 'Register your interest and our partnerships team will reach out with partner terms.'
        : 'Tell us which products you need and we will tailor pricing and a demo to your environment.',
)

const contactCta = computed(() => isReseller.value ? 'Register interest' : 'Request a call')

const contactSteps = computed<string[]>(() =>
    isReseller.value
        ? ['Partnership intro call', 'Deal-registration & margin terms', 'Onboarding to the partner portal']
        : ['Scoping call (15 min)', 'Tailored pricing & product fit', 'Demo with your data'],
)

// ── FAQ ─────────────────────────────────────────────────────────────────────
const faqs = computed<PricingFaq[]>(() => pricingFaqFor(perKeyCents.value))

// The three Keleustes Sandbox sizes as agent capacity; every figure is read from pix-sandbox-sizes.ts.
const capacityCards = sandboxCapacityCards()

const expandedFaq = ref<number | null>(null)

function toggleFaq(index: number): void {
    if (expandedFaq.value === index) {
        expandedFaq.value = null
    } else {
        expandedFaq.value = index
        ga4.trackInteraction('pricing_faq_expand', 'engagement', faqs.value[index].question)
    }
}

onMounted(async () => {
    ga4.trackPageView(route.path)
    await loadConfig()

    // Deep link: /pricing?persona=soc preselects a persona.
    const personaParam = route.query.persona as string | undefined
    if (personaParam && personaById(personaParam)) {
        selectedPersona.value = personaParam
    }

    // Deep link: /pricing?plan=pro auto-starts checkout (legacy behaviour).
    const target = checkoutProductFor(route.query.plan)
    if (target) {
        // Without the plan in this entry, Back shows the prices and does not start the checkout again.
        await router.replace({ query: { ...route.query, plan: undefined }, hash: route.hash })
        onCta(decorate(target))
    }
})
</script>

<template>
    <div class="pricing-page">
        <NavigationHeader />

        <section class="pricing-hero">
            <VContainer>
                <p class="pricing-hero__label">
                    {{ PRICING_HERO.label }}
                </p>
                <h1 class="pricing-hero__heading">
                    {{ PRICING_HERO.h1 }}
                </h1>
                <p class="pricing-hero__lede">
                    {{ PRICING_HERO.lede }}
                </p>
            </VContainer>
        </section>

        <section class="pricing-body">
            <VContainer>
                <VAlert
                    v-if="!stripeEnabled"
                    type="warning"
                    variant="tonal"
                    class="mb-8"
                    prominent
                >
                    <strong>Payment processing is temporarily disabled.</strong>
                    Please contact
                    <a
                        href="mailto:support@vulnes.is"
                        style="color: inherit; text-decoration: underline;"
                    >support@vulnes.is</a>
                    for account and billing administration.
                </VAlert>

                <!-- Vulnesis plan comparison table, first -->
                <div class="block block--first">
                    <PricingPlanTable
                        :tiers="decoratedTiers"
                        :rows="tableRows"
                        :loading-slug="checkoutLoading"
                        @cta="onCta"
                    />
                </div>

                <PricingPersonaSelector v-model="selectedPersona" />

                <!-- Persona recommendation -->
                <div
                    v-if="selectedPersona !== 'all' && recommended.length"
                    class="rec"
                >
                    <h3 class="rec__title">
                        Recommended for you
                    </h3>
                    <div
                        class="rec__grid"
                        :class="{ 'rec__grid--single': recommended.length === 1 }"
                    >
                        <PricingProductCard
                            v-for="(p, i) in recommended"
                            :key="p.slug"
                            :product="p"
                            :featured="i === 0"
                            :loading="checkoutLoading === p.slug"
                            @cta="onCta"
                        />
                    </div>
                </div>

                <!-- À-la-carte data products -->
                <div class="block">
                    <h2 class="block__title">
                        Data products &amp; add-ons
                    </h2>
                    <p class="block__sub">
                        Add-ons are bought in Billing and switch features on for your organisation. {{ ENTERPRISE_ADDONS_RULE }}
                    </p>
                    <div class="jev-callout">
                        <VIcon
                            icon="mdi-shield-check-outline"
                            size="20"
                        />
                        <p>
                            <strong>System One decisions are free on every Keleustes Sandbox.</strong> The decision models that guard each Belai tool call run on every sandbox at no charge, and their key never enters the machine.
                            <RouterLink to="/features/keleustes-sandbox">Read how a Keleustes Sandbox works</RouterLink>
                            <RouterLink to="/features/software-factory">See the Software Factory you run on it</RouterLink>
                        </p>
                    </div>
                    <div class="capacity">
                        <h3 class="capacity__title">
                            {{ PRICING_CAPACITY.h3 }}
                        </h3>
                        <p class="capacity__lede">
                            {{ PRICING_CAPACITY.lede }}
                        </p>
                        <ul class="capacity__grid">
                            <li
                                v-for="c in capacityCards"
                                :key="c.size"
                                class="capacity__card"
                            >
                                <span class="capacity__size">{{ c.label }}</span>
                                <span class="capacity__price">{{ c.price }}</span>
                                <span class="capacity__agents">{{ c.agents }}</span>
                                <span class="capacity__meta">{{ c.sessions }}</span>
                            </li>
                        </ul>
                    </div>
                    <div class="addons__grid">
                        <PricingProductCard
                            v-for="p in decoratedAddons"
                            :key="p.slug"
                            :product="p"
                            :loading="checkoutLoading === p.slug"
                            @cta="onCta"
                        />
                    </div>
                </div>
            </VContainer>
        </section>

        <section
            ref="contactFormSection"
            class="pricing-contact"
        >
            <EmbeddedCTAForm
                :title="contactTitle"
                :subtitle="contactSubtitle"
                :cta-text="contactCta"
                :source="contactSource"
                :prefill-message="contactPrefill"
                :success-steps="contactSteps"
                variant="primary"
            />
        </section>

        <section class="pricing-faq">
            <VContainer>
                <div class="pricing-faq__header">
                    <p class="pricing-faq__label">
                        FAQ
                    </p>
                    <h2 class="pricing-faq__heading">
                        Common questions
                    </h2>
                </div>

                <div class="pricing-faq__list">
                    <div
                        v-for="(faq, idx) in faqs"
                        :key="faq.question"
                        class="pricing-faq__item"
                        :class="{ 'pricing-faq__item--open': expandedFaq === idx }"
                    >
                        <button
                            class="pricing-faq__question"
                            :aria-expanded="expandedFaq === idx"
                            @click="toggleFaq(idx)"
                        >
                            <span>{{ faq.question }}</span>
                            <VIcon
                                :icon="expandedFaq === idx ? 'mdi-minus' : 'mdi-plus'"
                                size="20"
                                class="pricing-faq__icon"
                            />
                        </button>
                        <div
                            v-if="expandedFaq === idx"
                            class="pricing-faq__answer"
                        >
                            {{ faq.answer }}
                            <a
                                v-if="faq.link && /^https?:/.test(faq.link.to)"
                                :href="faq.link.to"
                                target="_blank"
                                rel="noopener noreferrer"
                                class="pricing-faq__answer-link"
                            >
                                {{ faq.link.label }}
                            </a>
                            <RouterLink
                                v-else-if="faq.link"
                                :to="faq.link.to"
                                class="pricing-faq__answer-link"
                            >
                                {{ faq.link.label }}
                            </RouterLink>
                        </div>
                    </div>
                </div>

                <p class="pricing-faq__contact">
                    Still have questions?
                    <a
                        href="mailto:sales@vulnes.is"
                        class="pricing-faq__contact-link"
                    >
                        Talk to sales →
                    </a>
                </p>
            </VContainer>
        </section>

        <SiteFooter />
        <PixSandboxBuyDialog
            v-model="sandboxPicker"
            source="pricing"
        />

        <VSnackbar
            :model-value="!!checkoutError"
            :timeout="10000"
            color="error"
            location="top"
            @update:model-value="checkoutError = ''"
        >
            {{ checkoutError }}
            <template #actions>
                <VBtn
                    variant="text"
                    @click="checkoutError = ''"
                >
                    Dismiss
                </VBtn>
            </template>
        </VSnackbar>
    </div>
</template>

<style lang="scss" scoped>
@use "@styles/marketing" as mk;

$card-border: mk.ink(8%);

.pricing-page {
    min-height: 100vh;
    display: flex;
    flex-direction: column;
}

// ── Body ────────────────────────────────────────────────────────────────────

// ── Hero ────────────────────────────────────────────────────────────────────

.pricing-hero {
    background: var(--vx-white);
    padding: 80px 0 32px;
}

.pricing-hero__label {
    font-family: mk.$mono;
    font-size: 0.72rem;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.14em;
    color: mk.$mint-on-light;
    margin: 0 0 16px;
}

.pricing-hero__heading {
    font-family: mk.$display;
    font-size: clamp(2rem, 4vw, 3rem);
    font-weight: 400;
    color: var(--vx-ink);
    line-height: 1.1;
    margin: 0 0 20px;
    max-width: 820px;
}

.pricing-hero__lede {
    font-size: 1rem;
    color: var(--vx-fg-muted);
    line-height: 1.7;
    margin: 0;
    max-width: 760px;
}

.pricing-body {
    background: var(--vx-cream);
    padding: 40px 0 80px;
}

.block {
    margin-top: 64px;

    &--first {
        margin-top: 0;
    }
}

.block__title {
    font-family: mk.$display;
    font-size: 1.6rem;
    font-weight: 400;
    color: var(--vx-ink);
    margin: 0 0 6px;
}

.capacity { margin: 0 0 32px; }
.capacity__title { font-size: 1.15rem; font-weight: 700; color: var(--vx-ink); margin: 0 0 6px; }
.capacity__lede { font-size: 0.95rem; line-height: 1.6; color: var(--vx-fg-muted); margin: 0 0 16px; max-width: 760px; }
.capacity__grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 12px; margin: 0; padding: 0; list-style: none; }
.capacity__card { display: flex; flex-direction: column; gap: 4px; padding: 16px 18px; border: 1px solid $card-border; border-radius: 12px; background: var(--vx-white); }
.capacity__size { font-weight: 700; color: var(--vx-ink); }
.capacity__price { font-size: 1.25rem; font-weight: 700; color: var(--vx-ink); }
.capacity__agents { font-weight: 600; color: var(--vx-ink); }
.capacity__meta { font-size: 0.85rem; color: var(--vx-fg-muted); }
@media (max-width: 760px) { .capacity__grid { grid-template-columns: minmax(0, 1fr); } }

.block__sub {
    font-size: 0.9rem;
    color: mk.ink(58%);
    margin: 0 0 24px;
}

// ── Recommendation ────────────────────────────────────────────────────────

.rec {
    background: var(--vx-white);
    border: 1px solid $card-border;
    border-radius: 20px;
    padding: 32px 32px 36px;
}

.rec__title {
    font-family: mk.$display;
    font-size: 1.5rem;
    font-weight: 400;
    color: mk.$mint-on-light;
    margin: 0 0 24px;
}

.rec__grid {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
    gap: 20px;

    &--single {
        max-width: 420px;
    }
}

// ── Add-ons grid ──────────────────────────────────────────────────────────

.jev-callout {
    display: flex;
    align-items: flex-start;
    gap: 12px;
    margin: 0 0 22px;
    padding: 14px 18px;
    border: 1px solid mk.mint(45%);
    border-radius: 12px;
    background: mk.mint(8%);
    color: var(--vx-ink);

    p { margin: 0; font-size: 0.92rem; line-height: 1.5; }
    a { color: var(--vx-ink); font-weight: 600; margin-left: 6px; }
}

.addons__grid {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 20px;

    @media (max-width: 960px) {
        grid-template-columns: repeat(2, 1fr);
    }

    @media (max-width: 600px) {
        grid-template-columns: 1fr;
    }
}

// ── Contact ─────────────────────────────────────────────────────────────────

.pricing-contact {
    background: var(--vx-white);
}

// ── FAQ ─────────────────────────────────────────────────────────────────────

.pricing-faq {
    background: var(--vx-cream);
    padding: 88px 0 96px;
}

.pricing-faq__header {
    max-width: 620px;
    margin: 0 0 40px;
}

.pricing-faq__label {
    font-family: mk.$mono;
    font-size: 0.72rem;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.14em;
    color: mk.$mint-on-light;
    margin: 0 0 16px;
}

.pricing-faq__heading {
    font-family: mk.$display;
    font-size: clamp(1.8rem, 3vw, 2.4rem);
    font-weight: 400;
    color: var(--vx-ink);
    line-height: 1.15;
    margin: 0;
}

.pricing-faq__list {
    max-width: 820px;
    border-top: 1px solid $card-border;
}

.pricing-faq__item {
    border-bottom: 1px solid $card-border;
    transition: background-color 0.2s ease;

    &--open {
        background: mk.mint(3%);
    }
}

.pricing-faq__question {
    display: flex;
    align-items: center;
    justify-content: space-between;
    width: 100%;
    background: transparent;
    border: none;
    padding: 22px 4px;
    font-size: 1rem;
    font-weight: 600;
    color: var(--vx-ink);
    text-align: left;
    cursor: pointer;
    gap: 16px;

    &:hover {
        color: mk.$mint-on-light;
    }
}

.pricing-faq__icon {
    flex-shrink: 0;
    color: mk.$mint-on-light;
}

.pricing-faq__answer {
    padding: 0 4px 24px;
    font-size: 0.95rem;
    color: var(--vx-fg-muted);
    line-height: 1.7;
    max-width: 720px;
}

.pricing-faq__answer-link {
    display: inline-block;
    margin-top: 8px;
    color: var(--vx-ink);
    font-weight: 600;
    text-decoration: underline;
    text-underline-offset: 3px;
}

.pricing-faq__contact {
    margin: 40px 0 0;
    font-size: 0.95rem;
    color: var(--vx-fg-muted);
}

.pricing-faq__contact-link {
    color: var(--vx-ink);
    font-weight: 600;
    text-decoration: underline;
    text-underline-offset: 3px;
    margin-left: 6px;

    &:hover {
        color: mk.$mint-on-light;
    }
}
</style>
