/**
 * The /features/container-scanning page's model: the four readers a container
 * scan uses, the compiled-artefact recovery per language, the binary posture
 * checks, the rule-kind lock and the per-file ownership rule.
 *
 * The copy here is the page's own, kept verbatim so the diagrams and the prose
 * cannot drift apart. `.repo/container-scanning-marketing.md` documents it.
 */

export type ReaderKey = 'a' | 'b' | 'c' | 'd'

export interface ContainerReader {
    key: ReaderKey
    letter: string
    cap: string
    title: string
    desc: string
    points: string[]
}

/** The four vantage points, outside in, which is also the order the command works in. */
export const CONTAINER_READERS: ContainerReader[] = [
    {
        key: 'a',
        letter: 'A',
        cap: 'Outside in',
        title: 'The build file',
        desc: 'Dockerfile and Containerfile instructions are evaluated by the same Rego engine that runs SAST, secrets and IaC, so a container finding arrives in the same SARIF as everything else.',
        points: [
            'Running as root, because no USER directive was ever set',
            'Base images pinned to :latest, or not pinned at all',
            'ADD pulling a remote URL with nothing verifying what arrived',
            '--privileged in a build that does not need it',
            'Package installs with no version, so the image is different every build',
            'Missing HEALTHCHECK on an image that declares an entrypoint',
        ],
    },
    {
        key: 'b',
        letter: 'B',
        cap: 'What is declared',
        title: 'Compose, Kubernetes and Helm',
        desc: 'Every image reference your deployment manifests name becomes a real component with a purl, and is matched against the vulnerability database on the normal analysis path.',
        points: [
            'Compose services, including the build context form',
            'Kubernetes pod templates, init and ephemeral containers included',
            'Custom resources that embed a pod template, such as KServe InferenceService, PyTorchJob, RayJob and Argo Workflows',
            'Helm chart dependencies plus the images in the sibling values.yaml',
            'Packages installed by RUN lines, across apt, apk, yum, dnf, zypper, pacman, npm, pip, gem, cargo, composer, nuget, maven and more',
        ],
    },
    {
        key: 'c',
        letter: 'C',
        cap: 'Inside the image',
        title: 'Root filesystems and saved images',
        desc: 'Point the scanner at an unpacked rootfs or a saved tar and it reads the image directly. No registry pull, no Docker or Podman daemon, nothing to install on the runner.',
        points: [
            'Gzip detected by magic bytes, so .tar and .tar.gz both work',
            'One level of nested tars flattened, which is exactly what docker save and the OCI layout produce',
            'Path traversal rejected before anything is written to disk',
            'dpkg, apk and pacman databases read directly for installed packages',
            'Per-file ownership from the package file lists, so the report can say how many artefacts no OS package claims',
        ],
    },
    {
        key: 'd',
        letter: 'D',
        cap: 'Deep inspection',
        title: 'The binaries inside',
        desc: 'An SBOM describes what somebody declared. The binary inventory describes what is actually on disk, including the things nobody declared at all.',
        points: [
            'ELF identified by magic bytes, not by extension or a mode bit',
            'SHA-256, MD5, SHA-1, SSDEEP and TLSH per binary',
            'The same three cryptographic hashes recomputed with build metadata zeroed, giving an identity that survives being built on a different machine',
            'Hardening posture: PIE, RELRO and BIND_NOW, stack canaries, NX, writable and executable segments, text relocations, FORTIFY, static linking, RPATH and RUNPATH',
            'Privilege posture: setuid, setgid, world-writable, suid scripts and dangerous Linux file capabilities',
            'Overlay detection for data appended past the logical end of the file, reported with an offset, a size, a SHA-256 and a preview',
        ],
    },
]

export type ReaderState = 'on' | 'off'

/** Which parts of the image diagram are lit for the selected reader. */
export const readerHighlight = (selected: ReaderKey): Record<ReaderKey, ReaderState> => ({
    a: selected === 'a' ? 'on' : 'off',
    b: selected === 'b' ? 'on' : 'off',
    c: selected === 'c' ? 'on' : 'off',
    d: selected === 'd' ? 'on' : 'off',
})

export const readerByKey = (key: ReaderKey): ContainerReader =>
    CONTAINER_READERS.find(r => r.key === key) ?? CONTAINER_READERS[0]

export const readerImageLabel = (key: ReaderKey): string => {
    const r = readerByKey(key)

    return `One container image seen from four places. Selected: ${r.letter}, ${r.cap}, ${r.title}.`
}

export type RecoveryLang = 'Go' | 'Rust' | 'JVM'

export interface BinaryRecovery {
    lang: RecoveryLang

    /** What kind of file the metadata sits in. */
    file: string

    /** The section that names the dependencies, empty for archives. */
    section: string
    what: string
    from: string
    source: string
    yields: string
}

