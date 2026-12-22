// The Safe Harbour marketing copy: the home page band, the /features/safe-patching page and the
// screenshots both of them ask for. HomePage.vue, safe-patching.vue and their entries in
// src/ssr/pages.ts all read this module, so a visitor and a crawler get the same words. The
// policies come from safe-harbour-policies.ts and what a migration writes from
// vulnerability-reduction-article.ts; neither is retyped here. Docs: .repo/safe-harbour-marketing.md.
//
// The argument is avoidance: start from a hardened base and clean pinned versions, so whole
// classes of findings never arrive, rather than patching the same base again every week.

import { POLICIES, type PolicyMeta } from './safe-harbour-policies'
import { SAFE_HARBOUR_PATH } from './safe-harbour-links'
import type { SfShotSpec } from './software-factory'
import { VR_EVIDENCE, VR_WRITTEN, type VrItem } from './vulnerability-reduction-article'

export const SP_PATH = `/features/safe-patching`

export interface ShLink {
    text: string
    to: string
}

export interface ShItem {
    title: string
    body: string
}

export interface ShStep extends ShItem {
    n: string
}

// ── screenshots ─────────────────────────────────────────────────────────────────────

/**
 * Captures of the Safe Harbour workspace, published as `<stem>-<theme>.webp` (whole window,
 * 2880 by 1800) to vdb-manager `terraform/marketing-images/`. Until a file is there the slot
 * draws its placeholder (an older capture named in `placeholder`), so a page never shows a
 * broken image. A capture that changes later gets a new stem: the bucket caches for a day.
 */
export interface ShShotSpec extends SfShotSpec {

    /** The published capture the slot shows until this one lands, and its size. */
    placeholder: { name: string; width: number; height: number; alt: string }

    /** Taken by hand, because the capture script cannot reach it (a live session has no fixed address). */
    byHand?: boolean
}

const AXIOS_TABLE = { name: `safe-harbour-axios-table`, width: 2200, height: 1000, alt: `The version safety matrix for npm axios, with the clean releases marked Safe Harbour and the Latest, Safest and Stable picks on one row.` }

