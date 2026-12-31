<script setup lang="ts">
// The hero drawing of /features/access-broker: one request on its way from the caller,
// through the broker, to the app. The left out secret is the point: the caller never
// sends one, and the app gets one. Plain HTML, so it reads at any width.
const checks = [
    { label: `Address`, value: `on no deny list` },
    { label: `Caller`, value: `Jo, signed in with OpenID Connect` },
    { label: `Authorisation`, value: `wiki-readers allows it` },
]
</script>

<template>
    <figure
        class="brp"
        aria-label="One request through Access Broker"
    >
        <div class="brp__box">
            <p class="brp__who">
                The caller sends
            </p>
            <p class="brp__line">
                GET https://wiki-acme.vulnesis.com/pages/1
            </p>
            <p class="brp__note">
                Without the app's secret
            </p>
        </div>
        <svg
            class="brp__arrow"
            viewBox="0 0 24 28"
            aria-hidden="true"
        >
            <path d="M12 2 V25 M5 18 L12 25 L19 18" />
        </svg>
        <div class="brp__box brp__box--broker">
            <p class="brp__who">
                Access Broker checks
            </p>
            <ul class="brp__checks">
                <li
                    v-for="c in checks"
                    :key="c.label"
                >
                    <svg
                        viewBox="0 0 16 16"
                        aria-hidden="true"
                    >
                        <path d="M3 8.5 L6.5 12 L13 4.5" />
                    </svg>
                    <span class="brp__key">{{ c.label }}</span>
                    <span>{{ c.value }}</span>
                </li>
            </ul>
        </div>
        <svg
            class="brp__arrow"
            viewBox="0 0 24 28"
            aria-hidden="true"
        >
            <path d="M12 2 V25 M5 18 L12 25 L19 18" />
        </svg>
        <div class="brp__box">
            <p class="brp__who">
                Your app gets
            </p>
            <p class="brp__line">
                GET https://wiki.example.com/pages/1
            </p>
            <p class="brp__line brp__line--added">
                <span>Authorization: Bearer ••••••••</span>
                <em>from the Secrets vault</em>
            </p>
            <p class="brp__line brp__line--added">
                <span>X-Vulnesis-Access-Identity: Jo</span>
                <em>signed by the broker</em>
            </p>
        </div>
    </figure>
</template>

<style scoped lang="scss">
@use "@styles/marketing" as mk;

.brp { margin: 0; }

.brp__box {
    padding: 16px 18px;
    background: mk.bone(5%);
    border: 1px solid mk.bone(18%);
    border-radius: 12px;

    &--broker {
        background: mk.mint(8%);
        border-color: mk.mint(50%);
    }
}

.brp__who {
    margin: 0 0 8px;
    font-size: 15px;
    font-weight: 600;
    color: var(--vx-white);
}

.brp__line {
    margin: 0;
    font-family: mk.$mono;
    font-size: 13px;
    line-height: 1.6;
    color: var(--vx-bone);
    overflow-wrap: anywhere;

    &--added {
        display: flex;
        flex-wrap: wrap;
        gap: 0 12px;
        color: var(--vx-mint);

        em { font-family: mk.$sans; font-style: normal; color: mk.$on-dark-body; }
    }
}

.brp__note {
    margin: 4px 0 0;
    font-size: 13px;
    color: mk.$on-dark-body;
}

.brp__checks {
    display: grid;
    gap: 6px;
    margin: 0;
    padding: 0;
    list-style: none;

    li {
        display: grid;
        grid-template-columns: 16px 104px minmax(0, 1fr);
        gap: 8px;
        align-items: start;
        font-size: 14px;
        line-height: 1.5;
        color: var(--vx-bone);
    }

    svg { width: 16px; height: 16px; margin-top: 3px; }
    path { fill: none; stroke: var(--vx-mint); stroke-width: 2; stroke-linecap: round; stroke-linejoin: round; }
}

.brp__key { color: mk.$on-dark-body; }

.brp__arrow {
    display: block;
    width: 24px;
    height: 28px;
    margin: 6px auto;

    path { fill: none; stroke: var(--vx-mint); stroke-width: 1.8; stroke-linecap: round; stroke-linejoin: round; }
}
</style>
