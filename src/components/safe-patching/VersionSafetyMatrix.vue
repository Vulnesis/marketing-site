<script setup lang="ts">
import SafeHarbourRoleBadge from '@/components/safe-patching/SafeHarbourRoleBadge.vue'
import { fetchSafetyMatrix, type SafetyMatrix, type SafetyMatrixVersion } from '@/composables/useVdbPublicApi'
import {
    cmpVer,
    computeRecommendations,
    pickReason,
    roleReason,
    rolesFor,
    type SafeHarbourRole,
} from '@/composables/useSafetyMatrix'
import { useEntitlement } from '@/composables/useEntitlement'
import { useGA4 } from '@/shared/ga4-client'
import { ecosystemIcon } from '@/shared/registry-link'
import { computed, onMounted, ref } from 'vue'

const props = defineProps<{
    name: string                // package name as the registry knows it
    ecosystem: string           // npm | pypi | go | homebrew
    version?: string            // installed / current version (selector prefill + Stable anchor)
    displayName?: string
    sampleKey?: string          // optional embedded baseline (marketing page only)
    hideContext?: boolean       // hide scorecard / EOL / recommendation row (host shows its own)
}>()

const ga4 = useGA4()
const { locked } = useEntitlement()

// The marketing page supplies a baseline (sampleKey), lazy-loaded on mount so
// the authenticated app pages never bundle it; otherwise start empty + fetch.
const matrix = ref<SafetyMatrix | null>(null)
const live = ref(false)
const loading = ref(false)
const selected = ref<string>('')

// Some ecosystems surface bare git commit SHAs as "versions" (e.g. advisory-only
// refs with no release tag). They are never an installable release and only add
// noise to the matrix, so drop them everywhere the list is consumed.
const versionsList = computed<SafetyMatrixVersion[]>(() =>
    (matrix.value?.versions ?? []).filter(v => !/^[0-9a-f]{40}$/i.test(v.version)),
)

// The server's rank is the scheme's own order; an older server sends none.
const sortedVersions = computed<SafetyMatrixVersion[]>(() =>
    [...versionsList.value].sort((a, b) => (a.rank != null && b.rank != null ? b.rank - a.rank : cmpVer(b.version, a.version))),
)

// Dropdown options: the versions we have data for, plus the bound (installed)
// version even when no safety row exists for it, so "Your version" always
// prefills to what the caller passed rather than going blank.
const selectOptions = computed<string[]>(() => {
    const vers = sortedVersions.value.map(v => v.version)
    if (props.version && !vers.includes(props.version)) {
        vers.push(props.version)
        vers.sort((a, b) => cmpVer(b, a))
    }

    return vers
})

const recommendations = computed(() => computeRecommendations(versionsList.value, selected.value, matrix.value?.picks))
const cleanCount = computed(() => versionsList.value.filter(v => v.isSafeHarbour).length)

const state = computed(() => {
    if (!matrix.value) return loading.value ? 'loading' : 'error'
    // Derive from the filtered list (SHAs removed) so the banner and the rows agree.
    if (versionsList.value.length === 0) return 'none-tracked'

    return versionsList.value.some(v => v.isSafeHarbour) ? 'ok' : 'no-safe-harbour'
})

// Package-level merged context (from the same endpoint).
const scorecard = computed(() => matrix.value?.scorecard ?? null)
const eolProduct = computed(() => matrix.value?.eolProduct ?? null)

// Concise recommendation banner derived from the accurate picks.
const recommendation = computed(() => {
    const r = recommendations.value
    if (state.value === 'no-safe-harbour') {
        return { tone: 'warn', text: 'No Safe Harbour version, every published version has a known issue.' }
    }
    if (state.value !== 'ok') return null
    if (r.stable && selected.value && r.stable !== selected.value) {
        return { tone: 'ok', text: `Recommended upgrade: ${r.stable}: the stable release closest to ${selected.value}.` }
    }
    if (r.safest) {
        return { tone: 'ok', text: `Safest available: ${r.safest}, the highest stable release with a clean record.` }
    }

    const why = pickReason(matrix.value?.picks, 'safest')
    if (why) return { tone: 'warn', text: `No safest release. ${why}` }

    return null
})

