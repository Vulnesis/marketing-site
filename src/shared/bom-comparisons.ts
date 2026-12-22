// Single source of truth for /compare/sbom-cbom-aibom, the SBOM / CBOM / AI-BOM
// capability comparison between Prisma Cloud (Palo Alto Networks), GitLab Ultimate,
// Snyk and Vulnesis.
//
// Shared by the Vue page (src/pages/compare/sbom-cbom-aibom.vue) and the SSR render
// (src/ssr/pages.ts). Both must show the same matrix, a crawler seeing different
// claims than a browser is cloaking.
//
// Sourcing rules, applied to every cell:
//   • Every competitor verdict traces to that vendor's own documentation, an open
//     issue in their tracker, or (for Palo Alto Networks) a written answer from
//     the vendor to a questionnaire we sent them (reproduced on the page).
//   • `partial` wherever a capability is covered in part. `no` is used only where
//     the vendor documents the absence, states it in writing, or has no public
//     documentation of the capability at all; the note always says which.
//   • Vulnesis's own column is held to the same standard: `partial` where our
//     coverage is partial, including where a competitor beats us.
//   • Capability, not pricing, decides a verdict. Tier gating is its own row.
//
// Verified 2026-07-30. Vendors ship continuously; re-check before quoting.

import { SCA_ECOSYSTEM_COUNT } from './sca-page'

export type BomVerdict = 'yes' | 'partial' | 'no'

export interface BomCell {
    v: BomVerdict
    /** Short qualifier shown under the glyph. Always says *why*, never just "supported". */
    note: string
}

export type BomGroup = 'sbom' | 'cbom' | 'aibom'

export interface BomDimension {
    key: string
    group: BomGroup
    label: string
    /** Why this row matters, shown as the row's helper text. */
    why: string
    vulnetix: BomCell
}

export const BOM_GROUPS: { id: BomGroup; label: string; blurb: string }[] = [
    {
        id: 'sbom',
        label: 'SBOM: software bill of materials',
        blurb: 'How the inventory is built decides what is missing from it. These rows are about resolution, not export buttons.',
    },
    {
        id: 'cbom',
        label: 'CBOM: cryptography bill of materials',
        blurb: 'CycloneDX added crypto assets in 1.6 (ECMA-424). Post-quantum migration planning needs an inventory before it needs a plan.',
    },
    {
        id: 'aibom',
        label: 'AI-BOM: AI bill of materials',
        blurb: 'Models, agents, tool calls and MCP servers are dependencies now. Most SCA tools cannot see any of them.',
    },
]

