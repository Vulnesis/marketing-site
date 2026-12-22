<script setup lang="ts">
import { packageFirewallEcosystems } from '@/shared/package-firewall-config'
import { useGA4 } from '@shared/ga4-client'
import { computed } from 'vue'
import { VDB_SOURCES } from '@shared/marketing-counts'

/**
 * Reusable marketing spotlight for the multi-ecosystem Package Firewall release.
 * Drop it into any feature/marketing page; pass `context` so the headline speaks
 * to that page's topic. Self-contained styling (no dependency on the host page's
 * SCSS variables). It renders as an ink band of the marketing design system.
 */
const props = withDefaults(defineProps<{
    context?: 'firewall' | 'scanner' | 'ai' | 'vdb' | 'generic'
    variant?: 'full' | 'compact'
}>(), {
    context: 'generic',
    variant: 'full',
})

const ga4 = useGA4()

interface Copy { eyebrow: string, headline: string, sub: string }

// Single source of truth for every count rendered here. The headline copy said 25 and
// the stat block said 21; both now derive from the array the firewall is configured
// from. `go-dev` is the pkg.go.dev metadata API rather than a package registry, and the
// rest of the site counts it separately ("N registries and the pkg.go.dev API"), so it
// is excluded from the registry count here to keep that phrasing true.
const ecosystems = packageFirewallEcosystems
const ecoCount = ecosystems.filter(e => e.id !== 'go-dev').length

const copyByContext: Record<string, Copy> = {
    generic: {
        eyebrow: 'Major release · Package Firewall',
        headline: 'One firewall for every package registry',
        sub: `${ecoCount} registries and the pkg.go.dev API, from npm, PyPI, Cargo, Go, Maven and NuGet through Homebrew, Docker/OCI and Debian. Every install is checked against CVSS, EPSS, CISA KEV, malware, exploit signals and safe harbour guidance before it reaches your build.`,
    },
    firewall: {
        eyebrow: 'Major release',
        headline: `Now firewalling ${ecoCount} package registries`,
        sub: 'What started as a Go module proxy now guards npm, PyPI, Cargo, Maven, NuGet, RubyGems, Composer, Homebrew, Docker/OCI, Debian, RPM and the pkg.go.dev API. One proxy, one policy.',
    },
    scanner: {
        eyebrow: 'New · Package Firewall',
        headline: 'Your scanner finds it. The firewall blocks it.',
        sub: `Detection becomes prevention: vulnerable, malicious and untested packages are stopped at install time across ${ecoCount} registries and the pkg.go.dev API. This is the enforcement layer for everything your code scanner surfaces.`,
    },
    ai: {
        eyebrow: 'New · Package Firewall',
        headline: 'The same intelligence, now enforced at the registry',
        sub: `The CVSS, EPSS, KEV, malware and exploit-maturity signals your AI agents reason over now block bad packages across ${ecoCount} registries and the pkg.go.dev API, before they ever reach a build.`,
    },
    vdb: {
        eyebrow: 'New · Package Firewall',
        headline: `Turn ${VDB_SOURCES} vulnerability sources into an install-time gate`,
        sub: `The Vulnesis VDB powers a proxy in front of ${ecoCount} package registries and the pkg.go.dev API. Every block decision is backed by the same data you query, across npm, PyPI, Cargo, Homebrew, Docker/OCI, Debian and more.`,
    },
}

const copy = computed<Copy>(() => copyByContext[props.context] ?? copyByContext.generic)

const planLabel = (free: boolean): string => (free ? 'Free' : 'Add-on')

const track = (action: string): void => {
    ga4.trackEvent('cta_click', {
        button_location: 'package_firewall_spotlight',
        context: props.context,
        action,
    })
}
</script>

