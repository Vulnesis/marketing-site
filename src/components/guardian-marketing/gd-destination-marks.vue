<script setup lang="ts">
// Where a Guardian alert can go, drawn as brand marks on tiles with a word under each, never
// as text chips. The chat and issue providers draw their official mark (brand-marks.generated,
// the same source the messaging centre uses) on the brand colour; a signed webhook and email
// are not brands, so they get a glyph tile in the same shape. The tiles are the component's
// own, in the page's --vx-* tokens, so the row reads on the ink band and the marketing page
// takes no console theme token. The list is GD_ALERT_DESTINATIONS in @shared/guardian-marketing.
import { PROVIDER_BRAND } from '@/components/messaging/messaging-model'
import { brandMarks, type BrandMark } from '@/shared/brand-marks.generated'
import { GD_ALERT_DESTINATIONS, type GdDestinationId } from '@shared/guardian-marketing'

/** The key of each provider's official mark in brand-marks.generated.ts. */
const MARK_IDS: Partial<Record<GdDestinationId, string>> = {
    slack: `slack`,
    teams: `teams`,
    google_chat: `googlechat`,
    discord: `discord`,
    jira: `jira`,
    github: `github`,
}

const GLYPHS: Partial<Record<GdDestinationId, string>> = {
    webhook: `M4 12 H9 M15 12 H20 M9 12 A3 3 0 1 0 15 12 A3 3 0 1 0 9 12 M12 4 V9 M12 15 V20`,
    email: `M3.5 6 H20.5 V18 H3.5 Z M3.5 6 L12 13 L20.5 6`,
}

const SIZE = 36
const GLYPH = Math.round(SIZE * 0.62)

const mark = (id: GdDestinationId): BrandMark | undefined => brandMarks[MARK_IDS[id] ?? ``]

// External brand color - do not change: each tile is the provider's own colour from the
// messaging model; GitHub has none there and draws ink on cream.
const brand = (id: GdDestinationId): string | undefined => (id === `github` ? undefined : PROVIDER_BRAND[id as keyof typeof PROVIDER_BRAND])
</script>

<template>
    <ul
        class="gdd"
        aria-label="Alert destinations"
    >
        <li
            v-for="d in GD_ALERT_DESTINATIONS"
            :key="d.id"
            class="gdd__item"
        >
            <!-- The mark body is generated markup drawn with currentColor, never user input. -->
            <!-- eslint-disable vue/no-v-html -->
            <span
                v-if="mark(d.id)"
                class="gdd__tile gdd__tile--brand"
                :class="`gdd__tile--${d.id}`"
                :style="{ width: `${SIZE}px`, height: `${SIZE}px`, ...(brand(d.id) ? { background: brand(d.id) } : {}) }"
                aria-hidden="true"
            >
                <svg
                    :width="GLYPH"
                    :height="GLYPH"
                    :viewBox="mark(d.id)!.viewBox"
                    focusable="false"
                    v-html="mark(d.id)!.body"
                />
            </span>
            <!-- eslint-enable vue/no-v-html -->
            <span
                v-else
                class="gdd__tile gdd__tile--glyph"
                :style="{ width: `${SIZE}px`, height: `${SIZE}px` }"
                aria-hidden="true"
            >
                <svg
                    :width="GLYPH"
                    :height="GLYPH"
                    viewBox="0 0 24 24"
                    focusable="false"
                >
                    <path :d="GLYPHS[d.id]" />
                </svg>
            </span>
            <span class="gdd__label">{{ d.label }}</span>
        </li>
    </ul>
</template>

<style scoped lang="scss">
@use './gd-figure' as gd;

.gdd {
    display: flex;
    flex-wrap: wrap;
    gap: 14px 22px;
    margin: 0;
    padding: 0;
    list-style: none;
}

.gdd__item {
    display: flex;
    align-items: center;
    gap: 10px;
}

.gdd__tile {
    display: inline-flex;
    flex: none;
    align-items: center;
    justify-content: center;
    border-radius: 22%;
    border: 1px solid transparent;
}

// The official marks are drawn with currentColor on the brand colour.
.gdd__tile--brand {
    color: var(--vx-cream);

    svg { fill: currentColor; }
}

// GitHub's mark is black on white, so the tile is cream and the mark is ink.
.gdd__tile--github {
    background: var(--vx-cream);
    color: var(--vx-ink);
}

.gdd__tile--glyph {
    border-color: gd.mint(35%);
    background: var(--vx-ink-3);
    color: var(--vx-mint);

    svg { fill: none; stroke: currentColor; stroke-width: 1.7; stroke-linecap: round; stroke-linejoin: round; }
}

.gdd__label {
    font-family: gd.$sans;
    font-size: 14px;
    color: var(--vx-bone);
}
</style>
