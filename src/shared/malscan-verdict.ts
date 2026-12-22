/**
 * The /features/malscan page's model: the four detector families, the three
 * signal classes and the verdict they produce, and the benign or malicious
 * readings of the same primitive.
 *
 * Copy is the page's own, kept verbatim. `.repo/malscan-marketing.md`
 * documents the rules below.
 *
 * The verdict here follows only what the page states:
 *   - evidence marks a package malicious on its own;
 *   - a trigger never mints a verdict alone, and contributes only in
 *     combination, "such as an encoded payload together with an ownership
 *     change";
 *   - context is recorded for the reviewer and never mints.
 * The page names one trigger combination, so that is the only one this model
 * treats as a verdict. The engine's full combination table is not published on
 * the page and NEEDS ENGINE CONFIRMATION before the diagram claims more.
 */

export type SignalClass = 'evidence' | 'trigger' | 'context'

export interface MalscanSignal {
    id: string
    klass: SignalClass
    label: string
}

export const MALSCAN_SIGNALS: MalscanSignal[] = [
    { id: 'download-exec', klass: 'evidence', label: 'Download and execute' },
    { id: 'shell', klass: 'evidence', label: 'A reverse or bind shell' },
    { id: 'exfiltration', klass: 'evidence', label: 'Data exfiltration' },
    { id: 'onion', klass: 'evidence', label: 'An onion service as a source' },
    { id: 'bad-hash', klass: 'evidence', label: 'An artefact hash in the known bad set' },
    { id: 'bad-indicator', klass: 'evidence', label: 'A known bad indicator' },
    { id: 'entropy', klass: 'trigger', label: 'A high entropy payload' },
    { id: 'maintainer', klass: 'trigger', label: 'A new or changed maintainer' },
    { id: 'ownership', klass: 'trigger', label: 'An ownership transfer' },
    { id: 'no-checksum', klass: 'context', label: 'A missing checksum' },
    { id: 'plain-http', klass: 'context', label: 'A plain HTTP source' },
    { id: 'typosquat-name', klass: 'context', label: 'A name shaped like a typosquat' },
]

export interface SignalClassInfo {
    klass: SignalClass
    name: string
    rule: string
    examples: string
}

export const SIGNAL_CLASSES: SignalClassInfo[] = [
    {
        klass: 'evidence',
        name: 'Evidence',
        rule: 'Marks the package malicious on its own',
        examples: 'Download and execute, a reverse or bind shell, data exfiltration, an onion service as a source, an artefact hash in the known bad set, a known bad indicator.',
    },
    {
        klass: 'trigger',
        name: 'Trigger',
        rule: 'Never mints a verdict alone',
        examples: 'A high entropy payload, a new or changed maintainer, an ownership transfer. Contributes only in combination, such as an encoded payload together with an ownership change.',
    },
    {
        klass: 'context',
        name: 'Context',
        rule: 'Recorded for the reviewer, never mints',
        examples: 'A missing checksum, a plain HTTP source, a name shaped like a typosquat. Useful when you are reading the finding, not sufficient to raise it.',
    },
]

/** The one trigger combination the page states: an encoded payload together with an ownership change. */
export const STATED_TRIGGER_COMBINATION: string[] = ['entropy', 'ownership']

export interface Verdict {
    malicious: boolean
    evidence: number
    trigger: number
    context: number
    reason: string
}

const signalsIn = (ids: string[], klass: SignalClass): MalscanSignal[] =>
    MALSCAN_SIGNALS.filter(s => s.klass === klass && ids.includes(s.id))

const joinLower = (signals: MalscanSignal[]): string => {
    const names = signals.map(s => s.label.charAt(0).toLowerCase() + s.label.slice(1))

    if (names.length < 2) return names.join('')

    return `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`
}

const capitalise = (s: string): string => s.charAt(0).toUpperCase() + s.slice(1)

