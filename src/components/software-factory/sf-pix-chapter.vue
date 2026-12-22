<script setup lang="ts">
// One chapter of the Strix Personal Assistant story (@shared/pix-story): the time on a sample day,
// what you say on the call (drawn as an example), what Strix does, what the Software Factory does
// behind the call, what you get, and a figure read from a capture on the page. A single phone
// sits beside the words; two or three sit in a row under them, so each keeps a phone's width.
// A desktop capture spans the chapter. Every capture is an SfShots slot, so one that is not
// published draws nothing and its caption waits for it.
import { computed, ref } from 'vue'
import SfShots from './sf-shots.vue'
import SfStopRings from './sf-stop-rings.vue'
import type { PixChapter } from '@shared/pix-story'

const props = defineProps<{ chapter: PixChapter }>()

const emit = defineEmits<{ interact: [name: string, detail: string]; link: [to: string] }>()

const shown = ref<string[]>([])

const onShown = (stems: string[]): void => {
    shown.value = [...shown.value, ...stems]
}

const single = computed<boolean>(() => props.chapter.phones.length === 1)
const anyPhone = computed<boolean>(() => props.chapter.phones.some(p => shown.value.includes(p.stem)))
</script>

<template>
    <article
        :id="chapter.id"
        class="pc"
        :class="{ 'pc--single': single && anyPhone }"
        :aria-labelledby="`pc-h-${chapter.id}`"
    >
        <div class="pc__text">
            <p class="pc__when">
                <span class="pc__n">{{ chapter.n }}</span>
                <span>{{ chapter.when }}</span>
            </p>
            <h2
                :id="`pc-h-${chapter.id}`"
                class="pc__h2"
            >
                {{ chapter.h2 }}
            </h2>

            <figure class="pc__say">
                <figcaption class="pc__say-label">
                    For example, you say
                </figcaption>
                <blockquote class="pc__bubble">
                    {{ chapter.say }}
                </blockquote>
            </figure>

            <dl class="pc__dl">
                <div>
                    <dt>Strix</dt>
                    <dd>{{ chapter.pix }}</dd>
                </div>
                <div>
                    <dt>Behind the call</dt>
                    <dd>{{ chapter.factory }}</dd>
                </div>
                <div class="pc__value">
                    <dt>What you get</dt>
                    <dd>{{ chapter.value }}</dd>
                </div>
            </dl>

            <p
                v-if="chapter.proof"
                class="pc__proof"
            >
                <span class="pc__proof-label">From our own factory</span>
                {{ chapter.proof }}
            </p>

            <p
                v-if="chapter.links"
                class="pc__links"
            >
                <RouterLink
                    v-for="l in chapter.links"
                    :key="l.to"
                    :to="l.to"
                    @click="emit('link', l.to)"
                >
                    {{ l.text }}
                </RouterLink>
            </p>
        </div>

        <div
            class="pc__phones"
            :class="[`pc__phones--${chapter.phones.length}`, { 'is-empty': !anyPhone }]"
        >
            <figure
                v-for="p in chapter.phones"
                :key="p.stem"
                class="pc__phone"
                :class="{ 'is-shown': shown.includes(p.stem) }"
            >
                <SfShots
                    :stems="[p.stem]"
                    @shown="onShown"
                />
                <figcaption v-if="shown.includes(p.stem)">
                    <strong>{{ p.lead }}</strong> {{ p.caption }}
                </figcaption>
            </figure>
        </div>

        <div
            v-if="chapter.stops"
            class="pc__wide"
        >
            <SfStopRings @interact="(n, d) => emit('interact', n, d)" />
        </div>

        <figure
            v-if="chapter.desk"
            class="pc__wide pc__desk"
            :class="{ 'is-shown': shown.includes(chapter.desk.stem) }"
        >
            <SfShots
                :stems="[chapter.desk.stem]"
                @shown="onShown"
            />
            <figcaption v-if="shown.includes(chapter.desk.stem)">
                {{ chapter.desk.caption }}
            </figcaption>
        </figure>
    </article>
