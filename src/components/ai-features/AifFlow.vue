<script setup lang="ts">
// A left-to-right diagram on a dark panel: boxes joined by arrows, stacked on a
// narrow screen. A step may be several boxes on top of each other.
import AifArrow from './AifArrow.vue'
import AifNode, { type FlowNode } from './AifNode.vue'

export interface FlowStep {
    nodes: FlowNode[]

    /** Width relative to the other steps. */
    grow?: number
}

defineProps<{ label: string, steps: FlowStep[] }>()
</script>

<template>
    <div
        role="group"
        :aria-label="label"
        class="flow-panel"
    >
        <div class="flow">
            <template
                v-for="(s, i) in steps"
                :key="i"
            >
                <AifArrow v-if="i > 0" />
                <div
                    class="flow__step"
                    :style="{ '--grow': s.grow ?? 1 }"
                >
                    <AifNode
                        v-for="n in s.nodes"
                        :key="n.title"
                        :node="n"
                        class="flow__node"
                    />
                </div>
            </template>
        </div>
        <slot />
    </div>
</template>

<style scoped lang="scss">
@use "@styles/marketing" as mk;

.flow-panel {
    display: flex;
    flex-direction: column;
    gap: 24px;
    padding: 32px;
    border: 1px solid var(--vx-mint-20);
    border-radius: 20px;
    background: var(--vx-ink-2);
    color: var(--vx-bone);

    @media (max-width: mk.$bp-sm) { padding: 18px; }
}

.flow {
    display: flex;
    align-items: stretch;
    gap: 12px;

    @media (max-width: mk.$bp-md) { flex-direction: column; }
}

.flow__step {
    display: flex;
    flex: var(--grow) 1 0;
    flex-direction: column;
    gap: 12px;
    min-width: 0;

    @media (max-width: mk.$bp-md) { flex: none; }
}

.flow__node { flex: 1 1 auto; }
</style>
