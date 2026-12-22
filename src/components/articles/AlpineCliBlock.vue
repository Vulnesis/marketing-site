<script setup lang="ts">
import { computed } from 'vue'

const props = defineProps<{
    command: string
    prompt?: string
    caption?: string
}>()

const prompt = computed(() => props.prompt ?? '$')
</script>

<template>
    <div
        class="alpine-cli"
        role="figure"
        :aria-label="props.caption ?? 'shell command'"
    >
        <div class="alpine-cli__chrome">
            <span class="alpine-cli__dot alpine-cli__dot--red" />
            <span class="alpine-cli__dot alpine-cli__dot--amber" />
            <span class="alpine-cli__dot alpine-cli__dot--green" />
            <span
                v-if="props.caption"
                class="alpine-cli__caption"
            >{{ props.caption }}</span>
        </div>
        <pre class="alpine-cli__body"><span class="alpine-cli__prompt">{{ prompt }}</span> <span class="alpine-cli__cmd">{{ props.command }}</span></pre>
    </div>
</template>

<style scoped lang="scss">
@use "@styles/marketing" as mk;

.alpine-cli {
    background: var(--vx-ink);
    border: 1px solid mk.mint(22%);
    border-radius: 10px;
    overflow: hidden;
    font-family: mk.$mono;
    color: var(--vx-bone);

    &__chrome {
        display: flex;
        align-items: center;
        gap: .4rem;
        padding: .55rem .85rem;
        background: color-mix(in srgb, var(--vx-white) 3%, transparent);
        border-bottom: 1px solid color-mix(in srgb, var(--vx-white) 6%, transparent);
    }

    &__dot {
        display: inline-block;
        width: 10px;
        height: 10px;
        border-radius: 999px;

        &--red    { background: mk.bone(30%); }
        &--amber  { background: mk.bone(30%); }
        &--green  { background: mk.bone(30%); }
    }

    &__caption {
        margin-left: .6rem;
        font-size: .72rem;
        letter-spacing: .08em;
        text-transform: uppercase;
        color: color-mix(in srgb, var(--vx-white) 55%, transparent);
    }

    &__body {
        padding: .85rem 1rem;
        margin: 0;
        font-size: .88rem;
        line-height: 1.5;
        white-space: pre-wrap;
        word-break: break-word;
    }

    &__prompt {
        color: var(--vx-mint);
        user-select: none;
        margin-right: .35rem;
    }

    &__cmd {
        color: var(--vx-bone);
    }
}
</style>
