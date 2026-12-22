<script setup lang="ts">
// The Log4Shell record at three sizes, drawn to scale: a block's width is
// proportional to its bytes, so the default view is a sliver beside the raw
// record. The strip under it keeps all three on one scale.
import { RESPONSE_SIZES, formatBytes, scaledWidth, shareOfRaw, type ResponseSize } from '@shared/mcp-server-page'
import { computed, ref } from 'vue'

const emit = defineEmits<{ pick: [id: string] }>()

const FULL = 640

const selected = ref<number>(2)
const size = computed<ResponseSize>(() => RESPONSE_SIZES[selected.value])


const width = computed<number>(() => scaledWidth(size.value.bytes, FULL))
const label = computed<string>(() => `${size.value.label}: ${formatBytes(size.value.bytes)}, ${shareOfRaw(size.value.bytes)}% of the raw record. ${size.value.note}`)

const pick = (i: number): void => {
    selected.value = i
    emit('pick', RESPONSE_SIZES[i].id)
}
</script>

<template>
    <div class="rs">
        <div
            class="rs__seg"
            role="group"
            aria-label="Response size"
        >
            <button
                v-for="(s, i) in RESPONSE_SIZES"
                :key="s.id"
                type="button"
                :class="{ 'is-on': i === selected }"
                :aria-pressed="i === selected"
                @click="pick(i)"
            >
                {{ s.label }}
            </button>
        </div>
        <svg
            class="rs__svg"
            viewBox="0 0 640 330"
            role="img"
            :aria-label="label"
        >
            <rect
                class="rs__frame"
                x="0"
                y="0"
                width="640"
                height="200"
                rx="10"
            />
            <rect
                class="rs__block"
                x="0"
                y="0"
                :width="width"
                height="200"
                rx="10"
                :class="`rs__fill--${size.id}`"
                :style="{ width: `${width}px` }"
            />
            <text
                class="rs__hint"
                x="16"
                y="24"
            >area is proportional to bytes</text>
            <text
                class="rs__bytes"
                x="16"
                y="186"
            >{{ formatBytes(size.bytes) }}</text>

            <rect
                x="0"
                y="230"
                width="640"
                height="18"
                rx="4"
                class="rs__fill--raw"
                opacity=".25"
            />
            <rect
                x="0"
                y="230"
                :width="scaledWidth(RESPONSE_SIZES[1].bytes, FULL)"
                height="18"
                rx="4"
                class="rs__fill--full"
                opacity=".6"
            />
            <rect
                x="0"
                y="230"
                :width="scaledWidth(RESPONSE_SIZES[2].bytes, FULL)"
                height="18"
                rx="1"
                class="rs__fill--default"
            />
            <text
                x="0"
                y="272"
                class="rs__key rs__fill--raw"
            >raw {{ formatBytes(RESPONSE_SIZES[0].bytes) }}</text>
            <text
                x="230"
                y="272"
                class="rs__key rs__fill--full"
            >full detail {{ formatBytes(RESPONSE_SIZES[1].bytes) }}</text>
            <text
                x="460"
                y="272"
                class="rs__key rs__fill--default"
            >default {{ formatBytes(RESPONSE_SIZES[2].bytes) }}</text>
            <text
                class="rs__note"
                x="0"
                y="306"
            >{{ shareOfRaw(size.bytes) }}% of the raw record. {{ size.note }}</text>
        </svg>
    </div>
</template>

<style scoped lang="scss">
@use "@styles/marketing" as mk;

// Sits in an ink panel. Raw is the coral of a problem, full detail the amber of a
// warning, the default view mint.
.rs__seg {
    display: inline-flex;
    margin-bottom: 18px;
    border: 1px solid mk.bone(25%);
    border-radius: 10px;
    overflow: hidden;

    button {
        min-height: 44px;
        padding: 0 16px;
        border: 0;
        border-right: 1px solid mk.bone(18%);
        background: transparent;
        font-family: mk.$sans;
        font-size: 14px;
        font-weight: 600;
        color: var(--vx-cream);
        cursor: pointer;

        &:last-child { border-right: 0; }
        &:focus-visible { outline: 2px solid var(--vx-mint); outline-offset: -2px; }
        &.is-on { background: var(--vx-mint); color: var(--vx-ink); }
    }
}

.rs__svg { display: block; width: 100%; height: auto; overflow: visible; }
.rs__frame { fill: mk.bone(3%); stroke: mk.bone(14%); }
.rs__block { opacity: 0.85; transition: width 0.8s cubic-bezier(0.3, 0.7, 0.3, 1), fill 0.4s; }
.rs__fill--raw { fill: var(--vx-coral); }
.rs__fill--full { fill: var(--vx-sand-amber); }
.rs__fill--default { fill: var(--vx-mint); }
.rs__hint { font-family: mk.$mono; font-size: 11px; fill: mk.$on-dark-faint; }
.rs__bytes { font-family: mk.$mono; font-size: 13px; font-weight: 500; fill: var(--vx-white); }
.rs__key { font-family: mk.$mono; font-size: 11.5px; }
.rs__note { font-family: mk.$mono; font-size: 12px; fill: var(--vx-cream); }

@media (prefers-reduced-motion: reduce) {
    .rs__block { transition: none; }
}
</style>
