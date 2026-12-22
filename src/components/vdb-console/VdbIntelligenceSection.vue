<script setup lang="ts">
import { VDB_AI_CAPABILITIES, VDB_PROCESSING_CAPABILITIES } from '@/shared/vdb-intelligence'
</script>

<template>
    <section id="ai-enrichment" class="vint">
        <VContainer>
            <div class="vint__header">
                <p class="vint__label">AI enrichment</p>
                <h2 class="vint__heading">
                    Advisories are prose.<br>Decisions need structure.
                </h2>
                <p class="vint__sub">
                    Upstream advisories describe a vulnerability in a paragraph of English. Machine
                    learning turns that paragraph into the fields triage actually needs: affected
                    functions, version ranges, fix commits, and a prediction of whether anyone will
                    exploit it.
                </p>
            </div>

            <div class="vint__grid">
                <article
                    v-for="capability in VDB_AI_CAPABILITIES"
                    :key="capability.id"
                    class="vint__card"
                >
                    <span class="vint__icon-wrap">
                        <img
                            v-if="capability.image"
                            :src="capability.image"
                            :alt="capability.title"
                            loading="lazy"
                            width="30"
                            height="30"
                        >
                        <VIcon v-else :icon="capability.icon" size="24" class="vint__icon" />
                    </span>

                    <h3 class="vint__card-title">{{ capability.title }}</h3>
                    <p class="vint__card-desc">{{ capability.description }}</p>

                    <p class="vint__example">
                        <span class="vint__example-label">Example</span>
                        {{ capability.example }}
                    </p>
                </article>
            </div>

            <div class="vint__pipeline">
                <div class="vint__pipeline-head">
                    <h3 class="vint__pipeline-title">The processing pipeline behind it</h3>
                    <p class="vint__pipeline-sub">
                        What runs on every record before it reaches the API.
                    </p>
                </div>

                <div class="vint__pipeline-grid">
                    <article
                        v-for="capability in VDB_PROCESSING_CAPABILITIES"
                        :key="capability.id"
                        class="vint__proc-card"
                    >
                        <VIcon :icon="capability.icon" size="22" class="vint__proc-icon" />
                        <h4 class="vint__proc-title">{{ capability.title }}</h4>
                        <p class="vint__proc-desc">{{ capability.description }}</p>
                        <ul class="vint__proc-list">
                            <li v-for="detail in capability.details" :key="detail">{{ detail }}</li>
                        </ul>
                    </article>
                </div>
            </div>
        </VContainer>
    </section>
</template>

<style scoped lang="scss">
@use "@styles/marketing" as mk;

// The band and the pipeline cards flip with the theme; the capability cards are ink in
// both themes, so they use the non-flipping brand tokens.
$dark: var(--vx-text);
$card-bg: var(--vx-ink-2);
$card-bg-2: color-mix(in srgb, var(--vx-ink-2) 92%, var(--vx-bone));
$cyan: var(--vx-mint);
$teal: var(--vx-accent-fg);
$serif: mk.$display;

.vint {
    background: var(--vx-lane);
    padding: 96px 0 104px;
}

// ── Header ──────────────────────────────────────────────────────────────────

.vint__header {
    max-width: 660px;
    margin: 0 auto 56px;
    text-align: center;
}

.vint__label {
    font-size: 0.72rem;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.14em;
    color: $teal;
    margin: 0 0 20px;
}

.vint__heading {
    font-family: $serif;
    font-size: clamp(2rem, 3.5vw, 2.8rem);
    font-weight: 700;
    color: $dark;
    line-height: 1.15;
    margin: 0 0 16px;
}

.vint__sub {
    font-size: 0.95rem;
    color: var(--vx-text-muted);
    line-height: 1.7;
    margin: 0;
}

// ── AI capability cards ─────────────────────────────────────────────────────

.vint__grid {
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

.vint__card {
    background: $card-bg;
    border-radius: 12px;
    padding: 28px 26px 26px;
    display: flex;
    flex-direction: column;
    transition: transform 0.3s ease, box-shadow 0.3s ease;

    &:nth-child(even) {
        background: linear-gradient(160deg, $card-bg, $card-bg-2);
    }

    &:hover {
        transform: translateY(-4px);
        box-shadow:
            0 12px 40px rgba(11, 17, 26, 0.25),
            0 0 0 1px color-mix(in srgb, $cyan 15%, transparent);

        .vint__icon-wrap {
            background: color-mix(in srgb, $cyan 18%, transparent);
            transform: scale(1.06);
        }
    }
}

.vint__icon-wrap {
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

    img {
        width: 30px;
        height: 30px;
        object-fit: contain;
    }
}

.vint__icon {
    color: $cyan;
}

.vint__card-title {
    font-size: 1.02rem;
    font-weight: 700;
    color: var(--vx-white);
    margin: 0 0 10px;
    line-height: 1.3;
}

.vint__card-desc {
    font-size: 0.87rem;
    color: rgba(255, 255, 255, 0.6);
    line-height: 1.65;
    margin: 0 0 18px;
    flex: 1;
}

.vint__example {
    font-size: 0.78rem;
    color: rgba(255, 255, 255, 0.72);
    line-height: 1.55;
    margin: 0;
    padding: 12px 14px;
    border-radius: 8px;
    background: rgba(0, 0, 0, 0.22);
    border-left: 2px solid color-mix(in srgb, $cyan 50%, transparent);
}

.vint__example-label {
    display: block;
    font-size: 0.6rem;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.1em;
    color: $cyan;
    margin-bottom: 4px;
}

// ── Processing pipeline ─────────────────────────────────────────────────────

.vint__pipeline {
    margin-top: 56px;
    padding-top: 48px;
    border-top: 1px solid var(--vx-line);
}

.vint__pipeline-head {
    max-width: 620px;
    margin: 0 0 32px;
}

.vint__pipeline-title {
    font-family: $serif;
    font-size: clamp(1.35rem, 2.2vw, 1.75rem);
    font-weight: 700;
    color: $dark;
    margin: 0 0 8px;
}

.vint__pipeline-sub {
    font-size: 0.92rem;
    color: var(--vx-text-muted);
    line-height: 1.65;
    margin: 0;
}

.vint__pipeline-grid {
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

.vint__proc-card {
    background: var(--vx-raised);
    border: 1px solid var(--vx-line);
    border-radius: 12px;
    padding: 22px 20px;
}

.vint__proc-icon {
    color: $teal;
    margin-bottom: 12px;
}

.vint__proc-title {
    font-size: 0.92rem;
    font-weight: 700;
    color: $dark;
    margin: 0 0 8px;
}

.vint__proc-desc {
    font-size: 0.83rem;
    color: var(--vx-text-muted);
    line-height: 1.6;
    margin: 0 0 12px;
}

.vint__proc-list {
    list-style: none;
    padding: 0;
    margin: 0;

    li {
        position: relative;
        font-size: 0.78rem;
        color: var(--vx-text-muted);
        line-height: 1.5;
        padding-left: 14px;
        margin-bottom: 5px;

        &::before {
            content: '';
            position: absolute;
            left: 0;
            top: 8px;
            width: 5px;
            height: 5px;
            border-radius: 50%;
            background: $teal;
        }

        &:last-child {
            margin-bottom: 0;
        }
    }
}
</style>
