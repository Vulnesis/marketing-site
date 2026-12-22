<script setup lang="ts">
/**
 * "The binary inventory refuses to guess", drawn: a hash goes to CIRCL
 * hashlookup for provenance and is never name-matched to advisories; a
 * malware verdict is counted on the inventory row and owned by malscan; an
 * ownership count that cannot be measured on RPM stays absent, never a zero.
 */
import { computed } from 'vue'
import { unclaimedMeasure, type OwnershipMeasure } from '@shared/container-scanning-readers'

const emit = defineEmits<{
    crosslink: [target: string]
}>()

const debian = computed<OwnershipMeasure>(() => unclaimedMeasure('dpkg', 3))
const rhel = computed<OwnershipMeasure>(() => unclaimedMeasure('rpm', 0))
</script>

<template>
    <div class="crf">
        <div class="crf__col">
            <svg
                viewBox="0 0 340 200"
                role="img"
                aria-label="A binary hash goes to CIRCL hashlookup and comes back as a known distribution artefact. It is never string-matched to advisories by package name."
            >
                <rect
                    class="box"
                    x="0"
                    y="20"
                    width="120"
                    height="44"
                    rx="8"
                />
                <text
                    class="m"
                    x="60"
                    y="47"
                    text-anchor="middle"
                >binary hash</text>
                <path
                    class="wire"
                    d="M 120 42 L 200 42"
                />
                <rect
                    class="boxc"
                    x="200"
                    y="20"
                    width="140"
                    height="44"
                    rx="8"
                />
                <text
                    class="m"
                    x="270"
                    y="47"
                    text-anchor="middle"
                >CIRCL hashlookup</text>
                <text
                    class="ok"
                    x="270"
                    y="88"
                    text-anchor="middle"
                >✓ which distribution artefact</text>
                <path
                    class="no-path"
                    d="M 60 64 L 60 140 L 200 140"
                />
                <rect
                    class="boxr"
                    x="200"
                    y="118"
                    width="140"
                    height="44"
                    rx="8"
                />
                <text
                    class="m"
                    x="270"
                    y="145"
                    text-anchor="middle"
                >"openssl" in advisories</text>
                <text
                    class="no"
                    x="130"
                    y="132"
                    text-anchor="middle"
                >✕</text>
                <text
                    class="m mu xs"
                    x="170"
                    y="190"
                    text-anchor="middle"
                >no ecosystem, so no name matching</text>
            </svg>
            <h3>No CVE matching</h3>
            <p>
                Packages compiled into binaries already travel as real package identifiers and are matched there. A
                hashlookup package name carries no ecosystem, and
                <strong>string matching "openssl" across every advisory source</strong> is how a scanner starts
                reporting things that are not true.
            </p>
        </div>

        <div class="crf__col">
            <svg
                viewBox="0 0 340 200"
                role="img"
                aria-label="A malware verdict on a binary is marked and counted on its inventory row. The finding, triage record and VEX statement are raised by malware scanning."
            >
                <rect
                    class="boxr"
                    x="0"
                    y="20"
                    width="150"
                    height="44"
                    rx="8"
                />
                <text
                    class="m"
                    x="75"
                    y="47"
                    text-anchor="middle"
                >malware verdict</text>
                <path
                    class="wire"
                    d="M 150 42 L 190 42"
                />
                <rect
                    class="box"
                    x="190"
                    y="20"
                    width="150"
                    height="44"
                    rx="8"
                />
                <text
                    class="m"
                    x="265"
                    y="47"
                    text-anchor="middle"
                >inventory row ✓</text>
                <path
                    class="wire"
                    d="M 75 64 L 75 110 L 190 110"
                />
                <rect
                    class="boxc"
                    x="190"
                    y="88"
                    width="150"
                    height="44"
                    rx="8"
                />
                <text
                    class="m"
                    x="265"
                    y="115"
                    text-anchor="middle"
                >malscan</text>
                <text
                    class="m mu xs"
                    x="265"
                    y="156"
                    text-anchor="middle"
                >finding · triage · VEX</text>
                <text
                    class="m mu xs"
                    x="170"
                    y="190"
                    text-anchor="middle"
                >one capability, one owner</text>
            </svg>
            <h3>No findings</h3>
            <p>
                A malware verdict on a binary is marked on its inventory row and counted. The finding, the triage
                record and the VEX statement are raised by
                <RouterLink
                    to="/features/malscan"
                    class="crf__link"
                    @click="emit('crosslink', '/features/malscan')"
                >
                    malware scanning
                </RouterLink>, which owns that chain. One capability, one owner.
            </p>
        </div>

        <div class="crf__col">
            <svg
                viewBox="0 0 340 200"
                role="img"
                :aria-label="`On a Debian image the unclaimed count is measured, ${debian.label}. On a RHEL or UBI image it is ${rhel.label}, and it stays absent instead of reading zero.`"
            >
                <defs>
                    <pattern
                        id="crf-hatch"
                        width="8"
                        height="8"
                        patternUnits="userSpaceOnUse"
                        patternTransform="rotate(45)"
                    >
                        <line
                            class="hatch"
                            x1="0"
                            y1="0"
                            x2="0"
                            y2="8"
                        />
                    </pattern>
                </defs>
                <text
                    class="m"
                    x="0"
                    y="30"
                >Debian image · dpkg</text>
                <rect
                    class="bar"
                    x="0"
                    y="40"
                    width="300"
                    height="30"
                    rx="4"
                />
                <rect
                    class="bar-fill"
                    x="0"
                    y="40"
                    width="40"
                    height="30"
                    rx="4"
                />
                <text
                    class="m b"
                    x="50"
                    y="60"
                >{{ debian.label }}</text>
                <text
                    class="m"
                    x="0"
                    y="110"
                >RHEL or UBI image · RPM</text>
                <rect
                    class="hatched"
                    x="0"
                    y="120"
                    width="300"
                    height="30"
                    rx="4"
                />
                <text
                    class="m b warn"
                    x="10"
                    y="140"
                >{{ rhel.label }}</text>
                <text
                    class="m mu xs"
                    x="150"
                    y="186"
                    text-anchor="middle"
                >absent, never a false zero</text>
            </svg>
            <h3>No false absence</h3>
            <p>
                RPM package databases need a native library to read, so on a RHEL or UBI image Vulnesis does not
                attempt per-file ownership at all, rather than reporting every binary as unclaimed. A number it
                cannot measure stays absent instead of arriving as a zero.
            </p>
        </div>
    </div>