<template>
    <section
        class="pf-spotlight"
        :class="`pf-spotlight--${variant}`"
        data-band="ink"
    >
        <div class="pf-spotlight__inner">
            <div class="pf-spotlight__copy">
                <span class="pf-spotlight__badge">{{ copy.eyebrow }}</span>
                <h2 class="pf-spotlight__headline">
                    {{ copy.headline }}
                </h2>
                <p class="pf-spotlight__sub">
                    {{ copy.sub }}
                </p>

                <div
                    v-if="variant === 'full'"
                    class="pf-spotlight__stats"
                >
                    <div class="pf-stat">
                        <b>{{ ecoCount }}</b><span>registries</span>
                    </div>
                    <div class="pf-stat">
                        <b>12</b><span>policy controls</span>
                    </div>
                    <div class="pf-stat">
                        <b>Free</b><span>pkg.go.dev API and AUR</span>
                    </div>
                </div>

                <div
                    class="pf-spotlight__pills"
                    aria-label="Supported package registries"
                >
                    <span
                        v-for="eco in ecosystems"
                        :key="eco.id"
                        class="pf-pill"
                        :class="`pf-pill--${eco.free ? 'free' : 'addon'}`"
                        :title="`${eco.name}: ${planLabel(eco.free)}`"
                    >
                        <VIcon
                            :icon="eco.icon"
                            size="15"
                        />
                        <span class="pf-pill__name">{{ eco.name }}</span>
                    </span>
                </div>

                <div class="pf-spotlight__actions">
                    <RouterLink
                        to="/features/package-firewall"
                        class="pf-btn pf-btn--primary"
                        @click="track('explore')"
                    >
                        Explore Package Firewall →
                    </RouterLink>
                    <RouterLink
                        to="/pricing"
                        class="pf-btn pf-btn--ghost"
                        @click="track('pricing')"
                    >
                        See pricing
                    </RouterLink>
                </div>
            </div>

            <div class="pf-terminal">
                <div class="pf-terminal__bar">
                    <span class="pf-terminal__dot"></span>
                    <span class="pf-terminal__dot"></span>
                    <span class="pf-terminal__dot"></span>
                    <span class="pf-terminal__title">Up and running in 30 seconds</span>
                </div>
                <pre class="pf-terminal__body"><code><span class="pf-terminal__muted"># Install the CLI</span>
<span class="pf-terminal__prompt">$</span> <span class="pf-terminal__cmd">curl -fsSL https://cli.vulnes.is/install.sh | sh</span>
<span class="pf-terminal__ok">✓ Vulnesis CLI installed</span>

<span class="pf-terminal__muted"># Go protection (the Go proxy is part of the add-on)</span>
<span class="pf-terminal__prompt">$</span> <span class="pf-terminal__cmd">vulnesis auth login</span>
<span class="pf-terminal__ok">✓ Authenticated</span>

<span class="pf-terminal__prompt">$</span> <span class="pf-terminal__cmd">vulnesis package-firewall go</span>
<span class="pf-terminal__ok">✓ GOPROXY configured</span>
<span class="pf-terminal__ok">✓ Credentials written to ~/.netrc</span>

<span class="pf-terminal__prompt">$</span> <span class="pf-terminal__cmd">go get github.com/beego/beego/v2@v2.0.0</span>
<span class="pf-terminal__err">403 Forbidden: CVSS 9.8 blocked</span></code></pre>
            </div>
        </div>
    </section>
</template>

<style scoped lang="scss">
@use "@styles/marketing" as mk;

.pf-spotlight {
    background: var(--vx-ink);
    color: var(--vx-bone);
    padding: 104px 0;

    @media (max-width: mk.$bp-sm) { padding: 72px 0; }
}

.pf-spotlight__inner {
    max-width: 1360px;
    margin: 0 auto;
    padding: 0 40px;
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(0, 1.1fr);
    gap: 56px;
    align-items: center;

    @media (max-width: mk.$bp-sm) { padding: 0 16px; }
}

.pf-spotlight--compact {
    padding: 56px 0;

    .pf-spotlight__inner { grid-template-columns: minmax(0, 1fr); gap: 20px; }
    .pf-spotlight__headline { font-size: 34px; }
    .pf-spotlight__sub { max-width: 760px; }
    .pf-spotlight__pills { justify-content: flex-start; }
    .pf-terminal { display: none; }
}

.pf-spotlight__badge {
    display: inline-block;
    margin-bottom: 14px;
    font-family: mk.$mono;
    font-size: 12px;
    letter-spacing: 0.12em;
    text-transform: uppercase;
    line-height: 1.4;
    color: var(--vx-mint);
}