function severityClass(sev: string | null): string {
    switch (sev) {
    case 'CRITICAL': return 'sev--critical'
    case 'HIGH': return 'sev--high'
    case 'MEDIUM': return 'sev--medium'
    case 'LOW': return 'sev--low'
    default: return ''
    }
}
function gradeClass(grade: string | null): string {
    switch (grade) {
    case 'WIDESPREAD':
    case 'ACTIVE': return 'sev--critical'
    case 'WEAPONIZED': return 'sev--high'
    case 'POC': return 'sev--medium'
    default: return ''
    }
}

function pickMidVersion(): string {
    const vs = sortedVersions.value
    if (vs.length === 0) return ''
    const mid = Math.floor(vs.length / 2)
    const jitter = Math.floor((Math.random() - 0.5) * Math.min(6, vs.length))
    const idx = Math.min(vs.length - 1, Math.max(0, mid + jitter))

    return vs[idx].version
}

function onSelectChange(): void {
    ga4.trackInteraction('safe_harbour_version_select', 'engagement', `${props.ecosystem}:${props.name}`)
}

function reasonFor(role: SafeHarbourRole, v: SafetyMatrixVersion): string {
    return roleReason(role, { version: v.version, publishedAt: v.publishedAt, selected: selected.value, rollingDate: recommendations.value.rollingDate })
}

onMounted(async () => {
    // Non-Pro signed-in users see an upgrade panel instead, skip all loading.
    if (locked.value) return

    // Marketing page only: lazy-load the embedded baseline for an instant first
    // paint (kept out of the app-page bundles via the dynamic import).
    if (props.sampleKey) {
        const { SAFE_PATCHING_SAMPLES } = await import('@/shared/safe-patching-samples')

        matrix.value = SAFE_PATCHING_SAMPLES[props.sampleKey] ?? null
    }

    // Prefer the bound (installed) version, then the baseline's pick, then a
    // mid-range guess so the selector + Stable have a sensible anchor.
    selected.value = props.version || matrix.value?.selectedVersion || pickMidVersion()
    loading.value = true

    const fresh = await fetchSafetyMatrix(props.name, props.ecosystem, { version: selected.value, live: true })

    loading.value = false
    if (fresh && fresh.versions.length > 0) {
        matrix.value = fresh
        live.value = fresh.live?.merged ?? false
    }

    // Reconcile the selection against the now-available options. The bound
    // version is always an option (see selectOptions), so prefer it; otherwise
    // fall back to a mid-range version so the selector is never blank.
    if (!selected.value || !selectOptions.value.includes(selected.value)) {
        selected.value = (props.version && selectOptions.value.includes(props.version))
            ? props.version
            : pickMidVersion()
    }
})
</script>

