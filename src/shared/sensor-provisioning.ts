// The words and rules behind Sensor Provisioning (/resolve/sensor-provisioning)
// and the device management cards on /resolve/integrations: what a profile,
// a device and an MDM integration look like on the wire, how a profile is
// checked before it is saved, which profile a person or an MDM device gets,
// and the install commands for each enrolment path. Pure, so the page, the
// drawer and the test share one definition. API: vdb-site
// docs/sensor-provisioning-api.md.
import { MODE_LABELS, type RuntimeMode, type TamperState } from './runtime-sensor'
import { feedRefsError, MAX_FEED_REFERENCES } from './sensor-feeds'
import { parseMetrics, type SensorMetrics } from './sensor-metrics'
import { DOCS, docsUrl } from './docs-links'

type Json = string | number | boolean | null | Json[] | { [k: string]: Json }
type PillTone = 'ok' | 'busy' | 'wait' | 'warn' | 'err' | 'muted'

export type CredentialMode = 'device-key' | 'user-key' | 'org-key'
export type Protection = 'standard' | 'hardened' | 'locked'

export interface ProvisioningMatch {
    emails: string[]
    domains: string[]
    mdmIntegrations: string[]
}

export interface ProvisioningConfig {
    mode: RuntimeMode
    hold: string
    feeds: string[]
    feedKey: string
    egressListen: string
    dnsListen: string
    forward: string[]
    inventoryEvery: string
    protection: Protection
    allowUserStop: boolean

    /** Absent means on: the guard keeps the sensor on the latest release. */
    autoUpdate?: boolean

    /** Absent means off: a sensor stays on its major version until a person allows the next. */
    allowMajorUpdate?: boolean

    /** An https mirror of the release layout; absent means GitHub. */
    updateBaseUrl?: string
    heartbeatAlertMinutes: number
}

export interface ProvisioningProfile {
    uuid: string
    name: string
    description: string
    enabled: boolean
    priority: number
    match: ProvisioningMatch
    credentialMode: CredentialMode
    config: ProvisioningConfig
    createdBy: string
    createdAt: number
    updatedAt: number
    devices: number
}

/** What POST and PUT send: a profile without the fields the site owns. */
export type ProfileBody = Pick<ProvisioningProfile, 'name' | 'description' | 'enabled' | 'priority' | 'match' | 'credentialMode' | 'config'>

export interface SensorDevice {
    uuid: string
    profileUuid: string
    profileName: string
    sensorKey: string
    sensorUuid: string
    hostname: string
    os: string
    arch: string
    version: string
    enrolledBy: string
    mdmIntegrationUuid: string
    mdmDeviceId: string
    credentialMode: CredentialMode
    configEtag: string
    tamperState: TamperState
    tamperDetail: string
    lastSeenAt: number
    createdAt: number
    revokedAt: number

    /** The latest heartbeat's performance figures; null when none were sent. */
    metrics: SensorMetrics | null
}

export interface MdmKey {
    kid: string
    publicKey: string
    createdAt: number

    /** Set once the key is retired; the site then refuses enrolls signed with it. Not in the contract table, but sent by the handler. */
    retiredAt: number
}

export interface MdmIntegration {
    uuid: string
    provider: string
    name: string
    keys: MdmKey[]
    createdAt: number
}

export interface UninstallCode {
    code: string
    expiresAt: number
}

// ── limits, from the contract's validation paragraph (feeds: sensor-feeds-api.md) ──

export const LIMITS = {
    feeds: MAX_FEED_REFERENCES,
    emails: 200,
    domains: 50,
    heartbeatMin: 1,
    heartbeatMax: 10080,
    priorityMin: 0,
    priorityMax: 100000,
    name: 120,
} as const

export const CREDENTIAL_MODES: readonly CredentialMode[] = ['device-key', 'user-key', 'org-key']
export const PROTECTIONS: readonly Protection[] = ['standard', 'hardened', 'locked']
export const SENSOR_MODES: readonly RuntimeMode[] = ['monitor', 'guard', 'enforce']

export const CREDENTIAL_MODE_LABELS: Record<CredentialMode, string> = {
    'device-key': 'Device key',
    'user-key': 'Person\'s key',
    'org-key': 'Organisation key',
}

