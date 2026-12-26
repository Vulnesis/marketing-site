<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRoute } from 'vue-router'
import { VDB_SOURCES } from '@shared/marketing-counts'

interface AnnouncementConfig {
    id: string
    label: string
    message: string
    linkText: string
    linkTo: string
    external?: boolean

    /** Path prefixes where the banner is shown. Empty array = all pages. */
    allowedPaths: string[]

    /** Path prefixes where the banner is never shown. Checked after allowedPaths. */
    disallowedPaths: string[]

    /** ISO 8601 date. Banner hidden until this time (ignored on alwaysShowHosts). */
    startDate: string | null

    /** ISO 8601 date. Banner hidden from this time onward (ignored on alwaysShowHosts). */
    endDate: string | null

    /** Hosts where the banner is always visible regardless of startDate/endDate. */
    alwaysShowHosts: string[]

    /** Dark background colour, as a CSS colour built from the --vx-* brand tokens. */
    colorDark: string

    /** Accent colour for badge, link text, and border (a --vx-* brand token). */
    colorAccent: string
}

// ── Configuration ─────────────────────────────────────────────────────────────

// Banners are partitioned across the site so no two ever appear on the same
// route (no crossover). Each topical banner owns a small set of meaningful
// routes via allowedPaths; the CBOM banner is the broad default (allowedPaths
// empty = everywhere) and steps aside on every route another banner owns plus
// the conversion/legal pages, via disallowedPaths \u2014 see the exclude list below.
const configs: AnnouncementConfig[] = [
    {
        // Owns the AI-features routes. They were the AI-BOM banner's, but that
        // one's endDate passed on 2026-07-20 and nothing replaced it, so these
        // routes have been running bare, so there is no crossover to resolve.
        id: 'mcp-server-launch-2026',
        label: 'New',
        message: 'MCP Server is live. 31 security tools and 18 prompts inside Claude Code, Cursor, VS Code, Windsurf, Zed and every other MCP client. One URL, nothing to install.',
        linkText: 'Read the MCP announcement',
        linkTo: '/articles/announcing-mcp-server',
        allowedPaths: ['/ai-features', '/features/ai'],
        disallowedPaths: [
            // Never on its own announcement or its own feature page.
            '/articles/announcing-mcp-server',
            '/features/mcp-server',
        ],
        startDate: null,
        endDate: null,
        alwaysShowHosts: ['127.0.0.1:8787', 'localhost:8787'],
        colorDark: 'var(--vx-ink-2)',
        colorAccent: 'var(--vx-mint)',
    },
    {
        id: 'ai-bom-launch-2026',
        label: 'New',
        message: 'AI-BOM is live \u2014 inventory every AI coding agent, SDK and model in your code, and catch the shadow AI that left no trace but a commit.',
        linkText: 'Read the AI-BOM announcement',
        linkTo: '/articles/announcing-ai-bom',
        allowedPaths: ['/articles/announcing-cbom', '/', '/ai-features', '/features/ai'],
        disallowedPaths: [
            '/articles/announcing-ai-bom',
        ],
        startDate: null,
        // AI Firewall takes over the homepage banner from this instant (no crossover).
        endDate: '2026-07-20T07:00:00+10:00',
        alwaysShowHosts: ['127.0.0.1:8787', 'localhost:8787'],
        colorDark: 'var(--vx-ink-2)',
        colorAccent: 'var(--vx-mint)',
    },
    {
        id: 'ai-firewall-launch-2026',
        label: 'FREE',
        message: 'AI Firewall is live. One gateway in front of 12 LLM providers. Every call policy-checked, zero prompts/responses logged.',
        linkText: 'Firewall every LLM call',
        linkTo: '/features/ai-firewall',
        allowedPaths: ['/'],
        disallowedPaths: [],
        startDate: '2026-07-20T07:00:00+10:00',
        // Belai takes over the homepage banner from this instant (no crossover).
        endDate: '2026-09-24T00:00:00+10:00',
        alwaysShowHosts: [],
        colorDark: 'var(--vx-ink-2)',
        colorAccent: 'var(--vx-mint)',
    },
    {
        // Owns the homepage from launch day, taking over from AI Firewall.
        id: 'belai-launch-2026',
        label: 'New',
        message: 'Try Belai today. The safer LLM coding harness for software developers and cyber specialists.',
        linkText: 'Try Belai',
        linkTo: 'https://belai.vulnes.is',
        external: true,
        allowedPaths: ['/'],
        disallowedPaths: [],
        startDate: '2026-09-24T00:00:00+10:00',
        endDate: null,
        alwaysShowHosts: ['127.0.0.1:8787', 'localhost:8787'],
        colorDark: 'var(--vx-ink-2)',
        colorAccent: 'var(--vx-mint)',
    },
    {
        // The VS Code plugin takes /features/code-scanner: someone reading about
        // the scanner is exactly the person who wants it in their editor.
        id: 'vscode-plugin-launch-2026',
        label: 'New',
        message: 'Vulnesis for VS Code. Dependencies, code, secrets, containers and IaC, on the line that causes them. Scanning runs locally, so your source never leaves your machine.',
        linkText: 'See it in your editor',
        linkTo: '/features/vscode-plugin',
        allowedPaths: ['/features/code-scanner', '/features/secrets-scanning'],
        disallowedPaths: [
            // Never on its own feature page or its own announcement.
            '/features/vscode-plugin',
            '/articles/announcing-vscode-plugin',
        ],
        startDate: null,
        endDate: null,
        alwaysShowHosts: ['127.0.0.1:8787', 'localhost:8787'],
        colorDark: 'var(--vx-ink-2)',
        colorAccent: 'var(--vx-mint)',
    },
    {
        // Moved off /features/code-scanner, which the VS Code plugin now owns.
        // Remediation surfaces are the better fit anyway: Strix is about acting on
        // a finding, and these are the pages where a reader is already thinking
        // about what to change rather than about detection.
        id: 'pix-ai-coding-assistant-launch-2026',
        label: 'New',
        message: `Vulnerability intelligence for 41+ AI Coding Agents. ${VDB_SOURCES} sources, one Plugin. Where your decisions happen.`,
        linkText: 'Get started for FREE',
        linkTo: '/resolve/register',
        allowedPaths: ['/features/safe-patching', '/features/risk-prioritization'],
        disallowedPaths: [],
        startDate: '2026-04-07T07:00:00+10:00',
        endDate: null,
        alwaysShowHosts: ['127.0.0.1:8787', 'localhost:8787'],
        colorDark: 'var(--vx-ink-2)',
        colorAccent: 'var(--vx-mint)',
    },
    {
        id: 'package-firewall-launch-2026',
        label: 'ADD-ON',
        message: 'Firewall every dependency, across every ecosystem. Block on Malware, exploits, KEV, +more.',
        linkText: '24 registries. npm, PyPI, Cargo, +more. pkg.go.dev API and AUR free.',
        linkTo: '/features/package-firewall',
        allowedPaths: ['/features/quality-gate', '/integrations', '/resolve/integrations'],
        disallowedPaths: [],
        startDate: '2026-06-06T23:00:00+10:00',
        endDate: null,
        alwaysShowHosts: ['127.0.0.1:8787', 'localhost:8787'],
        colorDark: 'var(--vx-ink-2)',
        colorAccent: 'var(--vx-mint)',
    },
    {
        // Takes /vdb and /vdb-console from the IETF CRIT banner, which moves to
        // the cloud-scanning reading routes below. Someone on a lookup page is
        // already reading identifiers one at a time; this is the same records on
        // every other page they visit.
        id: 'browser-extension-stores-2026',
        label: 'New',
        message: 'The browser extension is now in the Chrome Web Store and on Firefox Add-ons. Every identifier on any page, answered where you found it.',
        linkText: 'Add it to your browser',
        linkTo: '/features/browser-plugin',
        allowedPaths: ['/vdb', '/vdb-console'],
        disallowedPaths: [
            // Never on its own feature page or its own announcement.
            '/features/browser-plugin',
            '/articles/announcing-browser-plugin',
        ],
        startDate: null,
        endDate: null,
        alwaysShowHosts: ['127.0.0.1:8787', 'localhost:8787'],
        colorDark: 'var(--vx-ink-2)',
        colorAccent: 'var(--vx-mint)',
    },
    {
        // Moved off /vdb and /vdb-console, which the browser extension now owns.
        // These routes carry the cloud-scanning argument CRIT answers, so the
        // draft now lands on readers already holding the problem.
        id: 'ietf-crit-spec-rev01',
        label: 'IETF Draft',
        message: 'Cloud vulnerability scanning doesn\u2019t exist yet. CRIT is the missing standard that makes it possible.',
        linkText: 'Read the Internet-Draft',
        linkTo: 'https://datatracker.ietf.org/doc/draft-vulnetix-crit/',
        external: true,
        allowedPaths: ['/articles/matching-cloud-vulns', '/why-sca-tools-fail', '/vulnerability-history'],
        disallowedPaths: [],
        startDate: null,
        endDate: null,
        alwaysShowHosts: ['127.0.0.1:8787', 'localhost:8787'],
        colorDark: 'color-mix(in srgb, var(--vx-sand-amber) 18%, var(--vx-ink))',
        colorAccent: 'var(--vx-sand-amber)',
    },
    {
        id: 'cbom-post-quantum-launch-2026',
        label: 'New',
        message: 'CBOM is live \u2014 map your Post-Quantum Cryptography exposure across every algorithm, certificate and library before \u201charvest now, decrypt later\u201d becomes your problem.',
        linkText: 'See your post-quantum readiness',
        linkTo: '/articles/announcing-cbom',
        // Broad default: shown everywhere except the routes other banners own
        // (prevents crossover) and the conversion / legal pages (kept clean).
        allowedPaths: [],
        disallowedPaths: [
            // Belai (homepage)
            '/',
            // MCP server (owns the AI-features routes; also its own surfaces)
            '/ai-features',
            '/features/ai',
            '/features/mcp-server',
            '/articles/announcing-mcp-server',
            // VS Code plugin
            '/features/code-scanner',
            '/features/secrets-scanning',
            '/features/vscode-plugin',
            '/articles/announcing-vscode-plugin',
            // Strix
            '/features/safe-patching',
            '/features/risk-prioritization',
            // Package Firewall
            '/features/quality-gate',
            '/integrations',
            '/resolve/integrations',
            // Browser extension
            '/vdb',
            '/vdb-console',
            // IETF CRIT
            '/articles/matching-cloud-vulns',
            '/why-sca-tools-fail',
            '/vulnerability-history',
            // the BOM articles themselves
            '/articles/announcing-cbom',
            // conversion / auth
            '/request-a-demo',
            '/resolve/register',
            '/resolve/login',
            // legal
            '/security',
            '/terms',
            '/privacy',
        ],
        startDate: null,
        endDate: null,
        alwaysShowHosts: ['127.0.0.1:8787', 'localhost:8787'],
        colorDark: 'color-mix(in srgb, var(--vx-violet) 18%, var(--vx-ink))',
        colorAccent: 'var(--vx-violet)',
    },
]

