<script setup lang="ts">
// The fleet figure: Keleustes on a desktop, a mutual TLS link to each Belai host, and a host
// that is reconnecting with its frames waiting in the outbox. Used in "Where it runs" on
// /features/software-factory and on /features/keleustes. Words and host names come from
// KELEUSTES_FLEET; the figure states its idea in its aria-label, and its parts are text so
// nothing depends on colour alone (online and reconnecting are words).
import { KELEUSTES_FLEET } from '@shared/keleustes-marketing'

const F = KELEUSTES_FLEET
</script>

<template>
    <figure
        class="klf"
        role="img"
        :aria-label="F.label"
    >
        <div class="klf__desk">
            <p class="klf__ey">
                {{ F.desk.eyebrow }}
            </p>
            <p class="klf__name">
                {{ F.desk.name }}
            </p>
            <p class="klf__line">
                {{ F.desk.line }}
            </p>
        </div>
        <div
            class="klf__links"
            aria-hidden="true"
        >
            <span
                v-for="h in F.hosts"
                :key="h.name"
                class="klf__link"
                :class="{ 'klf__link--down': !h.online }"
            >
                <span class="klf__wire" />
                <span class="klf__tag">{{ h.online ? F.link : F.replay }}</span>
            </span>
        </div>
        <ul
            class="klf__hosts"
            aria-hidden="true"
        >
            <li
                v-for="h in F.hosts"
                :key="h.name"
                class="klf__host"
                :class="{ 'klf__host--down': !h.online }"
            >
                <span class="klf__host-name">{{ h.name }}<span class="klf__state">{{ h.online ? `Online` : `Reconnecting` }}</span></span>
                <span class="klf__host-line">{{ h.line }}</span>
            </li>
        </ul>
    </figure>
</template>

<style scoped lang="scss">
@use "@styles/marketing" as mk;

.klf {
    display: flex;
    flex-wrap: wrap;
    gap: 24px 32px;
    align-items: stretch;
    margin: 0;
    padding: 40px;
    border-radius: 20px;
    color: var(--vx-bone);
    background: var(--vx-ink-2);
    border: 1px solid var(--vx-hairline-on-dark);

    @media (max-width: mk.$bp-sm) { padding: 24px; }
}

.klf__desk {
    display: flex;
    flex: 1 1 280px;
    flex-direction: column;
    gap: 10px;
    min-width: 0;
    padding: 24px;
    border-radius: 14px;
    border: 1px solid var(--vx-mint-40);
    background: var(--vx-mint-08);
}

.klf__ey {
    margin: 0;
    font-family: mk.$mono;
    font-size: 11px;
    letter-spacing: 0.12em;
    text-transform: uppercase;
    color: var(--vx-mint);
}

.klf__name { margin: 0; font-size: 22px; font-weight: 600; color: var(--vx-white); }
.klf__line { margin: 0; font-size: 14px; line-height: 1.55; color: mk.$on-dark-body; }

.klf__links {
    display: flex;
    flex: 0 1 170px;
    flex-direction: column;
    justify-content: space-around;
    gap: 14px;
    min-width: 130px;

    @media (max-width: mk.$bp-md) { display: none; }
}

.klf__link {
    display: flex;
    align-items: center;
    gap: 8px;
}

.klf__wire {
    flex: 1;
    height: 2px;
    background: var(--vx-cyan);
    opacity: 0.75;

    .klf__link--down & {
        background: repeating-linear-gradient(90deg, var(--vx-cyan) 0 5px, transparent 5px 10px);
        opacity: 0.45;
    }
}

.klf__tag {
    font-family: mk.$mono;
    font-size: 11px;
    color: var(--vx-cyan);

    .klf__link--down & { color: mk.$on-dark-faint; }
}

.klf__hosts {
    display: flex;
    flex: 1 1 280px;
    flex-direction: column;
    gap: 12px;
    min-width: 0;
    margin: 0;
    padding: 0;
    list-style: none;
}

.klf__host {
    display: flex;
    flex-direction: column;
    gap: 4px;
    padding: 14px 16px;
    border-radius: 12px;
    background: var(--vx-ink);
    border: 1px solid var(--vx-hairline-on-dark);

    &--down { border-style: dashed; }
}

.klf__host-name {
    display: flex;
    justify-content: space-between;
    gap: 12px;
    font-family: mk.$mono;
    font-size: 13px;
    color: var(--vx-white);
}

.klf__state {
    font-family: mk.$sans;
    font-size: 12px;
    color: var(--vx-success);

    .klf__host--down & { color: var(--vx-sand-amber); }
}

.klf__host-line { font-family: mk.$mono; font-size: 12px; line-height: 1.5; color: mk.$on-dark-faint; }
</style>