export const SH_SHOTS: ShShotSpec[] = [
    {
        stem: `sh-containers`,
        route: `/resolve/safe-harbour?lens=containers`,
        section: `in-the-console`,
        mustShow: `The Containers lens with the estate summary, the safety band counts today and after, and several images listed with a recommendation each`,
        alt: `The Containers lens of the Safe Harbour workspace, with a summary of the images the organisation builds and runs, how many sit in each safety band today and after the recommended moves, and a list of images that each carry a recommendation.`,
        width: 2880,
        height: 1800,
        themes: [`light`, `dark`],
        placeholder: { name: `containers-spot`, width: 2400, height: 1688, alt: `The container findings page in the Resolve Platform, with each image and the hardening issues found in its Dockerfile.` },
    },
    {
        stem: `sh-image-compare`,
        route: `/resolve/safe-harbour/image/:uuid`,
        section: `home`,
        mustShow: `The Compare step with hardened candidates side by side, each with its match type, safety score and what it removes`,
        alt: `The Compare step of an image page, with the current base beside hardened candidates from other registries, each showing how closely it matches, its safety score and the vulnerabilities it removes.`,
        width: 2880,
        height: 1800,
        themes: [`light`, `dark`],
        placeholder: AXIOS_TABLE,
    },
    {
        stem: `sh-image-verdict`,
        route: `/resolve/safe-harbour/image/:uuid`,
        section: `pillar-base-image`,
        mustShow: `The safety dial with its band, the signature, vendor claim and SLSA pills, and the list of what you will have to change`,
        alt: `The Verdict step of an image page, with a safety dial and its band, pills for the signature, whether the vendor claim matches what Vulnesis found and the SLSA level, and a list of what moving to the recommended base will change.`,
        width: 2880,
        height: 1800,
        themes: [`light`, `dark`],
        placeholder: { name: `safe-harbour-axios-spot`, width: 2400, height: 1688, alt: `The dependency page for npm axios in the Resolve Platform, with the Safe Harbour versions marked against every release.` },
    },
    {
        stem: `sh-migrate-plan`,
        route: `/resolve/safe-harbour/image/:uuid/migrate#safest`,
        section: `migration-plan`,
        mustShow: `The Your plan rail with its five steps and files to commit, the policy tabs, and the Dockerfile change with FROM pinned by digest`,
        alt: `The migration plan for one image, with a rail that tracks the steps and lists the files to commit, tabs for each version policy, and the new Dockerfile with its base pinned by digest and its install lines pinned under the chosen policy.`,
        width: 2880,
        height: 1800,
        // The published sh-migrate-plan-dark.webp is a light capture (the sync's --verify flags it), so the slot is
        // pinned to light until a real dark capture lands under a new stem.
        themes: [`light`],
        placeholder: { name: `packages-spot`, width: 2400, height: 1688, alt: `The Packages page in the Resolve Platform, with packages ranked across your scans and one open in an inspector with its versions, vulnerabilities and where it is used.` },
    },
    {
        stem: `sh-built-runs`,
        route: `/resolve/safe-harbour/image/:uuid`,
        section: `migration-plan`,
        mustShow: `The Where it is built panel with repository, file and FROM line, beside Where it runs with EKS, ECS or Lambda placements`,
        alt: `Two panels from an image page: where the image is built, with the repository, the Dockerfile and its FROM line, and where it runs, with the clusters, services and functions in a connected AWS account that use it.`,
        width: 2880,
        height: 1800,
        themes: [`light`, `dark`],
        placeholder: { name: `containers-spot`, width: 2400, height: 1688, alt: `The container findings page in the Resolve Platform, with each image and the hardening issues found in its Dockerfile.` },
    },
    {
        stem: `sh-packages`,
        route: `/resolve/safe-harbour?lens=packages`,
        section: `pillar-safe-harbour`,
        mustShow: `The Packages lens with a policy chosen across a manifest set, the version moves listed and the pull request ready to open`,
        alt: `The Packages lens of the Safe Harbour workspace, with one version policy applied across a set of manifests, each dependency move listed, and a pull request ready to open.`,
        width: 2880,
        height: 1800,
        themes: [`light`, `dark`],
        placeholder: AXIOS_TABLE,
    },
    {
        stem: `sh-strix-checks`,
        route: `/resolve/safe-harbour/image/:uuid/migrate`,
        section: `pix`,
        mustShow: `The migration plan's five steps, the files it will commit and the Open the pull request button that hands the change to Strix`,
        alt: `A container migration plan in the Safe Harbour workspace: five steps from reviewing what changes to checking the result, the Dockerfile's FROM line replaced by a base pinned by digest, the files the change will commit, and the Open the pull request button that has Strix apply the Dockerfile, build the image and open a draft pull request.`,
        width: 2880,
        height: 1800,
        themes: [`light`, `dark`],
        placeholder: { name: `safe-harbour-axios-spot`, width: 2400, height: 1688, alt: `The dependency page for npm axios in the Resolve Platform, with the Safe Harbour versions marked against every release.` },
    },
    {
        // Agentic Fix, live: the session the migration plan's Open the pull request button started.
        stem: `sh-strix-checks-session`,
        route: `/resolve/factory-session`,
        section: `pix`,
        mustShow: `A Strix session started from a migration plan, with the end of its run and the facts of the run`,
        alt: `A Strix session started from the migration plan on the ai firewall repository: the end of the run with its teleport command, and the facts of the run naming the Strix Smart, Strix Fast and Clef Flash models, the provider, the mode and the Belai version.`,
        width: 2880,
        height: 1656,
        themes: [`dark`],
        byHand: true,
        placeholder: { name: `belai-session-spot`, width: 2400, height: 1688, alt: `An agent session in the Resolve Platform, with its transcript and the tools it ran.` },
    },
]

export const shShot = (stem: string): ShShotSpec => {
    const spec = SH_SHOTS.find(s => s.stem === stem)
    if (!spec) throw new Error(`No Safe Harbour shot named ${stem}`)

    return spec
}

// ── home page band ──────────────────────────────────────────────────────────────────

export const HOME_SH = {
    id: `safe-harbour`,
    eyebrow: `Resolve Platform · Safe Harbour`,
    h2: `Start from a hardened base, not an endless patch queue.`,
    lede: `Most findings arrive with the base image and the versions you pinned. Safe Harbour moves both to sources with no known vulnerability, exploit or malware report, so those findings never arrive and the weekly patch run gets shorter.`,
    shot: `sh-image-compare`,
    badge: { label: `Safe Harbour`, value: `Hardened base`, note: `same runtime, libc and release, signed and verified` },
    pix: `Strix finds out why the checks failed on a Safe Harbour pull request, and upgrades a package to its Safe Harbour pick in a repository that uses it.`,
    links: [
        { text: `How Safe Harbour works`, to: SP_PATH },
        { text: `Hardened containers in detail`, to: `/articles/vulnerability-reduction` },
    ] as ShLink[],
}

export const HOME_SH_STEPS: ShStep[] = [
    { n: `01`, title: `Compare the base`, body: `Each image is matched with hardened bases that run the same runtime, libc and release, scored by Vulnesis and checked against what the vendor claims.` },
    { n: `02`, title: `Get a migration plan`, body: `The plan reads the SBOM, the Dockerfile your CI builds and where the image runs, then writes the Dockerfile, pinned packages, registry access and checks.` },
    { n: `03`, title: `Pin clean versions`, body: `One policy across every manifest, lockfiles generated for you, and a pull request to review.` },
]

