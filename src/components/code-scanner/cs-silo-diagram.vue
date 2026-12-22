<script setup lang="ts">
// The category silo problem, drawn: eleven tools wired to eleven separate places,
// then rewired into one scan that writes SARIF, an SBOM and VEX.
import { computed, ref } from 'vue'

type SiloView = 'today' | 'one'

interface SiloTool {
    name: string
    note: string
    lands: string
}

const tools: SiloTool[] = [
    { name: 'SCA tool', note: 'its own CVE feed and severity scale', lands: 'dashboard 1 · CVSS' },
    { name: 'IaC scanner', note: 'its own CI step and config file', lands: 'dashboard 2 · pass/fail' },
    { name: 'Container scanner', note: 'flags the same CVEs as SCA, triaged twice', lands: 'dashboard 3 · CVSS' },
    { name: 'Licence compliance', note: 'another vendor, another login', lands: 'dashboard 4 · allow/deny' },
    { name: 'SBOM generator', note: 'bolted on, rarely run twice', lands: 'a file somewhere' },
    { name: 'VEX workflow', note: 'lives in a spreadsheet', lands: 'a spreadsheet' },
    { name: 'Secrets scanner', note: 'alerts on revoked tokens, no context', lands: 'dashboard 5 · alerts' },
    { name: 'SAST platform', note: "its critical is your SCA tool's medium", lands: 'dashboard 6 · own scale' },
    { name: 'Quality linter', note: 'another suppression syntax', lands: 'CI gate 7' },
    { name: 'Security reporting', note: 'stitched into slides the night before', lands: 'a slide deck' },
    { name: 'Coding agent security', note: 'glue scripts that break on update', lands: 'nothing' },
]

const answers: { title: string, body: string }[] = [
    { title: 'One severity scale', body: 'SCA, SAST, secrets and container findings share one scoring model. No translation between tools.' },
    { title: 'Unified triage history', body: 'Every category writes to the same finding store, so duplicate alerts collapse into one.' },
    { title: 'SBOM and VEX included', body: 'A CycloneDX SBOM and VEX statements come out of every scan. Never a separate step.' },
    { title: 'Correlated findings', body: 'Secrets, SAST and quality run beside SCA in the same pass, so a token is reported with the service that owns it.' },
    { title: 'Agent-native by design', body: 'One exit code and one JSON output. Agents call it as a tool and pick a safe version in the same session.' },
    { title: 'One compliance report', body: 'SBOMs, VEX, SARIF and audit trails come from one source of truth.' },
]

const view = ref<SiloView>('today')

const rowY = (i: number): number => 38 + i * 44

const label = computed<string>(() => (view.value === 'one'
    ? 'Eleven categories wired into one scan, which writes SARIF, an SBOM and VEX statements.'
    : 'Eleven tools, each wired to its own dashboard, spreadsheet or slide deck: eleven places to look.'))

const pick = (v: SiloView): void => {
    view.value = v
}
</script>

