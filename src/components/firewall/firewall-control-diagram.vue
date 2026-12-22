<script setup lang="ts">
// The diagram under each Package Firewall control: what the control looks at,
// drawn with the page's own examples (beego and x/net scores, the go-utils
// typosquat, the v1.7.8 to v1.8.0 version-lag case). Static SVG, plus a flow
// pulse that stops under prefers-reduced-motion.
import { computed } from 'vue'
import type { FirewallDiagram } from '@/shared/firewall-controls'

const props = defineProps<{
    diagram: FirewallDiagram
    controlId: string
}>()

// Which threshold zone the scores plot dims for the selected control.
const dimCvss = computed<boolean>(() => props.controlId !== 'cvss')
const dimEpss = computed<boolean>(() => props.controlId !== 'epss')

const scoreNote = computed<string>(() => {
    if (props.controlId === 'cvss') return 'cvssThreshold 8.0 alone catches beego and lets x/net through'
    if (props.controlId === 'epss') return 'epssThreshold 0.05 catches x/net, which a CVSS-only policy of 9.0 would let through'

    return 'ESS asks a third question of the same CVEs: will exploit code become public?'
})

type Rung = 'cve' | 'poc' | 'active' | 'weaponized'

const rungFor: Record<string, Rung> = { poc: 'poc', active: 'active', weaponized: 'weaponized' }
const rungOn = (r: Rung): boolean => rungFor[props.controlId] === r
</script>