/** One line each, from the contract's credential modes table. */
export const CREDENTIAL_MODE_HELP: Record<CredentialMode, string> = {
    'device-key': 'Each device gets its own key that only the sensor routes accept. You can revoke one device without touching the others.',
    'user-key': 'The device uses the enrolling person\'s own API key, so every report is theirs. People only: MDM enrolls are refused. Revoke by rotating that person\'s key.',
    'org-key': 'The device uses the organisation\'s API key, as a hand-written env file does. It cannot be revoked per device.',
}

export const PROTECTION_LABELS: Record<Protection, string> = {
    standard: 'Standard',
    hardened: 'Hardened',
    locked: 'Locked',
}

export const PROTECTION_HELP: Record<Protection, string> = {
    standard: 'A normal service. Anyone with root can stop or remove it, and a stop is reported here.',
    hardened: 'A person cannot stop it unless you allow it below. Removing it is reported here.',
    locked: 'It never stops on request, whatever the setting below. Removing it needs a one-time uninstall code from the Devices list.',
}

// ── wording for a device's tamper state ─────────────────────────────────────

const TAMPER_VIEW: Record<TamperState, { label: string, tone: PillTone }> = {
    ok: { label: 'Running', tone: 'ok' },
    stopped: { label: 'Stopped', tone: 'warn' },
    silent: { label: 'Silent', tone: 'err' },
    revoked: { label: 'Revoked', tone: 'muted' },
}

const TAMPER_MEANS: Record<TamperState, string> = {
    ok: 'Reporting and not stopped.',
    stopped: 'The sensor said it was stopping.',
    silent: 'No report for longer than its profile allows.',
    revoked: 'Its credential no longer works.',
}

/**
 * The pill and sentence for a tamper state, or null for a sensor that reports
 * none (it predates provisioning), so the page shows nothing rather than a
 * guess.
 */
export const tamperView = (state: string | undefined, detail = ''): { label: string, tone: PillTone, means: string } | null => {
    if (!state || !(state in TAMPER_VIEW)) return null
    const s = state as TamperState
    const reason = detail.trim()

    return {
        ...TAMPER_VIEW[s],
        means: s === 'stopped' && reason ? `The sensor said it was stopping: ${reason}.` : TAMPER_MEANS[s],
    }
}

// ── who may change sensors ──────────────────────────────────────────────────

/**
 * Only an org owner or admin may change provisioning or how a sensor runs
 * (its mode, rule promote and demote). The site enforces it with a 403; this
 * only decides which controls the page draws. Admin is retired but still held.
 */
export const canManageSensors = (role: string | null | undefined): boolean => role === 'owner' || role === 'admin'

/**
 * Whether to hide the write controls. Only a role that was read and is not
 * owner or admin locks; a role that could not be read leaves them, and the
 * site's 403 says why a write failed.
 */
export const sensorWritesLocked = (role: string | null | undefined): boolean =>
    typeof role === 'string' && role !== '' && !canManageSensors(role)

export const PROVISIONING_READ_ONLY_NOTE = 'Only an owner or admin can change sensor provisioning.'
export const SENSOR_MODE_READ_ONLY_NOTE = 'Only an owner or admin can change how a sensor runs. You can still answer holds.'

// ── which profile a person or a device gets ─────────────────────────────────

const lower = (s: string): string => s.trim().toLowerCase()

/** The part of an email after the last @, lower case; '' when there is none. */
export const emailDomain = (email: string): string => {
    const at = email.lastIndexOf('@')

    return at > 0 ? lower(email.slice(at + 1)) : ''
}

export interface MatchSubject {
    email?: string
    mdmIntegration?: string
}

/** The contract's match rule: an exact email, the domain after @ ("*" for everyone), or the MDM integration. */
export const profileMatches = (profile: Pick<ProvisioningProfile, 'enabled' | 'match'>, subject: MatchSubject): boolean => {
    if (!profile.enabled) return false
    const m = profile.match

    if (subject.mdmIntegration) return m.mdmIntegrations.includes(subject.mdmIntegration)
    const email = lower(subject.email ?? '')

    if (!email) return false
    if (m.emails.some(e => lower(e) === email)) return true
    const domain = emailDomain(email)

    return m.domains.some(d => d.trim() === '*' || (domain !== '' && lower(d) === domain))
}

/**
 * Profiles in the order they are tried: highest priority first. The contract
 * names no tie-break, so equal priorities keep the older profile first.
 */
export const byPriority = (profiles: readonly ProvisioningProfile[]): ProvisioningProfile[] =>
    [...profiles].sort((a, b) => b.priority - a.priority || a.createdAt - b.createdAt || a.name.localeCompare(b.name))