<template>
    <div class="vsm">
        <!-- Header: ecosystem icon + name + version selector -->
        <div class="vsm__head">
            <div class="vsm__id">
                <VIcon
                    :icon="ecosystemIcon(ecosystem)"
                    size="26"
                    class="vsm__eco-icon"
                />
                <div class="vsm__id-text">
                    <span class="vsm__eco">{{ ecosystem }}</span>
                    <h3 class="vsm__name">
                        {{ displayName || name }}
                    </h3>
                </div>
            </div>
            <label
                v-if="selectOptions.length > 0"
                class="vsm__selector"
            >
                <span class="vsm__selector-label">Your version</span>
                <select
                    v-model="selected"
                    class="vsm__select"
                    @change="onSelectChange"
                >
                    <option
                        v-for="v in selectOptions"
                        :key="v"
                        :value="v"
                    >{{ v }}</option>
                </select>
            </label>
        </div>

        <!-- Package-level context: recommendation + scorecard + EOL -->
        <div
            v-if="!hideContext && (recommendation || scorecard !== null || eolProduct)"
            class="vsm__context"
        >
            <span
                v-if="recommendation"
                class="vsm__rec"
                :class="`vsm__rec--${recommendation.tone}`"
            >
                <VIcon
                    :icon="recommendation.tone === 'ok' ? 'mdi-anchor' : 'mdi-alert-outline'"
                    size="15"
                />
                {{ recommendation.text }}
            </span>
            <span
                v-if="scorecard !== null"
                class="vsm__pill"
            >OpenSSF Scorecard {{ scorecard.toFixed(1) }}</span>
            <span
                v-if="eolProduct"
                class="vsm__pill"
                :class="{ 'vsm__pill--eol': eolProduct.isEol }"
            >{{ eolProduct.productName }}{{ eolProduct.isEol ? ' · EOL' : '' }}</span>
        </div>

        <!-- Summary line -->
        <p
            v-if="sortedVersions.length > 0"
            class="vsm__summary"
        >
            <span class="vsm__summary-stat"><b>{{ matrix?.total ?? sortedVersions.length }}</b> versions</span>
            <span class="vsm__dot">·</span>
            <span class="vsm__summary-stat vsm__summary-stat--safe"><b>{{ cleanCount }}</b> Safe Harbour</span>
            <span
                v-if="live"
                class="vsm__live"
            ><VIcon
                size="13"
                icon="mdi-broadcast"
            /> live from {{ ecosystem }} registry</span>
            <span
                v-else-if="loading"
                class="vsm__live vsm__live--loading"
            ><VIcon
                size="13"
                icon="mdi-loading mdi-spin"
            /> refreshing…</span>
        </p>

        <!-- Locked (non-Pro) state -->
        <div
            v-if="locked && sortedVersions.length === 0"
            class="vsm__empty"
        >
            <VIcon
                icon="mdi-lock-outline"
                size="22"
                class="vsm__locked-icon"
            />
            <span class="vsm__locked-title">Safe Harbour is a Pro feature</span>
            <span class="vsm__locked-sub">Per-version exploit, malware &amp; EOL intelligence with safe-upgrade picks.</span>
            <RouterLink
                to="/resolve/billing"
                class="vsm__locked-cta"
            >
                Upgrade to Pro
            </RouterLink>
        </div>

        <!-- Loading skeleton -->
        <div
            v-else-if="loading && sortedVersions.length === 0"
            class="vsm__skel"
            aria-label="Loading Safe Harbour matrix…"
        >
            <div
                v-for="i in 7"
                :key="i"
                class="vsm__skel-row"
            />
        </div>

        <!-- Empty state -->
        <div
            v-else-if="sortedVersions.length === 0"
            class="vsm__empty"
        >
            <VIcon
                icon="mdi-database-off-outline"
                size="20"
            />
            No version data tracked for this package yet.
        </div>

        <!-- Matrix -->
        <div
            v-else
            class="vsm__table-wrap"
        >
            <table class="vsm__table">
                <thead>
                    <tr>
                        <th class="vsm__th vsm__th--ver">
                            Version
                        </th>
                        <th class="vsm__th">
                            EOL
                        </th>
                        <th class="vsm__th">
                            Malware
                        </th>
                        <th class="vsm__th">
                            Vulnerabilities
                        </th>
                        <th class="vsm__th">
                            Exploits
                        </th>
                    </tr>
                </thead>
                <tbody>
                    <tr
                        v-for="v in sortedVersions"
                        :key="v.version"
                        :class="{ 'vsm__row--safe': v.isSafeHarbour, 'vsm__row--selected': v.version === selected }"
                    >
                        <td
                            class="vsm__td vsm__td--ver"
                            :class="{ 'cell--safe': v.isSafeHarbour }"
                        >
                            <span class="vsm__ver">
                                <VIcon
                                    v-if="v.isSafeHarbour"
                                    size="14"
                                    icon="mdi-anchor"
                                    class="vsm__anchor"
                                />
                                {{ v.version }}
                            </span>
                            <span class="vsm__roles">
                                <SafeHarbourRoleBadge
                                    v-for="role in rolesFor(v.version, recommendations)"
                                    :key="role"
                                    :role="role"
                                    :version="v.version"
                                    :display-name="displayName || name"
                                    :reason="reasonFor(role, v)"
                                />
                            </span>
                        </td>

                        <td
                            class="vsm__td"
                            :class="{ 'cell--eol': v.isEol }"
                        >
                            <span
                                v-if="v.isEol"
                                class="vsm__chip"
                            ><VIcon
                                size="13"
                                icon="mdi-clock-alert-outline"
                            /> EOL</span>
                            <span
                                v-else
                                class="vsm__none"
                            >—</span>
                        </td>

                        <td
                            class="vsm__td"
                            :class="{ 'cell--malware': v.isMalware }"
                        >
                            <span
                                v-if="v.isMalware"
                                class="vsm__chip"
                            ><VIcon
                                size="13"
                                icon="mdi-biohazard"
                            /> Malware</span>
                            <span
                                v-else
                                class="vsm__none"
                            >—</span>
                        </td>

                        <td
                            class="vsm__td"
                            :class="v.vulnCount > 0 ? severityClass(v.maxSeverity) : ''"
                        >
                            <span
                                v-if="v.vulnCount > 0"
                                class="vsm__chip"
                            >
                                {{ v.vulnCount }}<span
                                    v-if="v.maxSeverity"
                                    class="vsm__chip-sub"
                                >{{ v.maxSeverity }}</span>
                            </span>
                            <span
                                v-else
                                class="vsm__none"
                            >—</span>
                        </td>

                        <td
                            class="vsm__td"
                            :class="v.exploitCount > 0 ? gradeClass(v.maxExploitGrade) : ''"
                        >
                            <span
                                v-if="v.exploitCount > 0"
                                class="vsm__chip"
                            >
                                {{ v.exploitCount }}<span
                                    v-if="v.maxExploitGrade"
                                    class="vsm__chip-sub"
                                >{{ v.maxExploitGrade }}</span>
                            </span>
                            <span
                                v-else
                                class="vsm__none"
                            >—</span>
                        </td>
                    </tr>
                </tbody>
            </table>
        </div>

        <!-- Keys -->
        <div
            v-if="sortedVersions.length > 0"
            class="vsm__keys"
        >
            <div class="vsm__key-group">
                <span class="vsm__key"><span class="vsm__swatch vsm__swatch--safe"><VIcon
                    size="12"
                    icon="mdi-anchor"
                /></span> Safe Harbour (clean on every axis)</span>
                <span class="vsm__key"><span class="vsm__swatch cell--malware" /> Malware</span>
                <span class="vsm__key"><span class="vsm__swatch sev--critical" /> Critical / High</span>
                <span class="vsm__key"><span class="vsm__swatch sev--medium" /> Medium / PoC</span>
                <span class="vsm__key"><span class="vsm__swatch sev--low" /> Low</span>
                <span class="vsm__key"><span class="vsm__swatch cell--eol" /> End of life</span>
            </div>
            <div class="vsm__key-group">
                <span class="vsm__key"><VIcon
                    size="15"
                    icon="mdi-rocket-launch-outline"
                    class="vsm__role"
                /> Latest: highest stable release</span>
                <span class="vsm__key"><VIcon
                    size="15"
                    icon="mdi-shield-lock-outline"
                    class="vsm__role"
                /> Safest: highest stable, no known risk</span>
                <span class="vsm__key"><VIcon
                    size="15"
                    icon="mdi-pillar"
                    class="vsm__role"
                /> Stable: closest stable to yours</span>
                <span class="vsm__key"><VIcon
                    size="15"
                    icon="mdi-sync"
                    class="vsm__role"
                /> Rolling: release day of the highest version</span>
            </div>
        </div>
    </div>
