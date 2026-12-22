<script setup lang="ts">
import { computed, onMounted, ref, useId } from 'vue'

type StixFeedKind = 'dns' | 'urls'
type StixDownloadVariant = 'article' | 'marketing'

interface StixFeed {
    ecosystem: string
    kind: StixFeedKind
    url: string
    sha256: string
    count: number
}

interface StixManifest {
    generated?: string
    license?: string
    base_url?: string
    feeds: StixFeed[]
}

interface StixFeedsByEcosystem {
    dns?: StixFeed
    urls?: StixFeed
}

interface StixDownloadPayload {
    ecosystem: string
    kind: StixFeedKind
    url: string
}

const props = withDefaults(defineProps<{
    variant?: StixDownloadVariant
    showHowTo?: boolean
}>(), {
    variant: 'article',
    showHowTo: true,
})

const emit = defineEmits<{
    download: [payload: StixDownloadPayload]
}>()

const STIX_BASE = 'https://vulnes.is/malscan-stix'
const STIX_FALLBACK_ECOS = ['generic', 'npm', 'pypi', 'go', 'cargo', 'rubygems', 'maven', 'packagist', 'nuget']

const stixManifest = ref<StixManifest | null>(null)
const stixTab = ref<string>('generic')

const fmt = (n: number): string => {
    if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1).replace(/\.0$/, '')}M`
    if (n >= 1_000) return `${(n / 1_000).toFixed(1).replace(/\.0$/, '')}K`

    return String(n)
}

const fallbackFeed = (ecosystem: string, kind: StixFeedKind): StixFeed => ({
    ecosystem,
    kind,
    url: `${STIX_BASE}/${ecosystem}/${kind}.stix.json`,
    sha256: '',
    count: 0,
})

const isStixFeedKind = (value: string): value is StixFeedKind => value === 'dns' || value === 'urls'

const normalizeFeed = (feed: Partial<StixFeed>): StixFeed | null => {
    const ecosystem = String(feed.ecosystem ?? '').trim()
    const kind = String(feed.kind ?? '').trim()
    const url = String(feed.url ?? '').trim()

    if (!ecosystem || !isStixFeedKind(kind) || !url) return null

    return {
        ecosystem,
        kind,
        url,
        sha256: String(feed.sha256 ?? ''),
        count: Number(feed.count ?? 0),
    }
}

const parseManifest = (raw: string): StixManifest | null => {
    const data = JSON.parse(raw) as Partial<StixManifest>
    const feeds = Array.isArray(data.feeds)
        ? data.feeds.map(feed => normalizeFeed(feed)).filter((feed): feed is StixFeed => feed !== null)
        : []

    if (!feeds.length) return null

    return {
        generated: data.generated,
        license: data.license,
        base_url: data.base_url,
        feeds,
    }
}

const fetchStix = async (): Promise<void> => {
    try {
        const response = await fetch(`${STIX_BASE}/index.json`, { cache: 'no-cache' })
        if (!response.ok) return

        const manifest = parseManifest(await response.text())
        if (manifest) stixManifest.value = manifest
    }
    catch {
        // Best-effort; the static fallback keeps the download CTA usable.
    }
}

const stixByEco = computed<Map<string, StixFeedsByEcosystem>>(() => {
    const map = new Map<string, StixFeedsByEcosystem>()
    const feeds = stixManifest.value?.feeds ?? []

    for (const feed of feeds) {
        const ecosystemFeeds = map.get(feed.ecosystem) ?? {}

        ecosystemFeeds[feed.kind] = feed
        map.set(feed.ecosystem, ecosystemFeeds)
    }

    if (!feeds.length) {
        for (const ecosystem of STIX_FALLBACK_ECOS) {
            map.set(ecosystem, {
                dns: fallbackFeed(ecosystem, 'dns'),
                urls: fallbackFeed(ecosystem, 'urls'),
            })
        }
    }

    return map
})

const stixEcosystems = computed<string[]>(() =>
    [...stixByEco.value.keys()].sort((a, b) => (a === 'generic' ? -1 : b === 'generic' ? 1 : a.localeCompare(b))))

const isMarketing = computed<boolean>(() => props.variant === 'marketing')

const stixLabel = (ecosystem: string): string => (ecosystem === 'generic' ? 'Generic' : ecosystem)
const stixDns = (ecosystem: string): StixFeed | undefined => stixByEco.value.get(ecosystem)?.dns
const stixUrls = (ecosystem: string): StixFeed | undefined => stixByEco.value.get(ecosystem)?.urls

const onDownload = (feed: StixFeed): void => {
    emit('download', {
        ecosystem: feed.ecosystem,
        kind: feed.kind,
        url: feed.url,
    })
}

const uid = useId()
const tabId = (ecosystem: string): string => `${uid}-tab-${ecosystem}`
const panelId = (ecosystem: string): string => `${uid}-panel-${ecosystem}`

// Arrow keys, Home and End move between ecosystems, as the tablist pattern expects.
const onTabKey = (event: KeyboardEvent, index: number): void => {
    const last = stixEcosystems.value.length - 1

    const moves: Record<string, number> = {
        ArrowRight: index === last ? 0 : index + 1,
        ArrowLeft: index === 0 ? last : index - 1,
        Home: 0,
        End: last,
    }

    const next = moves[event.key]

    if (next === undefined) return

    event.preventDefault()
    stixTab.value = stixEcosystems.value[next]

    const sibling = (event.currentTarget as HTMLElement).parentElement?.children[next]
    if (sibling instanceof HTMLElement) sibling.focus()
}

onMounted(() => {
    void fetchStix()
})
</script>

<template>
    <div
        class="stix-downloads"
        :class="{ 'stix-downloads--marketing': isMarketing }"
    >
        <div
            v-if="isMarketing"
            class="stix-downloads__header"
        >
            <VIcon
                icon="mdi-shield-link-variant-outline"
                size="22"
                class="stix-downloads__header-icon"
            />
            <div>
                <p class="stix-downloads__eyebrow">
                    Free threat feeds
                </p>
                <h3 class="stix-downloads__title">
                    STIX downloads for your controls
                </h3>
                <p class="stix-downloads__copy">
                    Pull DNS and URL indicators into your SIEM, firewall, EDR, or CTI platform. Malscan uses the same feeds locally.
                </p>
            </div>
        </div>

        <div
            class="stix-downloads__tabs"
            role="tablist"
            aria-label="Ecosystem"
        >
            <button
                v-for="(ecosystem, index) in stixEcosystems"
                :id="tabId(ecosystem)"
                :key="ecosystem"
                type="button"
                role="tab"
                class="stix-downloads__tab"
                :class="{ 'stix-downloads__tab--active': stixTab === ecosystem }"
                :aria-selected="stixTab === ecosystem"
                :aria-controls="panelId(ecosystem)"
                :tabindex="stixTab === ecosystem ? 0 : -1"
                @click="stixTab = ecosystem"
                @keydown="onTabKey($event, index)"
            >
                {{ stixLabel(ecosystem) }}
            </button>
        </div>

        <div class="stix-downloads__window">
            <div
                v-for="ecosystem in stixEcosystems"
                v-show="stixTab === ecosystem"
                :id="panelId(ecosystem)"
                :key="ecosystem"
                role="tabpanel"
                :aria-labelledby="tabId(ecosystem)"
                class="stix-downloads__card"
            >
                <div class="stix-downloads__actions">
                    <a
                        v-if="stixDns(ecosystem)"
                        :href="stixDns(ecosystem)?.url"
                        target="_blank"
                        rel="noopener noreferrer"
                        download
                        class="stix-downloads__btn"
                        @click="onDownload(stixDns(ecosystem)!)"
                    >
                        <VIcon
                            icon="mdi-dns-outline"
                            size="18"
                        />
                        DNS STIX
                        <span
                            v-if="stixDns(ecosystem)?.count"
                            class="stix-downloads__count"
                        >
                            {{ fmt(stixDns(ecosystem)!.count) }}
                        </span>
                    </a>

                    <a
                        v-if="stixUrls(ecosystem)"
                        :href="stixUrls(ecosystem)?.url"
                        target="_blank"
                        rel="noopener noreferrer"
                        download
                        class="stix-downloads__btn"
                        @click="onDownload(stixUrls(ecosystem)!)"
                    >
                        <VIcon
                            icon="mdi-link-variant"
                            size="18"
                        />
                        URLs STIX
                        <span
                            v-if="stixUrls(ecosystem)?.count"
                            class="stix-downloads__count"
                        >
                            {{ fmt(stixUrls(ecosystem)!.count) }}
                        </span>
                    </a>
                </div>

                <div
                    v-if="showHowTo"
                    class="stix-downloads__howto"
                >
                    <p class="stix-downloads__eyebrow">
                        How to use
                    </p>
                    <ul class="stix-downloads__list">
                        <li>
                            Import either bundle into OpenCTI, MISP, Microsoft Sentinel, Splunk or any STIX&nbsp;2.1 platform.
                        </li>
                        <li>
                            DNS carries domain and IP patterns; URLs carries C2 and exfil endpoints.
                        </li>
                        <li>
                            Pull on a schedule. Feeds refresh every 15&nbsp;minutes and each ships a sibling <code>.sha256</code>.
                        </li>
                        <li>
                            Discover the live URL over DNS with <code>dig +short TXT _dns.{{ ecosystem }}.malscan.vulnes.is</code>.
                        </li>
                    </ul>
                </div>
            </div>
        </div>
    </div>
</template>

<style scoped lang="scss">
@use "@styles/marketing" as mk;

.stix-downloads {
    font-family: mk.$sans;
    color: var(--vx-ink);
}

.stix-downloads__header {
    display: flex;
    gap: 0.9rem;
    align-items: flex-start;
    margin-bottom: 1.25rem;
}

.stix-downloads__header-icon {
    flex-shrink: 0;
    margin-top: 2px;
    color: mk.$mint-on-light;
}

.stix-downloads__title {
    margin: 8px 0 8px;
    font-family: mk.$display;
    font-size: 30px;
    font-weight: 400;
    line-height: 1.1;
    color: var(--vx-ink);
}

.stix-downloads__copy {
    margin: 0;
    font-size: 15px;
    line-height: 1.6;
    color: var(--vx-fg-muted);
}

.stix-downloads__eyebrow {
    margin: 0;
    font-family: mk.$mono;
    font-size: 12px;
    letter-spacing: 0.12em;
    text-transform: uppercase;
    color: mk.$mint-on-light;
}

.stix-downloads__tabs {
    display: flex;
    gap: 4px;
    overflow-x: auto;
    border-bottom: 1px solid mk.$hair;
    scrollbar-width: thin;
}

.stix-downloads__tab {
    flex-shrink: 0;
    margin-bottom: -1px;
    padding: 10px 14px;
    border: none;
    border-bottom: 2px solid transparent;
    background: none;
    font-family: mk.$mono;
    font-size: 13px;
    color: var(--vx-fg-muted);
    cursor: pointer;
    transition: color 0.15s ease, border-color 0.15s ease;

    &:hover { color: var(--vx-ink); }

    &:focus-visible {
        outline: 2px solid var(--vx-mint-strong);
        outline-offset: -2px;
        border-radius: 6px;
    }

    &--active {
        border-bottom-color: var(--vx-mint-strong);
        color: var(--vx-ink);
    }
}

.stix-downloads__window {
    margin-top: 1.25rem;
}

.stix-downloads__card {
    padding: 1.5rem;
    border: 1px solid mk.$hair;
    border-radius: 14px;
    background: var(--vx-white);
}

.stix-downloads__actions {
    display: flex;
    gap: 0.75rem;
    flex-wrap: wrap;
}

.stix-downloads__btn {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 8px;
    min-height: 46px;
    padding: 0 20px;
    border-radius: 10px;
    background: var(--vx-ink);
    color: var(--vx-cream);
    font-size: 15px;
    font-weight: 600;
    text-decoration: none;
    transition: filter 0.2s ease, transform 0.2s ease;

    &:hover { filter: brightness(1.08); transform: translateY(-1px); }
    &:focus-visible { outline: 2px solid var(--vx-mint-strong); outline-offset: 3px; }
}

.stix-downloads__count {
    padding: 2px 8px;
    border-radius: 999px;
    background: mk.mint(20%);
    font-family: mk.$mono;
    font-size: 12px;
    font-weight: 400;
    color: var(--vx-mint);
}

.stix-downloads__howto {
    margin-top: 1.35rem;
    padding-top: 1.2rem;
    border-top: 1px dashed mk.$hair;
}

.stix-downloads__list {
    display: grid;
    gap: 0.75rem;
    margin: 0.75rem 0 0;
    padding-left: 1.1rem;
    font-size: 15px;
    line-height: 1.65;
    color: var(--vx-fg-muted);

    code {
        padding: 0.05rem 0.35rem;
        border: 1px solid mk.$hair-soft;
        border-radius: 6px;
        background: mk.ink(4%);
        font-family: mk.$mono;
        font-size: 0.9em;
        color: var(--vx-ink);
        overflow-wrap: anywhere;
    }
}

.stix-downloads--marketing {
    padding: 1.5rem;
    border: 1px solid mk.$hair;
    border-radius: 14px;
    background: var(--vx-white);

    .stix-downloads__card {
        padding: 1rem;
        border-color: mk.$hair-soft;
        border-radius: 12px;
        background: var(--vx-cream);
    }
}

@media (max-width: mk.$bp-sm) {
    .stix-downloads__header {
        flex-direction: column;
    }

    .stix-downloads__actions {
        flex-direction: column;
        align-items: stretch;
    }
}
</style>
