<script setup lang="ts">
// The Keleustes Sandbox size picker on the public pages (pricing, feature page).
// Choosing a size goes straight to the console checkout route, which signs the
// buyer in to the sandbox service and opens Stripe Checkout; a visitor who is
// not signed in to Vulnesis goes through sign-in first and lands back on it.
import { useGA4 } from '@shared/ga4-client'
import { PIX_SANDBOX_SIZES, pixSandboxBuyHref, type PixSandboxSize } from '@shared/pix-sandbox-sizes'
import { useVdbAuthStore } from '@/stores/vdb-auth'
import { ref } from 'vue'
import { useRouter } from 'vue-router'

const props = withDefaults(defineProps<{ source?: string }>(), { source: 'pricing' })

const open = defineModel<boolean>({ default: false })

const auth = useVdbAuthStore()
const router = useRouter()
const ga4 = useGA4()
const size = ref<PixSandboxSize>('small')
const going = ref(false)

const dollars = (cents: number): string => `$${Math.round(cents / 100)}`

const choose = (s: PixSandboxSize): void => {
    size.value = s
    ga4.trackEvent('feature_interaction', { feature_name: 'pix_sandbox_size', size: s, source: props.source, page_location: window.location.href })
}

const checkout = async (): Promise<void> => {
    going.value = true
    ga4.trackEvent('begin_checkout', { feature_name: 'pix_sandbox_checkout', size: size.value, source: props.source, signed_in: auth.isAuthenticated })
    await router.push(pixSandboxBuyHref(size.value, auth.isAuthenticated))
}
</script>

<template>
    <VDialog
        v-model="open"
        max-width="720"
    >
        <VCard class="psb">
            <VCardTitle class="psb__title">
                Choose a sandbox size
            </VCardTitle>
            <VCardText>
                <p class="psb__lead">
                    Billed monthly per sandbox, System One decisions included. You can change size later from billing.
                </p>
                <div
                    class="psb__sizes"
                    role="radiogroup"
                    aria-label="Sandbox size"
                >
                    <button
                        v-for="s in PIX_SANDBOX_SIZES"
                        :key="s.size"
                        type="button"
                        role="radio"
                        :aria-checked="size === s.size"
                        class="psb__size"
                        :class="{ 'psb__size--on': size === s.size }"
                        @click="choose(s.size)"
                    >
                        <span class="psb__name">{{ s.label }}</span>
                        <span class="psb__price">{{ dollars(s.priceCents) }}<span class="psb__per"> / month</span></span>
                        <span class="psb__spec">{{ s.vcpu }} vCPU, {{ s.memoryGib }} GiB, {{ s.diskGb }} GB disk</span>
                        <span class="psb__spec">{{ s.sessions }} web session{{ s.sessions === 1 ? '' : 's' }}, up to {{ s.agents }} agents</span>
                    </button>
                </div>
                <p class="psb__note">
                    <template v-if="auth.isAuthenticated">
                        Next is Stripe Checkout, where you can also enter a coupon code.
                    </template>
                    <template v-else>
                        Sign in or create a Vulnesis account first. You come straight back to Stripe Checkout, where you can also enter a coupon code.
                    </template>
                </p>
            </VCardText>
            <VCardActions class="psb__actions">
                <VBtn
                    variant="text"
                    @click="open = false"
                >
                    Cancel
                </VBtn>
                <VBtn
                    color="primary"
                    variant="flat"
                    :loading="going"
                    @click="checkout"
                >
                    {{ auth.isAuthenticated ? 'Continue to checkout' : 'Sign in and check out' }}
                </VBtn>
            </VCardActions>
        </VCard>
    </VDialog>
</template>

<style scoped lang="scss">
@use "@styles/marketing" as mk;

.psb__title { padding: 20px 24px 4px; font-weight: 700; }
.psb__lead { margin: 0 0 16px; color: mk.ink(70%); }

.psb__sizes {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
    gap: 12px;
}

.psb__size {
    display: flex;
    flex-direction: column;
    gap: 4px;
    padding: 16px;
    text-align: left;
    border: 1px solid mk.ink(16%);
    border-radius: 12px;
    background: var(--vx-white);
    color: var(--vx-ink);
    cursor: pointer;
    transition: border-color 0.15s ease, box-shadow 0.15s ease;

    &:hover { border-color: color-mix(in srgb, mk.$mint-on-light 60%, transparent); }
    &:focus-visible { outline: 2px solid var(--vx-mint-strong); outline-offset: 2px; }
}

.psb__size--on {
    border-color: mk.$mint-on-light;
    box-shadow: 0 0 0 1px mk.$mint-on-light;
}

.psb__name { font-size: 0.8rem; font-weight: 700; letter-spacing: 0.06em; text-transform: uppercase; }
.psb__price { font-size: 1.6rem; font-weight: 700; line-height: 1.2; }
.psb__per { font-size: 0.85rem; font-weight: 400; color: mk.ink(60%); }
.psb__spec { font-size: 0.85rem; color: mk.ink(75%); }
.psb__note { margin: 16px 0 0; font-size: 0.85rem; color: mk.ink(70%); }
.psb__actions { padding: 0 24px 20px; justify-content: flex-end; }

// The page is light, so the filled checkout button is ink rather than the light theme's brown.
.psb__actions :deep(.v-btn--variant-flat:not(.v-btn--disabled)) {
    background-color: var(--vx-ink) !important;
    color: var(--vx-cream) !important;
}
</style>
