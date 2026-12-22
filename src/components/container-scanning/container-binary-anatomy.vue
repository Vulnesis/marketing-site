<script setup lang="ts">
/**
 * Where a compiled artefact names its dependencies. Go and Rust draw the
 * binary as a strip of sections with the metadata section lit; JVM draws the
 * three places a jar's coordinates come from, in falling confidence. Below it,
 * the posture card marks the checks that fired on /usr/local/bin/agent in the
 * page's own scan output.
 *
 * Data: src/shared/container-scanning-readers.ts.
 */
import { computed, ref } from 'vue'
import {
    AGENT_FINDINGS,
    BINARY_RECOVERY,
    JVM_SOURCES,
    isArchive,
    postureRows,
    recoveryFor,
    type BinaryRecovery,
    type JvmSource,
    type PostureRow,
    type RecoveryLang,
} from '@shared/container-scanning-readers'

const emit = defineEmits<{
    select: [lang: RecoveryLang]
}>()

const lang = ref<RecoveryLang>('Go')
const current = computed<BinaryRecovery>(() => recoveryFor(lang.value))
const archive = computed<boolean>(() => isArchive(lang.value))
const posture = computed<PostureRow[]>(() => postureRows(AGENT_FINDINGS))
const firedCount = computed<number>(() => posture.value.filter(p => p.fired).length)

const binLabel = computed<string>(() =>
    `Anatomy of a ${current.value.lang} binary: headers, .text, .rodata, the ${current.value.section} metadata section that names its dependencies, section headers, and any overlay data past the logical end of the file.`,
)

const pick = (l: RecoveryLang): void => {
    lang.value = l
    emit('select', l)
}

const confidenceClass = (c: string): string => `conf conf--${c}`

interface JvmRow extends JvmSource {
    y: number
    w: number
}

// The three sources stack beside the jar, each bar shorter as confidence falls.
const JVM_LAYOUT: { y: number, w: number }[] = [{ y: 82, w: 500 }, { y: 136, w: 420 }, { y: 200, w: 340 }]
const jvmRows: JvmRow[] = JVM_SOURCES.map((s, i) => ({ ...s, ...JVM_LAYOUT[i] }))

// "setuid" fired as "setuid" says nothing new; "PIE" fired as "no-pie" does.
const showsFinding = (row: PostureRow): boolean =>
    row.finding.replace(/-/g, ' ').toLowerCase() !== row.check.toLowerCase()
</script>

