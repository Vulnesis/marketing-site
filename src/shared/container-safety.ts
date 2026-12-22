// Rules behind the Containers lens of Safe Harbour: the safety rating bands,
// the estate summary, the split of a candidate's change strings, and the
// migration plan's steps. Components only draw what these return.
//
// The server sends a score from 0 to 100 and no bands, so the bands are the
// console's reading of that score. Change them here and nowhere else.

import type {
    CcAlternative,
    CcImage,
    CcMigration,
    CcPickKey,
    CcPolicy,
    CcRecommendation,
    CcSourceMatch,
    CcVulns,
} from '@/composables/useContainerCuration'

export type SafetyBand = 'strong' | 'good' | 'fair' | 'poor' | 'none'

export interface SafetyBandMeta {
    band: SafetyBand
    label: string

    /** A `--vx-*` token, so light and dark both work. */
    color: string

    /** An mdi glyph, so the band never reads by colour alone. */
    icon: string
}

export const SAFETY_BANDS: SafetyBandMeta[] = [
    { band: 'strong', label: 'Strong', color: 'var(--vx-ok-fg)', icon: 'mdi-shield-check' },
    { band: 'good', label: 'Good', color: 'var(--vx-sev-low)', icon: 'mdi-shield-half-full' },
    { band: 'fair', label: 'Fair', color: 'var(--vx-sev-medium)', icon: 'mdi-shield-alert-outline' },
    { band: 'poor', label: 'Poor', color: 'var(--vx-danger-line)', icon: 'mdi-shield-off-outline' },
]

const NOT_SCORED: SafetyBandMeta = { band: 'none', label: 'Not scored', color: 'var(--vx-line-strong)', icon: 'mdi-shield-outline' }

/** The words under the bands, wherever a page shows them. */
export const SAFETY_BAND_LEGEND = 'Strong 85 and over, Good 70 to 84, Fair 50 to 69, Poor under 50.'

export const safetyBand = (score: number | null | undefined): SafetyBandMeta => {
    if (score == null || Number.isNaN(score)) return NOT_SCORED
    const s = Math.round(score)
    if (s >= 85) return SAFETY_BANDS[0]
    if (s >= 70) return SAFETY_BANDS[1]
    if (s >= 50) return SAFETY_BANDS[2]

    return SAFETY_BANDS[3]
}

/** The accessible name of a dial. */
export const safetyAria = (score: number | null | undefined): string => {
    const b = safetyBand(score)

    return b.band === 'none' ? 'Safety rating not scored' : `Safety rating ${Math.round(score as number)} of 100, ${b.label}`
}

/** The best candidate's score: the base's score plus the server's delta. */
export const bestScore = (img: CcImage): number | null => {
    if (img.base?.score == null || img.best?.scoreDelta == null) return null

    return Math.min(100, img.base.score + img.best.scoreDelta)
}

/** Recommendations that move an image to another base. */
export const CHANGE_RECOMMENDATIONS: CcRecommendation[] = ['change-registry', 'change-image', 'upgrade-base']

export interface BandCount {
    band: SafetyBand
    label: string
    color: string
    icon: string
    count: number
}

/**
 * How many of the given images sit in each band today, and after taking each
 * recommendation. It covers only the images passed in, so a page that has not
 * loaded every image must say so.
 */
export const bandDistribution = (images: CcImage[]): { today: BandCount[]; after: BandCount[] } => {
    const count = (scores: (number | null)[]): BandCount[] => [...SAFETY_BANDS, NOT_SCORED]
        .map(b => ({ band: b.band, label: b.label, color: b.color, icon: b.icon, count: scores.filter(s => safetyBand(s).band === b.band).length }))
        .filter(b => b.count > 0)

    const today = images.map(i => i.base?.score ?? null)
    const after = images.map(i => (CHANGE_RECOMMENDATIONS.includes(i.recommendation) ? bestScore(i) : null) ?? i.base?.score ?? null)

    return { today: count(today), after: count(after) }
}

