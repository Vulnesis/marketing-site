<script setup lang="ts">
import { packageFirewallEcosystems } from '@/shared/package-firewall-config'
import { packageFirewallQuickstarts, type PackageFirewallQuickstart } from '@/shared/package-firewall-quickstarts'
import { useGA4 } from '@shared/ga4-client'
import Prism from 'prismjs'
import 'prismjs/components/prism-bash'
import { computed, ref } from 'vue'
import MkBand from '@/components/marketing/mk-band.vue'
import { DOCS } from '@/shared/docs-links'
import type { BandTone } from '@shared/marketing-bands'

withDefaults(defineProps<{
    tone?: BandTone
    flush?: boolean
}>(), {
    tone: `cream`,
    flush: false,
})

const ga4 = useGA4()

interface QuickstartTab extends PackageFirewallQuickstart {
    name: string
    icon: string
    free: boolean
}

const tabs: QuickstartTab[] = packageFirewallQuickstarts.map(quickstart => {
    const ecosystem = packageFirewallEcosystems.find(e => e.id === quickstart.id)

    return {
        ...quickstart,
        name: quickstart.title ?? ecosystem?.name ?? quickstart.id,
        icon: ecosystem?.icon ?? 'mdi-package-variant-closed',
        free: ecosystem?.free ?? false,
    }
})

const tierGroups: { id: string; label: string; tabs: QuickstartTab[] }[] = [
    { id: 'free', label: 'Free on every plan', tabs: tabs.filter(t => t.free) },
    { id: 'addon', label: 'Package Firewall add-on', tabs: tabs.filter(t => !t.free) },
]

const selectedEcosystem = ref<string>('npm')
const copied = ref(false)

const activeTab = computed<QuickstartTab>(() =>
    tabs.find(t => t.id === selectedEcosystem.value) ?? tabs[0],
)

// trusted static: Prism output for the authored tab snippets, bound with v-html. Prism encodes the text it wraps.
const highlightedCode = computed<string>(() => {
    const tab = activeTab.value
    const grammar = Prism.languages[tab.lang] ?? Prism.languages.bash

    return Prism.highlight(tab.code, grammar, tab.lang)
})

const selectEcosystem = (id: string): void => {
    selectedEcosystem.value = id
    ga4.trackInteraction('select_firewall_quickstart', 'engagement', id)
}

const copyCode = async (): Promise<void> => {
    try {
        await navigator.clipboard.writeText(activeTab.value.code)
        copied.value = true
        ga4.trackInteraction('copy_firewall_quickstart', 'engagement', selectedEcosystem.value)
        setTimeout(() => { copied.value = false }, 1800)
    } catch {
        /* clipboard unavailable */
    }
}
</script>

<template>
    <MkBand
        id="quickstart"
        :tone="tone"
        :flush="flush"
        class="fw-quickstart"
    >
        <div>
            <div class="fw-quickstart__header">
                <p class="fw-quickstart__label">
                    Quickstart
                </p>
                <h2 class="fw-quickstart__heading">
                    Every ecosystem. One proxy.
                </h2>
                <p class="fw-quickstart__sub">
                    Pick your package manager. Most ecosystems are configured by a single
                    <span class="fw-quickstart__mono">vulnesis package-firewall</span> command: it writes the
                    registry config and credentials for you, then every install is screened against policy.
                </p>
            </div>

            <div class="switcher">
                <div class="switcher-tabs">
                    <div
                        v-for="group in tierGroups"
                        :key="group.id"
                        class="switcher-tier"
                    >
                        <span class="switcher-tier-label">{{ group.label }}</span>
                        <div class="switcher-tier-tabs">
                            <button
                                v-for="t in group.tabs"
                                :key="t.id"
                                type="button"
                                class="switcher-tab"
                                :class="{ active: selectedEcosystem === t.id }"
                                :aria-pressed="selectedEcosystem === t.id"
                                @click="selectEcosystem(t.id)"
                            >
                                <VIcon
                                    :icon="t.icon"
                                    size="16"
                                />
                                <span>{{ t.name }}</span>
                            </button>
                        </div>
                    </div>
                </div>
                <div class="switcher-body">
                    <p class="switcher-desc">
                        <span
                            v-if="!activeTab.automated"
                            class="manual-chip"
                        >Manual config</span>
                        {{ activeTab.description }}
                    </p>
                    <div class="code-shell">
                        <div class="code-shell-bar">
                            <span class="code-lang">{{ activeTab.lang }}</span>
                            <button
                                type="button"
                                class="copy-btn"
                                @click="copyCode"
                            >
                                <VIcon
                                    :icon="copied ? 'mdi-check' : 'mdi-content-copy'"
                                    size="15"
                                />
                                <span>{{ copied ? 'Copied' : 'Copy' }}</span>
                            </button>
                        </div>
                        <pre class="code-block"><code v-html="highlightedCode" /></pre>
                    </div>
                </div>
            </div>

            <p class="quickstart-foot">
                Full per-ecosystem guides, policies, and block responses live in the
                <a
                    :href="DOCS.packageFirewall"
                    class="inline-link"
                    target="_blank"
                    rel="noopener noreferrer"
                >Package Firewall docs</a>.
            </p>
        </div>
    </MkBand>
</template>

<style scoped lang="scss">
@use "@styles/marketing" as mk;

.fw-quickstart { font-family: mk.$sans; }