/** The first enabled profile that matches, the way the site picks one. */
export const resolveProfile = (profiles: readonly ProvisioningProfile[], subject: MatchSubject): ProvisioningProfile | null =>
    byPriority(profiles).find(p => profileMatches(p, subject)) ?? null

const plural = (n: number, one: string, many: string): string => `${n} ${n === 1 ? one : many}`

/** Who a profile is for, in words, for its row in the list. */
export const matchSummary = (match: ProvisioningMatch, mdmNames: Readonly<Record<string, string>> = {}): string => {
    const parts: string[] = []
    const domains = match.domains.map(d => d.trim()).filter(Boolean)

    if (domains.includes('*')) {
        parts.push('everyone in the organisation')
    } else {
        if (match.emails.length === 1) parts.push(match.emails[0]!)
        else if (match.emails.length > 1) parts.push(plural(match.emails.length, 'person', 'people'))
        if (domains.length > 0) {
            const shown = domains.slice(0, 2).join(' or ')

            parts.push(domains.length > 2 ? `anyone at ${shown} and ${domains.length - 2} more` : `anyone at ${shown}`)
        }
    }
    if (match.mdmIntegrations.length > 0) {
        const names = match.mdmIntegrations.map(u => mdmNames[u] ?? 'a retired integration')

        parts.push(`devices from ${names.join(', ')}`)
    }
    if (parts.length === 0) return 'Matches no one yet'
    const text = parts.join('; ')

    // An address leads as written; a sentence of ours starts with a capital.
    return match.emails.length === 1 && !domains.includes('*') ? text : text.charAt(0).toUpperCase() + text.slice(1)
}

// ── the editor ──────────────────────────────────────────────────────────────

export interface ProfileDraft {
    name: string
    description: string
    enabled: boolean
    priority: string
    emails: string
    domains: string
    mdmIntegrations: string[]
    credentialMode: CredentialMode
    mode: RuntimeMode
    hold: string

    /** Feed references, in the order they were picked (src/shared/sensor-feeds.ts). */
    feeds: string[]
    feedKey: string
    egressListen: string
    dnsListen: string
    forwardSiem: boolean
    inventoryEvery: string
    protection: Protection
    allowUserStop: boolean
    autoUpdate: boolean
    allowMajorUpdate: boolean
    updateBaseUrl: string
    heartbeatAlertMinutes: string
}

export type DraftField = keyof ProfileDraft

export const DEFAULT_CONFIG: ProvisioningConfig = {
    mode: 'monitor',
    hold: '15m',
    feeds: [],
    feedKey: '',
    egressListen: '127.0.0.1:3128',
    dnsListen: '',
    forward: [],
    inventoryEvery: '6h',
    protection: 'hardened',
    allowUserStop: false,
    heartbeatAlertMinutes: 15,
}

/** The editor's fields for a profile, or for a new one. */
export const profileDraft = (profile: ProvisioningProfile | null): ProfileDraft => {
    const c = profile?.config ?? DEFAULT_CONFIG

    return {
        name: profile?.name ?? '',
        description: profile?.description ?? '',
        enabled: profile?.enabled ?? true,
        priority: String(profile?.priority ?? 100),
        emails: (profile?.match.emails ?? []).join('\n'),
        domains: (profile?.match.domains ?? []).join('\n'),
        mdmIntegrations: [...(profile?.match.mdmIntegrations ?? [])],
        credentialMode: profile?.credentialMode ?? 'device-key',
        mode: c.mode,
        hold: c.hold,
        feeds: [...c.feeds],
        feedKey: c.feedKey,
        egressListen: c.egressListen,
        dnsListen: c.dnsListen,
        forwardSiem: c.forward.includes('siem'),
        inventoryEvery: c.inventoryEvery,
        protection: c.protection,
        allowUserStop: c.allowUserStop,
        autoUpdate: c.autoUpdate !== false,
        allowMajorUpdate: c.allowMajorUpdate === true,
        updateBaseUrl: c.updateBaseUrl ?? '',
        heartbeatAlertMinutes: String(c.heartbeatAlertMinutes),
    }
}

/** One entry per line or comma, blanks dropped, duplicates removed. */
export const splitList = (text: string): string[] =>
    [...new Set(text.split(/[\n,]+/).map(s => s.trim()).filter(Boolean))]