export const BOM_DIMENSIONS: BomDimension[] = [
    // ── SBOM ────────────────────────────────────────────────────────────────
    {
        key: 'formats',
        group: 'sbom',
        label: 'Formats emitted',
        why: 'Your auditor, your customer and your registry rarely want the same format.',
        vulnetix: { v: 'yes', note: 'CycloneDX 1.6 and 1.7 for SBOM, CBOM and AI-BOM; SPDX 2.3 JSON from vulnesis license' },
    },
    {
        key: 'deployment',
        group: 'sbom',
        label: 'Runs where your code already is',
        why: 'A scanner that clones your repository into its own cloud is a copy of your source you now have to govern.',
        vulnetix: { v: 'yes', note: 'CLI runs on your laptop or CI runner; no repository clone into our cloud, no source content uploaded' },
    },
    {
        key: 'resolution',
        group: 'sbom',
        label: 'Resolves without a committed lockfile',
        why: 'Plenty of real repositories have a manifest and no lockfile. What happens then decides whether the SBOM is complete or fiction.',
        vulnetix: { v: 'partial', note: 'Parses committed manifests and lockfiles; a few ecosystems (Cargo, Composer) ask you to build or generate a lockfile rather than guess' },
    },
    {
        key: 'manifests',
        group: 'sbom',
        label: 'Manifest and lockfile breadth',
        why: 'Coverage is the difference between an SBOM and a partial SBOM nobody labelled as partial.',
        vulnetix: { v: 'yes', note: `100+ manifest and lockfile filenames across ${SCA_ECOSYSTEM_COUNT} ecosystems, including OS and container package databases` },
    },
    {
        key: 'jsworkflows',
        group: 'sbom',
        label: 'Modern JavaScript workflows',
        why: 'pnpm, Yarn Berry and npm workspaces are ordinary in 2026. A monorepo read only at the root is a monorepo mostly unread.',
        vulnetix: { v: 'yes', note: 'package-lock.json, yarn.lock, pnpm-lock.yaml, bun.lockb and npm-shrinkwrap parsed wherever they appear in the tree' },
    },
    {
        key: 'pyworkflows',
        group: 'sbom',
        label: 'Modern Python workflows',
        why: 'uv and Poetry moved fast; scanners that only know requirements.txt quietly under-report.',
        vulnetix: { v: 'yes', note: 'uv.lock, poetry.lock, pdm.lock, Pipfile.lock, requirements.txt and pyproject.toml, no plan gate' },
    },
    {
        key: 'devscope',
        group: 'sbom',
        label: 'Dev and test scope carried into the BOM',
        why: 'Without scope, a test-only CVE and a production CVE look identical to whoever reads the SBOM.',
        vulnetix: { v: 'yes', note: 'CycloneDX scope plus a vulnetix:environment property (production / development / test) per component, across npm, Maven, Ruby, Debian and more' },
    },
    {
        key: 'vendored',
        group: 'sbom',
        label: 'Vendored and embedded components',
        why: 'Copied-in source and committed binaries are exactly where an SBOM is most often wrong.',
        vulnetix: { v: 'partial', note: 'Committed binaries are hashed, looked up (CIRCL hashlookup, MalwareBazaar) and read for the packages compiled into them; vendored third-party source is still not fingerprinted' },
    },
    {
        key: 'binarypkgs',
        group: 'sbom',
        label: 'Packages recovered from compiled binaries',
        why: 'A statically linked binary carries its whole dependency tree inside it, and no manifest in the repository mentions any of it.',
        vulnetix: { v: 'yes', note: 'Go build info (main module, every linked module with its go.sum H1 hash, and the toolchain as stdlib), Rust cargo-auditable crate lists with their edges, and JVM archive coordinates, in the project tree and in container rootfs/archives, merged into the same document' },
    },
    {
        key: 'imageowner',
        group: 'sbom',
        label: 'Files in an image attributed to their OS package',
        why: 'A binary no package manager installed is the one worth asking about, and you cannot spot it without file ownership.',
        vulnetix: { v: 'yes', note: 'dpkg, apk and pacman file lists read from the image, so the owning package becomes the parent of each file it installed and anything unclaimed is flagged unpackaged; rpm databases need a native library, so those images are never flagged either way' },
    },
    {
        key: 'pipelinepkgs',
        group: 'sbom',
        label: 'Packages installed by pipelines and scripts',
        why: 'A build agent that apt-gets a package has that package in the build, whether or not any manifest declares it.',
        vulnetix: { v: 'yes', note: 'Install commands parsed from ~40 CI/CD systems by name, directory and suffix, GitLab CI, GitHub/Gitea/Forgejo Actions, Azure, Bitbucket, CodeBuild, Cloud Build, Tekton, Argo, Concourse, Jenkins, TeamCity and more, plus shell scripts, Makefiles and task recipes, into the same BOM as the manifests' },
    },
    {
        key: 'buildtime',
        group: 'sbom',
        label: 'Build-time dependencies from Dockerfiles',
        why: 'A package installed by a RUN line ships to production whether or not a manifest mentions it.',
        vulnetix: { v: 'yes', note: 'Dockerfile and Containerfile parsed in the same pass: base images from FROM and packages from RUN install lines, in the same BOM' },
    },
    {
        key: 'registries',
        group: 'sbom',
        label: 'Private registry awareness',
        why: 'Internal packages resolved from a private registry are the ones least covered by public advisories.',
        vulnetix: { v: 'partial', note: 'Registry configuration (.npmrc and friends) is detected and reported as evidence; authentication itself stays with your package manager' },
    },
    {
        key: 'metadata',
        group: 'sbom',
        label: 'Per-repository BOM metadata',
        why: 'An SBOM that cannot say which repo, branch and commit it describes is hard to use as evidence later.',
        vulnetix: { v: 'yes', note: 'metadata.component built from git: project name, version from tags, branch, commit, author, timestamp, dirty state and VCS external references' },
    },
    {
        key: 'ingest',
        group: 'sbom',
        label: 'Ingests BOMs produced elsewhere',
        why: 'You will always have a tool that produced a BOM before this one existed.',
        vulnetix: { v: 'yes', note: 'Uploads accept CycloneDX, SPDX, SARIF, OpenVEX and CSAF-VEX; merged into the same inventory as first-party scans' },
    },
    {
        key: 'images',
        group: 'sbom',
        label: 'Container image inventory',
        why: 'The image is what actually runs, and it contains packages no repository manifest declares.',
        vulnetix: { v: 'partial', note: 'An unpacked rootfs or a saved image tar is read without a Docker/Podman daemon (dpkg, apk and pacman databases, binaries and Dockerfile parsing in one document) but there is no registry pull; bring a Syft, Trivy or Grype image SBOM and it is ingested' },
    },
    {
        key: 'depgraph',
        group: 'sbom',
        label: 'Dependency graph inside the document',
        why: 'A flat component list cannot answer "what pulled this in", and the answer has to survive leaving your tool.',
        vulnetix: { v: 'yes', note: 'CycloneDX dependencies array built from lockfile and installed-tree edges, plus the module graph recovered from binaries; the project component owns its direct dependencies' },
    },
    {
        key: 'provenance',
        group: 'sbom',
        label: 'Signature and transparency-log evidence per component',
        why: 'An inventory that cannot say whether a component was signed leaves the supply-chain question unanswered.',
        vulnetix: { v: 'yes', note: 'Signature and attestation sidecars beside each discovered file (.sig, .asc, .minisig, .sigstore, .bundle, .intoto.jsonl and more) recorded as component properties, with Rekor inclusion metadata parsed offline, no live transparency-log lookups' },
    },
    {
        key: 'offline',
        group: 'sbom',
        label: 'Generates a BOM with no account and no network',
        why: 'Air-gapped builds and evaluation-before-purchase both need an artefact produced without calling anyone.',
        vulnetix: { v: 'yes', note: 'vulnesis cdx (alias sbom) writes a schema-validated document with zero API calls, no credentials and no telemetry; SBOM, CBOM and AI-BOM in the same file' },
    },
    {
        key: 'bomhistory',
        group: 'sbom',
        label: 'Regenerating the BOM keeps prior findings',
        why: 'If a fresh inventory silently drops the triage you did last week, the document is not evidence of anything.',
        vulnetix: { v: 'yes', note: 'A regenerated document carries over the vulnerability entries and VEX analysis already recorded, plus any component they reference, marked carried-over' },
    },
    {
        key: 'vex',
        group: 'sbom',
        label: 'VEX generated beside the BOM',
        why: 'An SBOM tells a customer what is in the box. VEX tells them which of it actually affects them.',
        vulnetix: { v: 'yes', note: 'OpenVEX minted from triage decisions and per BOM type (vex-cbom, vex-aibom); versioned and downloadable' },
    },
    {
        key: 'tier',
        group: 'sbom',
        label: 'Available without an enterprise upsell',
        why: 'A BOM capability sold only at the top tier is a compliance obligation with a paywall in front of it.',
        vulnetix: { v: 'yes', note: 'SBOM, CBOM and AI-BOM generation are in the free CLI and write to disk unauthenticated; syncing a BOM into the Vulnesis platform is what needs an account above the community tier' },
    },

    // ── CBOM ────────────────────────────────────────────────────────────────
    {
        key: 'cbomgen',
        group: 'cbom',
        label: 'CBOM generation',
        why: 'CycloneDX 1.6 (ECMA-424) defines crypto assets. Producing one is the entry ticket to PQC migration work.',
        vulnetix: { v: 'yes', note: 'vulnesis cbom emits a CycloneDX 1.6 or 1.7 CBOM from source, config, certificates and declared crypto libraries' },
    },
    {
        key: 'pqc',
        group: 'cbom',
        label: 'Post-quantum posture per algorithm',
        why: 'An inventory that does not say which algorithms are quantum-vulnerable leaves the actual work undone.',
        vulnetix: { v: 'yes', note: 'Every algorithm classified quantum-safe, quantum-vulnerable, deprecated or hybrid, with its NIST quantum-security level' },
    },
    {
        key: 'certs',
        group: 'cbom',
        label: 'Certificate and key inventory',
        why: 'Signature algorithms and key sizes on disk are half the migration problem.',
        vulnetix: { v: 'yes', note: 'X.509 certificates and keys inventoried by signature algorithm, key type, size and validity; metadata only, key bytes are never read' },
    },
    {
        key: 'cryptoreg',
        group: 'cbom',
        label: 'Regulator approval matrix',
        why: 'CNSA 2.0, BSI and ACSC do not agree on every algorithm, and you may owe more than one of them an answer.',
        vulnetix: { v: 'yes', note: 'Per-algorithm approval annotated for NIST, CNSA 2.0, BSI, ACSC, CCCS, NUKIB, AIVD, NCSC and KpqC' },
    },
    {
        key: 'cryptoconfig',
        group: 'cbom',
        label: 'Crypto in protocol and configuration files',
        why: 'Most weak cryptography in production is configured, not coded: a cipher suite list, an SSH Kex line, a JWT alg.',
        vulnetix: { v: 'yes', note: 'TLS cipher suites and versions, SSH Ciphers/KexAlgorithms/MACs, JWT alg values, OpenSSL and IPsec configuration read alongside source-code crypto APIs and declared crypto libraries' },
    },
    {
        key: 'pqcgate',
        group: 'cbom',
        label: 'CI gate on post-quantum posture',
        why: 'An inventory nobody can fail a build on is a report, not a control.',
        vulnetix: { v: 'yes', note: 'vulnesis cbom --fail-on quantum-vulnerable (or deprecated) exits non-zero; opt-in, so the default run stays a report' },
    },

    // ── AI-BOM ──────────────────────────────────────────────────────────────
    {
        key: 'aibomgen',
        group: 'aibom',
        label: 'AI-BOM generation',
        why: 'EO 14412 and the EU AI Act both push toward declaring what AI is inside a product.',
        vulnetix: { v: 'yes', note: 'vulnesis aibom emits a CycloneDX AI-BOM; no source content leaves the machine' },
    },
    {
        key: 'models',
        group: 'aibom',
        label: 'Models and providers from source',
        why: 'The model string in a call site is the dependency, and it changes without a version bump.',
        vulnetix: { v: 'yes', note: 'SDK usage per language plus the model literals passed to it, anchored on the SDK parameter so unreleased model names are still captured' },
    },
    {
        key: 'agents',
        group: 'aibom',
        label: 'Agents, tools and MCP servers',
        why: 'An MCP server is remote code with your credentials. It belongs in an inventory.',
        vulnetix: { v: 'yes', note: 'Agent and assistant configs, skills, hooks, plugins, commands and MCP manifests (.mcp.json and friends) recorded as evidence' },
    },
    {
        key: 'aiinfra',
        group: 'aibom',
        label: 'AI infrastructure from IaC',
        why: 'A vLLM deployment and a vector database are part of the AI system whether or not any Python imports them.',
        vulnetix: { v: 'yes', note: 'Kubernetes (incl. KServe, Kubeflow, KubeRay), compose and Dockerfiles: serving runtimes, agent platforms, vector databases, declared model identities and GPU requests' },
    },
    {
        key: 'shadowai',
        group: 'aibom',
        label: 'Shadow-AI signals outside code',
        why: 'Most unsanctioned AI arrives as a config file or an environment variable, not an import.',
        vulnetix: { v: 'yes', note: 'Known AI tool and provider environment variable NAMES (values are never read) plus tool config directories, instructions and ignore files' },
    },
    {
        key: 'aiprovenance',
        group: 'aibom',
        label: 'Agent-authored commits as AI evidence',
        why: 'A coding agent that leaves no config behind still leaves its commits, and a cloud agent may leave nothing else at all.',
        vulnetix: { v: 'yes', note: 'Commit history matched against the catalog: Co-Authored-By trailers, session markers and agent bot identities, so agents like Devin or Jules are inventoried even with no working-tree trace' },
    },
]

