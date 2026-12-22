<script setup lang="ts">
import { default as axios } from 'axios'
import { onBeforeUnmount, onMounted, reactive, ref } from 'vue'
import SeoPageLayout from '@/components/SeoPageLayout.vue'

const TURNSTILE_SITE_KEY = (import.meta.env.VITE_TURNSTILE_SITE_KEY as string | undefined) || '1x00000000000000000000AA'
const TURNSTILE_SCRIPT_SRC = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit'
const REASON_MAX = 4000

declare global {
    interface Window {
        turnstile?: {
            render: (container: string | HTMLElement, opts: Record<string, unknown>) => string
            reset: (id?: string) => void
            remove: (id: string) => void
        }
    }
}

const state = reactive({
    email: '',
    reason: '',
    turnstileToken: '' as string,
    turnstileError: false,
    loading: false,
    success: false,
    error: '',
})

const turnstileContainer = ref<HTMLDivElement | null>(null)
let widgetId: string | null = null
let scriptEl: HTMLScriptElement | null = null

const isValidEmail = (e: string): boolean => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e.trim())

const renderWidget = (): void => {
    if (!window.turnstile || !turnstileContainer.value || widgetId !== null) return
    widgetId = window.turnstile.render(turnstileContainer.value, {
        sitekey: TURNSTILE_SITE_KEY,
        theme: 'auto',
        callback: (token: string) => {
            state.turnstileToken = token
            state.turnstileError = false
        },
        'error-callback': () => {
            state.turnstileError = true
            state.turnstileToken = ''
        },
        'expired-callback': () => {
            state.turnstileToken = ''
        },
        'timeout-callback': () => {
            state.turnstileToken = ''
        },
    })
}

onMounted(() => {
    if (window.turnstile) {
        renderWidget()
        
        return
    }
    scriptEl = document.createElement('script')
    scriptEl.src = TURNSTILE_SCRIPT_SRC
    scriptEl.async = true
    scriptEl.defer = true
    scriptEl.onload = renderWidget
    document.head.appendChild(scriptEl)
})

onBeforeUnmount(() => {
    if (widgetId && window.turnstile) {
        try { window.turnstile.remove(widgetId) } catch { /* ignore */ }
    }
    widgetId = null
})

const canSubmit = (): boolean => !state.loading && isValidEmail(state.email) && !!state.turnstileToken

const submit = async (): Promise<void> => {
    state.error = ''
    if (!isValidEmail(state.email)) {
        state.error = 'Please enter a valid email address.'
        
        return
    }
    if (!state.turnstileToken) {
        state.error = 'Please complete the challenge before submitting.'
        
        return
    }

    state.loading = true
    try {
        const resp = await axios.post('/api/newsletter/unsubscribe', {
            email: state.email.trim().toLowerCase(),
            reason: state.reason.trim().slice(0, REASON_MAX),
            turnstileToken: state.turnstileToken,
        }, { validateStatus: () => true })

        if (resp.status >= 200 && resp.status < 300) {
            state.success = true
            state.turnstileToken = ''
            
            return
        }

        const data = resp.data as { error?: string }

        state.error = data?.error === 'challenge_failed' || data?.error === 'challenge_expired'
            ? 'Your challenge expired. Please re-verify and try again.'
            : (data?.error || 'Something went wrong. Please try again.')

        if (window.turnstile && widgetId) {
            window.turnstile.reset(widgetId)
            state.turnstileToken = ''
        }
    } catch (e) {
        state.error = 'Network error. Please check your connection and try again.'
    } finally {
        state.loading = false
    }
}
</script>