// ── Visibility logic ──────────────────────────────────────────────────────────

const route = useRoute()

// The page is prerendered, and the build knows neither the reader's host nor
// what they have dismissed. Both are read after mounting: a first render that
// differs from the prerendered page leaves the old banner there, with a close
// button that does nothing. shell.html hides a dismissed banner until then.

// Current browser host. A banner whose alwaysShowHosts includes this host
// ignores its startDate (used to preview scheduled banners on dev/preview hosts
// before go-live).
const currentHost = ref('')

const dismissedMap = ref<Record<string, boolean>>({})

onMounted(() => {
    currentHost.value = window.location.host
    try {
        for (const c of configs) {
            if (localStorage.getItem(`announcement-dismissed-${c.id}`) === '1') dismissedMap.value[c.id] = true
        }
    }
    catch { /* storage blocked: nothing was remembered */ }
})

function isVisible(config: AnnouncementConfig): boolean {
    if (dismissedMap.value[config.id]) return false

    const path = route.path

    if (config.disallowedPaths.some(prefix => path === prefix || path.startsWith(`${prefix}/`))) {
        return false
    }

    if (config.allowedPaths.length > 0) {
        const allowed = config.allowedPaths.some(prefix => path === prefix || path.startsWith(`${prefix}/`))
        if (!allowed) return false
    }

    const alwaysShow = config.alwaysShowHosts.includes(currentHost.value)
    if (alwaysShow) return true

    const now = Date.now()
    if (config.startDate && now < new Date(config.startDate).getTime()) return false

    return !(config.endDate && now >= new Date(config.endDate).getTime())
}