/** A Go duration as time.ParseDuration reads it ("15m", "1h30m", "0"). */
export const isGoDuration = (s: string): boolean =>
    s === '0' || /^(?:\d+(?:\.\d+)?(?:ns|us|µs|ms|s|m|h))+$/.test(s)

/** host:port, [v6]:port or :port, with a port from 1 to 65535. */
export const isListenAddress = (s: string): boolean => {
    const m = /^(\[[0-9a-fA-F:.]+\]|[A-Za-z0-9.-]*):(\d{1,5})$/.exec(s)

    return m !== null && Number(m[2]) >= 1 && Number(m[2]) <= 65535
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const DOMAIN = /^(?:\*|[a-z0-9](?:[a-z0-9-]*[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]*[a-z0-9])?)+)$/

/** A standard base64 Ed25519 public key: 32 bytes, padded. */
export const isEd25519Key = (s: string): boolean => /^[A-Za-z0-9+/]{43}=$/.test(s.trim())

/** `body` is null exactly when `errors` names a field. */
export interface DraftResult {
    body: ProfileBody | null
    errors: Partial<Record<DraftField, string>>
}

/** The site's write checks, run before the request so a field says what is wrong. */
export const validateDraft = (d: ProfileDraft): DraftResult => {
    const errors: Partial<Record<DraftField, string>> = {}
    const emails = splitList(d.emails)
    const domains = splitList(d.domains).map(x => x.toLowerCase().replace(/^@/, ''))
    const feeds = [...new Set(d.feeds.map(f => f.trim()).filter(Boolean))]
    const priority = Number(d.priority)
    const heartbeat = Number(d.heartbeatAlertMinutes)

    if (!d.name.trim()) errors.name = 'Give the profile a name.'
    else if (d.name.trim().length > LIMITS.name) errors.name = `At most ${LIMITS.name} characters.`
    if (!Number.isInteger(priority) || priority < LIMITS.priorityMin || priority > LIMITS.priorityMax) {
        errors.priority = `A whole number from ${LIMITS.priorityMin} to ${LIMITS.priorityMax}. Higher is tried first.`
    }
    if (emails.length > LIMITS.emails) errors.emails = `At most ${LIMITS.emails} addresses.`
    else if (emails.some(e => !EMAIL.test(e))) errors.emails = `Not an email address: ${emails.find(e => !EMAIL.test(e))}`
    if (domains.length > LIMITS.domains) errors.domains = `At most ${LIMITS.domains} domains.`
    else if (domains.some(x => !DOMAIN.test(x))) errors.domains = `Not a domain: ${domains.find(x => !DOMAIN.test(x))}. Use * for everyone.`
    if (!CREDENTIAL_MODES.includes(d.credentialMode)) errors.credentialMode = 'Pick a credential.'
    if (!SENSOR_MODES.includes(d.mode)) errors.mode = 'Pick a mode.'
    if (!PROTECTIONS.includes(d.protection)) errors.protection = 'Pick a protection level.'
    if (!isGoDuration(d.hold.trim())) errors.hold = 'A duration such as 15m or 1h.'
    if (!isGoDuration(d.inventoryEvery.trim())) errors.inventoryEvery = 'A duration such as 6h or 30m.'
    if (feedRefsError(feeds)) errors.feeds = feedRefsError(feeds)
    if (d.feedKey.trim() && !isEd25519Key(d.feedKey)) errors.feedKey = 'A base64 Ed25519 public key, or empty to keep the key the sensor ships with.'
    if (d.egressListen.trim() && !isListenAddress(d.egressListen.trim())) errors.egressListen = 'host:port, such as 127.0.0.1:3128, or empty to turn the proxy off.'
    if (d.dnsListen.trim() && !isListenAddress(d.dnsListen.trim())) errors.dnsListen = 'host:port, such as 127.0.0.1:53, or empty.'
    if (d.updateBaseUrl.trim() && !isMirrorUrl(d.updateBaseUrl.trim())) errors.updateBaseUrl = 'An https URL with no user name or password, or empty to use GitHub.'
    if (!Number.isInteger(heartbeat) || heartbeat < LIMITS.heartbeatMin || heartbeat > LIMITS.heartbeatMax) {
        errors.heartbeatAlertMinutes = `Whole minutes from ${LIMITS.heartbeatMin} to ${LIMITS.heartbeatMax}.`
    }

    if (Object.keys(errors).length > 0) return { body: null, errors }

    return {
        errors,
        body: {
            name: d.name.trim(),
            description: d.description.trim(),
            enabled: d.enabled,
            priority,
            match: { emails, domains, mdmIntegrations: [...new Set(d.mdmIntegrations)] },
            credentialMode: d.credentialMode,
            config: {
                mode: d.mode,
                hold: d.hold.trim(),
                feeds,
                feedKey: d.feedKey.trim(),
                egressListen: d.egressListen.trim(),
                dnsListen: d.dnsListen.trim(),
                forward: d.forwardSiem ? ['siem'] : [],
                inventoryEvery: d.inventoryEvery.trim(),
                protection: d.protection,
                allowUserStop: d.allowUserStop,
                ...(d.autoUpdate ? {} : { autoUpdate: false }),
                ...(d.allowMajorUpdate ? { allowMajorUpdate: true } : {}),
                ...(d.updateBaseUrl.trim() ? { updateBaseUrl: d.updateBaseUrl.trim().replace(/\/+$/, '') } : {}),
                heartbeatAlertMinutes: heartbeat,
            },
        },
    }
}

