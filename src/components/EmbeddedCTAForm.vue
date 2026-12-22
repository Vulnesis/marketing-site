<script setup lang="ts">
import { useGA4 } from '@/shared/ga4-client'
import { useTheme } from 'vuetify'
import disposable from 'disposable-email'
import providers from 'email-providers/all.json'
import { default as axios } from 'axios'
import { DEMO_CTA_LABEL, DEMO_NEXT_STEPS, demoFailure } from '@shared/demo-request'

interface Props {
    title?: string
    subtitle?: string
    ctaText?: string
    variant?: 'primary' | 'secondary' | 'gradient'

    /** Lead source tag sent to /api/demo-request and on the demo_request events (e.g. 'homepage', 'reseller-eoi', 'pricing-oem-cspm'). */
    source?: string

    /** Optional message to seed the textarea with (e.g. which product the lead clicked). */
    prefillMessage?: string

    /** Override the post-submit "what happens next" steps. */
    successSteps?: string[]
}

const props = withDefaults(defineProps<Props>(), {
    title: 'See Vulnesis on your own data',
    subtitle: 'Tell us about your estate and we will set up a call',
    ctaText: DEMO_CTA_LABEL,
    variant: 'primary',
    source: 'product-page',
    prefillMessage: '',
    successSteps: () => [...DEMO_NEXT_STEPS],
})

const theme = useTheme()
const ga4 = useGA4()

// Form state
const formData = ref({
    email: '',
    timezone: '',
    message: '',
})

const loading = ref(false)
const success = ref(false)
const emailError = ref('')
const error = ref('')

// Seed / refresh the message when the parent sets product context.
watchEffect(() => {
    if (props.prefillMessage) formData.value.message = props.prefillMessage
})

// Timezone options
type TimezoneOption = { value: string; label: string }

const getTimezoneLabel = (tz: string): string => {
    try {
        const now = new Date()

        const parts = new Intl.DateTimeFormat('en-US', {
            timeZone: tz,
            hour: '2-digit',
            minute: '2-digit',
            timeZoneName: 'short',
        }).formatToParts(now)

        const city = tz.split('/')[1]?.replace('_', ' ') ?? tz
        const tzName = parts.find(p => p.type === 'timeZoneName')?.value ?? ''
        
        return `${city} (${tzName})`
    } catch {
        return tz
    }
}

const timezones: TimezoneOption[] = (
    typeof Intl.supportedValuesOf === 'function'
        ? Intl.supportedValuesOf('timeZone')
        : [
            'America/New_York',
            'America/Chicago',
            'America/Denver',
            'America/Los_Angeles',
            'America/Toronto',
            'America/Vancouver',
            'Europe/London',
            'Europe/Paris',
            'Europe/Berlin',
            'Europe/Amsterdam',
            'Europe/Stockholm',
            'Asia/Tokyo',
            'Asia/Singapore',
            'Asia/Dubai',
            'Australia/Sydney',
            'Australia/Melbourne',
        ]
).map(tz => ({ value: tz, label: getTimezoneLabel(tz) }))

// Email validation
const emailProviderDomains: string[] = Array.isArray(providers) ? providers : Object.values(providers)

const validateBusinessEmail = (email: string): string | null => {
    if (!email) return 'Enter your email address'
    const domain = email.split('@')[1]?.toLowerCase()
    if (!domain) return 'Invalid email format'
    if (!disposable.validate(domain)) {
        return 'Please use your business email address, not a disposable email service'
    }
    if (emailProviderDomains.includes(domain)) {
        return 'Please use your business email address instead of a personal email provider'
    }
    
    return null
}

// Form submission
const submitForm = async (): Promise<void> => {
    error.value = ''
    emailError.value = validateBusinessEmail(formData.value.email) ?? ''
    if (emailError.value) return
    
    loading.value = true

    // Which page and form produced the lead, on every demo event.
    const leadParams = { event_category: 'conversion', source: props.source, page_location: window.location.href }

    // axios throws on any status outside 2xx, so a refusal is read from the error (demoFailure).
    try {
        await axios.post('/api/demo-request', {
            email: formData.value.email,
            timezone: formData.value.timezone,
            message: formData.value.message,
            source: props.source,
        })

        ga4.trackConversion('demo_request_submitted', undefined, 'USD', leadParams)
        ga4.trackEvent('form_submit', { form_id: 'demo_request', source: props.source, page_location: leadParams.page_location })
        success.value = true
        formData.value = { email: '', timezone: '', message: '' }
    } catch (err) {
        if (import.meta.env.DEV) console.error('Error submitting form:', err)
        const failure = demoFailure(err)

        error.value = failure.message
        ga4.trackEvent('demo_request_failed', { ...leadParams, reason: failure.reason })
    } finally {
        loading.value = false
    }
}
</script>

