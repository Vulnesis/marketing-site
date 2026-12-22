<script setup lang="ts">
// Seven GitHub Actions workflows built from the Vulnesis/cli actions: two gates
// with no account, three uploads with a Vulnesis API key, and two jobs that need
// a GitHub App or a scoped token. Each tab shows the pinned YAML, every permission
// it asks for and why, what it deliberately leaves out, and the record it leaves.
// Data: GH_USE_CASES in @shared/github-scanning.
import { computed, ref } from 'vue'
import TabNav, { type TabItem } from '@/components/common/TabNav.vue'
import TutorialCodeBlock from '@/components/ci-cd-tutorials/TutorialCodeBlock.vue'
import { GH_USE_CASES, GH_USE_CASE_RULES } from '@shared/github-scanning'
import { DOCS, type DocsKey } from '@/shared/docs-links'

const emit = defineEmits<{ (e: 'crossLink', target: string): void }>()

const active = ref<string>(GH_USE_CASES[0].id)

const tabs = computed<TabItem[]>(() => GH_USE_CASES.map((c, i) => ({ key: c.id, label: `${i + 1}. ${c.title}` })))

const current = computed(() => GH_USE_CASES.find(c => c.id === active.value) ?? GH_USE_CASES[0])

const docsHref = (key: string): string => DOCS[key as DocsKey]
</script>

<template>
    <div class="ghu">
        <TabNav
            v-model="active"
            class="ghu__tabs"
            :tabs="tabs"
            aria-label="Workflow examples"
            id-prefix="ghu"
            controls="ghu-panel"
        />
        <div
            id="ghu-panel"
            class="ghu__panel"
            role="tabpanel"
            :aria-labelledby="`ghu-${current.id}`"
        >
            <div class="ghu__copy">
                <div class="ghu__meta">
                    <span
                        class="ghu__auth"
                        :class="`ghu__auth--${current.authKind}`"
                    >{{ current.auth }}</span>
                    <span class="ghu__file">{{ current.file }}</span>
                </div>
                <h3 class="ghu__title">
                    {{ current.title }}
                </h3>
                <p class="ghu__summary">
                    {{ current.summary }}
                </p>

                <details
                    class="ghu__details"
                    open
                >
                    <summary>Permissions this workflow asks for</summary>
                    <table class="ghu__perms">
                        <thead>
                            <tr>
                                <th scope="col">
                                    Scope
                                </th>
                                <th scope="col">
                                    Why
                                </th>
                                <th scope="col">
                                    Used by
                                </th>
                            </tr>
                        </thead>
                        <tbody>
                            <tr
                                v-for="p in current.permissions"
                                :key="p.scope"
                            >
                                <td><code>{{ p.scope }}</code></td>
                                <td>{{ p.why }}</td>
                                <td class="ghu__step">
                                    {{ p.step }}
                                </td>
                            </tr>
                        </tbody>
                    </table>
                    <p class="ghu__withheld">
                        <strong>Left out on purpose: </strong>{{ current.withheld }}
                    </p>
                </details>

                <p class="ghu__provenance">
                    <strong>Record it leaves: </strong>{{ current.provenance }}
                </p>
                <p class="ghu__docs">
                    <a
                        v-for="d in current.docs"
                        :key="d.key"
                        :href="docsHref(d.key)"
                        target="_blank"
                        rel="noopener noreferrer"
                        @click="emit('crossLink', `docs_${d.key}`)"
                    >{{ d.label }}</a>
                </p>
            </div>
            <div class="ghu__code">
                <TutorialCodeBlock
                    :code="current.yaml"
                    language="yaml"
                    :filename="current.file"
                />
            </div>
        </div>
        <ul class="ghu__rules">
            <li
                v-for="rule in GH_USE_CASE_RULES"
                :key="rule"
            >
                {{ rule }}
            </li>
        </ul>
    </div>
</template>

<style scoped lang="scss">
@use "@styles/marketing" as mk;

.ghu { margin-top: 36px; text-align: left; }

.ghu__tabs {
    --tabnav-accent: #{mk.$mint-on-light};
}

.ghu__panel {
    display: grid;
    grid-template-columns: minmax(0, 5fr) minmax(0, 7fr);
    gap: 32px;
    margin-top: 24px;
    padding: 32px;
    background: var(--vx-white);
    border: 1px solid var(--vx-border);
    border-radius: 16px;

    @media (max-width: mk.$bp-md) { grid-template-columns: 1fr; padding: 22px; }
}

.ghu__copy { display: flex; flex-direction: column; gap: 14px; min-width: 0; }

.ghu__meta { display: flex; gap: 12px; flex-wrap: wrap; align-items: center; }

.ghu__auth {
    font-family: mk.$mono;
    font-size: 12px;
    padding: 3px 10px;
    border-radius: 999px;
    color: var(--vx-ink);

    &--none { background: var(--vx-bone); }
    &--vulnesis { background: var(--vx-sand); }
    &--github { background: var(--vx-ink); color: var(--vx-white); }
}

.ghu__file { font-family: mk.$mono; font-size: 12px; color: var(--vx-fg-muted); }

.ghu__title { margin: 0; font-family: mk.$display; font-weight: 400; font-size: 30px; line-height: 1.15; }

.ghu__summary { margin: 0; color: var(--vx-fg-muted); }

.ghu__details {
    border-top: 1px solid var(--vx-border);
    padding-top: 12px;

    summary { cursor: pointer; font-weight: 600; min-height: 32px; }
}

.ghu__perms {
    width: 100%;
    border-collapse: collapse;
    margin-top: 10px;
    font-size: 14px;

    th {
        text-align: left;
        font-family: mk.$mono;
        font-size: 11px;
        letter-spacing: 0.06em;
        text-transform: uppercase;
        font-weight: 500;
        color: var(--vx-fg-muted);
        padding: 6px 8px 6px 0;
        border-bottom: 1px solid var(--vx-border);
    }

    td {
        vertical-align: top;
        padding: 10px 8px 10px 0;
        border-bottom: 1px solid var(--vx-ink-08);
    }

    code { font-family: mk.$mono; font-size: 12.5px; white-space: nowrap; }
}

.ghu__step { font-family: mk.$mono; font-size: 12px; color: var(--vx-fg-muted); }

.ghu__withheld, .ghu__provenance {
    margin: 10px 0 0;
    font-size: 14px;
    padding: 10px 14px;
    border-radius: 8px;
    background: var(--vx-cream);

    strong { font-weight: 600; }
}

.ghu__provenance { background: var(--vx-sand-30); margin: 0; }

.ghu__docs {
    margin: 0;
    display: flex;
    gap: 18px;
    flex-wrap: wrap;
    font-size: 14px;

    a { color: mk.$mint-on-light; }
}

.ghu__code { min-width: 0; }

.ghu__rules {
    margin: 24px 0 0;
    padding: 0;
    list-style: none;
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 10px 32px;
    font-size: 14px;
    color: var(--vx-fg-muted);

    li { padding-left: 14px; border-left: 2px solid mk.$mint-on-light; }

    @media (max-width: mk.$bp-sm) { grid-template-columns: 1fr; }
}
</style>
