// What a VEX statement means for suppression: a TypeScript port of vexrules.Classify
// (vdb-cyclonedx vexrules/classify.go and markers.go). The server runs the Go code
// and is authoritative; this port exists so a page can explain or preview a
// statement in the same words. The golden cases in vex-disposition-cases.json are a
// byte copy of vdb-cyclonedx vexrules/testdata/classify-golden.json, and both sides
// run them (.repo/suppression-provenance.md). Change the two together.

export type VexFormat = 'openvex' | 'cyclonedx' | 'csaf' | 'unknown'

export type DispositionKind = 'false_positive' | 'wont_fix' | 'mitigated' | 'triage_only' | 'conflict' | 'undecided'

/** How the verdict was reached. An empty basis means no decision was read. */
export type DispositionBasis = 'structured' | 'text' | 'marker' | ''

export interface CsafRemediation {
    category: string
    details?: string
}

/** Every source field the classifier reads, as vexrules.RawDisposition serialises it. */
export interface RawDisposition {
    format: VexFormat | string
    cdxState?: string
    cdxJustification?: string
    cdxResponses?: string[]
    cdxDetail?: string
    cdxProperties?: Record<string, string>
    openvexStatus?: string
    openvexJustification?: string
    openvexStatusNotes?: string
    openvexActionStatement?: string
    openvexImpactStatement?: string
    csafProductStatus?: string
    csafFlags?: string[]
    csafRemediations?: CsafRemediation[]
    csafNotes?: string[]
}

export interface VexMarker {
    type: string
    uuid: string
    source?: string
}

export interface Disposition {
    kind: DispositionKind
    basis: DispositionBasis

    /** The statement becomes a suppression rule. */
    rule: boolean

    /** That rule is live when written. A text-basis rule waits for review. */
    active: boolean
    suppressionType: string
    reason: string
    marker?: VexMarker
}

const MARKER_PREFIX = 'vulnetix:suppression/'

export const MARKER_TYPE = `${MARKER_PREFIX}type`
export const MARKER_UUID = `${MARKER_PREFIX}uuid`
export const MARKER_SOURCE = `${MARKER_PREFIX}source`

const markerValid = (m: VexMarker): boolean => m.uuid !== '' && m.type !== ''

const decodeMarkerText = (s: string): VexMarker => {
    const m: VexMarker = { type: '', uuid: '', source: '' }

    for (const part of s.split(';')) {
        const trimmed = part.trim()
        const eq = trimmed.indexOf('=')

        if (eq < 0) continue
        const key = trimmed.slice(0, eq).trim()
        const value = trimmed.slice(eq + 1).trim()

        if (key === MARKER_TYPE) m.type = value
        else if (key === MARKER_UUID) m.uuid = value
        else if (key === MARKER_SOURCE) m.source = value
    }

    return m
}

/** Reads a Vulnesis marker from whichever field the statement's format carries it in. */
export const decodeMarker = (raw: RawDisposition): VexMarker => {
    switch (raw.format) {
    case 'cyclonedx': {
        const props = raw.cdxProperties ?? {}

        return {
            type: (props[MARKER_TYPE] ?? '').trim(),
            uuid: (props[MARKER_UUID] ?? '').trim(),
            source: (props[MARKER_SOURCE] ?? '').trim(),
        }
    }
    case 'openvex':
        return decodeMarkerText(raw.openvexStatusNotes ?? '')
    case 'csaf':
        for (const n of raw.csafNotes ?? []) {
            const m = decodeMarkerText(n)

            if (markerValid(m)) return m
        }
        break
    default:
        break
    }

    return { type: '', uuid: '', source: '' }
}

/** The disposition a Suppression.suppressionType expresses, as KindForSuppressionType. */
export const kindForSuppressionType = (t: string): DispositionKind => {
    switch (t.trim().toLowerCase()) {
    case 'false_positive':
    case 'nosec':
    case 'rego_rule':
        return 'false_positive'
    case 'mitigated':
        return 'mitigated'
    default:
        return 'wont_fix'
    }
}