// ── /features/safe-patching ─────────────────────────────────────────────────────────

export const SP_TITLE = `Safe Harbour: start from a hardened base, not a patch queue`
export const SP_DESCRIPTION = `Avoid vulnerabilities rather than patch them: move container images to hardened bases with a written migration plan, pin packages to clean versions, and block risky installs.`

export const SP_HERO = {
    eyebrow: `Safe Harbour · Safe Patching`,
    h1: `Avoid the vulnerability.`,
    h1Em: `Do not patch it every week.`,
    lede: `Patching the same base image and the same dependencies every week is work that never ends. Safe Harbour starts you from a hardened base and clean versions instead: it compares each image with hardened equivalents, writes the migration from your SBOM, your builds and your deployments, and pins every package to a release with no known vulnerability, exploit or malware report.`,
    workspace: { text: `Open the Safe Harbour workspace`, to: SAFE_HARBOUR_PATH } as ShLink,
}

export const SP_SUMMARY = `Patching treats each finding as a task. Avoidance removes the source: a base image with fewer packages and a faster rebuild cadence, and versions picked because they are clean, not because they are newest. What is left to patch is short enough to finish.`

export interface SpPillar {
    id: string
    icon: string
    eyebrow: string
    title: string
    blurb: string
    anchor: string
}

export const SP_PILLARS: SpPillar[] = [
    { id: `base-image`, icon: `mdi-layers-triple-outline`, eyebrow: `Start hardened`, title: `Move the base, not the findings`, blurb: `Compare each container image with hardened equivalents, then follow a written migration plan built from its SBOM, its Dockerfile and where it runs.`, anchor: `#pillar-base-image` },
    { id: `safe-harbour`, icon: `mdi-anchor`, eyebrow: `Pin clean`, title: `Upgrade to the closest clean version`, blurb: `One version policy across every manifest picks releases with no known vulnerability, exploit or malware report, and opens the pull request.`, anchor: `#pillar-safe-harbour` },
    { id: `firewall`, icon: `mdi-shield-check-outline`, eyebrow: `Keep it clean`, title: `Never install what you would have to patch`, blurb: `The Package Firewall blocks vulnerable, malicious and untested versions at install time, and vendor aware advice covers what cannot move yet.`, anchor: `#pillar-firewall` },
]

/** How a catalogued registry is hardened. Every image is scored by Vulnesis whatever its profile. */
export const SP_PROFILES: ShItem[] = [
    { title: `Zero CVE`, body: `Images rebuilt as fixes land, with the vendor aiming for no known vulnerability at release, such as Chainguard, Docker Hardened Images and Red Hat Hardened Images.` },
    { title: `Hardened`, body: `Images built to a published hardening standard, such as Iron Bank, Bitnami Secure and the SUSE Application Collection.` },
    { title: `Minimal`, body: `Small bases with less to attack, such as distroless, Wolfi, Canonical chiselled images and UBI.` },
    { title: `Standard`, body: `The general purpose images most Dockerfiles start from, such as Docker Official Images, so a move away is measured from where you are.` },
]

/** What the score is made of; the labels match the console's measure rows (container-safety.ts). */
export const SP_SCORE_PARTS: string[] = [`Safety`, `Freshness`, `Provenance`, `Maintenance`, `Attack surface`]

export const SP_TRUST: ShItem[] = [
    { title: `Signature`, body: `The vendor signature is verified against Sigstore and the signer the vendor publishes.` },
    { title: `Vendor claim against Vulnesis`, body: `Vulnesis assesses each image on its own and lists any vulnerability the vendor claim leaves out.` },
    { title: `SLSA level`, body: `Build provenance is read from the attestations the image carries.` },
    { title: `What you will have to change`, body: `A non root user, a release change, an account to pull, no shell or no package manager, each named before you move.` },
]

export const SP_MATCHES: ShItem[] = [
    { title: `Same release`, body: `The same distribution release from another registry: the smallest move.` },
    { title: `Release change`, body: `A newer release of the same distribution, with each base package that changes version listed.` },
    { title: `Distribution change`, body: `A different distribution with the same runtime and libc, offered when it removes enough to be worth it.` },
]

/** The three sources a migration plan is built from. */
export const SP_PLAN_INPUTS: ShItem[] = [
    { title: `The SBOM`, body: `vulnesis image records what the image holds, so the plan knows every package your own layers add and which of them the new base ships.` },
    { title: `Where it is built`, body: `vulnesis containers in CI uploads the final FROM line and the install lines of each Dockerfile, so an image is planned from the file that builds it, even before an SBOM exists.` },
    { title: `Where it runs`, body: `A connected AWS account lists where EKS, ECS, Lambda and ECR use the image, so a move is weighed against the workloads it changes.` },
]