</template>

<style scoped lang="scss">
// Kit role tokens (src/styles/_kit.scss): the matrix renders in the console in light
// and dark, and on the always-light /features/safe-patching page. Every shaded cell
// also carries a word (EOL, Malware, a severity or exploit grade), never colour alone.
.vsm {
    border: 1px solid var(--vx-line);
    border-radius: 14px;
    background: var(--vx-raised);
    color: var(--vx-text);
    padding: 1.1rem 1.25rem 1.25rem;
}

.vsm__head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 1rem;
    flex-wrap: wrap;
    margin-bottom: 0.5rem;
}

.vsm__id { display: flex; align-items: center; gap: 0.7rem; min-width: 0; }
.vsm__eco-icon { color: var(--vx-accent-fg); }
.vsm__id-text { display: flex; flex-direction: column; min-width: 0; }
.vsm__eco { font-family: var(--font-mono); font-size: 0.7rem; letter-spacing: 0.12em; text-transform: uppercase; color: var(--vx-accent-fg); }
.vsm__name { font-size: 1.15rem; font-weight: 600; color: var(--vx-text); margin: 0; word-break: break-all; }

.vsm__selector { display: flex; flex-direction: column; gap: 0.2rem; }
.vsm__selector-label { font-family: var(--font-mono); font-size: 0.68rem; letter-spacing: 0.12em; text-transform: uppercase; color: var(--vx-text-muted); }
.vsm__select {
    font-family: var(--font-mono);
    font-size: 0.9rem;
    font-weight: 500;
    color: var(--vx-text);
    background: var(--vx-accent-wash);
    border: 2px solid var(--vx-line-strong);
    border-radius: 10px;
    padding: 0.4rem 0.6rem;
    min-width: 150px;
    cursor: pointer;

    &:focus { outline: none; border-color: var(--vx-accent-fill); }
}

