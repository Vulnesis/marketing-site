<script setup lang="ts">
// The four GitHub rule layers, stacked as GitHub evaluates them: org policy bounds
// repository settings, which bound workflows, which pull actions. Picking a layer
// shows what it reads, the token it needs, four of its rules and the full list.
// Data: GH_LAYERS in @shared/github-scanning.
import { computed, ref } from 'vue'
import { GH_LAYERS, ghRule, ghRuleUrl, type GhRule } from '@shared/github-scanning'

const emit = defineEmits<{ (e: 'crossLink', target: string): void }>()

const selected = ref<number>(2)

const layer = computed(() => GH_LAYERS[selected.value])

const featured = computed<GhRule[]>(() => layer.value.featured.map(id => ghRule(id)).filter((x): x is GhRule => !!x))

const pick = (i: number): void => {
    selected.value = i
}
</script>

<template>
    <div class="ghl">
        <div
            class="ghl__stack"
            role="group"
            aria-label="GitHub layers"
        >
            <button
                v-for="(l, i) in GH_LAYERS"
                :key="l.key"
                type="button"
                class="ghl__layer"
                :class="{ 'is-on': selected === i }"
                :style="{ '--ghl-indent': `${i * 14}px` }"
                :aria-pressed="selected === i ? 'true' : 'false'"
                @click="pick(i)"
            >
                <span class="ghl__layer-text">
                    <span class="ghl__layer-name">{{ l.name }}</span>
                    <span class="ghl__layer-cmd">{{ l.command.replace('vulnesis ', '') }}</span>
                </span>
                <span class="ghl__count">{{ l.rules.length }}</span>
            </button>
            <p class="ghl__note">
                Stacked as GitHub evaluates them: org policy bounds repository settings, which bound workflows, which pull actions.
            </p>
        </div>

        <div
            class="ghl__panel"
            aria-live="polite"
        >
            <div class="ghl__panel-head">
                <h3 class="ghl__title">
                    {{ layer.name }}
                </h3>
                <code class="ghl__cmd">{{ layer.command }}</code>
            </div>
            <p class="ghl__reads">
                {{ layer.reads }}
            </p>
            <p class="ghl__token">
                <strong>Token: </strong>{{ layer.token }}
            </p>
            <div class="ghl__featured">
                <div
                    v-for="rule in featured"
                    :key="rule.id"
                    class="ghl__rule"
                >
                    <span class="ghl__rule-meta">
                        <span
                            class="ghl__sev"
                            :class="`sev-${rule.severity.toLowerCase()}`"
                        >{{ rule.severity }}</span>
                        <a
                            :href="ghRuleUrl(rule.id)"
                            target="_blank"
                            rel="noopener noreferrer"
                            @click="emit('crossLink', `docs_${rule.id.toLowerCase()}`)"
                        >{{ rule.id }}</a>
                    </span>
                    <span class="ghl__rule-title">{{ rule.title }}</span>
                </div>
            </div>
            <details class="ghl__all">
                <summary>All {{ layer.rules.length }} rules in this layer</summary>
                <ul>
                    <li
                        v-for="rule in layer.rules"
                        :key="rule.id"
                    >
                        <a
                            :href="ghRuleUrl(rule.id)"
                            target="_blank"
                            rel="noopener noreferrer"
                            @click="emit('crossLink', `docs_${rule.id.toLowerCase()}`)"
                        >{{ rule.id }}</a>
                        <span>{{ rule.title }}</span>
                    </li>
                </ul>
            </details>
        </div>
    </div>
</template>

<style scoped lang="scss">
@use "@styles/marketing" as mk;

.ghl {
    display: flex;
    flex-wrap: wrap;
    gap: 40px;
    align-items: flex-start;
    margin-top: 40px;
    text-align: left;
}

.ghl__stack {
    flex: 4 1 340px;
    min-width: 0;
    display: flex;
    flex-direction: column;
    gap: 10px;
}

.ghl__layer {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 16px;
    min-height: 76px;
    margin-left: var(--ghl-indent);
    width: calc(100% - var(--ghl-indent));
    padding: 14px 22px;
    border-radius: 12px;
    border: 1px solid var(--vx-border);
    background: var(--vx-white);
    color: var(--vx-ink);
    font: inherit;
    text-align: left;
    cursor: pointer;
    box-sizing: border-box;
    transition: background 0.2s, color 0.2s;

    &.is-on { background: var(--vx-ink); border-color: var(--vx-ink); color: var(--vx-white); }
    &:focus-visible { outline: 2px solid mk.$mint-on-light; outline-offset: 2px; }
}

.ghl__layer-text { display: flex; flex-direction: column; gap: 2px; }
.ghl__layer-name { font-size: 17px; font-weight: 500; }
.ghl__layer-cmd { font-family: mk.$mono; font-size: 12px; opacity: 0.75; }
.ghl__count { font-family: mk.$display; font-size: 40px; line-height: 1; }

.ghl__note { margin: 6px 2px 0; font-size: 13px; color: var(--vx-fg-muted); }

.ghl__panel {
    flex: 7 1 520px;
    min-width: 0;
    background: var(--vx-white);
    border: 1px solid var(--vx-border);
    border-radius: 16px;
    padding: 32px;
    display: flex;
    flex-direction: column;
    gap: 18px;
}

.ghl__panel-head {
    display: flex;
    justify-content: space-between;
    gap: 16px;
    flex-wrap: wrap;
    align-items: baseline;
}

.ghl__title { margin: 0; font-family: mk.$display; font-weight: 400; font-size: 32px; }

.ghl__cmd {
    font-family: mk.$mono;
    font-size: 13px;
    background: var(--vx-cream);
    padding: 4px 10px;
    border-radius: 6px;
}

.ghl__reads { margin: 0; color: var(--vx-fg-muted); }

.ghl__token {
    margin: 0;
    font-size: 14px;
    padding: 10px 14px;
    border-radius: 8px;
    background: var(--vx-sand-30);

    strong { font-weight: 600; }
}

.ghl__featured {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 12px;

    @media (max-width: mk.$bp-sm) { grid-template-columns: 1fr; }
}

.ghl__rule {
    border: 1px solid var(--vx-border);
    border-radius: 10px;
    padding: 14px 16px;
    display: flex;
    flex-direction: column;
    gap: 6px;
}

.ghl__rule-meta {
    display: flex;
    gap: 8px;
    align-items: center;

    a { font-family: mk.$mono; font-size: 12px; color: mk.$mint-on-light; }
}

.ghl__rule-title { font-size: 15px; }

.ghl__sev {
    font-family: mk.$mono;
    font-size: 11px;
    padding: 2px 8px;
    border-radius: 6px;
    color: var(--vx-ink);
}

.sev-critical { background: var(--vx-coral-30); }
.sev-high { background: var(--vx-sand-amber-15); }
.sev-medium { background: var(--vx-sand); }
.sev-low { background: var(--vx-cream); }

.ghl__all {
    border-top: 1px solid var(--vx-border);
    padding-top: 14px;

    summary { cursor: pointer; font-weight: 500; min-height: 32px; }

    ul {
        list-style: none;
        margin: 12px 0 0;
        padding: 0;
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 6px 24px;

        @media (max-width: mk.$bp-sm) { grid-template-columns: 1fr; }
    }

    li {
        display: flex;
        gap: 10px;
        font-size: 14px;
        align-items: baseline;
    }

    a { font-family: mk.$mono; font-size: 12px; flex: 0 0 auto; color: mk.$mint-on-light; }
}
</style>
