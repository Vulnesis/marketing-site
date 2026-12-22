<script setup lang="ts">
import { VDB_DATA_SOURCES, VDB_SCORING_SYSTEMS } from '@/shared/vdb-intelligence'
</script>

<template>
    <section id="sources" class="vsrc">
        <VContainer>
            <div class="vsrc__header">
                <p class="vsrc__label">Where the data comes from</p>
                <h2 class="vsrc__heading">
                    Named sources.<br><span class="vsrc__heading-accent">Normalised and cross-referenced.</span>
                </h2>
                <p class="vsrc__sub">
                    Government agencies, security organisations and ecosystem-specific advisories,
                    aggregated and enriched in real time. Every record keeps its upstream identifier,
                    so you can always trace a finding back to the authority that published it.
                </p>
            </div>

            <div class="vsrc__grid">
                <article
                    v-for="source in VDB_DATA_SOURCES"
                    :key="source.id"
                    class="vsrc__card"
                >
                    <div class="vsrc__card-top">
                        <span class="vsrc__mark">
                            <img
                                v-if="source.logo"
                                :src="`/icons/logo/${source.logo}`"
                                :alt="source.name"
                                loading="lazy"
                                width="28"
                                height="28"
                            >
                            <VIcon v-else :icon="source.icon" size="26" />
                        </span>
                        <span class="vsrc__coverage">{{ source.coverage }}</span>
                    </div>

                    <h3 class="vsrc__card-title">{{ source.name }}</h3>
                    <p class="vsrc__card-desc">{{ source.description }}</p>

                    <ul class="vsrc__features">
                        <li v-for="feature in source.features" :key="feature">
                            <VIcon size="14" class="vsrc__tick">mdi-check</VIcon>
                            {{ feature }}
                        </li>
                    </ul>
                </article>
            </div>

            <div class="vsrc__scoring">
                <div class="vsrc__scoring-head">
                    <h3 class="vsrc__scoring-title">Scoring frameworks applied on top</h3>
                    <p class="vsrc__scoring-sub">
                        Severity alone doesn't rank work. Every record carries the prediction and
                        weakness scores that decide what gets fixed first.
                    </p>
                </div>

                <div class="vsrc__scoring-grid">
                    <article
                        v-for="system in VDB_SCORING_SYSTEMS"
                        :key="system.id"
                        class="vsrc__score-card"
                    >
                        <span class="vsrc__mark vsrc__mark--sm">
                            <img
                                v-if="system.logo"
                                :src="`/icons/logo/${system.logo}`"
                                :alt="system.name"
                                loading="lazy"
                                width="22"
                                height="22"
                            >
                            <VIcon v-else :icon="system.icon" size="20" />
                        </span>
                        <h4 class="vsrc__score-title">{{ system.name }}</h4>
                        <p class="vsrc__score-desc">{{ system.description }}</p>
                        <ul class="vsrc__features vsrc__features--tight">
                            <li v-for="feature in system.features" :key="feature">
                                <VIcon size="13" class="vsrc__tick">mdi-check</VIcon>
                                {{ feature }}
                            </li>
                        </ul>
                    </article>
                </div>
            </div>
        </VContainer>
    </section>
</template>

<style scoped lang="scss">
@use "@styles/marketing" as mk;

// The sources section is an ink band in both themes, so it uses the non-flipping brand
// tokens. Cards sit a step lighter than the band.
$dark: var(--vx-ink-2);
$card-bg: color-mix(in srgb, var(--vx-ink-2) 94%, var(--vx-bone));
$card-bg-2: color-mix(in srgb, var(--vx-ink-2) 90%, var(--vx-bone));
$cyan: var(--vx-mint);
$serif: mk.$display;

.vsrc {
    background: $dark;
    color: var(--vx-white);
    padding: 96px 0 104px;
}

// ── Header ──────────────────────────────────────────────────────────────────

.vsrc__header {
    max-width: 720px;
    margin: 0 auto 56px;
    text-align: center;
}

.vsrc__label {
    font-size: 0.72rem;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.14em;
    color: $cyan;
    margin: 0 0 16px;
}

.vsrc__heading {
    font-family: $serif;
    font-size: clamp(1.8rem, 3.2vw, 2.75rem);
    font-weight: 400;
    line-height: 1.15;
    margin: 0 0 18px;
}

.vsrc__heading-accent {
    color: $cyan;
}