/** Grade a set of selected signals the way the page describes. */
export const verdictFor = (selected: string[]): Verdict => {
    const evidence = signalsIn(selected, 'evidence')
    const trigger = signalsIn(selected, 'trigger')
    const context = signalsIn(selected, 'context')
    const counts = { evidence: evidence.length, trigger: trigger.length, context: context.length }

    if (evidence.length > 0) {
        return {
            malicious: true,
            ...counts,
            reason: `Malicious. ${capitalise(joinLower(evidence))} ${evidence.length > 1 ? 'are' : 'is'} evidence, and evidence marks a package malicious on its own.`,
        }
    }

    if (STATED_TRIGGER_COMBINATION.every(id => selected.includes(id))) {
        return {
            malicious: true,
            ...counts,
            reason: 'Malicious. An encoded payload together with an ownership change is the combination the page names.',
        }
    }

    if (trigger.length > 1) {
        return {
            malicious: false,
            ...counts,
            reason: `No verdict on this page's rules. ${capitalise(joinLower(trigger))} are triggers; the page names one combination that counts, an encoded payload with an ownership change.`,
        }
    }

    if (trigger.length === 1) {
        return {
            malicious: false,
            ...counts,
            reason: `No verdict. ${capitalise(joinLower(trigger))} is a trigger, and a trigger never mints a verdict alone. It is recorded and waits for a compounding signal.`,
        }
    }

    if (context.length > 0) {
        return {
            malicious: false,
            ...counts,
            reason: `No verdict. Context such as ${joinLower(context)} is useful when you read a finding, but it is never enough to raise one.`,
        }
    }

    return { malicious: false, ...counts, reason: 'No signals yet. Add one from the tray.' }
}

/** Beam tilt in degrees for the scale: down towards malicious, slightly up when nothing weighs. */
export const scaleTilt = (v: Verdict): number => {
    if (v.malicious) return -12
    if (v.trigger > 0) return -4

    return 6
}

export interface Detector {
    cap: string
    title: string
    desc: string
}

export const MALSCAN_DETECTORS: Detector[] = [
    {
        cap: 'iocscan',
        title: 'Indicator matching over the files themselves',
        desc: 'Known bad domains, addresses and URLs matched in text files and in the printable strings pulled out of binaries, reported with the file, the line and the surrounding context rather than a bare package verdict.',
    },
    {
        cap: 'detect',
        title: 'Install script and obfuscation analysis',
        desc: 'Manifest and install script patterns, plus shell obfuscation analysis: download and execute, reverse shells, onion service callbacks, and payloads assembled at runtime to avoid a literal string.',
    },
    {
        cap: 'ioc',
        title: 'Indicator extraction',
        desc: 'Exfiltration endpoints, wallet addresses and install commands pulled out of manifests and install scripts, and attached to the finding as evidence a responder can pivot on.',
    },
    {
        cap: 'badhash',
        title: 'Known bad artefact hashes',
        desc: 'Integrity checksums declared in package manifests checked against a known bad artefact set, which catches a republished version that kept its name and number.',
    },
]

export interface Differentiator {
    behaviour: string
    benign: string
    malicious: string

    /** Taint diagram nodes: where it runs, the operation, and what it reaches either way. */
    source: string
    operation: string
    operationNote: string
    benignSink: string
    maliciousSink: string
}

export const DIFFERENTIATORS: Differentiator[] = [
    {
        behaviour: 'A postinstall script',
        benign: 'node-gyp rebuild, building a native addon from the package\'s own releases',
        malicious: 'curl piped into a shell, or a hook that decodes a blob and then opens a network connection',
        source: 'postinstall hook',
        operation: 'build step',
        operationNote: 'runs at install, no user action',
        benignSink: 'native addon built',
        maliciousSink: 'shell running fetched code',
    },
    {
        behaviour: 'Reading environment variables',
        benign: 'One named variable, such as process.env.PORT',
        malicious: 'Dumping the whole environment, or reading ~/.aws, ~/.ssh or ~/.npmrc, and then sending it somewhere',
        source: 'package code',
        operation: 'read the environment',
        operationNote: 'one variable, or all of it',
        benignSink: 'process.env.PORT used',
        maliciousSink: 'sent to a remote host',
    },
    {
        behaviour: 'Base64 decoding',
        benign: 'Decoding an icon or a certificate into data',
        malicious: 'Decoding into eval or exec, which is the taint edge that settles it',
        source: 'encoded string',
        operation: 'base64 decode',
        operationNote: 'the taint source',
        benignSink: 'data: an icon or certificate',
        maliciousSink: 'eval or exec',
    },
    {
        behaviour: 'Downloading at install time',
        benign: 'A pinned, checksum verified binary from a vendor CDN',
        malicious: 'An unpinned blob from a raw address or a paste site, piped straight into an interpreter',
        source: 'install script',
        operation: 'download',
        operationNote: 'pinned or not, verified or not',
        benignSink: 'checksum verified binary',
        maliciousSink: 'piped into an interpreter',
    },
]

/** STIX feed ecosystems, matching the fallback list in MalscanStixDownloads. */
export const STIX_ECOSYSTEMS: string[] = ['generic', 'npm', 'pypi', 'go', 'cargo', 'rubygems', 'maven', 'packagist', 'nuget']
