<script setup lang="ts">
import { useVdbConsoleStore } from '@/stores/vdb-console'
import { useGA4 } from '@shared/ga4-client'
import { computed, ref, watch } from 'vue'
import VxNotice from '@/components/kit/VxNotice.vue'
import VdbSignInPrompt from '@/components/vdb-console/VdbSignInPrompt.vue'

// The KEV download configurator. Vulnesis KEV is always in the file; the two
// authority catalogues, CISA KEV and ENISA's EU KEV, are opt-in so a single
// download can be the complete known-exploited picture or just the entries the
// authorities have not reached. VulnCheck KEV is deliberately not an option:
// it is a vendor catalogue that carries all of CISA plus its own additions, so
// it belongs with VulnCheck, and the dialog points there instead.
//
// Built on the same skeleton as the product's other dialogs (TriageDialog):
// VDialog > VCard > title with close, body, VCardActions with a text Cancel
// and a flat primary action. The feed is public and states its licence.

type KevFormat = 'csv' | 'json'

const props = withDefaults(defineProps<{
    modelValue: boolean
    format?: KevFormat
    /** Where the download was launched from, for analytics. */
    origin?: string
}>(), {
    format: 'csv',
    origin: 'kev_dialog',
})

const emit = defineEmits<{
    (e: 'update:modelValue', value: boolean): void
}>()

const KEV_API_BASE = '/api/vdb/v2/vulnetix-kev'
const VULNCHECK_KEV_URL = 'https://vulncheck.com/kev'

// VCheckboxBtn's model is untyped, so the bare `model-value` attribute the
// lint shorthand rule wants arrives as "" and renders unchecked. A named
// constant keeps the row visibly ticked.
const ALWAYS_INCLUDED = true

const FORMAT_OPTIONS: { title: string, value: KevFormat }[] = [
    { title: 'CSV', value: 'csv' },
    { title: 'JSON', value: 'json' },
]

const vdbStore = useVdbConsoleStore()
const ga4 = useGA4()

const format = ref<KevFormat>(props.format)
const includeCisa = ref(true)
const includeEnisa = ref(true)
const downloading = ref(false)
const errored = ref(false)
const copied = ref(false)

watch(() => props.format, value => { format.value = value })
watch(() => props.modelValue, open => {
    if (open) {
        errored.value = false
        copied.value = false
    }
})

function close(): void {
    emit('update:modelValue', false)
}

const includes = computed<string[]>(() => {
    const out: string[] = []
    if (includeCisa.value) out.push('cisa')
    if (includeEnisa.value) out.push('enisa')

    return out
})

const fileName = computed(() => `${['vulnetix-kev', ...includes.value].join('-')}.${format.value}`)

const requestUrl = computed(() => {
    const params = new URLSearchParams()
    if (format.value === 'csv') params.set('format', 'csv')
    if (includes.value.length) params.set('include', includes.value.join(','))
    const qs = params.toString()

    return qs ? `${KEV_API_BASE}?${qs}` : KEV_API_BASE
})

const cliCommand = computed(() => {
    const flags = includes.value.map(s => ` --include-${s}`).join('')

    return format.value === 'csv'
        ? `vulnesis vdb kev download${flags}`
        : `vulnesis vdb kev list --source vulnetix${flags} -o vulnetix-kev.json`
})

async function download(): Promise<void> {
    errored.value = false
    downloading.value = true

    try {
        if (!vdbStore.token) {
            const ok = await vdbStore.fetchToken()
            if (!ok || !vdbStore.token) {
                errored.value = true

                return
            }
        }

        const resp = await fetch(requestUrl.value, {
            headers: { Authorization: `Bearer ${vdbStore.token}` },
        })

        if (!resp.ok) {
            errored.value = true

            return
        }

        // KEV data is public. A plan-lock marker is a JSON body on a 200, so a
        // "CSV" that arrives as JSON, or JSON that says planLocked, is an
        // outage rather than a file.
        const contentType = resp.headers.get('content-type') ?? ''
        if (format.value === 'csv' && contentType.includes('json')) {
            errored.value = true

            return
        }
        if (format.value === 'json') {
            const peek = await resp.clone().json().catch(() => null) as { planLocked?: boolean } | null
            if (peek?.planLocked === true) {
                errored.value = true

                return
            }
        }

        const blob = await resp.blob()
        const objectUrl = URL.createObjectURL(blob)
        const a = document.createElement('a')

        a.href = objectUrl
        a.download = fileName.value
        document.body.appendChild(a)
        a.click()
        document.body.removeChild(a)
        URL.revokeObjectURL(objectUrl)

        ga4.trackInteraction('vulnetix_kev_download', 'conversion',
            `${props.origin}_${format.value}_${includes.value.join('+') || 'vulnetix'}`)
        close()
    }
    catch {
        errored.value = true
    }
    finally {
        downloading.value = false
    }
}