<template>
    <SeoPageLayout
        title="Unsubscribe from founder emails | Vulnesis"
        description="Opt out of receiving emails sent personally by Vulnesis founders. No automation, no ESP, no notifications. Just human-sent messages, and a human-read opt-out list."
        keywords="unsubscribe, founder email, opt out, Vulnesis"
    >
        <section class="unsub-hero">
            <VContainer>
                <VRow justify="center">
                    <VCol
                        cols="12"
                        lg="8"
                        class="text-center"
                    >
                        <h1 class="hero-title mb-4">
                            We're sorry to see you go.
                        </h1>
                        <p class="hero-subtitle">
                            Tell us once, and a founder will personally take note.
                        </p>
                    </VCol>
                </VRow>
            </VContainer>
        </section>

        <section class="unsub-context-section">
            <VContainer>
                <VRow justify="center">
                    <VCol
                        cols="12"
                        md="10"
                        lg="8"
                    >
                        <div class="context-prose">
                            <p>
                                Our founders send every email straight from their own inboxes. We don't use a marketing
                                platform, we don't send automated emails from any of our products, and there are zero
                                email "notification" features anywhere on our roadmap.
                            </p>
                            <p>
                                We believe email is legacy technology for product automation. The last remaining valid
                                use case, in our view, is when a founder has something to say to someone who still
                                relies on email and types it themselves.
                            </p>
                            <p>
                                <strong>What is this opt-out, exactly?</strong> A list of email addresses, read by
                                founder eyes only. No software processes it. No system sends a "you have been
                                unsubscribed" confirmation email back to you. We just don't write to you again.
                            </p>
                            <p>
                                Humans occasionally make mistakes. If you received an email from us by error, we're
                                genuinely sorry, and grateful you took the time to land here.
                            </p>
                            <p>
                                We hope this list stays small. While this approach still scales, please take a moment
                                to tell us why you'd prefer not to hear from us. We read every line.
                            </p>
                        </div>
                    </VCol>
                </VRow>
            </VContainer>
        </section>

        <section class="unsub-form-section">
            <VContainer>
                <VRow justify="center">
                    <VCol
                        cols="12"
                        md="8"
                        lg="6"
                    >
                        <VCard
                            class="form-card"
                            :class="{ 'success-state': state.success }"
                            elevation="12"
                        >
                            <VCardText class="pa-8">
                                <div v-if="!state.success">
                                    <VForm @submit.prevent="submit">
                                        <VTextField
                                            v-model="state.email"
                                            label="Your email address"
                                            type="email"
                                            required
                                            variant="outlined"
                                            prepend-inner-icon="mdi-email"
                                            class="mb-4"
                                            :disabled="state.loading"
                                            autocomplete="email"
                                        />

                                        <VTextarea
                                            v-model="state.reason"
                                            label="Why shouldn't a founder reach out to you? (optional, but encouraged)"
                                            placeholder="The more honest, the better. We read every word."
                                            variant="outlined"
                                            rows="4"
                                            :counter="REASON_MAX"
                                            :maxlength="REASON_MAX"
                                            prepend-inner-icon="mdi-message-text"
                                            class="mb-4"
                                            :disabled="state.loading"
                                        />

                                        <div class="turnstile-wrap mb-4">
                                            <div ref="turnstileContainer" />
                                            <p
                                                v-if="state.turnstileError"
                                                class="text-caption text-error mt-2"
                                            >
                                                The challenge widget couldn't load. If this keeps happening,
                                                please email <a href="mailto:founders@vulnes.is">founders@vulnes.is</a>
                                                and we'll add you manually.
                                            </p>
                                        </div>

                                        <VAlert
                                            v-if="state.error"
                                            type="error"
                                            variant="tonal"
                                            class="mb-4"
                                        >
                                            {{ state.error }}
                                        </VAlert>

                                        <VBtn
                                            color="primary"
                                            size="large"
                                            type="submit"
                                            :loading="state.loading"
                                            :disabled="!canSubmit()"
                                            block
                                            class="submit-btn"
                                        >
                                            Add me to the opt-out list
                                        </VBtn>
                                    </VForm>
                                </div>

                                <div
                                    v-else
                                    class="success-content text-center"
                                >
                                    <VIcon
                                        size="56"
                                        color="primary"
                                        class="mb-4"
                                    >
                                        mdi-email-off-outline
                                    </VIcon>
                                    <h2 class="success-title mb-3">
                                        Thank you, sincerely.
                                    </h2>
                                    <p class="success-message mb-4">
                                        We're genuinely sorry to see you opt out, and just as genuinely
                                        grateful you told us why. Your address won't receive another
                                        founder email from us.
                                    </p>
                                    <p class="success-followup text-medium-emphasis">
                                        A founder will read your note. There's no further action needed
                                        from you and no confirmation email is on the way (we promise).
                                    </p>
                                </div>
                            </VCardText>
                        </VCard>
                    </VCol>
                </VRow>
            </VContainer>
        </section>

        <noscript>
            <VContainer class="text-center pa-8">
            <p>
            This page needs JavaScript to verify you're human. If you'd rather not enable it,
            please email <a href="mailto:founders@vulnes.is">founders@vulnes.is</a> and
            we'll add you to the opt-out list manually.
            </p>
            </VContainer>
        </noscript>
    </SeoPageLayout>
</template>

<style lang="scss" scoped>
@use "@styles/marketing" as mk;

.unsub-hero {
    padding: 6rem 0 2rem;
    background: linear-gradient(135deg,
        color-mix(in srgb, var(--vx-mint-strong) 5%, transparent) 0%,
        var(--vx-white) 60%,
        mk.mint(3%) 100%);

    .hero-title {
        font-size: clamp(2rem, 5vw, 3rem);
        font-weight: 700;
        color: var(--vx-ink);
        line-height: 1.2;
    }

    .hero-subtitle {
        font-size: clamp(1.05rem, 2vw, 1.2rem);
        color: var(--vx-fg-muted);
        max-width: 560px;
        margin: 0 auto;
        line-height: 1.6;
    }
}

.unsub-context-section {
    padding: 2rem 0 3rem;

    .context-prose p {
        font-size: 1rem;
        line-height: 1.7;
        color: mk.ink(85%);
        margin-bottom: 1rem;
    }
}

.unsub-form-section {
    padding: 0 0 6rem;

    .form-card {
        border-radius: 16px;
        background: color-mix(in srgb, var(--vx-white) 98%, transparent);
        border: 1px solid mk.ink(10%);
        transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);

        &.success-state {
            border-color: color-mix(in srgb, var(--vx-mint-strong) 30%, transparent);
            background: color-mix(in srgb, var(--vx-mint-strong) 2%, transparent);
        }
    }

    .turnstile-wrap {
        display: flex;
        flex-direction: column;
        align-items: center;
    }

    .submit-btn {
        font-size: 1.05rem;
        font-weight: 600;
        text-transform: none;
        border-radius: 8px;
        padding: 14px;
        letter-spacing: 0;
    }

    .success-title {
        font-size: 1.5rem;
        font-weight: 600;
        color: mk.$mint-on-light;
    }

    .success-message {
        color: mk.ink(90%);
        line-height: 1.6;
    }

    .success-followup {
        font-size: 0.9rem;
        line-height: 1.5;
    }
}

@include mk.vuetify-primary;
</style>
