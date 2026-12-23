<template>
    <svg
        class="arrow"
        aria-hidden="true"
        width="30"
        height="16"
        viewBox="0 0 30 16"
        fill="none"
        stroke="currentColor"
        stroke-width="2"
    ><path d="M1 8h26M21 2l6 6-6 6" /></svg>
</template>

<style scoped lang="scss">
@use "@styles/marketing" as mk;

.arrow {
    flex: none;
    align-self: center;
    color: var(--vx-mint);

    // A flow stacks on a narrow screen, so its arrows point down.
    @media (max-width: mk.$bp-md) {
        margin: 4px 0;
        transform: rotate(90deg);
    }
}
</style>