</template>

<style scoped lang="scss">
.pc {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: 32px 56px;
    align-items: start;
    scroll-margin-top: 80px;

    &--single {
        grid-template-columns: minmax(0, 1fr) 320px;

        @media (max-width: 900px) { grid-template-columns: minmax(0, 1fr); }
    }
}

.pc__text { min-width: 0; }

.pc__when {
    display: flex;
    align-items: center;
    gap: 12px;
    margin: 0 0 12px;
    font-family: var(--font-mono);
    font-size: 13px;
    letter-spacing: 0.06em;
    color: var(--vx-mint-strong);
}

.pc__n {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    min-width: 34px;
    height: 26px;
    border-radius: var(--radius-pill);
    background: var(--vx-ink);
    color: var(--vx-mint);
    font-size: 12px;
}

.pc__h2 {
    margin: 0;
    font-size: clamp(1.6rem, 2.8vw, 2.2rem);
    font-weight: 600;
    line-height: 1.15;
    letter-spacing: -0.02em;
    color: var(--vx-ink);
}

.pc__say { margin: 22px 0 0; }

.pc__say-label {
    margin: 0 0 6px;
    font-family: var(--font-mono);
    font-size: 11px;
    letter-spacing: 0.12em;
    text-transform: uppercase;
    color: var(--vx-fg-muted);
}

.pc__bubble {
    display: inline-block;
    margin: 0;
    max-width: 560px;
    padding: 12px 18px;
    border-radius: 18px 18px 18px 4px;
    background: var(--vx-ink);
    color: var(--vx-cream);
    font-size: 17px;
    line-height: 1.5;
}

.pc__dl {
    display: grid;
    gap: 14px;
    margin: 22px 0 0;

    dt {
        font-family: var(--font-mono);
        font-size: 12px;
        letter-spacing: 0.1em;
        text-transform: uppercase;
        color: var(--vx-mint-strong);
    }

    dd { margin: 4px 0 0; font-size: 1.02rem; line-height: 1.65; color: var(--vx-fg-muted); }
}

.pc__value dd { font-weight: 600; color: var(--vx-ink); }

.pc__proof {
    margin: 20px 0 0;
    padding: 16px 18px;
    border: 1px solid color-mix(in srgb, var(--vx-mint-strong) 40%, transparent);
    border-radius: 12px;
    background: color-mix(in srgb, var(--vx-mint) 12%, var(--vx-cream));
    font-size: 1rem;
    line-height: 1.6;
    color: var(--vx-ink);
}

.pc__proof-label {
    display: block;
    margin-bottom: 4px;
    font-family: var(--font-mono);
    font-size: 11px;
    letter-spacing: 0.12em;
    text-transform: uppercase;
    color: var(--vx-mint-strong);
}

.pc__links {
    display: flex;
    flex-wrap: wrap;
    gap: 6px 20px;
    margin: 18px 0 0;
    font-weight: 600;

    a { color: var(--vx-mint-strong); }
}

// Phones: one beside the words, or a row of two or three under them.
.pc__phones {
    display: grid;
    grid-template-columns: repeat(var(--pc-cols, 1), minmax(0, 300px));
    gap: 22px;
    justify-content: start;

    &--2 { --pc-cols: 2; }
    &--3 { --pc-cols: 3; }
    &.is-empty { display: none; }

    @media (max-width: 760px) { --pc-cols: 1; justify-content: center; }
}

.pc__phone {
    margin: 0;

    &:not(.is-shown) { display: none; }

    figcaption {
        margin: 10px 0 0;
        font-size: 14px;
        line-height: 1.5;
        color: var(--vx-fg-muted);

        strong { color: var(--vx-ink); }
    }
}

.pc__wide { grid-column: 1 / -1; min-width: 0; }

.pc__desk {
    margin: 0;

    &:not(.is-shown) { display: none; }

    figcaption { margin: 10px 0 0; font-size: 14px; line-height: 1.5; color: var(--vx-fg-muted); }
}
</style>
