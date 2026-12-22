<script setup lang="ts">
// Allow and deny lists drawn as what an allow entry waives, what it never
// waives, and what a deny entry blocks, with the page's curl examples.
</script>

<template>
    <svg
        class="fwo"
        viewBox="0 0 640 420"
        role="img"
        aria-label="An allow entry waives blocks from the CVSS, EPSS and ESS thresholds, KEV and exploit signals, end of life, cooldown, version lag and the bad-actor block. It never waives exact-version malware, a known-bad artefact hash or a malscan verdict. A deny entry blocks a package even when every signal is clean."
    >
        <rect class="fwo__ok" x="10" y="10" width="300" height="290" rx="10" />
        <text class="fwo__h" x="26" y="40">An allow entry waives</text>
        <text class="fwo__m" x="26" y="72">✓ CVSS, EPSS and ESS thresholds</text>
        <text class="fwo__m" x="26" y="100">✓ KEV and exploit signals</text>
        <text class="fwo__m" x="26" y="128">✓ end of life</text>
        <text class="fwo__m" x="26" y="156">✓ cooldown and version lag</text>
        <text class="fwo__m" x="26" y="184">✓ the bad-actor block</text>
        <text class="fwo__s" x="26" y="226">curl …/npm/internal-tool</text>
        <text class="fwo__m fwo__m--ok" x="26" y="246">HTTP/2 200</text>

        <rect class="fwo__bad" x="330" y="10" width="300" height="290" rx="10" />
        <text class="fwo__h" x="346" y="40">It never waives</text>
        <text class="fwo__m" x="346" y="72">✕ exact-version malware</text>
        <text class="fwo__m" x="346" y="100">✕ a known-bad artefact hash</text>
        <text class="fwo__m" x="346" y="128">✕ a malscan verdict</text>
        <text class="fwo__s" x="346" y="226">curl …/npm/compromised-pkg</text>
        <text class="fwo__m fwo__m--bad" x="346" y="246">HTTP/2 423 · malware</text>
        <text class="fwo__s" x="346" y="266">allow-listed, and still blocked</text>

        <rect class="fwo__plain" x="10" y="320" width="620" height="90" rx="10" />
        <text class="fwo__h" x="26" y="350">A deny entry blocks what every signal would pass</text>
        <text class="fwo__s" x="26" y="374">curl …/npm/left-pad · no CVE, no malware verdict</text>
        <text class="fwo__m fwo__m--bad" x="26" y="396">HTTP/2 403 · X-Vulnetix-Firewall-Reason: denylisted</text>
    </svg>
</template>

<style scoped lang="scss">
@use "@styles/marketing" as mk;

.fwo { width: 100%; height: auto; display: block; }
.fwo__ok { fill: mk.mint(14%); stroke: var(--vx-mint-strong); }
.fwo__bad { fill: var(--vx-coral-15); stroke: var(--vx-coral); }
.fwo__plain { fill: var(--vx-white); stroke: mk.$hair; }
.fwo__h { font-family: var(--font-sans); font-size: 14px; font-weight: 600; fill: var(--vx-ink); }
.fwo__m { font-family: var(--font-mono); font-size: 12.5px; fill: var(--vx-ink); }
.fwo__m--ok { font-weight: 500; fill: mk.$mint-on-light; }
.fwo__m--bad { font-weight: 500; fill: color-mix(in srgb, var(--vx-coral) 60%, var(--vx-ink)); }
.fwo__s { font-family: var(--font-mono); font-size: 11px; fill: var(--vx-fg-muted); }
</style>