<template>
    <div class="fwd">
        <!-- Scores: CVSS across, EPSS up, with the page's two real requests -->
        <svg
            v-if="diagram === 'scores'"
            class="fwd__svg"
            viewBox="0 0 1100 330"
            role="img"
            aria-label="CVSS across, EPSS up. beego v2.0.0 has CVSS 9.8 and EPSS 0.0045, so a CVSS threshold of 8.0 catches it. golang.org/x/net v0.14.0 has CVSS 7.5 and EPSS 0.97, so only an EPSS threshold of 0.05 catches it."
        >
            <line class="fwd__grid" x1="80" y1="40" x2="1060" y2="40" />
            <line class="fwd__grid" x1="80" y1="105" x2="1060" y2="105" />
            <line class="fwd__grid" x1="80" y1="170" x2="1060" y2="170" />
            <line class="fwd__grid" x1="80" y1="235" x2="1060" y2="235" />
            <g class="fwd__zone" :class="{ 'fwd__zone--dim': dimCvss }">
                <rect x="864" y="40" width="196" height="260" stroke-dasharray="5 5" style="fill: color-mix(in srgb, var(--vx-mint) 12%, transparent); stroke: var(--vx-mint)" />
                <text class="fwd__mono" x="872" y="60" font-size="12" style="fill: var(--vx-mint)">cvssThreshold 8.0</text>
                <text class="fwd__muted" x="872" y="78" font-size="12">blocks to the right</text>
            </g>
            <g class="fwd__zone" :class="{ 'fwd__zone--dim': dimEpss }">
                <rect x="80" y="40" width="980" height="247" stroke-dasharray="5 5" style="fill: color-mix(in srgb, var(--vx-sand-amber) 8%, transparent); stroke: var(--vx-sand-amber)" />
                <text class="fwd__mono" x="92" y="60" font-size="12" style="fill: var(--vx-sand-amber)">epssThreshold 0.05</text>
                <text class="fwd__muted" x="92" y="78" font-size="12">blocks everything above 0.05</text>
            </g>
            <line class="fwd__axis" x1="80" y1="300" x2="1060" y2="300" />
            <line class="fwd__axis" x1="80" y1="40" x2="80" y2="300" />
            <text class="fwd__mono fwd__muted" x="80" y="322" font-size="11" text-anchor="middle">0</text>
            <text class="fwd__mono fwd__muted" x="570" y="322" font-size="11" text-anchor="middle">CVSS 5</text>
            <text class="fwd__mono fwd__muted" x="1060" y="322" font-size="11" text-anchor="middle">10</text>
            <text class="fwd__mono fwd__muted" x="70" y="304" font-size="11" text-anchor="end">0</text>
            <text class="fwd__mono fwd__muted" x="70" y="174" font-size="11" text-anchor="end">0.5</text>
            <text class="fwd__mono fwd__muted" x="70" y="44" font-size="11" text-anchor="end">EPSS 1</text>
            <circle cx="1040" cy="299" r="9" stroke-width="2" style="fill: var(--vx-coral); stroke: var(--vx-bone)" />
            <text x="1028" y="282" font-size="13" font-weight="600" text-anchor="end">beego v2.0.0 · CVSS 9.8 · EPSS 0.0045</text>
            <circle cx="815" cy="48" r="9" stroke-width="2" style="fill: var(--vx-coral); stroke: var(--vx-bone)" />
            <text x="800" y="52" font-size="13" font-weight="600" text-anchor="end">golang.org/x/net v0.14.0 · CVSS 7.5 · EPSS 0.97</text>
            <text class="fwd__muted" x="500" y="200" font-size="13" text-anchor="middle">{{ scoreNote }}</text>
        </svg>

        <!-- Malware: four sources merged into one corpus, the typosquat matched by name -->
        <svg
            v-else-if="diagram === 'malware'"
            class="fwd__svg"
            viewBox="0 0 1100 280"
            role="img"
            aria-label="Malware intelligence from OSSF Malicious Packages, OSV.dev, opensourcemalware.com and the Vulnesis VDB is merged into one corpus. A request for github.com/go-utils/logger, one character away from go-util/logger, matches it and is refused."
        >
            <rect class="fwd__box" x="10" y="20" width="250" height="44" rx="8" />
            <text x="26" y="47" font-size="13" font-weight="600">OSSF Malicious Packages</text>
            <rect class="fwd__box" x="10" y="82" width="250" height="44" rx="8" />
            <text x="26" y="109" font-size="13" font-weight="600">OSV.dev malware advisories</text>
            <rect class="fwd__box" x="10" y="144" width="250" height="44" rx="8" />
            <text x="26" y="171" font-size="13" font-weight="600">opensourcemalware.com</text>
            <rect class="fwd__box" x="10" y="206" width="250" height="44" rx="8" />
            <text x="26" y="233" font-size="13" font-weight="600">Vulnesis VDB, researcher samples</text>
            <path class="fwd__wire" d="M 260 42 C 330 42, 330 135, 400 135" />
            <path class="fwd__wire" d="M 260 104 C 330 104, 330 135, 400 135" />
            <path class="fwd__wire" d="M 260 166 C 330 166, 330 135, 400 135" />
            <path class="fwd__wire" d="M 260 228 C 330 228, 330 135, 400 135" />
            <path class="fwd__flow" d="M 260 42 C 330 42, 330 135, 400 135" pathLength="600" />
            <path class="fwd__flow" d="M 260 228 C 330 228, 330 135, 400 135" pathLength="600" style="animation-delay: 1.2s" />
            <rect class="fwd__box fwd__box--cyan" x="400" y="100" width="230" height="70" rx="10" />
            <text x="515" y="130" font-size="14" font-weight="600" text-anchor="middle">One corpus</text>
            <text class="fwd__mono fwd__muted" x="515" y="152" font-size="11" text-anchor="middle">de-duplicated</text>
            <path class="fwd__wire" d="M 630 135 L 720 135" />
            <path class="fwd__flow fwd__flow--red" d="M 630 135 L 720 135" pathLength="600" />
            <rect class="fwd__box fwd__box--red" x="720" y="70" width="370" height="130" rx="10" />
            <text class="fwd__mono" x="740" y="102" font-size="13" font-weight="700" style="fill: var(--vx-coral)">github.com/go-utils/logger</text>
            <text class="fwd__mono fwd__muted" x="740" y="126" font-size="12">real package: github.com/go-util/logger</text>
            <text x="740" y="156" font-size="13" font-weight="600">Matched by name, no CVE needed</text>
            <text class="fwd__mono" x="740" y="180" font-size="12" style="fill: var(--vx-coral)">423 · refused before go.sum changes</text>
        </svg>

        <!-- Bad actors: account and signing key matched, whole catalogue blocked -->
        <svg
            v-else-if="diagram === 'actor'"
            class="fwd__svg"
            viewBox="0 0 1100 300"
            role="img"
            aria-label="A maintainer is matched to the threat-actor graph through their registry account and the key their releases are signed with. Every package they publish is then blocked, except one your team has given a per-package exception."
        >
            <rect class="fwd__box" x="10" y="60" width="210" height="50" rx="8" />
            <text x="26" y="82" font-size="13" font-weight="600">Registry account</text>
            <text class="fwd__mono fwd__muted" x="26" y="100" font-size="11">identity match</text>
            <rect class="fwd__box" x="10" y="180" width="210" height="50" rx="8" />
            <text x="26" y="202" font-size="13" font-weight="600">Signing key fingerprint</text>
            <text class="fwd__mono fwd__muted" x="26" y="220" font-size="11">GPG or SSH, the stronger evidence</text>
            <path class="fwd__wire" d="M 220 85 C 290 85, 290 145, 350 145" />
            <path class="fwd__wire" d="M 220 205 C 290 205, 290 145, 350 145" />
            <path class="fwd__flow" d="M 220 85 C 290 85, 290 145, 350 145" pathLength="600" />
            <path class="fwd__flow" d="M 220 205 C 290 205, 290 145, 350 145" pathLength="600" style="animation-delay: .8s" />
            <rect class="fwd__box fwd__box--red" x="350" y="105" width="240" height="80" rx="10" />
            <text x="470" y="138" font-size="14" font-weight="600" text-anchor="middle">Threat-actor graph</text>
            <text class="fwd__mono" x="470" y="160" font-size="11" text-anchor="middle" style="fill: var(--vx-coral)">maintainer linked to an actor</text>
            <path class="fwd__wire" d="M 590 145 C 650 145, 650 40, 720 40" />
            <path class="fwd__wire" d="M 590 145 C 650 145, 650 105, 720 105" />
            <path class="fwd__wire" d="M 590 145 C 650 145, 650 170, 720 170" />
            <path class="fwd__wire" d="M 590 145 C 650 145, 650 240, 720 240" />
            <rect class="fwd__box fwd__box--red" x="720" y="18" width="370" height="44" rx="8" />
            <text class="fwd__mono" x="736" y="45" font-size="12.5">github.com/example/grpc-client</text>
            <text class="fwd__mono" x="1074" y="45" font-size="12" text-anchor="end" style="fill: var(--vx-coral)">428</text>
            <rect class="fwd__box fwd__box--red" x="720" y="83" width="370" height="44" rx="8" />
            <text class="fwd__mono" x="736" y="110" font-size="12.5">every other package they publish</text>
            <text class="fwd__mono" x="1074" y="110" font-size="12" text-anchor="end" style="fill: var(--vx-coral)">428</text>
            <rect class="fwd__box fwd__box--red" x="720" y="148" width="370" height="44" rx="8" />
            <text class="fwd__mono" x="736" y="175" font-size="12.5">their next release, before any CVE</text>
            <text class="fwd__mono" x="1074" y="175" font-size="12" text-anchor="end" style="fill: var(--vx-coral)">428</text>
            <rect class="fwd__box fwd__box--green" x="720" y="218" width="370" height="44" rx="8" />
            <text class="fwd__mono" x="736" y="245" font-size="12.5">one your team reviewed: exception</text>
            <text class="fwd__mono" x="1074" y="245" font-size="12" text-anchor="end" style="fill: var(--vx-mint-light)">200</text>
        </svg>

        <!-- KEV: four catalogues feed one check -->
        <svg
            v-else-if="diagram === 'kev'"
            class="fwd__svg"
            viewBox="0 0 1100 250"
            role="img"
            aria-label="Four known-exploited catalogues, CISA KEV, EU KEV, Vulnesis KEV and VulnCheck KEV, feed one check. golang.org/x/net v0.14.0 carries CVE-2023-44487, which is listed, so the request is refused."
        >
            <rect class="fwd__box" x="10" y="14" width="200" height="44" rx="8" />
            <text x="26" y="41" font-size="13" font-weight="600">CISA KEV</text>
            <rect class="fwd__box" x="10" y="72" width="200" height="44" rx="8" />
            <text x="26" y="99" font-size="13" font-weight="600">EU KEV</text>
            <rect class="fwd__box" x="10" y="130" width="200" height="44" rx="8" />
            <text x="26" y="157" font-size="13" font-weight="600">Vulnesis KEV</text>
            <rect class="fwd__box" x="10" y="188" width="200" height="44" rx="8" />
            <text x="26" y="215" font-size="13" font-weight="600">VulnCheck KEV</text>
            <path class="fwd__wire" d="M 210 36 C 290 36, 290 123, 370 123" />
            <path class="fwd__wire" d="M 210 94 C 290 94, 290 123, 370 123" />
            <path class="fwd__wire" d="M 210 152 C 290 152, 290 123, 370 123" />
            <path class="fwd__wire" d="M 210 210 C 290 210, 290 123, 370 123" />
            <path class="fwd__flow" d="M 210 36 C 290 36, 290 123, 370 123" pathLength="600" />
            <path class="fwd__flow" d="M 210 152 C 290 152, 290 123, 370 123" pathLength="600" style="animation-delay: 1s" />
            <rect class="fwd__box fwd__box--cyan" x="370" y="88" width="210" height="70" rx="10" />
            <text class="fwd__mono" x="475" y="120" font-size="14" font-weight="700" text-anchor="middle" style="fill: var(--vx-mint)">blockKev</text>
            <text class="fwd__mono fwd__muted" x="475" y="142" font-size="11" text-anchor="middle">listed in any of the four</text>
            <path class="fwd__wire" d="M 580 123 L 680 123" />
            <path class="fwd__flow fwd__flow--red" d="M 580 123 L 680 123" pathLength="600" />
            <rect class="fwd__box fwd__box--red" x="680" y="70" width="410" height="106" rx="10" />
            <text class="fwd__mono" x="700" y="102" font-size="13" font-weight="700" style="fill: var(--vx-coral)">golang.org/x/net v0.14.0 · refused</text>
            <text class="fwd__mono fwd__muted" x="700" y="126" font-size="12">kev: CVE-2023-44487, HTTP/2 Rapid Reset</text>
            <text class="fwd__mono" x="700" y="152" font-size="12" style="fill: var(--vx-mint-light)">v0.17.0 is safe: go get golang.org/x/net@v0.17.0</text>
        </svg>

        <!-- Exploit maturity staircase -->
        <svg
            v-else-if="diagram === 'ladder'"
            class="fwd__svg"
            viewBox="0 0 1100 320"
            role="img"
            aria-label="Exploit maturity as a staircase: CVE only, public proof of concept, active exploitation, weaponized. The selected control acts at its step."
        >
            <rect class="fwd__box fwd__rung" :class="{ 'fwd__rung--on': rungOn('cve') }" x="10" y="210" width="250" height="80" rx="8" />
            <text x="26" y="238" font-size="14" font-weight="600">CVE only</text>
            <text class="fwd__mono fwd__muted" x="26" y="258" font-size="11">no known exploit code yet</text>
            <text class="fwd__mono fwd__key" x="26" y="278" font-size="11">cvssThreshold</text>
            <rect class="fwd__box fwd__rung" :class="{ 'fwd__rung--on': rungOn('poc') }" x="280" y="150" width="250" height="140" rx="8" />
            <text x="296" y="178" font-size="14" font-weight="600">Public PoC</text>
            <text class="fwd__mono fwd__muted" x="296" y="198" font-size="11">attack barrier lowered</text>
            <text class="fwd__mono fwd__key" :class="{ 'fwd__key--on': rungOn('poc') }" x="296" y="218" font-size="11">blockPoc</text>
            <rect class="fwd__box fwd__rung" :class="{ 'fwd__rung--on': rungOn('active') }" x="550" y="90" width="250" height="200" rx="8" />
            <text x="566" y="118" font-size="14" font-weight="600">Active exploitation</text>
            <text class="fwd__mono fwd__muted" x="566" y="138" font-size="11">CrowdSec sightings, KEV listed</text>
            <text class="fwd__mono fwd__key" :class="{ 'fwd__key--on': rungOn('active') }" x="566" y="158" font-size="11">blockActive</text>
            <rect class="fwd__box fwd__rung" :class="{ 'fwd__rung--on': rungOn('weaponized') }" x="820" y="30" width="270" height="260" rx="8" />
            <text x="836" y="58" font-size="14" font-weight="600">Weaponized</text>
            <text class="fwd__mono fwd__muted" x="836" y="78" font-size="11">in attack toolkits and ransomware</text>
            <text class="fwd__mono fwd__key" :class="{ 'fwd__key--on': rungOn('weaponized') }" x="836" y="98" font-size="11">blockWeaponized</text>
            <text class="fwd__mono fwd__muted" x="550" y="314" font-size="11" text-anchor="middle">exploit maturity rises left to right</text>
        </svg>

        <!-- End of life: fixes before, open CVEs piling up after -->
        <svg
            v-else-if="diagram === 'eol'"
            class="fwd__svg"
            viewBox="0 0 1100 220"
            role="img"
            aria-label="A package's life: while maintained, each CVE gets a fix. After end of life, every new CVE stays open and they accumulate. blockEol stops the dependency at the end-of-life line."
        >
            <rect class="fwd__box fwd__box--green" x="10" y="70" width="520" height="56" rx="8" />
            <text x="26" y="104" font-size="14" font-weight="600">Maintained: each CVE gets a fix</text>
            <rect class="fwd__box fwd__box--red" x="560" y="70" width="530" height="56" rx="8" />
            <text x="576" y="104" font-size="14" font-weight="600">End of life: every future CVE stays open</text>
            <line x1="545" y1="30" x2="545" y2="200" stroke-width="2" stroke-dasharray="6 5" style="stroke: var(--vx-sand-amber)" />
            <text class="fwd__mono" x="545" y="22" font-size="12" text-anchor="middle" style="fill: var(--vx-sand-amber)">blockEol stops it here</text>
            <g style="fill: var(--vx-mint-light)">
                <circle cx="90" cy="160" r="6" /><circle cx="210" cy="160" r="6" /><circle cx="330" cy="160" r="6" /><circle cx="450" cy="160" r="6" />
            </g>
            <text class="fwd__mono fwd__muted" x="270" y="190" font-size="11" text-anchor="middle">CVE found, then patched</text>
            <g style="fill: var(--vx-coral)">
                <circle cx="620" cy="160" r="6" />
                <circle cx="700" cy="150" r="6" /><circle cx="700" cy="170" r="6" />
                <circle cx="790" cy="140" r="6" /><circle cx="790" cy="160" r="6" /><circle cx="790" cy="180" r="6" />
                <circle cx="890" cy="132" r="6" /><circle cx="890" cy="150" r="6" /><circle cx="890" cy="168" r="6" /><circle cx="890" cy="186" r="6" />
                <circle cx="1000" cy="124" r="6" /><circle cx="1000" cy="142" r="6" /><circle cx="1000" cy="160" r="6" /><circle cx="1000" cy="178" r="6" /><circle cx="1000" cy="196" r="6" />
            </g>
            <text class="fwd__mono fwd__muted" x="820" y="214" font-size="11" text-anchor="middle">unpatched, forever, and accumulating</text>
        </svg>

        <!-- Cooldown: a 30 day window over the x/net releases -->
        <svg
            v-else-if="diagram === 'cooldown'"
            class="fwd__svg"
            viewBox="0 0 1100 230"
            role="img"
            aria-label="Cooldown of 30 days. golang.org/x/net v0.55.0 was published 14 days ago, inside the window, so it is refused. v0.26.0 is older and passes if the rest of the policy allows. The safe harbour recommendation is v0.17.0."
        >
            <rect x="620" y="40" width="460" height="130" rx="8" stroke-dasharray="5 5" style="fill: color-mix(in srgb, var(--vx-sand-amber) 10%, transparent); stroke: var(--vx-sand-amber)" />
            <text class="fwd__mono" x="636" y="62" font-size="12" style="fill: var(--vx-sand-amber)">cooldownDays 30: held back</text>
            <line class="fwd__axis" x1="20" y1="140" x2="1080" y2="140" />
            <line x1="1080" y1="30" x2="1080" y2="180" stroke-width="2" style="stroke: var(--vx-bone)" />
            <text class="fwd__mono" x="1080" y="200" font-size="11" text-anchor="middle">today</text>
            <text class="fwd__mono fwd__muted" x="620" y="200" font-size="11" text-anchor="middle">30 days ago</text>
            <circle cx="926" cy="140" r="9" stroke-width="2" style="fill: var(--vx-coral); stroke: var(--vx-bone)" />
            <text class="fwd__mono" x="926" y="118" font-size="12" text-anchor="middle" style="fill: var(--vx-coral)">v0.55.0 · 14 days · 403</text>
            <circle cx="300" cy="140" r="9" stroke-width="2" style="fill: var(--vx-mint-light); stroke: var(--vx-bone)" />
            <text class="fwd__mono" x="300" y="118" font-size="12" text-anchor="middle" style="fill: var(--vx-mint-light)">v0.26.0 · outside the window</text>
            <circle cx="150" cy="140" r="9" stroke-width="2" style="fill: var(--vx-mint); stroke: var(--vx-bone)" />
            <text class="fwd__mono" x="150" y="172" font-size="12" text-anchor="middle" style="fill: var(--vx-mint)">v0.17.0 · safe harbour</text>
            <text class="fwd__mono fwd__muted" x="20" y="200" font-size="11">older</text>
        </svg>

        <!-- Version lag: newer releases counted per version -->
        <svg
            v-else-if="diagram === 'lag'"
            class="fwd__svg"
            viewBox="0 0 1100 220"
            role="img"
            aria-label="versionLag 2 needs two newer releases. v1.8.0 has none and v1.7.9 has one, so both are refused. v1.7.8 has two newer releases and is allowed."
        >
            <line class="fwd__axis" x1="40" y1="110" x2="1060" y2="110" />
            <circle cx="200" cy="110" r="22" stroke-width="2" style="fill: color-mix(in srgb, var(--vx-mint-light) 15%, transparent); stroke: var(--vx-mint-light)" />
            <text class="fwd__mono" x="200" y="115" font-size="12" font-weight="700" text-anchor="middle" style="fill: var(--vx-mint-light)">2</text>
            <text class="fwd__mono" x="200" y="62" font-size="14" font-weight="700" text-anchor="middle">v1.7.8</text>
            <text class="fwd__mono" x="200" y="160" font-size="12" text-anchor="middle" style="fill: var(--vx-mint-light)">allowed</text>
            <circle cx="550" cy="110" r="22" stroke-width="2" style="fill: color-mix(in srgb, var(--vx-coral) 15%, transparent); stroke: var(--vx-coral)" />
            <text class="fwd__mono" x="550" y="115" font-size="12" font-weight="700" text-anchor="middle" style="fill: var(--vx-coral)">1</text>
            <text class="fwd__mono" x="550" y="62" font-size="14" font-weight="700" text-anchor="middle">v1.7.9</text>
            <text class="fwd__mono" x="550" y="160" font-size="12" text-anchor="middle" style="fill: var(--vx-coral)">blocked</text>
            <circle cx="900" cy="110" r="22" stroke-width="2" style="fill: color-mix(in srgb, var(--vx-coral) 15%, transparent); stroke: var(--vx-coral)" />
            <text class="fwd__mono" x="900" y="115" font-size="12" font-weight="700" text-anchor="middle" style="fill: var(--vx-coral)">0</text>
            <text class="fwd__mono" x="900" y="62" font-size="14" font-weight="700" text-anchor="middle">v1.8.0 latest</text>
            <text class="fwd__mono" x="900" y="160" font-size="12" text-anchor="middle" style="fill: var(--vx-coral)">blocked</text>
            <text class="fwd__mono fwd__muted" x="550" y="206" font-size="11" text-anchor="middle">number in each circle: newer versions published after it · versionLag 2</text>
        </svg>
    </div>