/** Saves the site would accept but that will not do what the person expects. */
export const draftWarnings = (d: ProfileDraft): string[] => {
    const out: string[] = []

    if (d.credentialMode === 'user-key' && d.mdmIntegrations.length > 0) {
        out.push('A person\'s key needs a person: the site refuses MDM enrolls under this profile, so the MDM integrations it matches will not enroll.')
    }
    if (d.protection === 'locked' && d.allowUserStop) {
        out.push('A locked sensor never stops on request, so allowing people to stop it has no effect.')
    }
    if (d.feeds.length === 0) out.push('With no feed the sensor has no rules to run until you add one.')

    return out
}

/** The config line under a profile's name. */
export const configSummary = (c: ProvisioningConfig): string =>
    `${MODE_LABELS[c.mode] ?? c.mode}, ${PROTECTION_LABELS[c.protection] ?? c.protection}, ${plural(c.feeds.length, 'feed', 'feeds')}`

/** Who enrolled a device: the person, or the MDM's own id for the device. */
export const enrolledByText = (d: Pick<SensorDevice, 'enrolledBy' | 'mdmDeviceId'>): string =>
    d.enrolledBy || (d.mdmDeviceId ? `MDM device ${d.mdmDeviceId}` : 'MDM')

// ── install commands ────────────────────────────────────────────────────────

/**
 * The sensor installer. deploy/sensor/install.sh in the CLI repo is not a
 * release asset (the release's install.sh is the CLI installer), so it is read
 * from main.
 */
export const INSTALL_SCRIPT_URL = 'https://raw.githubusercontent.com/Vulnesis/cli/main/deploy/sensor/install.sh'
export const MDM_KEY_PATH = '/etc/vulnesis-sensor/mdm.key'
export const SENSOR_PATHS_DOCS = DOCS.sensorPaths
export const MDM_DOCS_BASE = docsUrl('virtual-patching/sensor/mdm')
export const KEY_PLACEHOLDER = 'PASTE_THE_PRIVATE_KEY_HERE'

/** A value as one shell word: bare when it is plainly safe, single-quoted otherwise. */
export const shellWord = (s: string): string =>
    (/^[A-Za-z0-9._/:@=+-]+$/.test(s) ? s : `'${s.replace(/'/g, `'\\''`)}'`)

export interface MdmEnrollTarget {
    integrationUuid: string
    kid: string
    profileUuid?: string
}

const mdmFlags = (t: MdmEnrollTarget): string => [
    '--enroll',
    `--mdm-key ${MDM_KEY_PATH}`,
    `--integration ${shellWord(t.integrationUuid)}`,
    `--kid ${shellWord(t.kid)}`,
    ...(t.profileUuid ? [`--profile ${shellWord(t.profileUuid)}`] : []),
].join(' ')

/** A person on their own machine: sign in, then enroll under the profile. */
export const byodCommands = (profileUuid: string): string => [
    'vulnesis auth login --store home',
    `curl -fsSL ${INSTALL_SCRIPT_URL} | sudo sh -s -- --enroll --from-cli-login --profile ${shellWord(profileUuid)}`,
].join('\n')

/** An MDM or a script that has already put the key at MDM_KEY_PATH. */
export const mdmCommand = (t: MdmEnrollTarget, sudo = true): string =>
    `curl -fsSL ${INSTALL_SCRIPT_URL} | ${sudo ? 'sudo ' : ''}sh -s -- ${mdmFlags(t)}`

const keyLines = (privateKey: string | undefined): string => (privateKey?.trim() || KEY_PLACEHOLDER)

/** cloud-init user-data for a new VM: the key file, then the enroll. */
export const cloudInitUserData = (t: MdmEnrollTarget, privateKey?: string): string => [
    '#cloud-config',
    'write_files:',
    `  - path: ${MDM_KEY_PATH}`,
    '    owner: root:root',
    `    permissions: '0600'`,
    '    content: |',
    `      ${keyLines(privateKey)}`,
    'runcmd:',
    `  - '${mdmCommand(t, false).replace(/'/g, `''`)}'`,
].join('\n')