const visibleConfigs = computed(() => configs.filter(isVisible))

function bannerStyle(config: AnnouncementConfig) {
    return { '--c-dark': config.colorDark, '--c-accent': config.colorAccent }
}

function dismiss(config: AnnouncementConfig) {
    dismissedMap.value[config.id] = true
    try {
        localStorage.setItem(`announcement-dismissed-${config.id}`, '1')
    }
    catch { /* storage blocked: dismissed for this page only */ }
}
</script>

<template>
    <div
        v-for="config in visibleConfigs"
        :key="config.id"
        class="announcement"
        :data-announcement="config.id"
        :style="bannerStyle(config)"
    >
        <div class="announcement__inner">
            <span class="announcement__badge">{{ config.label }}</span>
            <span class="announcement__text">{{ config.message }}</span>
            <RouterLink
                v-if="!config.external"
                :to="config.linkTo"
                class="announcement__link"
            >
                {{ config.linkText }} →
            </RouterLink>
            <a
                v-else
                :href="config.linkTo"
                target="_blank"
                rel="noopener noreferrer"
                class="announcement__link"
            >
                {{ config.linkText }} →
            </a>
            <button
                class="announcement__close"
                aria-label="Dismiss announcement"
                @click.stop="dismiss(config)"
            >
                ✕
            </button>
        </div>
    </div>
