<script setup lang="ts">
// A repository tree showing the three ways the test suite is detected: path
// conventions, test configuration files and manifest dependencies.
type Grade = 'production' | 'test' | 'none'

interface TreeRow {
    path: string
    grade: Grade
    signal: string
}

const rows: TreeRow[] = [
    { path: 'internal/api/handler.go', grade: 'production', signal: '' },
    { path: 'internal/api/handler_test.go', grade: 'test', signal: 'path' },
    { path: 'testdata/keys.pem', grade: 'test', signal: 'path' },
    { path: 'web/src/render.ts', grade: 'production', signal: '' },
    { path: 'web/src/render.spec.ts', grade: 'test', signal: 'config' },
    { path: 'web/jest.config.js', grade: 'none', signal: 'test config file' },
    { path: 'web/package.json', grade: 'none', signal: 'devDependencies: jest' },
]

const y = (i: number): number => 56 + i * 36
</script>

<template>
    <svg
        class="cs-tree"
        viewBox="0 0 600 340"
        role="img"
        aria-label="A repository tree. handler.go and render.ts are production. handler_test.go and testdata are test code by path convention, render.spec.ts by the jest config file, and the jest entry in devDependencies marks the suite in the manifest. Their findings are graded separately."
    >
        <text
            class="m"
            x="10"
            y="24"
            font-size="12.5"
            font-weight="700"
        >repo/</text>
        <g
            v-for="(r, i) in rows"
            :key="r.path"
        >
            <text
                class="m"
                x="30"
                :y="y(i)"
                font-size="12.5"
            >{{ r.path }}</text>
            <template v-if="r.grade !== 'none'">
                <rect
                    class="pill"
                    :class="r.grade"
                    x="350"
                    :y="y(i) - 14"
                    width="120"
                    height="20"
                    rx="10"
                />
                <text
                    class="m pill-t"
                    :class="r.grade"
                    x="410"
                    :y="y(i)"
                    font-size="10"
                    text-anchor="middle"
                >{{ r.grade === 'test' ? 'test suite' : 'production' }}</text>
                <text
                    v-if="r.signal"
                    class="m mu"
                    x="480"
                    :y="y(i)"
                    font-size="10"
                >{{ r.signal }}</text>
            </template>
            <text
                v-else
                class="m mu"
                x="350"
                :y="y(i)"
                font-size="10"
            >{{ r.signal }}</text>
        </g>
        <rect
            class="foot"
            x="10"
            y="296"
            width="580"
            height="36"
            rx="8"
        />
        <text
            class="m foot-t"
            x="26"
            y="319"
            font-size="11.5"
        >signals: path conventions · test config files · manifest dependencies</text>
    </svg>
</template>

<style scoped lang="scss">
@use "@styles/marketing" as mk;
@use "cs-svg" as cs;

// Severity words on cream: the coral token darkened toward ink so it reads.
$coral-text: color-mix(in srgb, var(--vx-coral) 70%, var(--vx-ink));

.cs-tree {
    @include cs.svg-light;

    .pill.production { fill: var(--vx-coral-15); stroke: var(--vx-coral); }
    .pill-t.production { fill: $coral-text; }
    .pill.test { fill: var(--vx-mint-12); stroke: var(--vx-mint-strong); }
    .pill-t.test { fill: mk.$mint-on-light; }
    .foot { fill: var(--vx-ink); }
    .foot-t { fill: var(--vx-cream); }
}
</style>
