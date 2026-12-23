<script setup lang="ts">
defineProps<{ caption: string, commands: string[] }>()
</script>

<template>
    <div class="term">
        <div class="term__bar">
            {{ caption }}
        </div>
        <pre class="term__body"><code><span
            v-for="c in commands"
            :key="c"
            class="term__line"
        ><span class="term__prompt">$</span> {{ c }}</span></code></pre>
    </div>
</template>

<style scoped lang="scss">
@use "@styles/marketing" as mk;

.term {
    overflow: hidden;
    border: 1px solid var(--vx-hairline-on-dark);
    border-radius: 12px;
    background: var(--vx-ink-3);
}

.term__bar {
    padding: 11px 18px;
    border-bottom: 1px solid var(--vx-hairline-on-dark);
    font-size: 13px;
    color: var(--vx-fg-on-dark-soft);
}

.term__body {
    margin: 0;
    padding: 16px 18px;
    overflow-x: auto;
    font-family: mk.$mono;
    font-size: 13px;
    line-height: 1.75;
    color: var(--vx-bone);

    code {
        padding: 0;
        background: none;
        color: inherit;
        font: inherit;
    }
}

.term__line { display: block; }

.term__prompt {
    color: var(--vx-mint);
    user-select: none;
}
</style>