// The JavaScript twin of wontFixPhrase in classify.go. Without the u flag, \b is the
// ASCII word boundary, the same as RE2's.
const WONT_FIX_PHRASE = /\b(will\s+not|won't|wont)\s+(be\s+)?fix(ed)?\b|\bno\s+fix\s+(is\s+)?planned\b|\bfix\s+(is\s+)?not\s+planned\b|\brisk\s+accepted\b|\baccept(ed|ing)?\s+(the\s+)?risk\b/i

/** Whether an OpenVEX action statement says the owner will not fix. Curly apostrophes count as straight ones. */
export const wontFixPhrase = (text: string): boolean => WONT_FIX_PHRASE.test(text.replace(/[‘’]/g, `'`))

const lowerSet = (vals: readonly string[] | undefined): Set<string> => new Set((vals ?? []).map(v => v.trim().toLowerCase()))

const undecided = (reason: string): Disposition => ({ kind: 'undecided', basis: '', rule: false, active: false, suppressionType: '', reason })

const falsePositive = (basis: DispositionBasis, reason: string): Disposition =>
    ({ kind: 'false_positive', basis, rule: true, active: basis !== 'text', suppressionType: 'false_positive', reason })

const wontFix = (basis: DispositionBasis, reason: string): Disposition =>
    ({ kind: 'wont_fix', basis, rule: true, active: basis !== 'text', suppressionType: 'wont_fix', reason })

const triageOnly = (reason: string): Disposition =>
    ({ kind: 'triage_only', basis: 'structured', rule: false, active: false, suppressionType: '', reason })

const conflict = (reason: string): Disposition =>
    ({ kind: 'conflict', basis: 'structured', rule: false, active: false, suppressionType: '', reason })

const classifyCdx = (r: RawDisposition): Disposition => {
    const state = (r.cdxState ?? '').trim().toLowerCase()
    const resp = lowerSet(r.cdxResponses)
    const willNot = resp.has('will_not_fix')
    const canNot = resp.has('can_not_fix')
    const fixing = resp.has('update') || resp.has('rollback')

    switch (state) {
    case 'false_positive':
        return falsePositive('structured', 'CycloneDX analysis state is false_positive')
    case 'in_triage':
        return undecided('CycloneDX analysis state is in_triage, so no decision has been made')
    case 'not_affected':
        return triageOnly('CycloneDX analysis state is not_affected')
    case 'resolved':
    case 'resolved_with_pedigree':
        return triageOnly(`CycloneDX analysis state is ${state}`)
    case 'exploitable':
    case '':
        break
    default:
        return undecided(`CycloneDX analysis state ${state} is not in the specification`)
    }

    if ((willNot || canNot) && fixing) {
        return conflict('CycloneDX responses say both that it will not be fixed and that it will be updated or rolled back')
    }
    if (willNot) return wontFix('structured', 'CycloneDX response is will_not_fix')
    if (canNot && !resp.has('workaround_available')) return wontFix('structured', 'CycloneDX response is can_not_fix, with no workaround offered')
    if (state === '') return undecided('CycloneDX analysis has no state')

    return triageOnly('CycloneDX analysis state is exploitable')
}

const classifyOpenVex = (r: RawDisposition): Disposition => {
    const status = (r.openvexStatus ?? '').trim().toLowerCase()
    const just = (r.openvexJustification ?? '').trim().toLowerCase()

    switch (status) {
    case 'not_affected':
        if (just === 'component_not_present') {
            return falsePositive('structured', 'OpenVEX not_affected with justification component_not_present: the reported component is not in the product')
        }

        return triageOnly(`OpenVEX not_affected${just ? ` (${just})` : ''}`)
    case 'affected':
        if (wontFixPhrase(r.openvexActionStatement ?? '')) return wontFix('text', 'OpenVEX affected, and the action statement says it will not be fixed')

        return triageOnly('OpenVEX affected')
    case 'fixed':
        return triageOnly('OpenVEX fixed')
    case 'under_investigation':
        return undecided('OpenVEX under_investigation')
    default:
        return undecided(`OpenVEX status ${status} is not in the specification`)
    }
}

const classifyCsaf = (r: RawDisposition): Disposition => {
    const flags = lowerSet(r.csafFlags)
    const cats = lowerSet((r.csafRemediations ?? []).map(rem => rem.category))
    const status = r.csafProductStatus ?? ''

    switch (status.toLowerCase()) {
    case 'known_not_affected':
        if (flags.has('component_not_present')) return falsePositive('structured', 'CSAF known_not_affected with flag component_not_present')

        return triageOnly('CSAF known_not_affected')
    case 'known_affected':
        if (cats.has('no_fix_planned') && cats.has('vendor_fix')) return conflict('CSAF remediations offer a vendor fix and also say no fix is planned')
        if (cats.has('no_fix_planned')) return wontFix('structured', 'CSAF remediation category is no_fix_planned')
        if (cats.has('none_available') && !cats.has('vendor_fix') && !cats.has('workaround') && !cats.has('mitigation')) {
            return wontFix('structured', 'CSAF remediation category is none_available, with no fix, workaround or mitigation')
        }

        return triageOnly('CSAF known_affected')
    case 'fixed':
    case 'first_fixed':
        return triageOnly(`CSAF ${status}`)
    case 'under_investigation':
        return undecided('CSAF under_investigation')
    default:
        return undecided(`CSAF product status ${status} is not in the specification`)
    }
}

/** What one statement means for suppression. A pure function of the raw fields, as vexrules.Classify. */
export const classify = (raw: RawDisposition): Disposition => {
    const m = decodeMarker(raw)

    if (markerValid(m)) {
        return {
            kind: kindForSuppressionType(m.type),
            basis: 'marker',
            rule: true,
            active: true,
            suppressionType: m.type,
            reason: `Minted by Vulnesis for suppression rule ${m.uuid}`,
            marker: m,
        }
    }

    switch (raw.format) {
    case 'cyclonedx': return classifyCdx(raw)
    case 'openvex': return classifyOpenVex(raw)
    case 'csaf': return classifyCsaf(raw)
    default: return undecided('Unknown VEX format')
    }
}
