<script setup lang="ts">
// Registries by Free or Add-on, with each registry's own mark. Derived from
// packageFirewallEcosystems (`free`), so a new registry lands in the right
// group without touching this file.
import { computed } from 'vue'
import BrandGlyph from '@/components/common/BrandGlyph.vue'
import { packageFirewallEcosystems } from '@/shared/package-firewall-config'

// Same mark choices as PackageGatewayDiagram: pkg.go.dev and AUR borrow a sibling's.
const MARK_OVERRIDES: Record<string, string> = { 'go-dev': 'go', aur: 'arch' }
const markFor = (id: string): string => MARK_OVERRIDES[id] ?? id

const TIERS: { id: 'free' | 'addon'; free: boolean; label: string; title: string }[] = [
    { id: 'free', free: true, label: 'Every plan, free', title: 'pkg.go.dev API and AUR' },
    { id: 'addon', free: false, label: 'Package Firewall add-on', title: 'Every other registry' },
]

const tiers = computed(() =>
    TIERS.map(t => ({
        ...t,
        registries: packageFirewallEcosystems
            .filter(e => e.free === t.free && e.status === 'live')
            .map(e => ({ id: e.id, name: e.name, mark: markFor(e.id) })),
    })),
)
</script>

<template>
    <div class="fwp">
        <section
            v-for="t in tiers"
            :key="t.id"
            class="fwp__tier"
            :class="`fwp__tier--${t.id}`"
            :aria-label="`${t.label}: ${t.registries.map(r => r.name).join(', ')}`"
        >
            <small>{{ t.label }}</small>
            <h3>{{ t.title }}</h3>
            <ul>
                <li
                    v-for="r in t.registries"
                    :key="r.id"
                >
                    <svg
                        width="18"
                        height="18"
                        viewBox="0 0 18 18"
                        aria-hidden="true"
                    >
                        <BrandGlyph
                            :id="r.mark"
                            :x="0"
                            :y="0"
                            :size="18"
                        />
                    </svg>
                    {{ r.name }}
                </li>
            </ul>
        </section>
    </div>
</template>

<style scoped lang="scss">
@use "@styles/marketing" as mk;

.fwp {
    display: grid;
    grid-template-columns: minmax(0, 0.7fr) minmax(0, 2.3fr);
    gap: 16px;
    margin-top: 40px;
    text-align: left;
}

.fwp__tier {
    padding: 22px;
    border-radius: 14px;
    border: 1px solid mk.$hair-soft;
    background: var(--vx-white);

    small {
        display: block;
        margin-bottom: 16px;
        font-family: var(--font-mono);
        font-size: 11px;
        letter-spacing: 0.12em;
        text-transform: uppercase;
        color: var(--vx-fg-muted);
    }

    h3 { margin: 0 0 4px; font-size: 17px; font-weight: 600; color: var(--vx-ink); }

    ul {
        list-style: none;
        margin: 14px 0 0;
        padding: 0;
        display: grid;
        grid-template-columns: repeat(auto-fill, minmax(130px, 1fr));
        gap: 8px;
    }

    li {
        display: flex;
        align-items: center;
        gap: 8px;
        padding: 8px 10px;
        border-radius: 6px;
        border: 1px solid mk.$hair-soft;
        background: var(--vx-cream);
        font-size: 14px;
        font-weight: 500;
        color: var(--vx-ink);
    }

    &--free { border-color: var(--vx-mint-strong); }
    &--free small { color: mk.$mint-on-light; }
}

@media (max-width: 1000px) {
    .fwp { grid-template-columns: 1fr; }
}
</style>
