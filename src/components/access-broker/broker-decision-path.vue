<script setup lang="ts">
// How Access Broker decides, on /features/access-broker: four checks in the order the
// broker runs them, what makes each one refuse, and the two ways out. The order and the
// reasons are those of docs.vulnes.is/organization/security/access-broker/.
interface Check {
    title: string
    asks: string
    refuses: string
}

const checks: Check[] = [
    {
        title: `Lists`,
        asks: `Where does it come from?`,
        refuses: `The address is on a deny list. Or an allow list is on, and the address is on none.`,
    },
    {
        title: `Sign-in`,
        asks: `Who is calling?`,
        refuses: `There is no valid sign-in, or nobody in your organisation is linked to it.`,
    },
    {
        title: `Authorisations`,
        asks: `May they do this?`,
        refuses: `A deny matches, or no allow does. A deny always wins.`,
    },
    {
        title: `Secret`,
        asks: `What does the app need?`,
        refuses: `It is not clear which secret belongs to the request. The broker does not guess.`,
    },
]
</script>

<template>
    <div class="bdp">
        <ol class="bdp__row">
            <li
                v-for="(c, i) in checks"
                :key="c.title"
                class="bdp__step"
            >
                <div class="bdp__card">
                    <h3 class="bdp__title">
                        <span
                            class="bdp__n"
                            aria-hidden="true"
                        >{{ i + 1 }}</span>
                        {{ c.title }}
                    </h3>
                    <p class="bdp__asks">
                        {{ c.asks }}
                    </p>
                    <p class="bdp__refuses">
                        <strong>Refused when</strong>
                        {{ c.refuses }}
                    </p>
                </div>
                <svg
                    v-if="i < checks.length - 1"
                    class="bdp__arrow"
                    viewBox="0 0 28 24"
                    aria-hidden="true"
                >
                    <path d="M2 12 H25 M18 5 L25 12 L18 19" />
                </svg>
            </li>
        </ol>
        <div class="bdp__ends">
            <p class="bdp__end bdp__end--ok">
                <svg
                    viewBox="0 0 16 16"
                    aria-hidden="true"
                >
                    <path d="M3 8.5 L6.5 12 L13 4.5" />
                </svg>
                <span><strong>All four pass:</strong> the request goes to the app, with its secret attached if it needs one.</span>
            </p>
            <p class="bdp__end bdp__end--no">
                <svg
                    viewBox="0 0 16 16"
                    aria-hidden="true"
                >
                    <path d="M4 4 L12 12 M12 4 L4 12" />
                </svg>
                <span><strong>One refuses:</strong> nothing reaches the app. A person can ask for access on the page they get.</span>
            </p>
        </div>
    </div>
</template>

<style scoped lang="scss">
@use "@styles/marketing" as mk;

.bdp__row {
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
    gap: 44px;
    margin: 0;
    padding: 0;
    list-style: none;

    @media (max-width: mk.$bp-md) { grid-template-columns: minmax(0, 1fr); }
}

.bdp__step { position: relative; }

.bdp__card {
    height: 100%;
    padding: 20px;
    background: var(--vx-white);
    border: 1px solid mk.$hair;
    border-radius: 14px;
}

.bdp__title {
    display: flex;
    align-items: center;
    gap: 10px;
    margin: 0;
    font-size: 18px;
    font-weight: 600;
    line-height: 1.3;
    color: var(--vx-ink);
}

.bdp__n {
    display: inline-grid;
    place-items: center;
    flex: none;
    width: 26px;
    height: 26px;
    border-radius: 50%;
    background: var(--vx-ink);
    color: var(--vx-cream);
    font-size: 14px;
}

.bdp__asks {
    margin: 10px 0 14px;
    font-size: 17px;
    line-height: 1.45;
    color: var(--vx-ink);
}

.bdp__refuses {
    margin: 0;
    padding-top: 12px;
    border-top: 1px solid mk.$hair-soft;
    font-size: 15px;
    line-height: 1.6;
    color: var(--vx-fg-muted);

    strong { display: block; font-weight: 600; color: var(--vx-ink); }
}

// The arrow sits in the gap, and turns down when the steps stack.
.bdp__arrow {
    position: absolute;
    top: 50%;
    right: -36px;
    width: 28px;
    height: 24px;
    transform: translateY(-50%);

    path { fill: none; stroke: mk.$mint-on-light; stroke-width: 2; stroke-linecap: round; stroke-linejoin: round; }

    @media (max-width: mk.$bp-md) {
        top: auto;
        right: auto;
        bottom: -34px;
        left: calc(50% - 14px);
        transform: rotate(90deg);
    }
}

.bdp__ends {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 24px;
    margin-top: 28px;

    @media (max-width: mk.$bp-md) { grid-template-columns: minmax(0, 1fr); gap: 12px; }
}

.bdp__end {
    display: grid;
    grid-template-columns: 18px minmax(0, 1fr);
    gap: 12px;
    margin: 0;
    padding: 16px 20px;
    border: 1px solid;
    border-radius: 14px;
    font-size: 16px;
    line-height: 1.55;
    color: var(--vx-ink);

    svg { width: 18px; height: 18px; margin-top: 3px; }
    path { fill: none; stroke-width: 2.2; stroke-linecap: round; stroke-linejoin: round; }

    &--ok {
        border-color: var(--vx-mint-strong);
        background: mk.mint(12%);

        path { stroke: mk.$mint-on-light; }
    }

    &--no {
        border-color: color-mix(in srgb, var(--vx-coral) 60%, transparent);
        background: color-mix(in srgb, var(--vx-coral) 10%, transparent);

        path { stroke: color-mix(in srgb, var(--vx-coral) 70%, var(--vx-ink)); }
    }
}
</style>