<template>
    <div class="cba">
        <div class="cba__seg-wrap">
            <div
                class="cba__seg"
                role="group"
                aria-label="Language"
            >
                <button
                    v-for="r in BINARY_RECOVERY"
                    :key="r.lang"
                    type="button"
                    :class="{ 'is-on': lang === r.lang }"
                    :aria-pressed="lang === r.lang"
                    @click="pick(r.lang)"
                >
                    {{ r.lang }}
                </button>
            </div>
        </div>

        <svg
            v-if="!archive"
            class="cba__svg"
            viewBox="0 0 1200 310"
            role="img"
            :aria-label="binLabel"
        >
            <text
                class="m mu"
                x="40"
                y="30"
            >{{ current.file }}</text>
            <rect
                class="seg"
                x="40"
                y="60"
                width="90"
                height="70"
            />
            <text
                class="m sm"
                x="85"
                y="100"
                text-anchor="middle"
            >header</text>
            <rect
                class="seg"
                x="130"
                y="60"
                width="130"
                height="70"
            />
            <text
                class="m sm"
                x="195"
                y="100"
                text-anchor="middle"
            >program headers</text>
            <rect
                class="seg"
                x="260"
                y="60"
                width="300"
                height="70"
            />
            <text
                class="m sm"
                x="410"
                y="100"
                text-anchor="middle"
            >.text</text>
            <rect
                class="seg"
                x="560"
                y="60"
                width="120"
                height="70"
            />
            <text
                class="m sm"
                x="620"
                y="100"
                text-anchor="middle"
            >.rodata</text>
            <rect
                class="hot"
                x="680"
                y="60"
                width="190"
                height="70"
            />
            <text
                class="m hot-t"
                x="775"
                y="100"
                text-anchor="middle"
            >{{ current.section }}</text>
            <rect
                class="seg"
                x="870"
                y="60"
                width="90"
                height="70"
            />
            <text
                class="m sm"
                x="915"
                y="100"
                text-anchor="middle"
            >sections</text>
            <line
                class="eof"
                x1="966"
                y1="44"
                x2="966"
                y2="146"
            />
            <text
                class="m mu xs"
                x="966"
                y="38"
                text-anchor="middle"
            >logical end of file</text>
            <rect
                class="ovl"
                x="980"
                y="60"
                width="180"
                height="70"
            />
            <text
                class="m sm ovl-t"
                x="1070"
                y="100"
                text-anchor="middle"
            >overlay data</text>

            <path
                class="lead"
                d="M 40 150 L 40 170 L 1160 170 L 1160 150"
            />
            <text
                class="cl"
                x="600"
                y="192"
                text-anchor="middle"
            >Every binary: SHA-256, MD5, SHA-1, SSDEEP and TLSH, plus the three cryptographic hashes again with build metadata zeroed</text>
            <path
                class="lead"
                d="M 195 136 L 195 230"
            />
            <text
                class="cl"
                x="40"
                y="250"
            >Headers</text>
            <text
                class="mu body"
                x="40"
                y="270"
            >PIE, RELRO, BIND_NOW, NX,</text>
            <text
                class="mu body"
                x="40"
                y="288"
            >canaries, FORTIFY, RPATH</text>
            <path
                class="lead"
                d="M 775 136 L 775 230"
            />
            <text
                class="cl"
                x="560"
                y="250"
            >{{ current.what }}</text>
            <text
                class="mu body"
                x="560"
                y="270"
            >{{ current.from }}</text>
            <path
                class="lead"
                d="M 1070 136 L 1070 230"
            />
            <text
                class="cl"
                x="960"
                y="250"
            >Overlay</text>
            <text
                class="mu body"
                x="960"
                y="270"
            >offset, size, SHA-256</text>
            <text
                class="mu body"
                x="960"
                y="288"
            >and a preview</text>
        </svg>

        <svg
            v-else
            class="cba__svg"
            viewBox="0 0 1200 310"
            role="img"
            aria-label="A jar is read three ways in order of confidence: pom.properties first, then MANIFEST.MF, then the filename. Jars nested one level inside a fat jar are read too."
        >
            <rect
                class="seg"
                x="40"
                y="30"
                width="520"
                height="240"
                rx="12"
            />
            <text
                class="m b"
                x="60"
                y="62"
            >app.jar</text>
            <rect
                class="hot"
                x="60"
                y="82"
                width="480"
                height="44"
                rx="6"
            />
            <text
                class="m"
                x="76"
                y="109"
            >META-INF/maven/…/pom.properties</text>
            <rect
                class="seg"
                x="60"
                y="136"
                width="480"
                height="44"
                rx="6"
            />
            <text
                class="m"
                x="76"
                y="163"
            >META-INF/MANIFEST.MF</text>
            <rect
                class="seg dashed"
                x="60"
                y="190"
                width="230"
                height="60"
                rx="6"
            />
            <text
                class="m"
                x="76"
                y="216"
            >lib/nested.jar</text>
            <text
                class="m mu xs"
                x="76"
                y="236"
            >read one level deep</text>
            <text
                class="m mu"
                x="320"
                y="226"
            >filename: app-1.4.jar</text>
            <path
                class="lead"
                d="M 560 104 L 660 104"
            />
            <path
                class="lead"
                d="M 560 158 L 660 158"
            />
            <path
                class="lead"
                d="M 470 222 L 660 222"
            />
            <g
                v-for="s in jvmRows"
                :key="s.name"
                :class="confidenceClass(s.confidence)"
            >
                <rect
                    x="660"
                    :y="s.y"
                    :width="s.w"
                    height="44"
                    rx="6"
                />
                <text
                    class="cl"
                    x="680"
                    :y="s.y + 27"
                >{{ s.rank }} · {{ s.name }}: {{ s.confidence }} confidence</text>
            </g>
            <text
                class="m mu xs"
                x="660"
                y="284"
            >.jar .war .ear .hpi .jpi · each step recorded at a lower confidence</text>
        </svg>

        <div
            class="cba__yield"
            aria-live="polite"
        >
            <div>
                <small>{{ current.lang }}</small>
                <h3>{{ current.source }}</h3>
            </div>
            <p>{{ current.yields }}</p>
        </div>

        <div class="cba__posture">
            <h3>/usr/local/bin/agent</h3>
            <p>
                The posture checks the binary inventory runs on every ELF. The {{ firedCount }} that fired on this
                binary in the scan above are marked.
            </p>
            <ul>
                <li
                    v-for="row in posture"
                    :key="row.check"
                    :class="{ 'is-hit': row.fired }"
                >
                    <span
                        v-if="row.fired"
                        class="cba__glyph"
                        aria-hidden="true"
                    >✕</span>
                    {{ row.check }}<span
                        v-if="row.fired && showsFinding(row)"
                        class="cba__finding"
                    > · {{ row.finding }}</span>
                </li>
            </ul>
        </div>
    </div>
</template>

<style scoped lang="scss">
@use "@styles/marketing" as mk;

.cba { margin-top: 1.75rem; }

.cba__seg-wrap { display: flex; justify-content: center; margin-bottom: 18px; }