<template>
    <div
        class="embedded-cta-form"
        :class="`variant-${variant}`"
    >
        <VContainer>
            <div class="cta-content">
                <div class="cta-header text-center mb-8">
                    <h2 class="cta-title mb-4">
                        {{ title }}
                    </h2>
                    <p class="cta-subtitle">
                        {{ subtitle }}
                    </p>
                </div>
                
                <VRow justify="center">
                    <VCol
                        cols="12"
                        md="8"
                        lg="6"
                    >
                        <VCard 
                            class="form-card" 
                            :class="{ 'success-state': success }"
                            elevation="12"
                        >
                            <VCardText class="pa-8">
                                <div
                                    v-if="!success"
                                    class="form-content"
                                >
                                    <VForm @submit.prevent="submitForm">
                                        <VTextField
                                            v-model="formData.email"
                                            label="Business email address"
                                            type="email"
                                            required
                                            :error-messages="emailError ? [emailError] : []"
                                            variant="outlined"
                                            prepend-inner-icon="mdi-email"
                                            class="mb-4"
                                            :disabled="loading"
                                        />
                                        
                                        <VAutocomplete
                                            v-model="formData.timezone"
                                            :items="timezones"
                                            item-title="label"
                                            item-value="value"
                                            label="Your time zone (optional)"
                                            variant="outlined"
                                            prepend-inner-icon="mdi-clock"
                                            class="mb-4"
                                            :disabled="loading"
                                        />
                                        
                                        <VTextarea
                                            v-model="formData.message"
                                            label="Tell us about your security challenges (optional)"
                                            placeholder="Current tools, team size, compliance requirements..."
                                            variant="outlined"
                                            rows="3"
                                            prepend-inner-icon="mdi-message-text"
                                            class="mb-4"
                                            :disabled="loading"
                                        />
                                        
                                        <VAlert
                                            v-if="error"
                                            type="error"
                                            variant="tonal"
                                            class="mb-4"
                                        >
                                            {{ error }}
                                        </VAlert>
                                        
                                        <VBtn
                                            color="primary"
                                            size="large"
                                            :loading="loading"
                                            :disabled="!formData.email"
                                            block
                                            class="cta-submit-btn"
                                            @click="submitForm"
                                        >
                                            {{ ctaText }}
                                        </VBtn>
                                        
                                        <div class="form-footer mt-4 text-center">
                                            <div class="trust-indicators mb-2">
                                                <VIcon
                                                    size="small"
                                                    color="success"
                                                    class="me-2"
                                                >
                                                    mdi-check-circle
                                                </VIcon>
                                                <span class="text-sm">Expert-guided setup</span>
                                                <VIcon
                                                    size="small"
                                                    color="success"
                                                    class="me-2 ms-4"
                                                >
                                                    mdi-check-circle
                                                </VIcon>
                                                <span class="text-sm">Customisable policies</span>
                                            </div>
                                            <p class="text-xs text-medium-emphasis">
                                                Our team will contact you to discuss your requirements and schedule a personalised demo.
                                            </p>
                                        </div>
                                    </VForm>
                                </div>
                                
                                <div
                                    v-else
                                    class="success-content text-center"
                                >
                                    <div class="success-animation mb-4">
                                        <VIcon
                                            size="64"
                                            color="success"
                                        >
                                            mdi-check-circle
                                        </VIcon>
                                    </div>
                                    <h3 class="success-title mb-3">
                                        Request received
                                    </h3>
                                    <p class="success-message mb-4">
                                        Thank you for your interest in Vulnesis. Our security experts will 
                                        contact you to discuss your requirements.
                                    </p>
                                    <div class="next-steps">
                                        <p class="text-sm text-medium-emphasis mb-3">
                                            What happens next:
                                        </p>
                                        <div class="steps-list">
                                            <div
                                                v-for="(step, i) in successSteps"
                                                :key="step"
                                                class="step-item"
                                            >
                                                <VIcon
                                                    size="small"
                                                    color="primary"
                                                    class="me-2"
                                                >
                                                    {{ `mdi-numeric-${i + 1}-circle` }}
                                                </VIcon>
                                                <span class="text-sm">{{ step }}</span>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </VCardText>
                        </VCard>
                    </VCol>
                </VRow>
            </div>
        </VContainer>
    </div>
