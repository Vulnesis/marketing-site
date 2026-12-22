<script setup lang="ts">
// A still of the curator for the marketing page, drawn by the real components over
// the fixture manifests, so it cannot drift from the product. Always dark, like the
// other marketing figures, and not interactive: the whole figure is one image to a
// screen reader, described by `label`.
import { computed } from 'vue'
import CuratorCodeView from '@/components/curator/CuratorCodeView.vue'
import CuratorList from '@/components/curator/CuratorList.vue'
import { emptySelection, evaluateAll } from '@/shared/manifest-curator/evaluate'
import { fixtureFiles, fixtureLocks, fixtureManifests } from '@/shared/manifest-curator/fixture-port'
import { fixtureKey, fixturePackages } from '@/shared/manifest-curator/fixtures'
import { buildList } from '@/shared/manifest-curator/list'
import type { PlanChange } from '@/shared/manifest-curator/port'

const props = defineProps<{
    kind: 'workflow' | 'diff'

    /** What the figure shows, for the person who cannot see it. */
    label: string
}>()

const selection = emptySelection('safest')
const NAMES = ['express', 'path-to-regexp', 'lodash', 'semver']

const workflow = computed(() => {
    const packages = fixturePackages.filter(p => NAMES.includes(p.name))

    return buildList(packages, selection, { file: 'all', query: '', showSame: true, openKey: fixtureKey('package.json', 'express') })
})

const files = computed(() => {
    const evaluated = evaluateAll(fixturePackages, selection)

    const changes: PlanChange[] = fixturePackages.flatMap(p => {
        const e = evaluated.get(p.key)

        return e?.included
            ? [{ key: p.key, file: p.file, ecosystem: p.ecosystem, name: p.name, from: p.installed, to: e.target, method: p.transitive ? 'override' as const : 'direct' as const }]
            : []
    })

    const manifests = fixtureManifests(fixtureFiles, changes)

    return [...manifests.filter(f => f.path === 'package.json'), ...fixtureLocks(manifests, changes).filter(f => f.path === 'package-lock.json')]
})
</script>

<template>
    <figure
        class="cu-fig v-theme--dark"
        role="img"
        :aria-label="label"
    >
        <div
            class="cu-fig__body"
            aria-hidden="true"
            inert
        >
            <CuratorList
                v-if="props.kind === 'workflow'"
                :items="workflow"
                show-same
            />
            <CuratorCodeView
                v-else
                :files="files"
                mode="diff"
                lock-status="ready"
                :lock-errors="[]"
            />
        </div>
    </figure>
</template>

<style scoped lang="scss">
.cu-fig {
    margin: 0;
    border: 1px solid var(--vx-line);
    border-radius: 14px;
    background: var(--vx-lane);
    color: var(--vx-text);
    overflow: hidden;
}

.cu-fig__body {
    max-height: 520px;
    overflow: hidden;
    pointer-events: none;
}
</style>