export interface BomWriteupSection {
    heading: string
    /** Paragraphs. Plain text; the page and the SSR render both escape it. */
    body: string[]
}

export interface BomVendor {
    id: string
    /** Company. */
    name: string
    /** Product under test. */
    product: string
    /** Short label used in the matrix header and prose. */
    shortName: string
    /** One line under the section heading. */
    positioning: string
    /** How we established the facts for this vendor. */
    evidenceBasis: string
    /** Where they are genuinely strong. Written to be usable by that vendor's own sales team. */
    strengths: string[]
    /** Documented gaps, each traceable to a source. */
    gaps: string[]
    /** The honest summary sentence. */
    verdict: string
    writeup: BomWriteupSection[]
    cells: Record<string, BomCell>
    sources: { label: string; url: string }[]
}

export const BOM_VENDORS: BomVendor[] = [
    // ── Palo Alto Networks ──────────────────────────────────────────────────
    {
        id: 'pan',
        name: 'Palo Alto Networks',
        product: 'Prisma Cloud: Application Security (SCA)',
        shortName: 'Prisma Cloud',
        positioning: 'A cloud security platform whose SCA module produces an SBOM as one output among many. Strongest where the rest of the platform is: the cloud runtime.',
        evidenceBasis: 'Prisma Cloud publishes less implementation detail than the other two vendors here, so we sent Palo Alto Networks a ten-question SBOM questionnaire and they answered it in writing. Every Prisma Cloud verdict below is either from that written answer or from the public SCA documentation. Their answers were candid about limitations, and the gaps listed here are largely ones they named themselves.',
        strengths: [
            'Runs the real package manager. For Python, Maven, Gradle, Go, PHP, Ruby and .NET the platform invokes the ecosystem\'s own build tool against the cloned repository, so resolution rules like Maven nearest-wins or Go module selection are the tool\'s native behaviour rather than a reimplementation.',
            'Container image scanning inspects what is actually in the image (OS packages from the distro database and language packages really installed) so it catches things a Dockerfile RUN line installed that no manifest declares.',
            'Infrastructure-as-code and cloud posture coverage means an AI or crypto asset deployed into the estate is visible to the platform even though it is not in any repository-scoped bill of materials.',
            'Image-to-repository tracing connects a CVE found at runtime back to the repository that introduced it, which is the platform\'s real differentiator and something a code scanner alone cannot do.',
            'Automatic build-system detection with disambiguation rules when several candidate files sit in one folder, so a lockfile takes precedence over its manifest without the user configuring anything.',
            'Infrastructure BOM (IBOM) alongside the SBOM, which is a genuinely useful artefact for cloud estates and something none of the other tools here produce.',
            'Third-party ingestion for SARIF and SonarQube findings, plus a package dependency graph view, so the platform is not a closed shop even though SBOM ingestion specifically is undocumented.',
        ],
        gaps: [
            'No CBOM. Nothing in the Application Security documentation covers cryptographic assets, quantum posture or certificate inventory.',
            'No AI-BOM from code scanning. AI-SPM and Prisma AIRS discover AI assets in cloud and SaaS environments, but that is a different product line and does not produce a repository-scoped CycloneDX AI-BOM.',
            'Vendored and embedded components are explicitly not detected, in the vendor\'s words, a committed vendor/ folder, a bundled .jar or .dll, or third-party code pasted into the repository "will not be detected". Image scanning does not close the gap either, because it also reads package databases rather than arbitrary files.',
            'Modern JavaScript workflows are a stated weak point: Yarn v1 workspaces "produce incomplete results", and npm workspaces (v7+), Yarn Berry, pnpm, Lerna/Nx and Poetry are "not supported at all".',
            'Dev versus production dependency handling is, in the vendor\'s own framing, "inconsistent across ecosystems", present for npm and Yarn, absent for Java, Ruby and PHP even where the package metadata supports it.',
            'Private registry support covers JFrog only, and only for some languages.',
            'No repository-level SBOM metadata customisation: application name, repository URL, branch and organisation context cannot be set from a config file in the repo.',
            'Source-repo scanning does not parse Dockerfiles or CI configuration for dependencies. Image scanning covers some of it, as a separate output that is not merged into the source SBOM.',
        ],
        verdict: 'Prisma Cloud is a cloud platform with an SBOM feature, not a bill-of-materials tool. If your problem is "what is running in my cloud and where did it come from", it answers that better than Vulnesis does. If your problem is "produce a complete, accurate, signed inventory of this repository, including crypto and AI", the vendor\'s own answers describe several holes in that inventory, and two of the three BOM types do not exist at all.',
        writeup: [
            {
                heading: 'Where Prisma Cloud is genuinely ahead',
                body: [
                    'Live resolution is the real strength. For seven ecosystems the platform runs the actual package manager against the cloned repository, which means the dependency tree matches what the customer\'s own build would produce, including transitive resolution rules that are painful to emulate correctly. Vulnesis parses committed manifests and lockfiles and, for a few ecosystems, asks you to build or generate a lockfile first rather than guess at a tree. Where no lockfile exists and nobody will add one, Prisma Cloud gets an answer and Vulnesis asks a question.',
                    'The second strength is the platform around the SBOM. Image-to-repository tracing, runtime context and an infrastructure BOM are things a repository-scoped tool cannot produce, and for an organisation whose primary risk surface is the cloud estate, that context is worth more than a more complete manifest parse.',
                ],
            },
            {
                heading: 'Where the inventory has holes',
                body: [
                    'The gaps cluster in one place: anything that is not a recognised manifest file. Vendored source, committed binaries, Dockerfile RUN installs and CI-installed tooling are all invisible to source-repo scanning, and the vendor says so plainly. Container image scanning recovers part of that, but as a separate output with its own scope (packages installed through a package manager during the image build) and it is not merged into the source SBOM. So the answer to "is this component in my SBOM" depends on which of two SBOMs you are looking at.',
                    'Vulnesis takes the opposite approach on both counts: Dockerfile and Containerfile parsing happens in the same pass as manifest parsing and lands in the same BOM, and committed ELF binaries are hashed and looked up against CIRCL hashlookup and MalwareBazaar. We are not better everywhere, Snyk fingerprints vendored C/C++ source, which neither Prisma Cloud nor Vulnesis does, but the specific case of "somebody committed a binary" is covered here and explicitly not there.',
                    'The JavaScript and Python gaps are the ones most likely to bite an ordinary engineering org. pnpm, Yarn Berry, npm workspaces and Poetry are not exotic; a monorepo read only at its root produces an SBOM that looks complete and is not. Vulnesis reads all of those lockfiles wherever they appear in the tree, and so does GitLab.',
                    'The same shape of gap covers two newer rows in this comparison. A statically linked Go service carries its whole module list inside the binary, and a CI job that apt-gets a package puts that package in the build; Prisma Cloud reads neither, the vendor answer says bundled binaries "will not be detected" and that source scanning does not parse CI configuration. Vulnesis reads Go build info, Rust cargo-auditable data and JVM archive coordinates out of the artefacts themselves, and parses install commands out of around forty CI systems plus shell scripts and Makefiles, into the same document.',
                ],
            },
            {
                heading: 'CBOM and AI-BOM: not a comparison',
                body: [
                    'There is nothing to compare here. Prisma Cloud produces no cryptography bill of materials and no repository-scoped AI-BOM. Palo Alto Networks does have serious AI security products, AI-SPM for cloud AI posture, and Prisma AIRS for discovering agents and models across cloud, SaaS and endpoints, and an organisation buying AI runtime security should look at them. But an AI asset inventory in a cloud console is not a CycloneDX AI-BOM attached to a commit, and it does not satisfy a customer or regulator asking for one.',
                    'If a CBOM is on your roadmap because of post-quantum migration deadlines, this is a hard gap rather than a soft one: no crypto inventory, no algorithm classification, no certificate posture.',
                ],
            },
        ],
        cells: {
            formats: { v: 'partial', note: 'CycloneDX or CSV export from the Prisma Cloud console; SPDX not documented' },
            deployment: { v: 'no', note: 'Vendor-side git clone into a cloud snapshot that all scanners read (vendor answer)' },
            resolution: { v: 'yes', note: 'Runs the real package manager for Python, Maven, Gradle, Go, PHP, Ruby and .NET when no lockfile exists (vendor answer)' },
            manifests: { v: 'partial', note: 'Manifests and lockfiles matched by filename per language; several common ecosystems unsupported (vendor answer)' },
            jsworkflows: { v: 'no', note: 'Vendor answer: Yarn v1 workspaces incomplete; npm workspaces v7+, Yarn Berry, pnpm and Lerna/Nx "not supported at all"' },
            pyworkflows: { v: 'partial', note: 'pip and Pipfile.lock supported; Poetry not supported (vendor answer)' },
            devscope: { v: 'partial', note: 'Vendor answer: present for npm and Yarn, absent for Java, Ruby and PHP, "a current limitation"' },
            vendored: { v: 'no', note: 'Vendor answer: committed vendor/ folders, bundled .jar/.dll and pasted-in code "will not be detected"; image scanning reads package databases only' },
            binarypkgs: { v: 'no', note: 'Vendor answer: bundled .jar and .dll files "will not be detected", and image scanning reads package databases rather than arbitrary files, no documented binary metadata extraction' },
            imageowner: { v: 'no', note: 'Image scanning enumerates the distro package database; no documented file-to-package attribution or unpackaged-file signal' },
            pipelinepkgs: { v: 'no', note: 'Vendor answer: source-repo scanning does not parse Dockerfiles or CI configuration for dependencies' },
            buildtime: { v: 'partial', note: 'Dockerfile and CI files not parsed by source scanning; image scanning catches build-installed packages as a separate, unmerged output (vendor answer)' },
            depgraph: { v: 'partial', note: 'The Prisma Cloud console shows a package dependency graph; whether the exported CycloneDX carries a dependencies array is not documented' },
            provenance: { v: 'no', note: 'Nothing published on signature or transparency-log evidence for the components in an SBOM' },
            offline: { v: 'no', note: 'Vendor answer: the platform clones the repository into cloud storage and scanners read it there. There is no local, accountless generation path' },
            bomhistory: { v: 'no', note: 'Nothing published on carrying vulnerability or VEX state forward into a regenerated SBOM document' },
            registries: { v: 'partial', note: 'Credentials handled platform-side, but coverage is JFrog only and a subset of languages (vendor answer)' },
            metadata: { v: 'no', note: 'Vendor answer: no supported mechanism to set app name, repo URL, branch or org context per repository' },
            ingest: { v: 'partial', note: 'Third-party ingestion is documented for SARIF and SonarQube findings; no documented path for ingesting an externally produced SBOM' },
            images: { v: 'yes', note: 'Builds or pulls the image and reads OS and language package databases; separate output from the source SBOM' },
            vex: { v: 'no', note: 'VEX appears as a format Prisma Cloud consumes for Red Hat security data, not as customer VEX authored from triage' },
            tier: { v: 'no', note: 'SBOM page requires an SCA module subscription' },
            cbomgen: { v: 'no', note: 'No cryptography bill of materials in the Application Security documentation' },
            pqc: { v: 'no', note: 'No algorithm-level quantum posture' },
            certs: { v: 'no', note: 'No certificate or key inventory in the SCA product' },
            cryptoreg: { v: 'no', note: 'No regulator approval matrix' },
            cryptoconfig: { v: 'no', note: 'No crypto inventory of any kind in the Application Security documentation' },
            pqcgate: { v: 'no', note: 'No CBOM, so nothing to gate a build on' },
            aibomgen: { v: 'no', note: 'No repository-scoped AI-BOM; AI-SPM and Prisma AIRS inventory cloud and SaaS AI assets instead' },
            models: { v: 'partial', note: 'AI-SPM and AIRS discover models and agents in cloud, SaaS and endpoint environments, not from a repository scan' },
            agents: { v: 'partial', note: 'AIRS 3.0 discovers AI agents and connections at runtime; no MCP inventory tied to a commit' },
            aiinfra: { v: 'partial', note: 'Cloud posture management covers deployed AI infrastructure; not derived from IaC in the repo' },
            shadowai: { v: 'partial', note: 'Shadow-AI discovery exists at the network and cloud layer, not in the code scanner' },
            aiprovenance: { v: 'no', note: 'No commit-history analysis for agent authorship in the code scanner' },
        },
        sources: [
            { label: 'Prisma Cloud: Software Composition Analysis', url: 'https://docs.prismacloud.io/content-collections/application-security/risk-management/monitor-and-manage-code-build/software-composition-analysis' },
            { label: 'Prisma Cloud: SBOM', url: 'https://docs.prismacloud.io/en/enterprise-edition/content-collections/application-security/visibility/sbom' },
            { label: 'Palo Alto Networks: AI-SPM', url: 'https://www.paloaltonetworks.com/prisma/cloud/ai-spm' },
            { label: 'Written vendor answers to our SBOM questionnaire (reproduced on this page)', url: '#pan-questionnaire' },
        ],
    },

    // ── GitLab ──────────────────────────────────────────────────────────────
    {
        id: 'gitlab',
        name: 'GitLab',
        product: 'GitLab Ultimate: Dependency Scanning (SBOM-based)',
        shortName: 'GitLab',
        positioning: 'SBOM-based dependency scanning went generally available in GitLab 19.0. If your code already lives in GitLab, this is the least friction available to anyone.',
        evidenceBasis: 'All GitLab verdicts come from GitLab\'s public documentation and its own issue tracker, which is unusually candid, where something is not shipped, there is generally an open issue saying so.',
        strengths: [
            'Zero integration cost for GitLab users. The analyzer runs as a CI job in your own runners, so no third party clones your repository and the SBOM is produced where the code already is.',
            'Broad, current ecosystem coverage: npm, pnpm, Yarn and bun; pip, pipenv, Poetry and uv; Maven, Gradle and Ivy; Go, Cargo, Composer, NuGet, bundler, Dart, Swift, Scala, Conda and CocoaPods.',
            'Automatic dependency resolution for Maven, Gradle and Python generates the lockfile or graph export when the project has not committed one, running the ecosystem-native tool to do it.',
            'Dev versus runtime dependency distinction via DS_INCLUDE_DEV_DEPENDENCIES across Composer, Conda, Gradle, Maven, npm, pnpm, Pipenv, Poetry and uv.',
            'Ingests third-party CycloneDX reports into the same dependency list, so BOMs from other tools are first-class rather than a separate silo.',
            'A static reachability phase parses source files to mark which SBOM components are actually used, and writes that back into the SBOM, so the BOM itself carries prioritisation signal, not just an inventory.',
            'Container scanning can be told to report non-OS packages as well, including Go binaries and jar files inside the image, by setting CS_DISABLE_LANGUAGE_VULNERABILITY_SCAN to "false", off by default, but available without leaving the platform.',
            'Artefact provenance is a genuine strength elsewhere in the product: SLSA level 2/3 provenance for artefacts the pipeline builds, Sigstore signing components, and an Attestations API that returns Sigstore bundles.',
            'Dependency paths went GA in 18.2, so you can see which direct dependency pulled in a transitive one, the question every triage conversation starts with.',
        ],
        gaps: [
            'No CBOM. Crypto asset support is an open epic (gitlab-org epic 14930) and an open SCA issue (585268), not a shipped feature.',
            'No AI-BOM. GitLab 19.0 put agentic AI into the platform, but there is no AI bill of materials for models, agents or MCP servers.',
            'No SPDX. Exports are GitLab JSON, CSV, CycloneDX 1.4 (pipeline scope) and CycloneDX 1.6 (project scope); SPDX export is an open issue (436388).',
            'No VEX. Adding VEX to SBOM reports is an open issue (413694), so exploitability statements have to come from somewhere else.',
            'Lockfile-first by design: vendored source, committed binaries and anything not declared in a manifest or graph export are outside the analyzer\'s remit.',
            'Ultimate tier only, which puts the whole capability behind GitLab\'s top plan.',
            'Build-time dependencies from Dockerfiles are covered by container scanning as a separate report rather than folded into the dependency SBOM.',
        ],
        verdict: 'GitLab has the best SBOM story of the three competitors here, and for a GitLab-native team the friction argument is close to unanswerable. The comparison is not really about SBOM quality. It is that GitLab produces one of the three bills of materials, in one format family, without VEX, and only on Ultimate.',
        writeup: [
            {
                heading: 'Where GitLab is genuinely ahead',
                body: [
                    'Friction. The analyzer is a CI job in a pipeline you already run, the results land in a UI your developers already have open, and dependency paths are one click from the finding. Vulnesis runs as a CLI in your pipeline and posts results to the Resolve Platform, a separate web app; for a team that lives inside GitLab, that is one more place to look.',
                    'Automatic dependency resolution deserves credit too. For Maven, Gradle and Python, GitLab will generate the missing lockfile or graph export by running the ecosystem\'s own tooling rather than refusing to produce an answer. Vulnesis is more conservative here, for Cargo and Composer we ask you to build or generate a lockfile instead of inferring a tree we cannot verify. Both positions are defensible; GitLab\'s produces an SBOM in more situations, ours produces fewer SBOMs that are quietly wrong.',
                    'And the CycloneDX ingestion path is genuinely good design: any CycloneDX report from any tool joins the same dependency list. That is the same instinct behind Vulnesis accepting CycloneDX, SPDX, SARIF, OpenVEX and CSAF-VEX uploads.',
                    'The static reachability phase deserves particular credit. GitLab parses source files to mark which SBOM components are actually used and writes that back into the SBOM, so the artefact carries prioritisation signal rather than just an inventory. Vulnesis builds a tree-sitter call graph and walks it from entry points to the vulnerable symbol named in the advisory, which is a different route to the same goal; the point worth making here is that GitLab is doing this properly and it is the second vendor in this comparison that does.',
                ],
            },
            {
                heading: 'One BOM out of three',
                body: [
                    'The substantive difference is scope. GitLab produces an SBOM. It produces no CBOM (that work is an open epic) and no AI-BOM at all. If your driver is post-quantum readiness or an AI transparency obligation, GitLab does not have an answer today, and its own tracker is where you can watch for one.',
                    'Vulnesis emits all three from the same CLI, into the same CycloneDX 1.6/1.7 family, with the AI-BOM covering models, agents, MCP servers, AI infrastructure declared in Kubernetes and compose files, and shadow-AI signals from tool configs and environment variable names. The CBOM classifies every algorithm for quantum posture and annotates it against nine regulators.',
                ],
            },
            {
                heading: 'Format and evidence gaps',
                body: [
                    'Two smaller gaps matter in regulated procurement. SPDX is not available (the export menu offers GitLab JSON, CSV and CycloneDX) and a customer whose supply-chain policy is written around SPDX will not accept "we can give you CycloneDX instead" as an answer forever. Vulnesis emits SPDX 2.3 JSON as well as CycloneDX.',
                    'The other is VEX. GitLab has an open issue to add VEX to SBOM reports; until it ships, an SBOM handed to a customer says what is in the product but not which of the listed CVEs actually affect it. Vulnesis mints OpenVEX from triage decisions and alongside each BOM type, which is the difference between shipping a list of 400 CVEs and shipping a defensible statement about them.',
                    'A third is quieter and shows up in the new dependency-graph row. GitLab ingests dependency paths and shows them in the dependency list, which is genuinely useful in the UI, but adding a CycloneDX dependencies array with ref and dependsOn to the emitted SBOM is still open issue 428073. So the graph exists inside GitLab and not inside the artefact you hand to someone else. Snyk emits the array; so does Vulnesis, built from lockfile and installed-tree edges plus the module graph recovered from binaries.',
                ],
            },
        ],
        cells: {
            formats: { v: 'partial', note: 'CycloneDX 1.4 (pipeline) and 1.6 (project) plus GitLab JSON and CSV; SPDX export is an open issue (436388)' },
            deployment: { v: 'yes', note: 'Analyzer runs as a CI job in your own runners' },
            resolution: { v: 'partial', note: 'Automatic resolution for Maven, Gradle and Python; other ecosystems need a committed lockfile or graph export' },
            manifests: { v: 'yes', note: 'npm, pnpm, Yarn, bun, pip, pipenv, Poetry, uv, Maven, Gradle, Ivy, Go, Cargo, Composer, NuGet, bundler, Conda, CocoaPods, Swift and more; vulnerability matching runs across 10 PURL types' },
            jsworkflows: { v: 'yes', note: 'npm, pnpm, Yarn and bun lockfiles all supported' },
            pyworkflows: { v: 'yes', note: 'pip, pipenv, Poetry and uv supported' },
            devscope: { v: 'yes', note: 'DS_INCLUDE_DEV_DEPENDENCIES across Composer, Conda, Gradle, Maven, npm, pnpm, Pipenv, Poetry and uv' },
            vendored: { v: 'no', note: 'Inventory is built from lockfiles and graph exports; undeclared vendored or binary components are out of scope' },
            binarypkgs: { v: 'partial', note: 'Container scanning (Trivy) can report non-OS packages including Go binaries and jar files, but it is opt-in (CS_DISABLE_LANGUAGE_VULNERABILITY_SCAN must be set to "false") and lands in the container-scanning report, not the dependency SBOM' },
            imageowner: { v: 'no', note: 'Container scanning enumerates packages; no file-to-package attribution or unpackaged-file signal in the report' },
            pipelinepkgs: { v: 'no', note: 'The analyzer resolves lockfiles, manifests and graph exports; nothing published on extracting packages from .gitlab-ci.yml or shell install commands' },
            buildtime: { v: 'partial', note: 'Container scanning covers packages installed at image build; not merged into the dependency SBOM' },
            depgraph: { v: 'partial', note: 'Dependency paths are ingested and shown in the dependency list (GA 17.4), but adding a CycloneDX dependencies array with ref/dependsOn to the emitted SBOM is open issue 428073' },
            provenance: { v: 'partial', note: 'SLSA level 2/3 provenance for artefacts your own pipeline builds, Sigstore signing components and an Attestations API returning Sigstore bundles; the SBOM components themselves carry no signature or transparency-log evidence' },
            offline: { v: 'partial', note: 'Offline deployment is documented, but it needs self-managed GitLab, a docker or kubernetes runner, mirrored analyzer images and a mirrored advisory database, and Ultimate' },
            bomhistory: { v: 'no', note: 'SBOM artefacts are produced per pipeline; nothing published on carrying VEX or triage state into a regenerated document (VEX in SBOM reports is itself open issue 413694)' },
            registries: { v: 'partial', note: 'Resolution jobs honour PIP_INDEX_URL, PIP_EXTRA_INDEX_URL and MAVEN_ARGS' },
            metadata: { v: 'partial', note: 'BOM metadata derives from the pipeline and project context; no documented per-repository override file' },
            ingest: { v: 'yes', note: 'Any CycloneDX report uploaded from the default-branch pipeline appears in the dependency list' },
            images: { v: 'yes', note: 'Container scanning produces an image inventory as its own report' },
            vex: { v: 'no', note: 'VEX in SBOM reports is an open issue (413694)' },
            tier: { v: 'no', note: 'Dependency scanning and the dependency list are Ultimate-tier features' },
            cbomgen: { v: 'no', note: 'Crypto asset support is an open epic (14930) and open SCA issue (585268)' },
            pqc: { v: 'no', note: 'No algorithm-level quantum posture' },
            certs: { v: 'no', note: 'No certificate or key inventory' },
            cryptoreg: { v: 'no', note: 'No regulator approval matrix' },
            cryptoconfig: { v: 'no', note: 'Crypto assets are an open epic (14930); protocol and config crypto is not inventoried' },
            pqcgate: { v: 'no', note: 'No CBOM, so nothing to gate a build on' },
            aibomgen: { v: 'no', note: 'No AI bill of materials in the product' },
            models: { v: 'no', note: 'No model or dataset inventory from source' },
            agents: { v: 'no', note: 'No agent, tool-call or MCP inventory' },
            aiinfra: { v: 'no', note: 'AI infrastructure in IaC is not inventoried as AI components' },
            shadowai: { v: 'no', note: 'No shadow-AI discovery from configs or environment variable names' },
            aiprovenance: { v: 'no', note: 'AI Impact analytics measure GitLab Duo usage; no commit-authorship inventory of third-party coding agents, and no AI-BOM to put one in' },
        },
        sources: [
            { label: 'GitLab: Dependency scanning by using SBOM', url: 'https://docs.gitlab.com/user/application_security/dependency_scanning/dependency_scanning_sbom/' },
            { label: 'GitLab: Dependency list', url: 'https://docs.gitlab.com/user/application_security/dependency_list/' },
            { label: 'GitLab: Dependency list export API (formats)', url: 'https://docs.gitlab.com/api/dependency_list_export/' },
            { label: 'GitLab epic 14930: Add support for crypto assets [CBOM] (open)', url: 'https://gitlab.com/groups/gitlab-org/-/epics/14930' },
            { label: 'GitLab issue 436388: Export dependency list in SPDX format (open)', url: 'https://gitlab.com/gitlab-org/gitlab/-/issues/436388' },
            { label: 'GitLab issue 413694: Support VEX in SBOM reports (open)', url: 'https://gitlab.com/gitlab-org/gitlab/-/issues/413694' },
            { label: 'GitLab issue 428073: Add CycloneDX dependency relationship and author fields (open)', url: 'https://gitlab.com/gitlab-org/gitlab/-/work_items/428073' },
            { label: 'GitLab: Container scanning (CS_DISABLE_LANGUAGE_VULNERABILITY_SCAN)', url: 'https://docs.gitlab.com/user/application_security/container_scanning/' },
            { label: 'GitLab: Offline environments', url: 'https://docs.gitlab.com/user/application_security/offline_deployments/' },
            { label: 'GitLab: SLSA provenance attestations', url: 'https://docs.gitlab.com/ci/pipeline_security/slsa/' },
        ],
    },

    // ── Snyk ────────────────────────────────────────────────────────────────
    {
        id: 'snyk',
        name: 'Snyk',
        product: 'Snyk Open Source: snyk sbom, snyk sbom test, snyk aibom',
        shortName: 'Snyk',
        positioning: 'The strongest BOM tooling of the three competitors, and the only one besides Vulnesis shipping an AI-BOM. Format support is excellent; the constraint is what sits behind the Enterprise plan.',
        evidenceBasis: 'All Snyk verdicts come from Snyk\'s CLI documentation and supported-language pages.',
        strengths: [
            'The widest format support here: CycloneDX 1.4, 1.5 and 1.6 in JSON or XML, plus SPDX 2.3 JSON, from one command.',
            'snyk aibom is a real AI-BOM and it is GA, not a lab experiment: models with model-card and licence information, agents, tool calls and MCP servers, for Python, Java, JavaScript and Go, emitted as CycloneDX 1.6 with an optional HTML view.',
            'snyk sbom test closes the loop by testing an existing CycloneDX 1.4–1.6 or SPDX 2.3 document for vulnerabilities, including SBOMs produced by other tools or received from a third-party vendor.',
            'The --unmanaged mode fingerprints C and C++ source files against Snyk\'s database, which genuinely finds vendored open source that no manifest declares, a capability neither Prisma Cloud nor Vulnesis offers.',
            'Deep, mature ecosystem coverage with per-ecosystem documentation, and container SBOM generation as a first-class command.',
            'Snyk Container reverse-parses Go binaries built with module support and unpacks nested JARs to whatever depth you ask for, on by default since CLI 1.1090.0, so a statically linked Go service in an image is not a blind spot.',
            'CycloneDX output carries a real dependencies array with ref and dependsOn, so the graph survives leaving Snyk, something GitLab has open as an issue rather than shipped.',
        ],
        gaps: [
            'No CBOM. Snyk publishes no cryptography bill of materials, no algorithm-level quantum posture and no certificate inventory.',
            'snyk sbom is Enterprise-plan only, so SBOM generation is gated behind the top commercial tier.',
            'uv support is Early Access and Enterprise-only, which is a strange place for a package manager this widely adopted.',
            'CycloneDX output does not differentiate development dependencies. The --dev flag includes them, and SPDX marks them with a DEV_DEPENDENCY_OF relationship, but in CycloneDX they arrive undistinguished.',
            'Vendored detection is real but narrow: C/C++ source fingerprinting only, and Snyk notes that modified dependency source reduces accuracy. Custom-built JARs, even those containing open source, are not supported.',
            'No VEX output documented, so exploitability statements are not part of the deliverable.',
            'AI-BOM coverage is source-code-centric: models, agents and MCP servers from four languages, without AI infrastructure declared in Kubernetes or compose files.',
        ],
        verdict: 'Snyk is the closest competitor in this comparison and beats Vulnesis outright on vendored C/C++ detection and on CycloneDX XML output. The differences that remain are CBOM (Snyk has none), the breadth of the AI-BOM beyond source code, VEX, and the fact that generating an SBOM at all requires an Enterprise plan.',
        writeup: [
            {
                heading: 'Where Snyk is genuinely ahead',
                body: [
                    'Vendored C/C++ is the honest one. snyk test --unmanaged converts files into hashes and matches them against Snyk\'s database, so a copied-in library with no manifest still resolves to a package, a version and its CVEs. Vulnesis hashes committed ELF binaries and looks them up against CIRCL hashlookup and MalwareBazaar, which answers "is this binary known and is it malicious" but not "which open source library is this source tree a copy of". For C and C++ estates where vendoring is the norm rather than the exception, that is a real advantage and it should weigh in the decision.',
                    'Format breadth is the second. CycloneDX in three spec versions and two encodings plus SPDX 2.3 covers essentially any customer request. Vulnesis emits CycloneDX 1.6/1.7 JSON and SPDX 2.3 JSON (no XML) so a customer with an XML-only intake pipeline is better served by Snyk today.',
                    'And snyk sbom test is a genuinely useful piece of the ecosystem: point it at a vendor-supplied SBOM and get vulnerabilities back. Vulnesis ingests third-party CycloneDX, SPDX, SARIF, OpenVEX and CSAF-VEX for the same reason.',
                    'Binaries inside images are close to a draw. Snyk Container reverse-parses Go binaries built with module support and unpacks nested JARs as deep as you ask, on by default since CLI 1.1090.0, which covers the common case well. Vulnesis reads the same Go build info plus Rust cargo-auditable crate lists and JVM archive coordinates, and does it for binaries committed to a repository as well as ones inside an unpacked image or a saved tar, then attributes each file to the dpkg, apk or pacman package that installed it, so a binary that arrived outside the package manager is visible as such. Snyk covers more languages in the image; Vulnesis covers more places and says where each artefact came from.',
                ],
            },
            {
                heading: 'AI-BOM: the one comparison that is close',
                body: [
                    'Both tools ship an AI-BOM and both emit CycloneDX 1.6. Snyk covers Python, Java, JavaScript and Go, identifying foundational and open-source models with model-card and licence metadata where available, agents from popular agent libraries, tool calls from common patterns, and MCP servers from the official SDK. That is a strong, well-scoped product.',
                    'Vulnesis approaches the same problem from more directions: SDK call sites and the model literals passed to them (anchored on the SDK parameter, so a model released next month is still captured); AI tool and provider environment variable names, read as names only, never values; agent and assistant config directories, instructions, skills, hooks, plugins and MCP manifests; and AI infrastructure declared in Kubernetes manifests including KServe, Kubeflow and KubeRay CRDs, compose files and Dockerfiles, serving runtimes such as vLLM, TGI, Triton and Ollama, vector databases, model-artifact volumes and GPU requests.',
                    'The practical difference is what counts as AI in your organisation. If AI means SDK calls in application code, the two are comparable. If it means a self-hosted inference stack, a vector database and a fleet of coding agents configured per developer, more of that is visible to a scanner that also reads IaC and tool configuration. Vulnesis also drops values it cannot verify (templated Helm values, secret-referenced envs, non-semver image tags) rather than guessing, which is the behaviour you want in an artefact you may have to defend.',
                ],
            },
            {
                heading: 'CBOM, VEX and the plan gate',
                body: [
                    'Snyk has no CBOM. For an organisation with a post-quantum migration on its roadmap (and after EO 14412 that is a growing number of them) that is a hard gap: no crypto asset inventory, no quantum-vulnerable classification, no certificate or key posture, no regulator matrix. Vulnesis classifies every detected algorithm as quantum-safe, quantum-vulnerable, deprecated or hybrid, records its NIST quantum-security level, and annotates approval status for NIST, CNSA 2.0, BSI, ACSC, CCCS, NUKIB, AIVD, NCSC and KpqC.',
                    'VEX is the second gap. Neither an SBOM nor an AI-BOM tells a customer which listed vulnerabilities actually affect the product; Vulnesis mints OpenVEX from triage decisions and per BOM type, versioned so an auditor can see what was asserted and when.',
                    'The third is commercial rather than technical, and worth stating plainly because it decides who can act: snyk sbom requires an Enterprise plan, and uv support sits behind Enterprise Early Access. Vulnesis generates SBOM, CBOM and AI-BOM from the free CLI. That is not a claim about which product is better. It is a claim about who gets to produce a bill of materials at all.',
                    'One consequence of that is worth its own row: Snyk documents that snyk sbom "requires an internet connection", so there is no way to produce a bill of materials on an air-gapped build agent or during an evaluation without an account. vulnesis cdx writes a schema-validated document with zero API calls and no credentials, which is the difference between a capability you can try today and one you can try after procurement.',
                ],
            },
        ],
        cells: {
            formats: { v: 'yes', note: 'CycloneDX 1.4, 1.5 and 1.6 in JSON or XML, plus SPDX 2.3 JSON' },
            deployment: { v: 'yes', note: 'CLI runs locally or in your CI; an internet connection is required' },
            resolution: { v: 'partial', note: 'Resolution depends on the ecosystem plugin; several need installed dependencies or a lockfile present' },
            manifests: { v: 'yes', note: 'Mature coverage across npm, Yarn, pnpm, Maven, Gradle, NuGet, pip, Poetry, pipenv, Go, Cargo, Composer, RubyGems and more' },
            jsworkflows: { v: 'yes', note: 'npm, pnpm and Yarn supported; partial support for Lerna' },
            pyworkflows: { v: 'partial', note: 'pip, Poetry, pipenv and setup.py supported; uv is Early Access on Enterprise plans only' },
            devscope: { v: 'partial', note: '--dev includes dev dependencies and SPDX marks DEV_DEPENDENCY_OF, but CycloneDX output does not differentiate them' },
            vendored: { v: 'partial', note: '--unmanaged fingerprints C/C++ source against Snyk\'s database; custom-built JARs are explicitly unsupported and modified source reduces accuracy' },
            binarypkgs: { v: 'partial', note: 'Snyk Container reverse-parses Go binaries built with module support and unpacks nested JARs (--nested-jars-depth), on by default since CLI 1.1090.0, but inside an image, not for a binary committed to a repository, and Rust cargo-auditable data is not read' },
            imageowner: { v: 'no', note: 'Application dependencies and OS packages are reported separately; no file-to-package attribution or unpackaged-file signal' },
            pipelinepkgs: { v: 'no', note: 'Nothing published on extracting packages from CI/CD configuration or shell install commands; Dockerfile support is IaC misconfiguration scanning, not package extraction' },
            buildtime: { v: 'partial', note: 'snyk container sbom inventories the built image; Dockerfile RUN installs are not folded into the source SBOM' },
            depgraph: { v: 'yes', note: 'CycloneDX output carries a dependencies array with ref/dependsOn, built from the resolved dependency graph, transitive relationships included' },
            provenance: { v: 'no', note: 'Nothing published on signature or transparency-log evidence for the components in an SBOM' },
            offline: { v: 'no', note: 'Documented plainly: "The snyk sbom feature requires an internet connection", and it is Enterprise-plan only' },
            bomhistory: { v: 'no', note: 'Each snyk sbom run emits a fresh document; nothing published on carrying prior findings or VEX into it (no VEX output either)' },
            registries: { v: 'partial', note: 'Private registry access relies on the package manager\'s own configuration and Snyk Broker rather than registry credentials in the SBOM tool' },
            metadata: { v: 'partial', note: 'BOM metadata comes from the project and org context; no documented per-repository metadata override file' },
            ingest: { v: 'yes', note: 'snyk sbom test accepts CycloneDX 1.4–1.6 and SPDX 2.3 documents produced by other tools' },
            images: { v: 'yes', note: 'snyk container sbom generates an image SBOM in the same formats' },
            vex: { v: 'no', note: 'No documented VEX or OpenVEX output' },
            tier: { v: 'no', note: 'snyk sbom is documented as available to Enterprise plan customers only' },
            cbomgen: { v: 'no', note: 'No cryptography bill of materials documented' },
            pqc: { v: 'no', note: 'No algorithm-level quantum posture' },
            certs: { v: 'no', note: 'No certificate or key inventory' },
            cryptoreg: { v: 'no', note: 'No regulator approval matrix' },
            cryptoconfig: { v: 'no', note: 'No crypto inventory documented, in source or in configuration' },
            pqcgate: { v: 'no', note: 'No CBOM, so nothing to gate a build on' },
            aibomgen: { v: 'yes', note: 'snyk aibom is GA and emits CycloneDX 1.6 JSON, with an optional HTML view' },
            models: { v: 'yes', note: 'Foundational and open-source models with model-card and licence information where available' },
            agents: { v: 'yes', note: 'Agents from popular agent libraries, tool calls from common patterns, MCP servers from the official SDK' },
            aiinfra: { v: 'no', note: 'Source-code centric; AI infrastructure declared in Kubernetes or compose files is not inventoried' },
            shadowai: { v: 'partial', note: 'Detects AI usage present in source for four languages; no config-directory or environment-variable-name discovery' },
            aiprovenance: { v: 'no', note: 'snyk aibom reads source code for models, agents and MCP servers; commit authorship is not an input' },
        },
        sources: [
            { label: 'Snyk: snyk sbom', url: 'https://docs.snyk.io/developer-tools/snyk-cli/snyk-cli/commands/sbom' },
            { label: 'Snyk: snyk sbom test', url: 'https://docs.snyk.io/developer-tools/snyk-cli/snyk-cli/commands/sbom-test' },
            { label: 'Snyk: snyk aibom', url: 'https://docs.snyk.io/developer-tools/snyk-cli/snyk-cli/commands/aibom' },
            { label: 'Snyk: C/C++ unmanaged scanning', url: 'https://docs.snyk.io/supported-languages/supported-languages-list/c-c++' },
            { label: 'Snyk: support for uv', url: 'https://docs.snyk.io/supported-languages/supported-languages-list/python/support-for-uv' },
            { label: 'Snyk: detect application vulnerabilities in container images (Go binaries, nested JARs)', url: 'https://docs.snyk.io/scan-with-snyk/snyk-container/use-snyk-container/detect-application-vulnerabilities-in-container-images' },
            { label: 'Snyk: container sbom', url: 'https://docs.snyk.io/developer-tools/snyk-cli/snyk-cli/commands/container-sbom' },
        ],
    },
]