.cba__seg {
    display: inline-flex;
    border: 1px solid mk.ink(28%);
    border-radius: 10px;
    overflow: hidden;
    background: var(--vx-white);

    button {
        min-height: 46px;
        padding: 0 22px;
        border: 0;
        border-right: 1px solid mk.$hair;
        background: transparent;
        font-family: mk.$sans;
        font-size: 0.94rem;
        font-weight: 600;
        color: var(--vx-ink);
        cursor: pointer;

        &:last-child { border-right: 0; }
        &:hover { background: color-mix(in srgb, var(--vx-mint-strong) 8%, transparent); }
        &:focus-visible { outline: 2px solid mk.$mint-on-light; outline-offset: -2px; }

        &.is-on { background: var(--vx-ink); color: var(--vx-cream); }
    }
}

.cba__svg {
    width: 100%;
    height: auto;
    display: block;
    overflow: visible;

    text { font-family: mk.$sans; fill: var(--vx-ink); font-size: 12px; }
    .m { font-family: mk.$mono; }
    .b { font-size: 13px; font-weight: 600; }
    .sm { font-size: 11px; }
    .xs { font-size: 10.5px; }
    .body { font-size: 12px; }
    .mu { fill: var(--vx-fg-muted); }
    .cl { font-size: 13px; font-weight: 600; }
    .seg { fill: var(--vx-white); stroke: mk.ink(28%); }
    .dashed { stroke-dasharray: 4 4; }
    .hot { fill: mk.mint(30%); stroke: mk.$mint-on-light; stroke-width: 2; animation: cba-glow 2.2s ease-in-out infinite; }
    .hot-t { font-size: 12px; font-weight: 600; fill: mk.$mint-on-light; }
    .ovl { fill: color-mix(in srgb, var(--vx-coral) 10%, var(--vx-white)); stroke: var(--vx-coral); }
    .ovl-t { fill: color-mix(in srgb, var(--vx-coral) 62%, var(--vx-ink)); }
    .eof { stroke: var(--vx-ink); stroke-width: 2; stroke-dasharray: 4 4; }
    .lead { stroke: mk.ink(28%); fill: none; }
    .conf--highest rect { fill: color-mix(in srgb, var(--vx-mint) 18%, var(--vx-white)); stroke: mk.$mint-on-light; }
    .conf--lower rect { fill: color-mix(in srgb, var(--vx-sand-amber) 12%, var(--vx-white)); stroke: var(--vx-sand-amber); }
    .conf--lowest rect { fill: var(--vx-cream); stroke: mk.ink(28%); }
}

@keyframes cba-glow {
    0%, 100% { fill-opacity: 0.35; }
    50% { fill-opacity: 1; }
}

@media (prefers-reduced-motion: reduce) {
    .cba__svg .hot { animation: none; }
}

.cba__yield {
    display: grid;
    grid-template-columns: minmax(0, 0.7fr) minmax(0, 1.3fr);
    gap: 32px;
    margin-top: 22px;
    padding: 24px;
    background: var(--vx-white);
    border: 1px solid mk.$hair;
    border-radius: 12px;
    text-align: left;

    small { font-family: mk.$mono; font-size: 11px; letter-spacing: 0.12em; text-transform: uppercase; color: mk.$mint-on-light; }
    h3 { font-family: mk.$display; font-size: 30px; font-weight: 400; line-height: 1.15; margin: 6px 0 0; color: var(--vx-ink); }
    p { font-size: 0.96rem; line-height: 1.7; color: var(--vx-ink); margin: 0; }
}

.cba__posture {
    margin-top: 40px;
    border-radius: 12px;
    border: 1px solid mk.$hair;
    background: var(--vx-white);
    padding: 24px;
    text-align: left;

    h3 { font-family: mk.$mono; font-size: 1rem; font-weight: 600; margin: 0 0 4px; color: var(--vx-ink); }
    p { font-size: 0.9rem; color: var(--vx-fg-muted); margin: 0 0 16px; }
    ul { display: flex; flex-wrap: wrap; gap: 8px; list-style: none; padding: 0; margin: 0; }

    li {
        font-family: mk.$mono;
        font-size: 0.8rem;
        padding: 6px 10px;
        border-radius: 6px;
        border: 1px solid mk.$hair;
        background: var(--vx-cream);
        color: var(--vx-fg-muted);

        &.is-hit { border-color: var(--vx-coral); background: color-mix(in srgb, var(--vx-coral) 10%, var(--vx-white)); color: color-mix(in srgb, var(--vx-coral) 62%, var(--vx-ink)); font-weight: 600; }
    }
}

.cba__glyph { margin-right: 4px; }

@media (max-width: mk.$bp-md) {
    .cba__yield { grid-template-columns: 1fr; gap: 12px; }
}
</style>
