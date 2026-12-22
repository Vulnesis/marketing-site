import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import { decodeVdbJwtPayload, useVdbAuthStore } from '@/stores/vdb-auth'

// ── Types ──────────────────────────────────────────────────────────────────────

export type VdbCommandName = 'search' | 'vuln' | 'exploits' | 'fixes' | 'timeline' | 'packages' | 'scorecard' | 'snort-rules' | 'yara-rules'

export interface VdbCommand {
    command: VdbCommandName
    subcommand?: string
    args: string[]
    flags: Record<string, string>
    raw: string
}

export interface VdbApiResponseMeta {
    endpoint: string
    method: string
    status: number
    timing: { start: number; end: number; duration: number }
    headers: Record<string, string>
    cached: boolean
}

export interface VdbApiResponse {
    data: Record<string, unknown>
    meta: VdbApiResponseMeta
}

export interface VdbJsonFileTab {
    id: string
    path: string
    name: string
    content: string
    size: number
    openedAt: number
}

export interface TerminalLogEntry {
    timestamp: number
    type: 'info' | 'request' | 'response' | 'error' | 'auth' | 'system'
    message: string
    details?: Record<string, unknown>
}

export interface VdbHistoryItem {
    id: number
    command: VdbCommand
    response: VdbApiResponse | null
    terminalLogs: TerminalLogEntry[]
    timestamp: number
    success: boolean

    /** Threat Exposure level, set by VulnOutput after computation */
    threatLevel?: string
}

export interface VdbCommandDefinition {
    description: string
    args: string[]
    subcommands: Record<string, { description: string; args: string[] }>
    hidden?: boolean
}

// ── Command Definitions ────────────────────────────────────────────────────────

export const VDB_COMMANDS: Record<VdbCommandName, VdbCommandDefinition> = {
    search: {
        description: 'Search vulnerabilities by text',
        args: ['<query>'],
        subcommands: {},
    },
    vuln: {
        description: 'Get vulnerability details by ID (CVE, GHSA, PYSEC, etc.)',
        args: ['<vuln-id>'],
        subcommands: {},
    },
    exploits: {
        description: 'Query exploit intelligence for a vulnerability',
        args: ['[vuln-id]'],
        subcommands: {
            search: { description: 'Search exploits with filters', args: ['[query]'] },
            sources: { description: 'List exploit intelligence sources', args: [] },
            types: { description: 'List exploit type classifications', args: [] },
        },
        hidden: true,
    },
    fixes: {
        description: 'Get fix and patch data for a vulnerability',
        args: ['[vuln-id]'],
        subcommands: {
            distributions: { description: 'List supported Linux distributions for fix advisories', args: [] },
        },
    },
    timeline: {
        description: 'Get vulnerability lifecycle timeline (CVE dates, exploits, scoring, patches, advisories)',
        args: ['<vuln-id>'],
        subcommands: {},
    },
    packages: {
        description: 'Search for packages across all data sources',
        args: ['<query>'],
        subcommands: {
            search: { description: 'Full-text search across packages', args: ['<query>'] },
        },
    },
    scorecard: {
        description: 'Get OpenSSF Scorecard for a vulnerability or search by repository',
        args: ['<vuln-id | repo-query>'],
        subcommands: {
            search: { description: 'Search scorecards by repository name', args: ['<query>'] },
        },
    },
    'snort-rules': {
        description: 'Get traffic filter (Snort IDS) rules for a vulnerability',
        args: ['<vuln-id>'],
        subcommands: {},
    },
    'yara-rules': {
        description: 'Get Yara detection rules for a vulnerability',
        args: ['<vuln-id>'],
        subcommands: {},
    },
}

// ── Store ──────────────────────────────────────────────────────────────────────

export type BackgroundPendingEntry = 'loading' | { logs: TerminalLogEntry[]; response: VdbApiResponse }

/**
 * The credential every /api/vdb request carries: the signed-in visitor's own
 * session token, on every plan. vdb-api resolves the plan from the bearer's org
 * and decides what the token is entitled to. There is no anonymous credential:
 * a signed-out visitor is asked to create a free account (`signInRequired`,
 * src/components/vdb-console/VdbSignInPrompt.vue) instead of being sent a token.
 */