/** The one-sentence verdict over the whole estate, from the server's stats. */
export const estateVerdict = (images: number, changes: number, vulns: number, kev: number): string => {
    if (images === 0) return 'No images recorded yet.'
    if (changes === 0) return `None of your ${images} images has a safer base to move to.`
    const of = changes === images ? `All ${images} of your images have` : `${changes} of your ${images} images ${changes === 1 ? 'has' : 'have'}`

    const removes = [
        vulns > 0 ? `${vulns} known vulnerabilit${vulns === 1 ? 'y' : 'ies'}` : '',
        kev > 0 ? `${kev} known exploited` : '',
    ].filter(Boolean)

    return removes.length
        ? `${of} a safer base. Taking them removes ${removes.join(' and ')}.`
        : `${of} a safer base.`
}

export interface SeverityPart {
    key: keyof CcVulns
    label: string
    count: number
    color: string
}

/** The severity strip under a dial. Counts of zero are left out. */
export const severityParts = (v: CcVulns | null | undefined): SeverityPart[] => {
    if (!v) return []

    const parts: SeverityPart[] = [
        { key: 'critical', label: 'critical', count: v.critical, color: 'var(--vx-sev-critical)' },
        { key: 'high', label: 'high', count: v.high, color: 'var(--vx-sev-high)' },
        { key: 'medium', label: 'medium', count: v.medium, color: 'var(--vx-sev-medium)' },
        { key: 'low', label: 'low', count: v.low, color: 'var(--vx-sev-low)' },
        { key: 'unknown', label: 'unrated', count: v.unknown, color: 'var(--vx-sev-unrated)' },
    ]

    return parts.filter(p => p.count > 0)
}

export interface ChangeTag {

    /** The part before the first colon ("user"), or empty when there is none. */
    kind: string
    detail: string
}

/**
 * A candidate's change strings carry no kind, so the tag is the text before
 * the first colon. A string with no colon is all detail.
 */
export const changeTag = (c: string): ChangeTag => {
    const i = c.indexOf(':')
    if (i <= 0 || i > 40) return { kind: '', detail: c }

    return { kind: c.slice(0, i).trim(), detail: c.slice(i + 1).trim() }
}

export interface MeasureRow {
    key: 'safety' | 'freshness' | 'provenance' | 'maintenance' | 'attackSurface'
    label: string
    value: number
}

export const measureRows = (a: CcAlternative): MeasureRow[] => [
    { key: 'safety', label: 'Safety', value: a.safety },
    { key: 'freshness', label: 'Freshness', value: a.freshness },
    { key: 'provenance', label: 'Provenance', value: a.provenance },
    { key: 'maintenance', label: 'Maintenance', value: a.maintenance },
    { key: 'attackSurface', label: 'Attack surface', value: a.attackSurface },
]

/** Pull access in words. */
export const accessLabel = (accessModel: string): string => {
    switch (accessModel) {
    case 'free-account': return 'Free account to pull'
    case 'paid': return 'Paid subscription to pull'
    default: return 'Anonymous pull'
    }
}

/**
 * How many packages a policy moves past Parity: those whose pick under the
 * key differs from the Parity pick. Both picks are the server's.
 */
export const movesPastParity = (m: CcMigration, key: CcPickKey): number =>
    m.packages.filter(p => p.picks[key] && p.picks.parity && p.picks[key] !== p.picks.parity).length

export type PlanStepId = 'review' | 'pin' | 'dockerfile' | 'setup' | 'verify'

export interface PlanStep {
    id: PlanStepId
    title: string
    detail: string
}

/** The migration plan's steps. Setup is left out when the target needs none. */
export const planSteps = (m: CcMigration, policyLabel: string): PlanStep[] => {
    const steps: PlanStep[] = [
        { id: 'review', title: 'Review what changes', detail: changesSummary(m) },
        {
            id: 'pin',
            title: 'Pin your packages',
            detail: pinSummary(m, policyLabel),
        },
        { id: 'dockerfile', title: 'Change the Dockerfile', detail: dockerfileSummary(m) },
    ]

    if (m.setup.login || m.setup.files.length) {
        const n = m.setup.files.length + (m.setup.login ? 1 : 0)

        steps.push({ id: 'setup', title: 'Registry access and CI', detail: `${n} item${n === 1 ? '' : 's'} to set up` })
    }
    steps.push({ id: 'verify', title: 'Check the result', detail: `${m.verify.length} command${m.verify.length === 1 ? '' : 's'}` })

    return steps
}