.vsm__context {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.5rem;
    margin-bottom: 0.6rem;
}
.vsm__rec {
    display: inline-flex;
    align-items: center;
    gap: 0.3rem;
    font-size: 0.85rem;
    font-weight: 600;
    padding: 0.25rem 0.6rem;
    border-radius: 10px;
    &--ok { color: var(--vx-ok-fg); background: var(--vx-ok-wash); }
    &--warn { color: var(--vx-warn-fg); background: var(--vx-warn-wash); }
}
.vsm__pill {
    font-size: 0.75rem;
    font-weight: 600;
    color: var(--vx-text-muted);
    background: var(--vx-lane);
    padding: 0.2rem 0.55rem;
    border-radius: 999px;
    &--eol { color: var(--vx-warn-fg); background: var(--vx-warn-wash); }
}

.vsm__summary {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    flex-wrap: wrap;
    font-size: 0.85rem;
    color: var(--vx-text-muted);
    margin: 0 0 0.9rem;

    b { color: var(--vx-text); }
    &-stat--safe b { color: var(--vx-ok-fg); }
}
.vsm__dot { opacity: 0.4; }
.vsm__live {
    display: inline-flex; align-items: center; gap: 0.25rem;
    color: var(--vx-accent-fg); font-weight: 600; font-size: 0.8rem;
    &--loading { color: var(--vx-text-muted); }
}

.vsm__empty {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 0.4rem;
    padding: 1.75rem 1.5rem;
    color: var(--vx-text-muted);
    font-size: 0.9rem;
    justify-content: center;
    text-align: center;
}
.vsm__locked-icon { color: var(--vx-accent-fg); }
.vsm__locked-title { font-weight: 600; color: var(--vx-text); font-size: 1rem; }
.vsm__locked-sub { color: var(--vx-text-muted); max-width: 42ch; }
.vsm__locked-cta {
    margin-top: 0.5rem;
    display: inline-flex;
    align-items: center;
    font-weight: 600;
    font-size: 0.85rem;
    color: var(--vx-on-accent);
    background: var(--vx-accent-fill);
    padding: 0.45rem 1rem;
    border-radius: 10px;
    text-decoration: none;

    &:hover { filter: brightness(1.08); }
}