.fw-quickstart__header {
    max-width: 780px;
    margin: 0 0 40px;
}

.fw-quickstart__label {
    margin: 0;
    font-family: mk.$mono;
    font-size: 12px;
    letter-spacing: 0.12em;
    text-transform: uppercase;
    color: mk.$mint-on-light;
}

.fw-quickstart__heading {
    margin: 14px 0 0;
    font-family: mk.$display;
    font-size: 52px;
    font-weight: 400;
    line-height: 1.04;
    color: var(--vx-ink);

    @media (max-width: mk.$bp-md) { font-size: 42px; }
    @media (max-width: mk.$bp-sm) { font-size: 34px; }
}

.fw-quickstart__sub {
    margin: 20px 0 0;
    max-width: 64ch;
    font-size: 18px;
    line-height: 1.65;
    color: var(--vx-fg-muted);
}

.fw-quickstart__mono { font-family: mk.$mono; font-size: 0.92em; color: mk.$mint-on-light; }

// The switcher is a terminal-like panel, so it stays ink on the cream band.
.switcher {
    background: var(--vx-ink-2);
    border-radius: 16px;
    overflow: hidden;
    border: 1px solid var(--vx-hairline-on-dark);
    box-shadow: mk.$frame-shadow;
}

.switcher-tabs {
    display: flex;
    flex-direction: column;
    gap: 8px;
    padding: 12px;
    background: var(--vx-ink);
    border-bottom: 1px solid var(--vx-hairline-on-dark);
}

.switcher-tier { display: flex; align-items: baseline; gap: 12px; }

.switcher-tier-label {
    flex: 0 0 108px;
    text-align: right;
    font-family: mk.$mono;
    font-size: 11px;
    letter-spacing: 0.12em;
    text-transform: uppercase;
    color: mk.$on-dark-faint;
}

.switcher-tier-tabs { display: flex; flex-wrap: wrap; gap: 4px; }

.switcher-tab {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    background: transparent;
    border: 1px solid transparent;
    border-radius: 6px;
    padding: 6px 10px;
    font-family: mk.$sans;
    font-size: 13px;
    font-weight: 500;
    color: mk.bone(65%);
    cursor: pointer;
    transition: color 0.15s, background-color 0.15s;

    &:hover { color: var(--vx-cream); background: mk.bone(6%); }
    &:focus-visible { outline: 2px solid var(--vx-mint); outline-offset: 2px; }
    &.active { color: var(--vx-ink); background: var(--vx-mint); border-color: var(--vx-mint); font-weight: 600; }
}

.switcher-body { padding: 20px 24px 24px; }

.switcher-desc {
    margin: 0 0 16px;
    font-size: 15px;
    line-height: 1.6;
    color: mk.$on-dark-body;
}

.manual-chip {
    display: inline-block;
    margin-right: 8px;
    padding: 2px 8px;
    border: 1px solid mk.mint(40%);
    border-radius: 999px;
    font-family: mk.$mono;
    font-size: 11px;
    letter-spacing: 0.12em;
    text-transform: uppercase;
    color: var(--vx-mint);
    vertical-align: 1px;
}

.code-shell {
    background: var(--vx-ink-3);
    border: 1px solid mk.mint(20%);
    border-radius: 12px;
    overflow: hidden;
}

.code-shell-bar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 8px 14px;
    background: var(--vx-ink-2);
}

.code-lang {
    font-family: mk.$mono;
    font-size: 11px;
    letter-spacing: 0.12em;
    text-transform: uppercase;
    color: mk.bone(55%);
}

.copy-btn {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    background: mk.bone(6%);
    border: 1px solid var(--vx-hairline-on-dark);
    border-radius: 6px;
    padding: 4px 10px;
    font-size: 12px;
    color: mk.bone(80%);
    cursor: pointer;
    transition: background-color 0.15s, color 0.15s;

    &:hover { background: mk.bone(12%); color: var(--vx-cream); }
    &:focus-visible { outline: 2px solid var(--vx-mint); outline-offset: 2px; }
}

.code-block {
    margin: 0;
    padding: 16px 18px;
    overflow-x: auto;
    font-family: mk.$mono;
    font-size: 13px;
    line-height: 1.65;
    color: var(--vx-bone);
    background: transparent;

    code { color: inherit; background: transparent; padding: 0; font-size: inherit; font-weight: inherit; }
    :deep(.token.comment) { color: mk.$on-dark-faint; font-style: italic; }
    :deep(.token.string) { color: var(--vx-mint-light); }
    :deep(.token.keyword), :deep(.token.atrule) { color: var(--vx-mint); }
    :deep(.token.function) { color: var(--vx-mint); }
    :deep(.token.punctuation) { color: mk.bone(55%); }
    :deep(.token.property), :deep(.token.key) { color: var(--vx-sand); }
    :deep(.token.variable) { color: var(--vx-sand); }
    :deep(.token.number), :deep(.token.boolean) { color: var(--vx-sand-amber); }
}

.quickstart-foot {
    margin: 24px 0 0;
    font-size: 15px;
    color: var(--vx-fg-muted);
}

.inline-link {
    font-weight: 600;
    color: mk.$mint-on-light;
    text-decoration: none;

    &:hover { color: var(--vx-ink); }
}

@media (max-width: 700px) {
    .switcher-tier { flex-direction: column; gap: 4px; }
    .switcher-tier-label { flex: none; text-align: left; }
}
</style>