/** The ten questions we sent Palo Alto Networks, with the substance of their written answers. */
export const PAN_QUESTIONNAIRE: { q: string; a: string }[] = [
    {
        q: 'How does Prisma Cloud generate an SBOM from source code, does it clone the repository?',
        a: 'Yes. The platform authenticates to the customer\'s VCS provider with a configured integration token, runs a real git clone, and stages the working tree into cloud storage as a snapshot that all scanners read. The SCA scanner then finds manifests and lockfiles per language and either parses the lockfile directly or runs the real package manager against the cloned files.',
    },
    {
        q: 'What types of files does the SBOM scanner inspect?',
        a: 'Source-repo scanning inspects manifests and lockfiles detected by filename, package.json and its lockfile, pom.xml, requirements.txt, go.mod and so on. Container image scanning is a separate layer that builds or pulls the image and reads OS and language package databases. The two are tracked as separate outputs and are not merged into one dependency graph.',
    },
    {
        q: 'Can it detect vendored or embedded components: binaries or library source committed into the repository?',
        a: 'No. In the vendor\'s words, a committed vendor/ folder, a bundled .jar or .dll, or third-party code pasted in rather than pulled via a package manager "will not be detected". Image scanning does not close the gap: it detects packages via OS and language package-manager databases, not arbitrary files copied in outside a package manager.',
    },
    {
        q: 'How is the build system determined?',
        a: 'Fully automatically, from which manifest and lockfile files are present, with disambiguation rules when several candidates share a folder (a lockfile takes precedence over its manifest). There is no way for a user to configure or override detection from a file in the repository.',
    },
    {
        q: 'How are alternative package managers and workflows handled, for example Yarn workspaces?',
        a: 'Yarn v1 workspaces produce incomplete results: only the root package.json and yarn.lock are read, so per-workspace direct dependencies and cross-workspace links are missed. npm-native workspaces (v7+), Yarn Berry (v2+), pnpm, Lerna/Nx and Poetry are not supported at all.',
    },
    {
        q: 'Does the SBOM distinguish test and development dependencies from runtime ones?',
        a: 'Inconsistently. The distinction exists for npm and Yarn but not for Java, Ruby or PHP, even where the underlying package metadata supports it. The vendor asked for this to be treated as a current limitation rather than a uniform guarantee.',
    },
    {
        q: 'Can it identify build-time dependencies, such as those installed by a Dockerfile or CI configuration?',
        a: 'Not at the source-repo level: Dockerfile instructions and CI pipeline files are not parsed for dependencies. Container image scanning partially covers this by inspecting the built image, as a separate scan and output that is not merged into the source SBOM.',
    },
    {
        q: 'What dependency resolution strategy is applied?',
        a: 'The package manager\'s own. Where a lockfile exists it is trusted and parsed directly; where one does not, the platform invokes the real build tool (Python, Maven, Gradle, Go, PHP, Ruby, .NET) so that resolution rules such as Maven nearest-wins are native behaviour rather than a reimplementation.',
    },
    {
        q: 'What support exists for private registries and authentication?',
        a: 'Private registries are recognised and credentials are handled securely through a platform-side integration, but coverage today is narrow. JFrog only, and only part of the languages. Other ecosystems are a current gap.',
    },
    {
        q: 'Can SBOM metadata (application name, repository URL, branch, organisation context) be customised per repository?',
        a: 'No. There is currently no supported mechanism for a repository owner to customise or override SBOM metadata from a configuration file in the repository.',
    },
]

export const BOM_VERDICT_LABEL: Record<BomVerdict, string> = {
    yes: 'Yes',
    partial: 'Partial',
    no: 'No',
}

export const getBomVendor = (id: string): BomVendor | undefined => BOM_VENDORS.find(v => v.id === id)

export const bomDimensionsByGroup = (group: BomGroup): BomDimension[] =>
    BOM_DIMENSIONS.filter(d => d.group === group)