.vsrc__sub {
    font-size: 0.98rem;
    color: rgba(255, 255, 255, 0.68);
    line-height: 1.7;
    margin: 0;
}

// ── Source grid ─────────────────────────────────────────────────────────────

.vsrc__grid {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 14px;

    @media (max-width: 960px) {
        grid-template-columns: repeat(2, 1fr);
    }

    @media (max-width: 600px) {
        grid-template-columns: 1fr;
    }
}

.vsrc__card {
    background: $card-bg;
    border: 1px solid rgba(255, 255, 255, 0.06);
    border-radius: 12px;
    padding: 24px 22px 22px;
    display: flex;
    flex-direction: column;
    transition: transform 0.25s ease, border-color 0.25s ease, box-shadow 0.25s ease;

    &:hover {
        transform: translateY(-4px);
        border-color: color-mix(in srgb, $cyan 35%, transparent);
        box-shadow: 0 12px 40px rgba(0, 0, 0, 0.28);
    }
}

.vsrc__card-top {
    display: flex;
    align-items: center;
    gap: 12px;
    margin-bottom: 16px;
}

.vsrc__mark {
    width: 44px;
    height: 44px;
    flex-shrink: 0;
    border-radius: 10px;
    background: rgba(255, 255, 255, 0.94);
    display: flex;
    align-items: center;
    justify-content: center;
    color: $dark;

    img {
        width: 28px;
        height: 28px;
        object-fit: contain;
    }

    &--sm {
        width: 36px;
        height: 36px;
        border-radius: 9px;

        img {
            width: 22px;
            height: 22px;
        }
    }
}

.vsrc__coverage {
    font-size: 0.62rem;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.08em;
    line-height: 1.4;
    color: $cyan;
    background: color-mix(in srgb, $cyan 10%, transparent);
    border-radius: 4px;
    padding: 4px 8px;
}

.vsrc__card-title {
    font-size: 1.02rem;
    font-weight: 700;
    color: var(--vx-white);
    margin: 0 0 8px;
}

.vsrc__card-desc {
    font-size: 0.87rem;
    color: rgba(255, 255, 255, 0.62);
    line-height: 1.65;
    margin: 0 0 16px;
}

.vsrc__features {
    list-style: none;
    padding: 0;
    margin: auto 0 0;

    li {
        display: flex;
        align-items: flex-start;
        gap: 8px;
        font-size: 0.8rem;
        color: rgba(255, 255, 255, 0.78);
        line-height: 1.5;
        margin-bottom: 6px;

        &:last-child {
            margin-bottom: 0;
        }
    }

    &--tight li {
        font-size: 0.78rem;
    }
}

.vsrc__tick {
    color: $cyan;
    flex-shrink: 0;
    margin-top: 2px;
}

// ── Scoring band ────────────────────────────────────────────────────────────

.vsrc__scoring {
    margin-top: 56px;
    padding-top: 48px;
    border-top: 1px solid rgba(255, 255, 255, 0.1);
}

.vsrc__scoring-head {
    max-width: 620px;
    margin: 0 0 32px;
}

.vsrc__scoring-title {
    font-family: $serif;
    font-size: clamp(1.35rem, 2.2vw, 1.75rem);
    font-weight: 400;
    margin: 0 0 10px;
}

.vsrc__scoring-sub {
    font-size: 0.92rem;
    color: rgba(255, 255, 255, 0.62);
    line-height: 1.65;
    margin: 0;
}

.vsrc__scoring-grid {
    display: grid;
    grid-template-columns: repeat(4, 1fr);
    gap: 14px;

    @media (max-width: 1100px) {
        grid-template-columns: repeat(2, 1fr);
    }

    @media (max-width: 600px) {
        grid-template-columns: 1fr;
    }
}

.vsrc__score-card {
    background: linear-gradient(160deg, $card-bg, $card-bg-2);
    border: 1px solid rgba(255, 255, 255, 0.06);
    border-radius: 12px;
    padding: 22px 20px;
    display: flex;
    flex-direction: column;
}

.vsrc__score-title {
    font-size: 0.95rem;
    font-weight: 700;
    color: var(--vx-white);
    margin: 14px 0 8px;
}

.vsrc__score-desc {
    font-size: 0.83rem;
    color: rgba(255, 255, 255, 0.6);
    line-height: 1.6;
    margin: 0 0 14px;
}
</style>