export function visitorVdbCredential(jwt: string | null | undefined): { token: string; exp: number } | null {
    if (!jwt) return null
    const payload = decodeVdbJwtPayload(jwt)
    if (!payload || payload.exp <= Date.now() / 1000) return null

    return { token: jwt, exp: payload.exp }
}

export const useVdbConsoleStore = defineStore('vdb-console', () => {
    const auth = useVdbAuthStore()

    // The token follows sign-in and sign-out without a refetch.
    const visitorCredential = computed(() => visitorVdbCredential(auth.jwt))
    const token = computed<string | null>(() => visitorCredential.value?.token ?? null)
    const tokenExpiresAt = computed<number | null>(() => visitorCredential.value?.exp ?? null)

    /** True while nobody is signed in: API calls are not made, and the page shows VdbSignInPrompt. */
    const signInRequired = computed(() => !visitorCredential.value)
    const tokenLoading = ref(false)

    const isExpired = computed(() => {
        if (!tokenExpiresAt.value) return false
        
        return Date.now() / 1000 >= tokenExpiresAt.value
    })

    // UI state
    const heroExpanded = ref(true)
    const hasSubmitted = ref(false)
    const activeTab = ref<'console' | 'json' | 'output'>('console')
    const showHistory = ref(false)
    const isExecuting = ref(false)

    // The header search bar value: kept in the store so it survives the
    // AppShell unmount/remount that happens when the SPA router changes route
    // (each page wraps its own AppShell rather than sharing a single layout).
    const searchQuery = ref('')

    // Current response
    const currentCommand = ref<VdbCommand | null>(null)
    const currentResponse = ref<VdbApiResponse | null>(null)
    const eagerVulnPreview = ref<VdbApiResponse | null>(null)
    const terminalLogs = ref<TerminalLogEntry[]>([])

    // History: persisted to localStorage so reruns survive page reloads.
    // Cap at 50 to keep payload manageable.
    const HISTORY_KEY = 'vdb_console_history'
    const HISTORY_CAP = 50
    const history = ref<VdbHistoryItem[]>([])
    let historyIdCounter = 0

    function hydrateHistory(): void {
        try {
            const raw = localStorage.getItem(HISTORY_KEY)
            if (!raw) return
            const parsed = JSON.parse(raw) as { idCounter: number; items: VdbHistoryItem[] } | VdbHistoryItem[]
            const items = Array.isArray(parsed) ? parsed : parsed.items
            const idCounter = Array.isArray(parsed) ? null : parsed.idCounter
            if (Array.isArray(items)) {
                history.value = items.slice(0, HISTORY_CAP)
                historyIdCounter = idCounter ?? items.reduce((m, h) => Math.max(m, h.id), 0)
            }
        }
        catch { /* corrupt; ignore */ }
    }

    function persistHistory(): void {
        try {
            const payload = { idCounter: historyIdCounter, items: history.value.slice(0, HISTORY_CAP) }

            localStorage.setItem(HISTORY_KEY, JSON.stringify(payload))
        }
        catch { /* quota / disabled; ignore */ }
    }

    if (typeof window !== 'undefined') hydrateHistory()

    // Health / CLI metadata
    const healthData = ref<Record<string, unknown> | null>(null)
    const cliVersion = ref<string | null>(null)
    const cliLoading = ref(false)

    // Notification dots
    const consoleDot = ref(false)
    const jsonDot = ref(false)
    const jsonSubDots = ref<Record<string, boolean>>({})

    // Accumulated JSON responses keyed by command type (vuln, exploits, fixes, timeline)
    const jsonResponses = ref<Record<string, VdbApiResponse>>({})
    const openedJsonFiles = ref<Record<string, VdbJsonFileTab>>({})
    const activeJsonSubTab = ref<string>('')

    // Background fetch pending results (auto-triggered after vuln success)
    // 'loading' = in-flight, object = ready to flush into terminal + jsonResponses
    const backgroundPending = ref<Record<string, BackgroundPendingEntry>>({})
    let _bgNonce = 0

    // ── Actions ────────────────────────────────────────────────────────────────

    /**
     * True when a signed-in session can call the API. There is nothing to fetch:
     * the token is the session's. Signed out, it logs why and returns false, and
     * the caller shows VdbSignInPrompt instead of making a request.
     */
    async function fetchToken(): Promise<boolean> {
        if (visitorCredential.value) return true

        // A page asks as it mounts, before the app shell has read the stored session.
        // The cookie is the copy the consoles share, for a visitor who signed in there.
        auth.initFromStorage()
        if (!visitorCredential.value) auth.hydrateFromCookie()
        if (visitorCredential.value) return true
        addLog('auth', 'Sign in to query the Vulnesis VDB. A free account is enough.')

        return false
    }

    async function fetchHealth(): Promise<void> {
        try {
            const resp = await fetch('/api/vdb/health')
            if (resp.ok) {
                healthData.value = await resp.json() as Record<string, unknown>
            }
        }
        catch {
            // Health is best-effort
        }
    }

    async function fetchCliVersion(): Promise<void> {
        cliLoading.value = true
        try {
            const resp = await fetch('https://api.github.com/repos/Vulnesis/cli/releases/latest', {
                headers: { 'Accept': 'application/vnd.github.v3+json' },
            })

            if (resp.ok) {
                const data = await resp.json() as { tag_name: string }

                cliVersion.value = data.tag_name
            }
        }
        catch {
            // Version fetch is best-effort
        }
        finally {
            cliLoading.value = false
        }
    }

    function addLog(type: TerminalLogEntry['type'], message: string, details?: Record<string, unknown>): void {
        terminalLogs.value.push({ timestamp: Date.now(), type, message, details })
        if (activeTab.value !== 'console') {
            consoleDot.value = true
        }
    }

    function clearLogs(): void {
        terminalLogs.value = []
    }

    function setHistoryThreatLevel(historyId: number, level: string): void {
        const item = history.value.find(h => h.id === historyId)
        if (item) {
            item.threatLevel = level
            persistHistory()
        }
    }

    function updateJsonResponse(commandName: string, response: VdbApiResponse): void {
        jsonResponses.value[commandName] = response

        // Set JSON tab dot when not on json tab
        if (activeTab.value !== 'json') {
            jsonDot.value = true
        }

        // Set sub-tab dot when this sub-tab isn't the active one
        if (activeTab.value !== 'json' || activeJsonSubTab.value !== commandName) {
            jsonSubDots.value[commandName] = true
        }

        // Auto-select first tab if none selected
        if (!activeJsonSubTab.value || !jsonResponses.value[activeJsonSubTab.value]) {
            activeJsonSubTab.value = commandName
        }
    }

    function openJsonFileTab(file: { path: string; name: string; content: string }): string {
        const tabId = `file:${file.path}`

        openedJsonFiles.value[tabId] = {
            id: tabId,
            path: file.path,
            name: file.name,
            content: file.content,
            size: file.content.length,
            openedAt: Date.now(),
        }
        activeJsonSubTab.value = tabId

        if (activeTab.value !== 'json') {
            jsonDot.value = true
        }

        jsonSubDots.value[tabId] = false

        return tabId
    }

    function updateOpenedJsonFileContent(tabId: string, content: string): void {
        const tab = openedJsonFiles.value[tabId]
        if (!tab) return

        openedJsonFiles.value[tabId] = {
            ...tab,
            content,
            size: content.length,
        }
    }

    function addHistoryItem(command: VdbCommand, response: VdbApiResponse | null, logs: TerminalLogEntry[], success: boolean): void {
        const item: VdbHistoryItem = {
            id: ++historyIdCounter,
            command,
            response,
            terminalLogs: [...logs],
            timestamp: Date.now(),
            success,
        }

        history.value.unshift(item)
        if (history.value.length > HISTORY_CAP) {
            history.value.length = HISTORY_CAP
        }
        persistHistory()
    }

    function loadHistoryItem(id: number): void {
        const item = history.value.find(h => h.id === id)
        if (!item) return

        currentCommand.value = item.command
        currentResponse.value = item.response
        eagerVulnPreview.value = null
        terminalLogs.value = [...item.terminalLogs]
        activeTab.value = 'console'
        showHistory.value = false
    }

    function collapseHero(): void {
        heroExpanded.value = false
    }

    function clearConsoleDot(): void {
        consoleDot.value = false
    }

    function clearJsonDot(): void {
        jsonDot.value = false
    }

    function clearJsonSubDot(tab: string): void {
        jsonSubDots.value[tab] = false
    }

    function clearBackgroundPending(): void {
        _bgNonce++
        backgroundPending.value = {}
        eagerVulnPreview.value = null
    }

    function currentBgNonce(): number {
        return _bgNonce
    }

    function clearEagerVulnPreview(): void {
        eagerVulnPreview.value = null
    }

    function setEagerVulnPreview(command: VdbCommand, response: VdbApiResponse, nonce: number): void {
        if (nonce !== _bgNonce) return
        if (currentCommand.value?.raw !== command.raw) return
        if (currentResponse.value) return

        eagerVulnPreview.value = response
    }

    function startBackgroundFetch(commandName: string): void {
        backgroundPending.value[commandName] = 'loading'
    }

    function setBackgroundResult(commandName: string, logs: TerminalLogEntry[], response: VdbApiResponse, nonce: number): void {
        if (nonce !== _bgNonce) return // stale, a newer command has already reset
        backgroundPending.value[commandName] = { logs, response }
    }

    function flushBackgroundResult(commandName: string): void {
        const entry = backgroundPending.value[commandName]
        if (!entry || entry === 'loading') return

        // Append logs preserving original timestamps
        entry.logs.forEach(log => terminalLogs.value.push(log))

        // Notify console dot (user is on json tab when they click a sub-tab)
        if (activeTab.value !== 'console' && entry.logs.length > 0) {
            consoleDot.value = true
        }

        // Publish JSON response
        jsonResponses.value[commandName] = entry.response

        // Remove from pending
        delete backgroundPending.value[commandName]
    }

    function $reset(): void {
        heroExpanded.value = true
        hasSubmitted.value = false
        activeTab.value = 'console'
        currentCommand.value = null
        currentResponse.value = null
        eagerVulnPreview.value = null
        terminalLogs.value = []
        history.value = []
        healthData.value = null
        cliVersion.value = null
        consoleDot.value = false
        jsonDot.value = false
        jsonSubDots.value = {}
        jsonResponses.value = {}
        openedJsonFiles.value = {}
        activeJsonSubTab.value = ''
        backgroundPending.value = {}
        _bgNonce++
    }

    return {
        // State
        token,
        tokenExpiresAt,
        tokenLoading,
        signInRequired,
        isExpired,
        heroExpanded,
        hasSubmitted,
        activeTab,
        showHistory,
        isExecuting,
        searchQuery,
        currentCommand,
        currentResponse,
        eagerVulnPreview,
        terminalLogs,
        history,
        healthData,
        cliVersion,
        cliLoading,

        // Actions
        fetchToken,
        fetchHealth,
        fetchCliVersion,
        addLog,
        clearLogs,
        updateJsonResponse,
        openJsonFileTab,
        updateOpenedJsonFileContent,
        addHistoryItem,
        loadHistoryItem,
        setHistoryThreatLevel,
        collapseHero,
        clearConsoleDot,
        clearJsonDot,
        clearJsonSubDot,
        clearBackgroundPending,
        currentBgNonce,
        clearEagerVulnPreview,
        setEagerVulnPreview,
        startBackgroundFetch,
        setBackgroundResult,
        flushBackgroundResult,
        $reset,
        consoleDot,
        jsonDot,
        jsonSubDots,
        jsonResponses,
        openedJsonFiles,
        activeJsonSubTab,
        backgroundPending,
    }
})
