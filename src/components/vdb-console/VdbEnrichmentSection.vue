<script setup lang="ts">
import { Icon } from '@iconify/vue'
import { VDB_SOURCES } from '@shared/marketing-counts'

const features = [
    {
        icon: 'carbon:search-locate',
        title: `${VDB_SOURCES} sources, one query`,
        description: `CVE, GHSA, PYSEC, RUSTSEC, OSV, vendor advisories and the rest of ${VDB_SOURCES} sources, normalised and cross-referenced. Look up by any identifier.`,
        tier: 'COMMUNITY',
    },
    {
        icon: 'mdi-virus',
        title: 'Malware as first-class data',
        description: 'Malicious packages indexed alongside vulnerabilities. Query whether a package is a known cryptominer, backdoor, or typosquat. No one else does this.',
        tier: 'PRO',
    },
    {
        icon: 'carbon:version',
        title: 'Safe harbour versioning',
        description: "For every vulnerability, the nearest safe version to upgrade to. Don't upgrade to a fix that introduces worse problems. API-level, no source code access needed.",
        tier: 'PRO',
    },
    {
        icon: 'carbon:warning-alt',
        title: 'Exploit intelligence',
        description: 'Exploit maturity from POC → commercial → weaponised. EPSS and CESS scores. CISA KEV status. Ransomware campaign association. All in one response.',
        tier: 'PRO',
    },
    {
        icon: 'carbon:timer',
        title: 'End of Life data',
        description: 'Know when a product or package has reached end of life. No patch is coming, so plan your migration before the next vulnerability drops.',
        tier: 'PRO',
    },
    {
        icon: 'carbon:machine-learning-model',
        title: 'AI-generated advisories',
        description: "Plain-English explanations of each vulnerability: what it is, how it's exploited, what to do about it. Written for developers, not compliance teams.",
        tier: 'PRO',
    },
]
</script>

<template>
    <section id="enrichment" class="enrichment">
        <VContainer>
            <div class="enrichment__header">
                <p class="enrichment__label">UNDER THE HOOD</p>
                <h2 class="enrichment__heading">
                    Everything in one place.<br>Actually enriched.
                </h2>
                <p class="enrichment__sub">
                    NVD enriches a fraction of what's published. VDB aggregates 160 upstream
                    sources, cross-references identifiers, and adds the enrichment that actually
                    moves remediation forward.
                </p>
            </div>

            <div class="enrichment__cards-wrap">
                <div class="enrichment__grid">
                    <div
                        v-for="(feat, idx) in features"
                        :key="feat.title"
                        class="enrichment__card"
                    >
                        <span class="enrichment__card-num">{{ String(idx + 1).padStart(2, '0') }}</span>

                        <div class="enrichment__card-icon-wrap">
                            <Icon :icon="feat.icon" class="enrichment__card-icon" />
                        </div>

                        <div class="enrichment__card-header">
                            <h3 class="enrichment__card-title">{{ feat.title }}</h3>
                            <span
                                class="enrichment__tier"
                                :class="feat.tier === 'COMMUNITY' ? 'enrichment__tier--community' : 'enrichment__tier--pro'"
                            >
                                {{ feat.tier }}
                            </span>
                        </div>

                        <p class="enrichment__card-desc">{{ feat.description }}</p>
                    </div>
                </div>
            </div>
        </VContainer>
    </section>
</template>

<style scoped lang="scss">
@use "@styles/marketing" as mk;

// The band flips with the theme; the cards on it are ink in both themes, so they use the
// non-flipping brand tokens.
$dark: var(--vx-text);
$card-bg: var(--vx-ink-2);
$card-bg-2: color-mix(in srgb, var(--vx-ink-2) 92%, var(--vx-bone));
$cyan: var(--vx-mint);
$teal: var(--vx-accent-fg);
$gold: var(--vx-sand);

.enrichment {
    background: var(--vx-lane);
    padding: 96px 0 104px;
}

// ── Header ──────────────────────────────────────────────────────────────────