/** The root shell script an MDM runs: write the key 0600, then enroll. */
export const mdmShellScript = (t: MdmEnrollTarget, privateKey?: string, heading = 'Install and enroll the Vulnesis sensor'): string => [
    '#!/bin/sh',
    `# ${heading}. Runs as root.`,
    'set -eu',
    'umask 077',
    'mkdir -p /etc/vulnesis-sensor',
    `cat > ${MDM_KEY_PATH} <<'EOF'`,
    keyLines(privateKey),
    'EOF',
    `chmod 0600 ${MDM_KEY_PATH}`,
    mdmCommand(t, false),
].join('\n')

/** An Ansible play; Puppet, Chef and Salt run the shell script. */
export const ansiblePlay = (t: MdmEnrollTarget): string => [
    '- name: Install and enroll the Vulnesis sensor',
    '  hosts: linux',
    '  become: true',
    '  tasks:',
    '    - name: Key directory',
    '      ansible.builtin.file:',
    '        path: /etc/vulnesis-sensor',
    '        state: directory',
    `        mode: '0700'`,
    '    - name: MDM key',
    '      ansible.builtin.copy:',
    `        dest: ${MDM_KEY_PATH}`,
    `        content: "{{ vulnetix_mdm_key }}\\n"`,
    `        mode: '0600'`,
    '        owner: root',
    '      no_log: true',
    '    - name: Enroll',
    `      ansible.builtin.shell: ${mdmCommand(t, false)}`,
    '      args:',
    '        creates: /etc/vulnesis-sensor/credential',
].join('\n')

// ── device management providers ─────────────────────────────────────────────

export interface MdmProvider {
    slug: string
    name: string

    /** Bundled logo slug (/icons/tools); providers without one get the fallback glyph. */
    logoSlug: string

    /** True once a sensor exists for the platforms this provider manages. */
    live: boolean
    tagline: string

    /** Where the deploy script goes in the provider's console. */
    deliver: string
}

export const MDM_PROVIDERS: readonly MdmProvider[] = [
    {
        slug: 'intune',
        name: 'Microsoft Intune',
        logoSlug: 'microsoft',
        live: true,
        tagline: 'Enroll the Linux sensor on Intune-managed Linux devices with a shell script, no person at the keyboard.',
        deliver: 'Deliver the script to Linux devices as an Intune custom compliance or shell script, run as root.',
    },
    {
        slug: 'jumpcloud',
        name: 'JumpCloud',
        logoSlug: 'jumpcloud',
        live: true,
        tagline: 'Enroll the Linux sensor from a JumpCloud Command.',
        deliver: 'Add the script as a JumpCloud Command for your Linux devices, run as root.',
    },
    {
        slug: 'fleet',
        name: 'Fleet',
        logoSlug: 'fleet',
        live: true,
        tagline: 'Enroll the Linux sensor from a Fleet script.',
        deliver: 'Upload the script to Fleet and run it on your Linux hosts.',
    },
    {
        slug: 'workspace-one',
        name: 'Omnissa Workspace ONE UEM',
        logoSlug: 'workspace-one',
        live: true,
        tagline: 'Enroll the Linux sensor from a Workspace ONE UEM script.',
        deliver: 'Add the script to Workspace ONE UEM as a Linux script, run as root.',
    },
    {
        slug: 'config-management',
        name: 'Configuration management',
        logoSlug: 'ansible',
        live: true,
        tagline: 'Enroll the Linux sensor from Ansible, Puppet, Chef or Salt.',
        deliver: 'Keep the key in your secret store (Ansible Vault, Hiera eyaml, Chef vault or Salt pillar). The Ansible play is below; Puppet, Chef and Salt run the shell script as root.',
    },
    {
        slug: 'jamf',
        name: 'Jamf Pro',
        logoSlug: 'jamf',
        live: false,
        tagline: 'Enroll the sensor on Macs managed by Jamf Pro, once the macOS sensor ships.',
        deliver: '',
    },
    {
        slug: 'kandji',
        name: 'Kandji',
        logoSlug: 'kandji',
        live: false,
        tagline: 'Enroll the sensor on Macs managed by Kandji, once the macOS sensor ships.',
        deliver: '',
    },
    {
        slug: 'mosyle',
        name: 'Mosyle',
        logoSlug: 'mosyle',
        live: false,
        tagline: 'Enroll the sensor on Macs managed by Mosyle, once the macOS sensor ships.',
        deliver: '',
    },
    {
        slug: 'google-endpoint',
        name: 'Google Endpoint Management',
        logoSlug: 'google',
        live: false,
        tagline: 'Enroll the sensor on devices managed by Google Endpoint Management, once the macOS and Windows sensors ship.',
        deliver: '',
    },
]

