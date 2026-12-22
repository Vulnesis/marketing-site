<script setup lang="ts">
import KevDownloadDialog from '@/components/kev/KevDownloadDialog.vue'
import { useGA4 } from '@shared/ga4-client'
import {
    DIRECT_ASSERTION_REASONS,
    NON_QUALIFYING_REASONS,
    REASON_LABELS,
} from '@shared/vulnetix-kev-reasons'
import { ref } from 'vue'

const ga4 = useGA4()

const dialogOpen = ref(false)
const dialogFormat = ref<'csv' | 'json'>('csv')

function openDownload(format: 'csv' | 'json'): void {
    dialogFormat.value = format
    dialogOpen.value = true
}

// The reason keys from the shared map, grouped by what they can do. This used
// to be a hand-written list that had drifted: it named ten of the sixteen
// keys, omitted every direct-assertion signal except ransomware, and showed
// critical_cvss as if it could put a CVE on the list.
const reasonKeys = Object.keys(REASON_LABELS)
const directReasons = reasonKeys.filter(k => DIRECT_ASSERTION_REASONS.has(k))
const contextReasons = reasonKeys.filter(k => NON_QUALIFYING_REASONS.has(k))
const corroboratingReasons = reasonKeys.filter(
    k => !DIRECT_ASSERTION_REASONS.has(k) && !NON_QUALIFYING_REASONS.has(k),
)

async function copyCliCmd() {
    await navigator.clipboard.writeText('vulnesis vdb kev download')
    ga4.trackInteraction('vulnetix_kev_cli_copy', 'engagement', 'vdb_page')
}
</script>

<template>
    <section id="vulnetix-kev" class="vkev">
        <VContainer>
            <div class="vkev__header">
                <p class="vkev__label">DOWNLOAD · DAILY REFRESH</p>
                <h2 class="vkev__heading vkev__heading-accent">
                    Vulnesis Known Exploited Vulnerabilities
                </h2>
                <p class="vkev__sub">
                    An independent, evidence-driven catalogue of CVEs with evidence of exploitation
                    but <strong>not yet flagged</strong> by CISA KEV or ENISA's EU KEV. Built from
                    vendor and researcher exploitation reports, MISP, CrowdSec and Shadowserver
                    sightings, and weaponisation artefacts (Snort rules, Nuclei templates, Metasploit
                    modules, Nmap NSE scripts, YARA rules), refreshed daily. Every entry carries the
                    evidence signals behind its listing.
                </p>
            </div>

            <div class="vkev__cta-row">
                <button
                    class="vkev__btn vkev__btn--primary"
                    @click="openDownload('csv')"
                >
                    <VIcon size="18" class="me-2">mdi-download</VIcon>
                    Download CSV
                </button>

                <button
                    class="vkev__btn vkev__btn--secondary"
                    @click="openDownload('json')"
                >
                    <VIcon size="18" class="me-2">mdi-code-json</VIcon>
                    Download JSON
                </button>
            </div>

            <KevDownloadDialog
                v-model="dialogOpen"
                :format="dialogFormat"
                origin="vdb_page"
            />

            <div class="vkev__cli">
                <p class="vkev__cli-label">Or from the CLI</p>
                <button class="vkev__cli-cmd" @click="copyCliCmd" title="Click to copy">
                    <span class="vkev__cli-prompt">$</span>
                    <code>vulnesis vdb kev download</code>
                    <VIcon size="14" class="vkev__cli-copy">mdi-content-copy</VIcon>
                </button>
                <p class="vkev__cli-note">
                    Add the authority catalogues with <code>--include-cisa --include-enisa</code>;
                    filter by reason with <code>--reason known_ransomware</code> or
                    <code>--reason snort_rule --reason metasploit_module</code>.
                    <RouterLink to="/docs/cli-reference/vdb/#vdb-kev-list">CLI reference →</RouterLink>
                </p>
            </div>

            <div class="vkev__reasons">
                <p class="vkev__reasons-label">
                    Evidence signals. A direct assertion lists a CVE on its own; a sighting needs a
                    second independent signal; an exploit artefact never lists one alone.
                </p>
                <div class="vkev__reasons-chips">
                    <span
                        v-for="r in directReasons"
                        :key="r"
                        class="vkev__chip vkev__chip--accent"
                        :title="`${REASON_LABELS[r]}: direct assertion, sufficient on its own`"
                    >{{ r }}</span>
                    <span
                        v-for="r in corroboratingReasons"
                        :key="r"
                        class="vkev__chip"
                        :title="`${REASON_LABELS[r]}: counts alongside another signal`"
                    >{{ r }}</span>
                </div>
                <p class="vkev__reasons-label">
                    Context only, never qualifying:
                    <span
                        v-for="r in contextReasons"
                        :key="r"
                        class="vkev__chip"
                        :title="`${REASON_LABELS[r]}: shown for context, never puts a CVE on the list`"
                    >{{ r }}</span>
                </p>
            </div>
        </VContainer>
    </section>