.enrichment__header {
    text-align: center;
    max-width: 620px;
    margin: 0 auto 56px;
}

.enrichment__label {
    font-size: 0.72rem;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.14em;
    color: $teal;
    margin: 0 0 20px;
}

.enrichment__heading {
    font-family: mk.$display;
    font-size: clamp(2rem, 3.5vw, 2.8rem);
    font-weight: 700;
    color: $dark;
    line-height: 1.15;
    margin: 0 0 16px;
}

.enrichment__sub {
    font-size: 0.95rem;
    color: var(--vx-text-muted);
    line-height: 1.7;
    margin: 0;
}

// ── Cards wrapper (matches VdbFeaturesSection) ──────────────────────────────

.enrichment__cards-wrap {
    background: var(--vx-line);
    border-radius: 20px;
    padding: 16px;
}

// ── Grid ────────────────────────────────────────────────────────────────────

.enrichment__grid {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 12px;

    @media (max-width: 960px) {
        grid-template-columns: repeat(2, 1fr);
    }

    @media (max-width: 600px) {
        grid-template-columns: 1fr;
    }
}

// ── Card ────────────────────────────────────────────────────────────────────

.enrichment__card {
    position: relative;
    background: $card-bg;
    border-radius: 12px;
    padding: 30px 28px 28px;
    display: flex;
    flex-direction: column;
    overflow: hidden;
    transition: transform 0.3s ease, box-shadow 0.3s ease;

    &:nth-child(even) {
        background: linear-gradient(160deg, $card-bg, $card-bg-2);
    }

    &:hover {
        transform: translateY(-4px);
        box-shadow:
            0 12px 40px rgba(11, 17, 26, 0.25),
            0 0 0 1px color-mix(in srgb, $cyan 15%, transparent);

        .enrichment__card-icon-wrap {
            background: color-mix(in srgb, $cyan 18%, transparent);
            transform: scale(1.06);
        }

        .enrichment__card-num {
            opacity: 0.07;
        }
    }
}

// ── Numbered watermark ──────────────────────────────────────────────────────

.enrichment__card-num {
    position: absolute;
    top: 12px;
    right: 16px;
    font-family: var(--font-mono);
    font-size: 3rem;
    font-weight: 800;
    color: rgba(255, 255, 255, 0.035);
    line-height: 1;
    pointer-events: none;
    user-select: none;
    transition: opacity 0.3s ease;
}

// ── Icon ────────────────────────────────────────────────────────────────────

.enrichment__card-icon-wrap {
    width: 48px;
    height: 48px;
    border-radius: 12px;
    background: color-mix(in srgb, $cyan 10%, transparent);
    display: flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
    margin-bottom: 20px;
    transition: background 0.3s ease, transform 0.3s ease;
}

.enrichment__card-icon {
    font-size: 1.5rem;
    color: $cyan;
}

// ── Card header (title + tier badge) ────────────────────────────────────────

.enrichment__card-header {
    display: flex;
    align-items: center;
    gap: 10px;
    margin-bottom: 10px;
    flex-wrap: wrap;
}

.enrichment__card-title {
    font-size: 1.05rem;
    font-weight: 700;
    color: var(--vx-white);
    margin: 0;
    line-height: 1.3;
}

// ── Tier badges ─────────────────────────────────────────────────────────────

.enrichment__tier {
    font-size: 0.55rem;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.1em;
    padding: 3px 8px;
    border-radius: 4px;
    flex-shrink: 0;

    &--community {
        color: $gold;
        background: color-mix(in srgb, $gold 15%, transparent);
    }

    &--pro {
        color: $cyan;
        background: color-mix(in srgb, $cyan 10%, transparent);
    }
}

// ── Description ─────────────────────────────────────────────────────────────

.enrichment__card-desc {
    font-size: 0.88rem;
    color: rgba(255, 255, 255, 0.6);
    line-height: 1.65;
    margin: 0;
    flex: 1;
}
</style>