export const mdmProvider = (slug: string): MdmProvider | undefined => MDM_PROVIDERS.find(p => p.slug === slug)

export const mdmDocsUrl = (slug: string): string => `${MDM_DOCS_BASE}#${slug}`

/** The deploy snippet for a provider: an Ansible play for configuration management, the shell script for the rest. */
export const providerDeploySnippet = (slug: string, t: MdmEnrollTarget, privateKey?: string): { language: 'yaml' | 'sh', text: string } =>
    (slug === 'config-management'
        ? { language: 'yaml', text: ansiblePlay(t) }
        : { language: 'sh', text: mdmShellScript(t, privateKey, `Install and enroll the Vulnetix sensor from ${mdmProvider(slug)?.name ?? slug}`) })

/** Keys the site still accepts. */
export const liveKeys = (i: Pick<MdmIntegration, 'keys'>): MdmKey[] => i.keys.filter(k => !k.retiredAt)

/** The newest live key of an integration, the one a new deploy should sign with. */
export const newestKey = (i: Pick<MdmIntegration, 'keys'>): MdmKey | null =>
    [...liveKeys(i)].sort((a, b) => b.createdAt - a.createdAt || b.kid.localeCompare(a.kid))[0] ?? null

/** The file a generated private key downloads as. */
export const keyFileName = (kid: string): string => `vulnetix-mdm-${kid.replace(/[^A-Za-z0-9._-]/g, '_')}.key`

// ── parsing ─────────────────────────────────────────────────────────────────

const str = (v: Json | undefined): string => (typeof v === 'string' ? v : '')
const num = (v: Json | undefined): number => (typeof v === 'number' && Number.isFinite(v) ? v : 0)

const obj = (v: Json | undefined): Record<string, Json> =>
    (v !== null && v !== undefined && typeof v === 'object' && !Array.isArray(v) ? v : {})

const strs = (v: Json | undefined): string[] => (Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : [])

const oneOf = <T extends string>(v: Json | undefined, list: readonly T[], fallback: T): T =>
    (list.includes(str(v) as T) ? str(v) as T : fallback)

export const parseConfig = (raw: Json | undefined): ProvisioningConfig => {
    const c = obj(raw)

    return {
        mode: oneOf(c.mode, SENSOR_MODES, DEFAULT_CONFIG.mode),
        hold: str(c.hold),
        feeds: strs(c.feeds),
        feedKey: str(c.feedKey),
        egressListen: str(c.egressListen),
        dnsListen: str(c.dnsListen),
        forward: strs(c.forward),
        inventoryEvery: str(c.inventoryEvery),
        protection: oneOf(c.protection, PROTECTIONS, 'standard'),
        allowUserStop: c.allowUserStop === true,
        ...(c.autoUpdate === false ? { autoUpdate: false } : {}),
        ...(c.allowMajorUpdate === true ? { allowMajorUpdate: true } : {}),
        ...(str(c.updateBaseUrl) ? { updateBaseUrl: str(c.updateBaseUrl) } : {}),
        heartbeatAlertMinutes: num(c.heartbeatAlertMinutes) || DEFAULT_CONFIG.heartbeatAlertMinutes,
    }
}