async function copyCli(): Promise<void> {
    await navigator.clipboard.writeText(cliCommand.value)
    copied.value = true
    ga4.trackInteraction('vulnetix_kev_cli_copy', 'engagement', props.origin)
    window.setTimeout(() => { copied.value = false }, 1800)
}
</script>

<template>
    <VDialog
        :model-value="modelValue"
        max-width="620"
        @update:model-value="emit('update:modelValue', $event)"
    >
        <VCard>
            <VCardTitle class="d-flex align-center justify-space-between">
                <span>Download the KEV catalogue</span>
                <VBtn
                    icon="mdi-close"
                    variant="text"
                    size="small"
                    @click="close"
                />
            </VCardTitle>

            <VCardText>
                <p class="text-body-2 text-medium-emphasis mb-3">
                    Vulnesis KEV is always included. Add the authority catalogues and one file carries
                    everything known to be exploited. A CVE appears once per catalogue that lists it,
                    and every row carries a <code>source</code> column.
                </p>

                <VdbSignInPrompt
                    v-if="vdbStore.signInRequired"
                    action="download the KEV catalogue"
                    dense
                    class="mb-3"
                />
                <VxNotice
                    v-else-if="errored"
                    tone="error"
                    dense
                    class="mb-3"
                >
                    Couldn't reach the VDB API. Try again in a moment.
                </VxNotice>

                <VList
                    border
                    rounded
                    lines="two"
                    density="comfortable"
                    class="py-0 mb-3"
                >
                    <VListItem
                        title="Vulnesis KEV"
                        subtitle="Evidence-backed entries the authority lists have not reached. Always included."
                    >
                        <template #prepend>
                            <VCheckboxBtn
                                :model-value="ALWAYS_INCLUDED"
                                disabled
                                color="primary"
                            />
                        </template>
                    </VListItem>
                    <VDivider />
                    <VListItem
                        title="CISA KEV"
                        subtitle="Binding due dates and required actions."
                        @click="includeCisa = !includeCisa"
                    >
                        <template #prepend>
                            <VCheckboxBtn
                                :model-value="includeCisa"
                                color="primary"
                            />
                        </template>
                    </VListItem>
                    <VDivider />
                    <VListItem
                        title="ENISA EU KEV"
                        subtitle="The European Union vulnerability database's exploited list."
                        @click="includeEnisa = !includeEnisa"
                    >
                        <template #prepend>
                            <VCheckboxBtn
                                :model-value="includeEnisa"
                                color="primary"
                            />
                        </template>
                    </VListItem>
                </VList>

                <p class="text-caption text-medium-emphasis mb-4">
                    VulnCheck KEV is not offered here. It carries all of CISA plus its own additions,
                    so it is not an authority for this list; take it from
                    <a
                        :href="VULNCHECK_KEV_URL"
                        target="_blank"
                        rel="noopener noreferrer"
                    >vulncheck.com/kev</a>.
                </p>

                <div class="d-flex align-center flex-wrap ga-3 mb-3">
                    <VSelect
                        v-model="format"
                        :items="FORMAT_OPTIONS"
                        label="Format"
                        density="compact"
                        variant="outlined"
                        hide-details
                        class="kev-dl__format"
                    />
                    <span class="text-caption text-medium-emphasis text-truncate">
                        {{ fileName }}
                    </span>
                </div>

                <div class="d-flex align-center ga-3">
                    <VBtn
                        variant="tonal"
                        color="primary"
                        :prepend-icon="copied ? 'mdi-check' : 'mdi-content-copy'"
                        @click="copyCli"
                    >
                        {{ copied ? 'Copied' : 'Copy CLI command' }}
                    </VBtn>
                    <code class="kev-dl__cmd text-caption text-medium-emphasis text-truncate">
                        {{ cliCommand }}
                    </code>
                </div>

                <p class="text-caption text-medium-emphasis mt-4 mb-0">
                    Free, Apache-2.0 licensed, updated every 24 hours.
                    Every response carries <code>X-Data-License: Apache-2.0</code>.
                </p>
            </VCardText>

            <VCardActions>
                <VSpacer />
                <VBtn
                    variant="text"
                    @click="close"
                >
                    Cancel
                </VBtn>
                <VBtn
                    color="primary"
                    variant="flat"
                    :loading="downloading"
                    prepend-icon="mdi-download"
                    @click="download"
                >
                    Download {{ format.toUpperCase() }}
                </VBtn>
            </VCardActions>
        </VCard>
    </VDialog>
</template>

<style scoped>
.kev-dl__format {
    flex: 0 0 160px;
    max-width: 160px;
}

.kev-dl__cmd {
    min-width: 0;
    background: none;
    padding: 0;
}
</style>