</template>

<style scoped lang="scss">
@use "@styles/marketing" as mk;

// The KEV section is an ink band in both themes, so it uses the non-flipping brand tokens.
$dark: var(--vx-ink-2);
$cyan: var(--vx-mint);
$serif: mk.$display;

.vkev {
    background: $dark;
    padding: 96px 0 104px;
    color: var(--vx-white);
}

.vkev__header {
    max-width: 760px;
    margin: 0 auto 40px;
    text-align: center;
}

.vkev__label {
    font-size: 0.75rem;
    font-weight: 700;
    letter-spacing: 0.14em;
    color: $cyan;
    text-transform: uppercase;
    margin: 0 0 16px;
}

.vkev__heading {
    font-family: $serif;
    font-size: clamp(1.8rem, 3.2vw, 2.75rem);
    font-weight: 400;
    line-height: 1.15;
    margin: 0 0 18px;
}

.vkev__heading-accent {
    color: $cyan;
}

.vkev__sub {
    font-size: 1rem;
    color: rgba(255, 255, 255, 0.68);
    line-height: 1.65;
    margin: 0;

    strong {
        color: var(--vx-white);
    }
}

.vkev__cta-row {
    display: flex;
    gap: 12px;
    justify-content: center;
    flex-wrap: wrap;
    margin: 32px 0 14px;
}

.vkev__btn {
    display: inline-flex;
    align-items: center;
    padding: 12px 26px;
    font-size: 0.95rem;
    font-weight: 600;
    border-radius: 10px;
    border: 1px solid transparent;
    cursor: pointer;
    transition: transform 0.15s ease, filter 0.15s ease, border-color 0.15s ease;

    &:disabled {
        opacity: 0.6;
        cursor: progress;
    }

    &:not(:disabled):hover {
        transform: translateY(-1px);
        filter: brightness(1.05);
    }

    &--primary {
        background: $cyan;
        color: $dark;
        border-color: $cyan;
    }

    &--secondary {
        background: transparent;
        color: var(--vx-white);
        border-color: rgba(255, 255, 255, 0.25);

        &:not(:disabled):hover {
            border-color: $cyan;
            color: $cyan;
        }
    }
}

.vkev__error {
    text-align: center;
    color: var(--vx-coral);
    font-size: 0.9rem;
    margin: 8px 0 0;
}

.vkev__cli {
    max-width: 560px;
    margin: 40px auto 0;
    text-align: center;
}

.vkev__cli-label {
    font-size: 0.75rem;
    font-weight: 700;
    color: rgba(255, 255, 255, 0.45);
    letter-spacing: 0.1em;
    text-transform: uppercase;
    margin: 0 0 10px;
}

.vkev__cli-cmd {
    display: inline-flex;
    align-items: center;
    gap: 10px;
    padding: 10px 18px;
    font-family: var(--font-mono);
    background: rgba(0, 0, 0, 0.35);
    border: 1px solid rgba(255, 255, 255, 0.08);
    border-radius: 8px;
    color: var(--vx-white);
    cursor: pointer;
    transition: border-color 0.15s ease, background 0.15s ease;

    &:hover {
        border-color: color-mix(in srgb, $cyan 60%, transparent);
        background: color-mix(in srgb, $cyan 6%, transparent);
    }

    code {
        background: none;
        color: var(--vx-white);
        padding: 0;
    }
}

.vkev__cli-prompt {
    color: $cyan;
}

.vkev__cli-copy {
    color: rgba(255, 255, 255, 0.4);
}

.vkev__cli-note {
    font-size: 0.85rem;
    color: rgba(255, 255, 255, 0.55);
    margin: 14px 0 0;
    line-height: 1.6;

    code {
        background: rgba(255, 255, 255, 0.06);
        padding: 2px 6px;
        border-radius: 4px;
        font-family: var(--font-mono);
        font-size: 0.82rem;
        color: rgba(255, 255, 255, 0.82);
    }

    a {
        color: $cyan;
        text-decoration: none;

        &:hover {
            text-decoration: underline;
        }
    }
}

.vkev__reasons {
    max-width: 860px;
    margin: 40px auto 0;
    text-align: center;
}

.vkev__reasons-label {
    font-size: 0.75rem;
    font-weight: 700;
    color: rgba(255, 255, 255, 0.45);
    letter-spacing: 0.1em;
    text-transform: uppercase;
    margin: 0 0 14px;
}

.vkev__reasons-chips {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    justify-content: center;
}

.vkev__chip {
    font-family: var(--font-mono);
    font-size: 0.8rem;
    padding: 5px 12px;
    border-radius: 100px;
    background: rgba(255, 255, 255, 0.05);
    border: 1px solid rgba(255, 255, 255, 0.08);
    color: rgba(255, 255, 255, 0.78);

    &--accent {
        background: color-mix(in srgb, $cyan 10%, transparent);
        border-color: color-mix(in srgb, $cyan 25%, transparent);
        color: $cyan;
    }
}
</style>