</template>

<style scoped lang="scss">
.announcement {
    background: linear-gradient(90deg, color-mix(in srgb, var(--c-dark) 85%, black) 0%, var(--c-dark) 100%);
    border-bottom: 1px solid color-mix(in srgb, var(--c-accent) 15%, transparent);
    position: relative;
    z-index: 999;
}

.announcement__inner {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 10px;
    padding: 8px 40px 8px 16px;
    max-width: 1360px;
    margin: 0 auto;
    font-size: 0.875rem;
    min-height: 38px;
}

.announcement__badge {
    display: inline-block;
    background: var(--c-accent);
    color: var(--c-dark);
    font-size: 0.68rem;
    font-weight: 800;
    text-transform: uppercase;
    letter-spacing: 0.06em;
    padding: 2px 8px;
    border-radius: 4px;
    flex-shrink: 0;
    line-height: 1.4;
}

.announcement__text {
    color: rgba(255, 255, 255, 0.8);

    @media (max-width: 600px) {
        text-align: center;
    }
}

.announcement__link {
    color: var(--c-accent);
    font-weight: 600;
    text-decoration: none;
    transition: opacity 0.15s;

    @media (max-width: 600px) {
        text-align: center;
    }

    &:hover {
        opacity: 0.8;
        text-decoration: underline;
    }
}

.announcement__close {
    position: absolute;
    right: 12px;
    top: 50%;
    transform: translateY(-50%);
    background: none;
    border: none;
    color: rgba(255, 255, 255, 0.35);
    font-size: 0.8rem;
    cursor: pointer;
    padding: 4px 6px;
    line-height: 1;
    border-radius: 4px;
    transition: color 0.15s, background 0.15s;

    &:hover {
        color: rgba(255, 255, 255, 0.8);
        background: rgba(255, 255, 255, 0.08);
    }
}

@media (max-width: 600px) {
    .announcement__inner {
        flex-wrap: wrap;
        justify-content: center;
        gap: 6px;
        padding: 10px 36px 10px 12px;
    }
}
</style>