/** What a compiled artefact gives up when its metadata sections are read. */
export const BINARY_RECOVERY: BinaryRecovery[] = [
    {
        lang: 'Go',
        file: 'service · ELF, PE, Mach-O or XCOFF',
        section: '.go.buildinfo',
        what: 'Build info',
        from: 'main module, linked modules, go.sum H1',
        source: 'Build info, across ELF, PE, Mach-O and XCOFF',
        yields: 'The main module, every linked module with its go.sum H1 checksum, replace directives recorded as replacements, and the toolchain reported as stdlib so it matches published Go advisories instead of sitting unmatched.',
    },
    {
        lang: 'Rust',
        file: 'binary built with cargo auditable',
        section: '.dep-v0',
        what: 'cargo auditable data',
        from: 'crates, versions, sources and edges',
        source: 'cargo auditable data in the .dep-v0 section',
        yields: 'Every crate with its version and source, build and dev crates marked as such, and the crate to crate dependency edges.',
    },
    {
        lang: 'JVM',
        file: 'app.jar',
        section: '',
        what: 'Archive metadata',
        from: 'pom.properties, then MANIFEST.MF, then the filename',
        source: 'Archive metadata in .jar, .war, .ear, .hpi and .jpi',
        yields: 'Coordinates read from pom.properties first, then MANIFEST.MF, then the filename, each recorded at a lower confidence than the last. Jars nested one level inside a fat jar are read too.',
    },
]

export const recoveryFor = (lang: RecoveryLang): BinaryRecovery =>
    BINARY_RECOVERY.find(r => r.lang === lang) ?? BINARY_RECOVERY[0]

/** ELF-style binaries draw the section strip; JVM archives draw the confidence ladder. */
export const isArchive = (lang: RecoveryLang): boolean => lang === 'JVM'

export interface JvmSource {
    rank: number
    name: string
    confidence: 'highest' | 'lower' | 'lowest'
}

/** JVM coordinates, in the order they are read; each is recorded at a lower confidence than the last. */
export const JVM_SOURCES: JvmSource[] = [
    { rank: 1, name: 'pom.properties', confidence: 'highest' },
    { rank: 2, name: 'MANIFEST.MF', confidence: 'lower' },
    { rank: 3, name: 'the filename', confidence: 'lowest' },
]

export interface PostureCheck {
    check: string

    /**
     * The identifier a fired check prints in the scan output. Only the three the
     * page's own terminal shows are filled in; the rest are not invented here.
     */
    finding: string
}

/** Every posture check the binary inventory runs on an ELF file, as the page lists them. */
export const POSTURE_CHECKS: PostureCheck[] = [
    { check: 'PIE', finding: 'no-pie' },
    { check: 'RELRO', finding: '' },
    { check: 'BIND_NOW', finding: '' },
    { check: 'stack canaries', finding: '' },
    { check: 'NX', finding: '' },
    { check: 'writable and executable segments', finding: '' },
    { check: 'text relocations', finding: '' },
    { check: 'FORTIFY', finding: '' },
    { check: 'static linking', finding: '' },
    { check: 'RPATH and RUNPATH', finding: '' },
    { check: 'setuid', finding: 'setuid' },
    { check: 'setgid', finding: '' },
    { check: 'world-writable', finding: '' },
    { check: 'suid scripts', finding: '' },
    { check: 'Linux file capabilities', finding: '' },
    { check: 'overlay data', finding: 'overlay-data' },
]

/** The findings the page's own scan output reports for /usr/local/bin/agent. */
export const AGENT_FINDINGS: string[] = ['setuid', 'no-pie', 'overlay-data']

export interface PostureRow {
    check: string
    finding: string
    fired: boolean
}

/** Mark which checks fired, given the finding identifiers a scan reported. */
export const postureRows = (fired: string[]): PostureRow[] =>
    POSTURE_CHECKS.map(c => ({ check: c.check, finding: c.finding, fired: c.finding !== '' && fired.includes(c.finding) }))

/** Rule kinds `vulnesis containers` runs; everything else is held back, imported packs included. */
export const CONTAINER_RULE_KINDS: string[] = ['oci', 'container']
export const HELD_RULE_KINDS: string[] = ['sast', 'secrets', 'iac']

export const isContainerRuleKind = (kind: string): boolean => CONTAINER_RULE_KINDS.includes(kind.toLowerCase())

/** The lock: built-in or imported, only container rule kinds pass. */
export const lockRuleKinds = (kinds: string[]): { run: string[], held: string[] } => ({
    run: kinds.filter(isContainerRuleKind),
    held: kinds.filter(k => !isContainerRuleKind(k)),
})

export type PackageDatabase = 'dpkg' | 'apk' | 'pacman' | 'rpm'

export interface OwnershipMeasure {
    measured: boolean
    label: string
}

/**
 * Per-file ownership, and so the "not claimed by any OS package" count, is read
 * from dpkg, apk and pacman file lists. RPM needs a native library, so it is
 * not attempted: the number stays absent instead of arriving as a zero.
 */
export const unclaimedMeasure = (db: PackageDatabase, unclaimed: number): OwnershipMeasure =>
    db === 'rpm'
        ? { measured: false, label: 'not measured' }
        : { measured: true, label: `${unclaimed} unclaimed` }