</template>

<style lang="scss" scoped>
@use "@styles/marketing" as mk;

.embedded-cta-form {
    padding: 4rem 0;
    position: relative;
    overflow: hidden;
    
    &.variant-primary {
        background: linear-gradient(135deg, 
            color-mix(in srgb, mk.$mint-on-light 8%, transparent) 0%, 
            var(--vx-white) 50%,
            mk.mint(5%) 100%);
    }
    
    &.variant-secondary {
        background: linear-gradient(135deg, 
            mk.mint(8%) 0%, 
            var(--vx-white) 50%,
            color-mix(in srgb, mk.$mint-on-light 5%, transparent) 100%);
    }
    
    &.variant-gradient {
        background: linear-gradient(135deg, 
            color-mix(in srgb, mk.$mint-on-light 12%, transparent) 0%, 
            mk.mint(8%) 50%,
            var(--vx-white) 100%);
    }
    
    &::before {
        content: '';
        position: absolute;
        top: -50%;
        left: -50%;
        width: 200%;
        height: 200%;
        background: radial-gradient(circle at center, 
            color-mix(in srgb, mk.$mint-on-light 3%, transparent) 0%, 
            transparent 70%);
        animation: rotate 20s linear infinite;
        z-index: 0;
    }
    
    .cta-content {
        position: relative;
        z-index: 1;
    }
    
    .cta-title {
        font-size: clamp(2rem, 4vw, 2.5rem);
        font-weight: 700;
        color: var(--vx-ink);
        line-height: 1.2;
    }
    
    .cta-subtitle {
        font-size: 1.125rem;
        color: mk.ink(70%);
        max-width: 500px;
        margin: 0 auto;
        line-height: 1.5;
    }
    
    .form-card {
        border-radius: 16px;
        backdrop-filter: blur(10px);
        background: color-mix(in srgb, var(--vx-white) 98%, transparent);
        border: 1px solid mk.ink(10%);
        transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
        
        &:hover {
            transform: translateY(-4px);
            box-shadow: 0 20px 60px color-mix(in srgb, mk.$mint-on-light 15%, transparent) !important;
        }
        
        &.success-state {
            border-color: color-mix(in srgb, var(--vx-mint-light) 30%, transparent);
            background: color-mix(in srgb, var(--vx-mint-light) 2%, transparent);
        }
    }
    
    // A filled primary button on a light ground is ink, not the light theme's brown.
    .cta-submit-btn:not(.v-btn--disabled) {
        background-color: var(--vx-ink) !important;
        color: var(--vx-cream) !important;
    }

    .cta-submit-btn {
        font-size: 1.1rem;
        font-weight: 600;
        text-transform: none;
        border-radius: 8px;
        padding: 16px;
        letter-spacing: 0;
        transition: all 0.3s ease;
        
        &:hover {
            transform: translateY(-2px);
            box-shadow: 0 8px 24px color-mix(in srgb, mk.$mint-on-light 30%, transparent);
        }
    }
    
    .trust-indicators {
        display: flex;
        align-items: center;
        justify-content: center;
        flex-wrap: wrap;
        gap: 4px;
        
        .text-sm {
            font-size: 0.875rem;
            color: mk.ink(80%);
        }
    }
    
    .success-animation {
        animation: bounceIn 0.6s ease-out;
    }
    
    .success-title {
        font-size: 1.5rem;
        font-weight: 600;
        // Success green darkened for text on the white card.
        color: color-mix(in srgb, var(--vx-mint-light) 55%, var(--vx-ink));
    }
    
    .success-message {
        color: mk.ink(80%);
        line-height: 1.6;
    }
    
    .steps-list {
        display: flex;
        flex-direction: column;
        gap: 8px;
        max-width: 300px;
        margin: 0 auto;
        
        .step-item {
            display: flex;
            align-items: center;
            text-align: left;
            
            .text-sm {
                color: mk.ink(70%);
            }
        }
    }
}

@keyframes rotate {
    from { transform: rotate(0deg); }
    to { transform: rotate(360deg); }
}

@keyframes bounceIn {
    0% {
        transform: scale(0.3);
        opacity: 0;
    }
    50% {
        transform: scale(1.05);
    }
    70% {
        transform: scale(0.9);
    }
    100% {
        transform: scale(1);
        opacity: 1;
    }
}

.text-xs {
    font-size: 0.75rem;
}

.text-sm {
    font-size: 0.875rem;
}
</style>