</template>

<style scoped lang="scss">
@use "@styles/marketing" as mk;

.crf {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 20px;
    margin-top: 44px;
    text-align: left;
}

.crf__col {
    border-radius: 12px;
    border: 1px solid mk.bone(12%);
    background: mk.bone(3%);
    padding: 22px;

    h3 { font-size: 1.15rem; font-weight: 600; margin: 14px 0 8px; color: var(--vx-cream); }
    p { font-size: 0.9rem; line-height: 1.65; color: mk.bone(75%); margin: 0; }
    strong { color: var(--vx-cream); }

    svg { width: 100%; height: auto; display: block; overflow: visible; }

    text { font-family: mk.$sans; fill: var(--vx-cream); font-size: 12px; }
    .m { font-family: mk.$mono; font-size: 10.5px; }
    .b { font-size: 12px; font-weight: 600; }
    .xs { font-size: 10.5px; }
    .mu { fill: mk.bone(55%); }
    .ok { fill: var(--vx-mint-light); }
    .no { fill: var(--vx-coral); font-size: 16px; }
    .warn { fill: var(--vx-sand-amber); }
    .box { fill: mk.bone(5%); stroke: mk.bone(22%); }
    .boxc { fill: mk.mint(10%); stroke: mk.mint(60%); }
    .boxr { fill: color-mix(in srgb, var(--vx-coral) 10%, transparent); stroke: color-mix(in srgb, var(--vx-coral) 60%, transparent); }
    .wire { fill: none; stroke: mk.bone(22%); stroke-width: 1.4; }
    .no-path { fill: none; stroke: var(--vx-coral); stroke-width: 1.6; stroke-dasharray: 5 5; }
    .bar { fill: mk.bone(6%); stroke: mk.bone(20%); }
    .bar-fill { fill: var(--vx-mint); }
    .hatch { stroke: color-mix(in srgb, var(--vx-sand-amber) 60%, transparent); stroke-width: 3; }
    .hatched { fill: url(#crf-hatch); stroke: var(--vx-sand-amber); }
}

.crf__link {
    color: var(--vx-mint);
    font-weight: 600;
    text-decoration: underline;
    text-underline-offset: 3px;

    &:focus-visible { outline: 2px solid var(--vx-mint); outline-offset: 2px; }
}

@media (max-width: mk.$bp-md) {
    .crf { grid-template-columns: 1fr; }
}
</style>