.vsm__skel {
    display: flex;
    flex-direction: column;
    gap: 0.4rem;
    padding: 0.4rem 0;
}
.vsm__skel-row {
    height: 34px;
    border-radius: 10px;
    background: linear-gradient(90deg, var(--vx-lane) 25%, var(--vx-line) 37%, var(--vx-lane) 63%);
    background-size: 400% 100%;
    animation: vsm-shimmer 1.3s ease-in-out infinite;

    @media (prefers-reduced-motion: reduce) { animation: none; }
}
.vsm__skel-row:first-child { height: 28px; opacity: 0.8; }
@keyframes vsm-shimmer {
    0% { background-position: 100% 50%; }
    100% { background-position: 0 50%; }
}

.vsm__table-wrap {
    max-height: 480px;
    overflow: auto;
    border: 1px solid var(--vx-line);
    border-radius: 10px;
}
.vsm__table {
    width: 100%;
    border-collapse: collapse;
    font-size: 0.85rem;
}
.vsm__th {
    position: sticky;
    top: 0;
    z-index: 1;
    background: var(--vx-lane);
    text-align: left;
    font-weight: 600;
    font-size: 0.72rem;
    letter-spacing: 0.04em;
    text-transform: uppercase;
    color: var(--vx-text-muted);
    padding: 0.55rem 0.7rem;
    border-bottom: 1px solid var(--vx-line);
    &--ver { min-width: 150px; }
}
.vsm__td {
    padding: 0.4rem 0.7rem;
    border-bottom: 1px solid var(--vx-line);
    white-space: nowrap;
}
.vsm__td--ver { font-family: var(--font-mono); font-weight: 500; color: var(--vx-text); display: flex; align-items: center; justify-content: space-between; gap: 0.5rem; }
.vsm__ver { display: inline-flex; align-items: center; gap: 0.3rem; }
.vsm__anchor { color: var(--vx-ok-fg); }
.vsm__roles { display: inline-flex; gap: 0.35rem; align-items: center; }
.vsm__role { color: var(--vx-accent-fg); } // legend key icons

.vsm__row--safe { background: var(--vx-ok-wash); }
.vsm__row--selected { outline: 2px solid var(--vx-accent-fill); outline-offset: -2px; }

.cell--safe { position: relative; }

.vsm__none { color: var(--vx-text-muted); opacity: 0.6; }

.vsm__chip {
    display: inline-flex;
    align-items: center;
    gap: 0.25rem;
    font-weight: 700;
    font-size: 0.8rem;
    line-height: 1;
}
.vsm__chip-sub { font-size: 0.62rem; font-weight: 700; opacity: 0.8; margin-left: 0.25rem; }

// Cause-based cell shading: a wash of the kit severity colour behind readable text.
.sev--critical { background: color-mix(in srgb, var(--vx-sev-critical) 14%, transparent); color: var(--vx-danger-fg); }
.sev--high { background: color-mix(in srgb, var(--vx-sev-high) 16%, transparent); color: var(--vx-warn-fg); }
.sev--medium { background: color-mix(in srgb, var(--vx-sev-medium) 16%, transparent); color: var(--vx-text); }
.sev--low { background: color-mix(in srgb, var(--vx-sev-low) 14%, transparent); color: var(--vx-text); }
.cell--malware { background: var(--vx-danger-wash); color: var(--vx-danger-fg); }
.cell--eol { background: var(--vx-warn-wash); color: var(--vx-warn-fg); }

.vsm__keys {
    display: flex;
    flex-direction: column;
    gap: 0.5rem;
    margin-top: 0.9rem;
    font-size: 0.78rem;
    color: var(--vx-text-muted);
}
.vsm__key-group { display: flex; flex-wrap: wrap; gap: 0.9rem; align-items: center; }
.vsm__key { display: inline-flex; align-items: center; gap: 0.35rem; }
.vsm__swatch {
    display: inline-flex; align-items: center; justify-content: center;
    width: 16px; height: 16px; border-radius: 6px;
    &--safe { background: var(--vx-ok-wash); color: var(--vx-ok-fg); border: 1px solid var(--vx-ok-fg); }
}
</style>
