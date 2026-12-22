import { timeAgo } from './datetime'

export type { ScannerRunInfo } from './interfaces'

/**
 * All known scanner categories
 */
const CATEGORIES = [
    'sca',
    'sast',
    'dast',
    'secrets',
    'iac',
    'containers',
    'license',
    'malware',

    // The rest of the vocabulary the ingest side files third-party reports
    // under. A category with no display name here rendered as the raw route
    // token ("LINT") beside a generic shield, which is what a customer running
    // golangci-lint, BinSkim, Prowler, Conftest, MobSF, Nessus or AFL++ saw.
    'lint',
    'compiler',
    'cloud',
    'compliance',
    'pentest',
    'mobile',
    'network',
    'fuzzing',
] as const

/**
 * Display names for each scanner category
 */
const CATEGORY_DISPLAY_NAMES: Record<string, string> = {
    sca: 'SCA',
    sast: 'SAST',
    dast: 'DAST',
    secrets: 'Secrets',
    iac: 'IaC',
    containers: 'Containers',
    license: 'License',
    malware: 'Malware',

    // Stored ScannerCategory enum spellings: the SaaS enum has no iac/oci
    // values, so IaC snapshots persist as "infra" and container snapshots
    // as "container". Alias them to the same display identity.
    infra: 'IaC',
    container: 'Containers',
    oci: 'Containers',

    lint: 'Code quality',
    quality: 'Code quality',
    compiler: 'Compiler',
    cloud: 'Cloud posture',
    compliance: 'Policy',
    pentest: 'Pentest',
    mobile: 'Mobile',
    network: 'Network',
    fuzzing: 'Fuzzing',
    performance: 'Performance',
    other: 'Other',
}

/**
 * Icons for each scanner category
 */
const CATEGORY_ICONS: Record<string, string> = {
    sca: 'mdi-package-variant-closed',
    sast: 'mdi-code-braces',
    dast: 'mdi-web',
    secrets: 'mdi-key-variant',
    iac: 'mdi-cloud-cog',
    containers: 'mdi-docker',
    license: 'mdi-license',
    malware: 'mdi-bug',

    // Stored enum aliases (see CATEGORY_DISPLAY_NAMES).
    infra: 'mdi-cloud-cog',
    container: 'mdi-docker',
    oci: 'mdi-docker',

    // Matched to the glyphs the integration catalog already uses for the same
    // categories, so a card and a run badge do not disagree about what a
    // category looks like.
    lint: 'mdi-broom',
    quality: 'mdi-broom',
    compiler: 'mdi-cog-outline',
    cloud: 'mdi-cloud-outline',
    compliance: 'mdi-gavel',
    pentest: 'mdi-account-search-outline',
    mobile: 'mdi-cellphone',
    network: 'mdi-lan',
    fuzzing: 'mdi-shuffle-variant',
    performance: 'mdi-speedometer',
    other: 'mdi-shield-search',
}

/**
 * Returns all known scanner categories
 */
export function getAllCategories(): string[] {
    return [...CATEGORIES]
}

/**
 * Returns the display name for a scanner category
 */
export function getCategoryDisplayName(category: string): string {
    return CATEGORY_DISPLAY_NAMES[category] ?? category
}

/**
 * Returns the icon for a scanner category
 */
export function getCategoryIcon(category: string): string {
    return CATEGORY_ICONS[category] ?? 'mdi-shield-search'
}

/**
 * Returns a status color string based on the last run timestamp.
 * - 'success' if the last run was within 24 hours
 * - 'warning' if the last run was within 7 days
 * - 'error' if the last run was older than 7 days or never ran
 */
export function getScannerRunStatus(lastRun?: number | Date): string {
    if (!lastRun) return 'error'

    const now = Date.now()
    const ts = lastRun instanceof Date ? lastRun.getTime() : (lastRun < 10000000000 ? lastRun * 1000 : lastRun)
    const diffMs = now - ts

    const ONE_DAY = 24 * 60 * 60 * 1000
    const SEVEN_DAYS = 7 * ONE_DAY

    if (diffMs < ONE_DAY) return 'success'
    if (diffMs < SEVEN_DAYS) return 'warning'

    return 'error'
}

/**
 * Formats a last-run timestamp into a human-readable "time ago" string
 */
export function formatLastRun(lastRun?: number | Date): string {
    if (!lastRun) return 'Never'

    const ts = lastRun instanceof Date ? lastRun.getTime() : lastRun

    return timeAgo(ts)
}
