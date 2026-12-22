<script setup lang="ts">
// Belai (#belai): the open source coding harness, on a white card in a cream band.
import { useGA4 } from '@shared/ga4-client'

interface Point {
    n: string
    body: string
}

const ga4 = useGA4()

const points: Point[] = [
    { n: '01', body: 'Research malware through an agent that classifies tool output before it trusts it, so the bytes stay evidence rather than a running process.' },
    { n: '02', body: 'A forged context block, an unknown nonce, or a failed hash is stripped at egress. An agent cannot widen its own tool surface.' },
    { n: '03', body: 'The role manager segments untrusted content and Belai logs nothing. Your context window stays yours.' },
    { n: '04', body: 'A fixed-argv native tool catalogue, plan and goal modes, and a prompt library as files.' },
]

const trackOut = (target: string): void => {
    ga4.trackInteraction('cross_link_click', 'navigation', `ai_features_belai_${target}`)
}
</script>

<template>
    <section
        id="belai"
        class="belai mk-section mk-section--short-top"
        data-band="cream"
    >
        <div class="fr-wrap">
            <div class="fr-card belai__panel">
                <p class="fr-ey fr-ey--teal">
                    Open source · Apache-2.0
                </p>
                <h2 class="fr-h2 fr-h2--md">
                    A safer LLM coding harness
                </h2>
                <p class="fr-mut belai__lede">
                    Belai ships the guardrails the big labs leave out. Sealed delimiters with a nonce and SHA-256 hash, a security classifier on every untrusted tool result, and fail-closed posture gates, built into the harness rather than bolted on.
                </p>
                <ul class="fr-g2 belai__points">
                    <li
                        v-for="p in points"
                        :key="p.n"
                        class="fr-pt"
                    >
                        <b>{{ p.n }}</b><span>{{ p.body }}</span>
                    </li>
                </ul>
                <div class="belai__actions">
                    <a
                        href="https://belai.vulnes.is/"
                        target="_blank"
                        rel="noopener noreferrer"
                        class="mk-btn mk-btn--ink"
                        @click="trackOut('site')"
                    >Meet Belai</a>
                    <a
                        href="https://github.com/Vulnesis/belai"
                        target="_blank"
                        rel="noopener noreferrer"
                        class="mk-btn mk-btn--line"
                        @click="trackOut('source')"
                    >Read the source</a>
                </div>
            </div>
        </div>
    </section>
</template>

<style scoped lang="scss">
@use "@styles/feature-redesign" as fr;
@use "@styles/marketing" as mk;

@include mk.section;

.belai {
    @include fr.type;
    @include fr.layout;
    @include fr.parts;
    @include mk.buttons;
}

.belai__lede {
    font-size: 16px;
    line-height: 1.65;
    margin: 14px 0 0;
    max-width: 820px;
}

.belai .belai__points {
    margin: 26px 0 0;
    padding: 0;
    list-style: none;
    gap: 16px 32px;
}

.belai__actions {
    display: flex;
    gap: 12px;
    margin-top: 28px;
    flex-wrap: wrap;
}

// The numbers sit on a white card, so they take the light-band mint.
.belai .fr-pt b { color: mk.$mint-on-light; }

.belai .belai__panel { padding: 40px; }

// The shared link colours would turn the ink button ink on hover.
.belai a.mk-btn--ink,
.belai a.mk-btn--ink:hover { color: var(--vx-cream); }

@media (max-width: fr.$bp-sm) {
    .belai .belai__panel { padding: 28px; }
}
</style>
