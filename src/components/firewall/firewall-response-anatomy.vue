<script setup lang="ts">
// A blocked Homebrew upgrade, its firewall headers annotated with what each
// one tells you. The transcript is the one the page has always shown.
interface Header { y: number; name: string; value: string; note: string; noteY: number; sub?: string }

const headers: Header[] = [
    { y: 130, name: 'x-vulnetix-firewall:', value: 'blocked', note: 'Outcome: blocked or advisory', noteY: 116, sub: 'a wildcard advisory is allowed and logged as WARN' },
    { y: 170, name: 'x-vulnetix-firewall-reason:', value: 'malware', note: 'Reason: which control fired', noteY: 186 },
    { y: 210, name: 'x-vulnetix-firewall-package:', value: 'node', note: 'Package and version: what was asked for', noteY: 246 },
    { y: 250, name: 'x-vulnetix-firewall-version:', value: '26.3.1', note: '', noteY: 0 },
    { y: 290, name: 'x-vulnetix-firewall-message:', value: 'package is flagged as malicious', note: 'Message: one sentence for a person', noteY: 306 },
    { y: 330, name: 'x-vulnetix-firewall-docs:', value: '…/package-firewall/responses', note: 'Docs: where to read the full reference', noteY: 356 },
]

const connectors: string[] = [
    'M 170 86 L 700 50',
    'M 330 126 L 700 120',
    'M 360 166 L 700 180',
    'M 360 230 L 700 240',
    'M 600 286 L 700 300',
    'M 520 326 L 700 350',
]
</script>

<template>
    <svg
        class="fwa"
        viewBox="0 0 1200 380"
        role="img"
        aria-label="A blocked Homebrew upgrade, annotated. HTTP/2 423 is the class of block. x-vulnetix-firewall says blocked or advisory. The reason header names the control, malware. Package and version say what was asked for. The message is a sentence for people, and the docs header links to the response reference."
    >
        <rect class="fwa__term" x="10" y="10" width="640" height="360" rx="10" />
        <text class="fwa__mono fwa__dim" x="32" y="46">$ HOMEBREW_CURL_VERBOSE=1 brew upgrade node</text>
        <text class="fwa__mono fwa__status" x="32" y="90">&lt; HTTP/2 423</text>
        <text
            v-for="h in headers"
            :key="h.name"
            class="fwa__mono"
            x="32"
            :y="h.y"
        ><tspan class="fwa__key">&lt; {{ h.name }}</tspan> {{ h.value }}</text>
        <path
            v-for="(d, i) in connectors"
            :key="i"
            class="fwa__line"
            :d="d"
        />
        <text class="fwa__note" x="712" y="46">Status: the class of block</text>
        <text class="fwa__mono fwa__sub" x="712" y="66">423 malware · 426 vulnerable · 428 bad actor</text>
        <text class="fwa__mono fwa__sub" x="712" y="82">425 cooldown · 422 EOL · 402 plan</text>
        <template
            v-for="h in headers.filter(x => x.note)"
            :key="`n-${h.name}`"
        >
            <text class="fwa__note" x="712" :y="h.noteY">{{ h.note }}</text>
            <text
                v-if="h.sub"
                class="fwa__mono fwa__sub"
                x="712"
                :y="h.noteY + 20"
            >{{ h.sub }}</text>
        </template>
    </svg>
</template>

<style scoped lang="scss">
@use "@styles/marketing" as mk;

// Drawn for an ink panel: the page sets it inside one.
.fwa { width: 100%; height: auto; display: block; }
.fwa__term { fill: var(--vx-ink-3); stroke: var(--vx-hairline-on-dark); }
.fwa__mono { font-family: var(--font-mono); font-size: 13px; fill: var(--vx-bone); }
.fwa__dim { fill: mk.bone(60%); }
.fwa__status { font-size: 14px; font-weight: 500; fill: var(--vx-coral); }
.fwa__key { fill: var(--vx-mint); }
.fwa__line { fill: none; stroke: mk.mint(50%); }
.fwa__note { font-family: var(--font-sans); font-size: 14px; font-weight: 600; fill: var(--vx-cream); }
.fwa__sub { font-size: 11px; fill: mk.bone(60%); }
</style>