</template>

<style scoped lang="scss">
@use "@styles/marketing" as mk;

.fwd__svg {
    width: 100%;
    height: auto;
    display: block;
    overflow: visible;

    text { font-family: var(--font-sans); fill: var(--vx-bone); }
}

.fwd__mono { font-family: var(--font-mono) !important; }
.fwd__muted { fill: color-mix(in srgb, var(--vx-bone) 60%, transparent) !important; }
.fwd__grid { stroke: color-mix(in srgb, var(--vx-bone) 7%, transparent); }
.fwd__axis { stroke: color-mix(in srgb, var(--vx-bone) 30%, transparent); }

.fwd__box {
    fill: color-mix(in srgb, var(--vx-bone) 5%, transparent);
    stroke: color-mix(in srgb, var(--vx-bone) 20%, transparent);

    &--cyan { fill: color-mix(in srgb, var(--vx-mint) 8%, transparent); stroke: color-mix(in srgb, var(--vx-mint) 55%, transparent); }
    &--red { fill: color-mix(in srgb, var(--vx-coral) 12%, transparent); stroke: color-mix(in srgb, var(--vx-coral) 70%, transparent); }
    &--green { fill: color-mix(in srgb, var(--vx-mint-light) 10%, transparent); stroke: color-mix(in srgb, var(--vx-mint-light) 60%, transparent); }
}

.fwd__wire { fill: none; stroke: color-mix(in srgb, var(--vx-bone) 22%, transparent); stroke-width: 1.4; }

.fwd__flow {
    fill: none;
    stroke: var(--vx-mint);
    stroke-width: 2.2;
    stroke-linecap: round;
    stroke-dasharray: 14 586;
    animation: fwd-flow 3s linear infinite;

    &--red { stroke: var(--vx-coral); }
}

@keyframes fwd-flow {
    from { stroke-dashoffset: 600; }
    to { stroke-dashoffset: 0; }
}

.fwd__zone { transition: opacity 0.4s; }
.fwd__zone--dim { opacity: 0.18; }

.fwd__rung { transition: fill 0.3s, stroke 0.3s; }
.fwd__rung--on { fill: color-mix(in srgb, var(--vx-mint) 18%, transparent); stroke: var(--vx-mint); stroke-width: 2; }
.fwd__key { fill: color-mix(in srgb, var(--vx-bone) 60%, transparent) !important; }
.fwd__key--on { fill: var(--vx-mint) !important; }

@media (prefers-reduced-motion: reduce) {
    .fwd__flow { animation: none; stroke-dasharray: none; opacity: 0.5; }
}
</style>