export const parseProfile = (raw: Json | undefined): ProvisioningProfile | null => {
    const p = obj(raw)
    const uuid = str(p.uuid)

    if (!uuid) return null
    const m = obj(p.match)

    return {
        uuid,
        name: str(p.name),
        description: str(p.description),
        enabled: p.enabled !== false,
        priority: num(p.priority),
        match: { emails: strs(m.emails), domains: strs(m.domains), mdmIntegrations: strs(m.mdmIntegrations) },
        credentialMode: oneOf(p.credentialMode, CREDENTIAL_MODES, 'device-key'),
        config: parseConfig(p.config),
        createdBy: str(p.createdBy),
        createdAt: num(p.createdAt),
        updatedAt: num(p.updatedAt),
        devices: num(p.devices),
    }
}

export const parseProfiles = (body: Json | null | undefined): ProvisioningProfile[] => {
    const list = obj(body ?? null).profiles

    return Array.isArray(list) ? list.map(parseProfile).filter((p): p is ProvisioningProfile => p !== null) : []
}

const TAMPER_STATES: readonly TamperState[] = ['ok', 'stopped', 'silent', 'revoked']

export const parseTamperState = (v: Json | undefined): TamperState | undefined =>
    (TAMPER_STATES.includes(str(v) as TamperState) ? str(v) as TamperState : undefined)

export const parseDevice = (raw: Json | undefined): SensorDevice | null => {
    const d = obj(raw)
    const uuid = str(d.uuid)

    if (!uuid) return null

    return {
        uuid,
        profileUuid: str(d.profileUuid),
        profileName: str(d.profileName),
        sensorKey: str(d.sensorKey),
        sensorUuid: str(d.sensorUuid),
        hostname: str(d.hostname),
        os: str(d.os),
        arch: str(d.arch),
        version: str(d.version),
        enrolledBy: str(d.enrolledBy),
        mdmIntegrationUuid: str(d.mdmIntegrationUuid),
        mdmDeviceId: str(d.mdmDeviceId),
        credentialMode: oneOf(d.credentialMode, CREDENTIAL_MODES, 'device-key'),
        configEtag: str(d.configEtag),
        tamperState: num(d.revokedAt) > 0 ? 'revoked' : parseTamperState(d.tamperState) ?? 'ok',
        tamperDetail: str(d.tamperDetail),
        lastSeenAt: num(d.lastSeenAt),
        createdAt: num(d.createdAt),
        revokedAt: num(d.revokedAt),
        metrics: parseMetrics(d.metrics),
    }
}

export const parseDevices = (body: Json | null | undefined): SensorDevice[] => {
    const list = obj(body ?? null).devices

    if (!Array.isArray(list)) return []

    return list.map(raw => parseDevice(raw)).filter((d): d is SensorDevice => d !== null)
}

export const parseMdmIntegration = (raw: Json | undefined): MdmIntegration | null => {
    const i = obj(raw)
    const uuid = str(i.uuid)

    if (!uuid) return null

    const keys = Array.isArray(i.keys)
        ? i.keys.map(k => obj(k)).map(k => ({ kid: str(k.kid), publicKey: str(k.publicKey), createdAt: num(k.createdAt), retiredAt: num(k.retiredAt) })).filter(k => k.kid !== '')
        : []

    return { uuid, provider: str(i.provider), name: str(i.name), keys, createdAt: num(i.createdAt) }
}

export const parseMdmIntegrations = (body: Json | null | undefined): MdmIntegration[] => {
    const list = obj(body ?? null).integrations

    return Array.isArray(list) ? list.map(parseMdmIntegration).filter((i): i is MdmIntegration => i !== null) : []
}

export const parseUninstallCode = (body: Json | null | undefined): UninstallCode | null => {
    const b = obj(body ?? null)
    const code = str(b.code)

    return code ? { code, expiresAt: num(b.expiresAt) } : null
}

/** POST /mdm and POST /mdm/{uuid}/keys: the new kid and, when the site made the pair, the private key once. */
export const parseKeyGrant = (body: Json | null | undefined): { integration: MdmIntegration | null, kid: string, privateKey: string } => {
    const b = obj(body ?? null)

    return { integration: parseMdmIntegration(b.integration), kid: str(b.kid), privateKey: str(b.privateKey) }
}

/** An https mirror for sensor updates: https, a host, no credentials. */
export const isMirrorUrl = (raw: string): boolean => {
    try {
        const u = new URL(raw)

        return u.protocol === 'https:' && u.hostname !== '' && u.username === '' && u.password === ''
    }
    catch {
        return false
    }
}