/** The migration plan's steps, in the order the console draws them (planSteps in container-safety.ts). */
export const SP_PLAN_STEPS: ShItem[] = [
    { title: `Review what changes`, body: `Each change for the people running the image, and each base package that moves version.` },
    { title: `Pin your packages`, body: `Every package your layers install, pinned under the policy you choose to a version the new release ships. A package with no pick says so; the plan never guesses.` },
    { title: `Change the Dockerfile`, body: `FROM pinned by digest, a build stage when the new base has no shell, and install lines in the package manager's own pin syntax.` },
    { title: `Registry access and CI`, body: `The sign in your machine and your CI need to pull the new base, written as files to commit.` },
    { title: `Check the result`, body: `Commands for cosign, Grype, Trivy and the Vulnesis CLI, so you check the result with tools you already run.` },
]

export const SP_WRITTEN: readonly VrItem[] = VR_WRITTEN
export const SP_EVIDENCE: readonly VrItem[] = VR_EVIDENCE
export const SP_POLICIES: readonly PolicyMeta[] = POLICIES

/** Where Strix investigates and supports Safe Harbour work. Each row is a Strix button the console ships (.repo/pix-ask.md). */
export const SP_PIX: (ShItem & { where: string })[] = [
    { title: `Find out why the checks failed`, where: `Safe Harbour pull request`, body: `Strix reads the failing checks and their logs, says whether the version changes caused the failure or the base branch fails too, and writes a plan to fix it.` },
    { title: `Open the pull request for a migration`, where: `Migration plan`, body: `Strix applies the plan's Dockerfile in the repository that builds the image, builds it and opens a draft pull request that the Safe Harbour workspace tracks.` },
    { title: `Upgrade a package in this repository`, where: `Dependency page`, body: `Strix takes the Safe Harbour picks the server worked out, upgrades the package in that repository with its own package manager, and says what broke and the smallest fix when the tests fail.` },
    { title: `Move this repository off an end of life release`, where: `End of life`, body: `Strix finds where the release comes from, whether a dependency, a base image, a runtime or a CI version, and moves it to the recommended release.` },
    { title: `Look it up while it works`, where: `Any session`, body: `Through the Vulnesis MCP server Strix looks up the vulnerabilities, exploits and packages behind a move before it makes it.` },
]

export const SP_PIX_INTRO = `Strix does the investigation and the edits around a Safe Harbour move, either as a plan for you to approve or as an agent session that ends in a pull request. Each one starts from a button on the Resolve Platform page where the question comes up.`

export interface SpFaq {
    q: string
    a: string
}

export const SP_FAQ: SpFaq[] = [
    { q: `What is vulnerability avoidance?`, a: `Choosing sources that do not carry known vulnerabilities in the first place: a hardened base image and package versions with no known vulnerability, exploit or malware report. It removes findings before a scan reports them, so patching is left for the few that remain.` },
    { q: `Which hardened images does Safe Harbour compare against?`, a: `Images from zero CVE, hardened, minimal and standard registries, including Chainguard, Docker Hardened Images, Red Hat, Iron Bank, distroless, Wolfi and Docker Official Images. A candidate must run the same runtime, libc and architecture and score at least as well as your current base.` },
    { q: `Do I have to trust the vendor's vulnerability claim?`, a: `No. Vulnesis assesses every image itself, publishes the signed SBOM and both assessments through the Transparency Exchange API, and lists any vulnerability the vendor claim leaves out. The verify commands let you check the result with cosign, Grype and Trivy.` },
    { q: `What does a migration plan need from me?`, a: `Any one of an SBOM from vulnesis image, a Dockerfile uploaded by vulnesis containers in CI, or a connected AWS account. The more of the three it has, the more of the plan it can write: the SBOM gives the package pins, the Dockerfile gives the lines to change and the deployments say which workloads move.` },
    { q: `What is Safe Harbour autofix for packages?`, a: `Safe Harbour resolves the Safest, Stable, Latest or Rolling version that clears a finding and writes it into your manifest, with lockfiles generated and a pull request opened, fixing the problem rather than only reporting it.` },
    { q: `Is this an alternative to Socket, Aikido SafeChain, JFrog Curation or DevGuard?`, a: `Those tools block or alert at install time. Vulnesis does that with the Package Firewall too, and adds the avoidance side: a hardened base with a written migration, and versions Safe Harbour clears written into your manifests with a pull request.` },
    { q: `How does Strix help with Safe Harbour?`, a: `Strix finds out why checks failed on a Safe Harbour pull request, upgrades a package to its Safe Harbour pick in a repository, and moves a repository off an end of life release, including when the release comes from a base image.` },
]