.pf-spotlight__headline {
    font-family: mk.$display;
    font-size: 52px;
    font-weight: 400;
    line-height: 1.04;
    margin: 0 0 18px;
    color: var(--vx-cream);

    @media (max-width: mk.$bp-md) { font-size: 42px; }
    @media (max-width: mk.$bp-sm) { font-size: 34px; }
}

.pf-spotlight__sub {
    font-size: 18px;
    line-height: 1.65;
    color: mk.$on-dark-body;
    margin: 0 0 28px;
    max-width: 64ch;
}

.pf-spotlight__stats {
    display: flex;
    gap: 36px;
    flex-wrap: wrap;
    margin-bottom: 28px;

    .pf-stat {
        b {
            display: block;
            font-family: mk.$display;
            font-size: 40px;
            font-weight: 400;
            line-height: 1;
            color: var(--vx-mint);
        }

        span { font-size: 13px; color: mk.$on-dark-faint; }
    }
}

.pf-spotlight__actions {
    display: flex;
    gap: 16px;
    flex-wrap: wrap;
}

.pf-btn {
    display: inline-flex;
    align-items: center;
    min-height: 46px;
    padding: 0 22px;
    border-radius: 10px;
    border: 1px solid transparent;
    font-weight: 600;
    font-size: 15px;
    text-decoration: none;
    transition: filter 0.2s ease, transform 0.2s ease;

    &:hover { filter: brightness(1.08); transform: translateY(-1px); }
    &:focus-visible { outline: 2px solid var(--vx-mint); outline-offset: 3px; }

    @media (prefers-reduced-motion: reduce) {
        transition: none;

        &:hover { transform: none; }
    }
}

.pf-btn--primary {
    background: var(--vx-sand);
    color: var(--vx-ink);
}

.pf-btn--ghost {
    color: var(--vx-mint);
    border-color: var(--vx-mint-40);
}

.pf-spotlight__pills {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    align-content: flex-start;
    margin-bottom: 28px;
}

// Each pill's title names its tier; the fill only groups them, never the sole cue.
.pf-pill {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    padding: 4px 10px;
    border-radius: 999px;
    font-size: 12px;
    font-weight: 600;
    line-height: 1.2;
    color: mk.$on-dark-body;
    background: mk.bone(5%);
    border: 1px solid var(--vx-hairline-on-dark);

    .v-icon { opacity: 0.9; }
    &__name { white-space: nowrap; }

    &--free {
        color: var(--vx-cream);
        background: mk.mint(12%);
        border-color: var(--vx-mint-40);
    }

    &--addon {
        background: var(--vx-sand-amber-15);
        border-color: color-mix(in srgb, var(--vx-sand-amber) 40%, transparent);
    }
}

.pf-terminal {
    border: 1px solid var(--vx-mint-30);
    border-radius: 12px;
    overflow: hidden;
    background: var(--vx-ink-3);
    box-shadow: 0 26px 70px color-mix(in srgb, var(--vx-black) 45%, transparent);
}

.pf-terminal__bar {
    display: flex;
    align-items: center;
    gap: 6px;
    height: 30px;
    padding: 0 12px;
    background: var(--vx-ink-2);
}

.pf-terminal__dot {
    width: 9px;
    height: 9px;
    border-radius: 50%;
    background: mk.bone(25%);
}

.pf-terminal__title {
    margin-left: 8px;
    font-family: mk.$mono;
    font-size: 11px;
    color: mk.bone(65%);
}

.pf-terminal__body {
    margin: 0;
    padding: 16px;
    overflow-x: auto;
    font-family: mk.$mono;
    color: mk.$on-dark-body;
    font-size: 13px;
    line-height: 1.6;

    code {
        color: inherit;
        background: transparent;
        padding: 0;
    }
}

.pf-terminal__muted { color: mk.$on-dark-faint; }
.pf-terminal__prompt { color: var(--vx-mint-light); }
.pf-terminal__cmd { color: var(--vx-mint); }
.pf-terminal__ok { color: var(--vx-mint-light); }
.pf-terminal__err { color: var(--vx-coral); }

@media (max-width: mk.$bp-md) {
    .pf-spotlight__inner { grid-template-columns: minmax(0, 1fr); gap: 32px; }
    .pf-spotlight__pills { margin-top: 8px; }
}
</style>