const changesSummary = (m: CcMigration): string => {
    const moved = m.baseChanges.filter(c => c.change !== 'same').length

    return moved ? `${moved} base package${moved === 1 ? '' : 's'} change` : 'The base packages stay the same'
}

// A dockerfile or picked row has no SBOM, so `packages` is empty because the
// installs are not known (or there are none on a hello world), not because
// the image installs nothing.
const pinSummary = (m: CcMigration, policyLabel: string): string => {
    if (m.image.origin === 'catalog') return 'Nothing installed on top'
    if (m.image.origin !== 'image') return 'SBOM not recorded yet'
    const n = m.packages.length

    return n ? `${n} package${n === 1 ? '' : 's'} under ${policyLabel}` : 'Nothing to install on the new base'
}

const dockerfileSummary = (m: CcMigration): string => {
    if (m.image.origin !== 'image') return 'The FROM line'
    const lines = m.installs.map(i => i.line)

    return lines.length ? `FROM and line${lines.length === 1 ? '' : 's'} ${lines.join(', ')}` : 'The FROM line'
}

/** The files the plan asks a reader to commit: the Dockerfile and each setup file. */
export const planFiles = (m: CcMigration): string[] => [...new Set(['Dockerfile', ...m.setup.files.map(f => f.path)])]

export interface RiskCard {
    id: 'user' | 'release' | 'access' | 'shell' | 'manager'
    title: string
    detail: string
    tone: 'warn' | 'muted'
}

/** What moving to the target changes for the people running the image. */
export const riskCards = (m: CcMigration): RiskCard[] => {
    const cards: RiskCard[] = []
    const t = m.target
    if (t.defaultUser && t.defaultUser !== 'root' && t.defaultUser !== '0' && m.image.nonRoot !== true) {
        cards.push({
            id: 'user',
            title: `Runs as ${t.defaultUser}, not root`,
            detail: 'Files your image writes at build or run time need to be owned by that user, or the steps that need root need a USER root before them.',
            tone: 'warn',
        })
    }
    const from = m.image.purlDistro
    if (t.purlDistro && from && t.purlDistro !== from) {
        cards.push({
            id: 'release',
            title: `Release changes from ${from} to ${t.purlDistro}`,
            detail: 'Packages the base carries change version. The list below shows each one.',
            tone: 'warn',
        })
    }
    if (t.accessModel === 'free-account' || t.accessModel === 'paid') {
        cards.push({
            id: 'access',
            title: t.accessModel === 'paid' ? `Pulling needs a paid ${t.registryName} subscription` : `Pulling needs a free ${t.registryName} account`,
            detail: 'Your machine and your CI each need to sign in before they can pull the new base.',
            tone: 'warn',
        })
    }
    if (!t.hasShell && m.image.hasShell !== false) {
        cards.push({
            id: 'shell',
            title: 'The new base has no shell',
            detail: 'A RUN line that needs sh runs in a build stage, and the final stage copies its result.',
            tone: 'warn',
        })
    }
    if (!t.hasPkgManager && m.packages.length) {
        cards.push({
            id: 'manager',
            title: 'The new base has no package manager',
            detail: 'Packages are installed in a build stage with a package manager, then copied in.',
            tone: 'muted',
        })
    }

    return cards
}

export const POLICY_ORDER: CcPolicy[] = ['parity', 'safest', 'latest', 'stable', 'rolling']

/**
 * Why an image's Dockerfile is shown when no scan linked the two: the words
 * under "Where it is built". The server decides the match; this only says it.
 * A name match is the weakest, so it says the base agreed, which is what
 * confirmed it.
 */
export const sourceMatchText = (m: CcSourceMatch | null | undefined): string => {
    if (!m) return ''
    switch (m.basis) {
        case 'label':
            return `Matched to ${m.repo}: the image's source label names it.`
        case 'revision':
            return `Matched to ${m.repo}: the image was built from commit ${m.evidence.slice(0, 12)}, the commit these lines were recorded at.`
        case 'name':
            return `Matched to ${m.repo} by name: the image repository ${m.evidence} has the same name, and its FROM names the base the image resolved to.`
    }

    return ''
}