<template>
    <div class="cs-silo">
        <div class="cs-silo__switch">
            <div
                class="cs-silo__seg"
                role="group"
                aria-label="View"
            >
                <button
                    type="button"
                    :aria-pressed="view === 'today'"
                    @click="pick('today')"
                >
                    Today's stack
                </button>
                <button
                    type="button"
                    :aria-pressed="view === 'one'"
                    @click="pick('one')"
                >
                    One scan
                </button>
            </div>
        </div>
        <svg
            class="cs-silo__svg"
            :class="{ 'is-one': view === 'one' }"
            viewBox="0 0 1200 520"
            role="img"
            :aria-label="label"
        >
            <g
                v-for="(t, i) in tools"
                :key="t.name"
                class="tool"
            >
                <rect
                    x="20"
                    :y="rowY(i) - 18"
                    width="230"
                    height="36"
                    rx="6"
                />
                <text
                    x="36"
                    :y="rowY(i) + 5"
                    font-size="13"
                    font-weight="600"
                >{{ t.name }}</text>
            </g>
            <g class="grp-a">
                <template
                    v-for="(t, i) in tools"
                    :key="`a-${t.name}`"
                >
                    <path
                        class="tw"
                        :d="`M 250 ${rowY(i)} L 700 ${rowY(i)}`"
                    />
                    <text
                        class="m mu"
                        x="270"
                        :y="rowY(i) - 5"
                        font-size="11"
                    >{{ t.note }}</text>
                    <g class="dash">
                        <rect
                            x="700"
                            :y="rowY(i) - 14"
                            width="150"
                            height="28"
                            rx="5"
                        />
                        <text
                            class="m"
                            x="714"
                            :y="rowY(i) + 5"
                            font-size="11"
                        >{{ t.lands }}</text>
                    </g>
                </template>
                <text
                    class="big"
                    x="1030"
                    y="250"
                    font-size="40"
                    font-weight="700"
                    text-anchor="middle"
                >11</text>
                <text
                    class="mu"
                    x="1030"
                    y="276"
                    font-size="13"
                    text-anchor="middle"
                >places to look</text>
            </g>
            <g class="grp-b">
                <path
                    v-for="(t, i) in tools"
                    :key="`b-${t.name}`"
                    class="tw2"
                    :d="`M 250 ${rowY(i)} C 420 ${rowY(i)}, 420 258, 560 258`"
                />
                <g class="store">
                    <rect
                        x="560"
                        y="200"
                        width="270"
                        height="116"
                        rx="12"
                    />
                    <text
                        class="m"
                        x="580"
                        y="232"
                        font-size="14"
                        font-weight="700"
                    >$ vulnesis scan</text>
                    <text
                        x="580"
                        y="258"
                        font-size="13"
                    >one severity scale</text>
                    <text
                        x="580"
                        y="278"
                        font-size="13"
                    >one triage history</text>
                    <text
                        x="580"
                        y="298"
                        font-size="13"
                    >one exit code</text>
                </g>
                <path
                    class="tw2"
                    d="M 830 240 L 930 160"
                />
                <path
                    class="tw2"
                    d="M 830 258 L 930 258"
                />
                <path
                    class="tw2"
                    d="M 830 276 L 930 356"
                />
                <g
                    v-for="(out, i) in ['.vulnesis/sast.sarif', '.vulnesis/sbom.cdx.json', 'VEX statements']"
                    :key="out"
                    class="store"
                >
                    <rect
                        x="930"
                        :y="138 + i * 98"
                        width="250"
                        height="44"
                        rx="8"
                    />
                    <text
                        class="m"
                        x="946"
                        :y="165 + i * 98"
                        font-size="12"
                    >{{ out }}</text>
                </g>
            </g>
        </svg>
        <ul class="cs-silo__answers">
            <li
                v-for="a in answers"
                :key="a.title"
            >
                <h3>{{ a.title }}</h3>
                <p>{{ a.body }}</p>
            </li>
        </ul>
    </div>
</template>

<style scoped lang="scss">
@use "@styles/marketing" as mk;
@use "cs-svg" as cs;

// Coral marks the problem, darkened toward ink so its words read on cream.
$coral-text: color-mix(in srgb, var(--vx-coral) 70%, var(--vx-ink));

.cs-silo__switch { display: flex; justify-content: center; margin: 28px 0 8px; }
.cs-silo__seg { @include cs.seg(false); }

.cs-silo__svg {
    @include cs.svg-light;

    .tool rect { fill: var(--vx-white); stroke: cs.$stroke-light; }
    .dash rect { fill: var(--vx-coral-15); stroke: var(--vx-coral); stroke-dasharray: 4 3; }
    .dash text, .big { fill: $coral-text; }
    .big { font-family: mk.$display; font-weight: 400; }
    .store rect { fill: var(--vx-mint-12); stroke: var(--vx-mint-strong); stroke-width: 2; }
    .tw { fill: none; stroke: var(--vx-coral); stroke-opacity: 0.55; stroke-width: 1.3; }
    .tw2 { fill: none; stroke: var(--vx-mint-strong); stroke-width: 1.5; }
    .grp-a, .grp-b { transition: opacity 0.6s; }
    .grp-b { opacity: 0; }

    &.is-one {
        .grp-a { opacity: 0; }
        .grp-b { opacity: 1; }
    }

    @media (prefers-reduced-motion: reduce) {
        .grp-a, .grp-b { transition: none; }
    }
}

.cs-silo__answers {
    list-style: none;
    margin: 28px 0 0;
    padding: 0;
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 20px;

    li { padding: 22px; border-radius: 14px; background: var(--vx-white); border: 1px solid mk.$hair-soft; }
    h3 { margin: 0 0 6px; font-size: 16px; font-weight: 600; color: var(--vx-ink); }
    p { margin: 0; font-size: 14px; line-height: 1.55; color: var(--vx-fg-muted); }

    @media (max-width: mk.$bp-md) { grid-template-columns: repeat(2, minmax(0, 1fr)); }
    @media (max-width: mk.$bp-sm) { grid-template-columns: minmax(0, 1fr); }
}
</style>
