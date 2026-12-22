<script setup lang="ts">
// The choice for a package Safe Harbour has no versions for (a private Go module
// at a pseudo-version, say): keep it as it is, give a version by hand, or leave
// it out of the pull request. A version typed by hand is checked by the server
// when the field loses focus; the words of the answer are manualCheckText in
// src/shared/manifest-curator/list.ts, and unknown is never called cleared.
import { computed, ref, watch } from 'vue'
import VxField from '@/components/kit/VxField.vue'
import VxSegmented from '@/components/kit/VxSegmented.vue'
import VxStatusPill from '@/components/kit/VxStatusPill.vue'
import type { VxTone } from '@/components/kit/VxStatusPill.vue'
import { manualCheckText } from '@/shared/manifest-curator/list'
import type { ManualVersion, NoVersionChoice } from '@/shared/manifest-curator/types'

const props = defineProps<{
    name: string
    ecosystem: string
    installed: string
    choice: NoVersionChoice
    manual?: ManualVersion
}>()

const emit = defineEmits<{ choose: [NoVersionChoice], manual: [typed: string] }>()

const OPTIONS: { value: NoVersionChoice, label: string }[] = [
    { value: 'keep', label: 'Keep as is' },
    { value: 'manual', label: 'Enter a version' },
    { value: 'out', label: 'Leave out of this pull request' },
]

const typed = ref(props.manual?.typed ?? '')
const checking = ref(false)

watch(() => props.manual, m => {
    checking.value = false
    if (m && m.typed !== typed.value) typed.value = m.typed
})

const submit = (): void => {
    if ((props.manual?.typed ?? '') === typed.value.trim()) return
    checking.value = !!typed.value.trim()
    emit('manual', typed.value)
}

const check = computed(() => manualCheckText(props.manual))
const TONES: Record<string, VxTone> = { ok: 'ok', warn: 'warn', bad: 'err', mute: 'muted' }

const isGo = computed(() => props.ecosystem === 'golang' || props.ecosystem === 'go')
const fieldId = computed(() => `cu-nover-${props.name.replace(/[^A-Za-z0-9_-]/g, '-')}`)

const outcome = computed<string>(() => {
    if (props.choice === 'keep') return 'The manifest keeps this line unchanged.'
    if (props.choice === 'out') return 'This package is not touched and is listed as held back in the pull request body.'

    return props.manual?.version
        ? `${props.manual.version} is written to the manifest${props.manual.version !== props.manual.typed ? ` (from ${props.manual.typed})` : ''}.`
        : 'Type a version and leave the field to check it.'
})
</script>

<template>
    <div class="cu-nover">
        <VxSegmented
            :model-value="choice"
            :options="OPTIONS"
            :aria-label="`What to do with ${name}`"
            radio
            size="sm"
            @update:model-value="v => emit('choose', v)"
        />
        <div
            v-if="choice === 'manual'"
            class="cu-nover__field"
        >
            <VxField
                :label="isGo ? 'Version, tag or commit' : 'Version'"
                :control-id="fieldId"
                :hint="isGo ? 'A commit is resolved through the Go module proxy' : ''"
            >
                <VTextField
                    :id="fieldId"
                    v-model="typed"
                    :placeholder="isGo ? 'v1.2.0 or a commit SHA' : installed"
                    density="compact"
                    variant="outlined"
                    hide-details
                    autocomplete="off"
                    spellcheck="false"
                    class="cu-nover__input"
                    @blur="submit"
                    @keydown.enter.prevent="submit"
                />
            </VxField>
            <p
                v-if="checking"
                class="cu-nover__muted"
                role="status"
            >
                Checking in Vulnesis VDB…
            </p>
            <p
                v-else-if="check"
                class="cu-nover__check"
                role="status"
            >
                <VxStatusPill
                    :tone="TONES[check.tone]"
                    :label="check.text"
                />
            </p>
        </div>
        <p class="cu-nover__muted">
            {{ outcome }}
        </p>
    </div>
</template>

<style scoped lang="scss">
.cu-nover { display: flex; flex-direction: column; gap: 12px; padding: 14px 16px; border: 1px solid var(--vx-warn-line); border-left-width: 4px; border-radius: 10px; background: var(--vx-warn-wash); }
.cu-nover__field { display: flex; flex-wrap: wrap; align-items: flex-end; gap: 10px 14px; }
.cu-nover__input { min-width: 260px; font-family: var(--font-mono); }
.cu-nover__muted { margin: 0; color: var(--vx-text); font-size: 0.84rem; }
.cu-nover__check { margin: 0; }
</style>
