// The /features/manifest-curator page (src/pages/features/manifest-curator.vue)
// and its crawler copy (the `manifest-curator` entry of SCANNER_FEATURE_PAGES in
// src/ssr/pages.ts) both render from these lists, so people and crawlers read the
// same words. The four policies come from safe-harbour-policies.ts, the one place
// they are defined. Notes for whoever edits this: .repo/manifest-curator-marketing.md.
import { POLICIES, SAFEST_LATEST_NOTE, type PolicyMeta } from '@/shared/safe-harbour-policies'

export const MC_POLICIES: readonly PolicyMeta[] = POLICIES

export { SAFEST_LATEST_NOTE }

export interface McItem {
    title: string
    desc: string
}

/** What waits for a yes, and why. */
export const MC_HELD_BACK: McItem[] = [
    { title: 'Major versions', desc: 'A jump to a new major version waits until you accept it, one package at a time or all together.' },
    { title: 'Downgrades', desc: 'Stable can pick a version lower than the one you run. That needs a yes too.' },
    { title: 'No safe version', desc: 'When Safe Harbour has no clean version of a package, nothing is picked and the row says so.' },
]

/** Where an override or a pin is written, for the ecosystems the editor writes today. */
export interface McOverride {
    ecosystem: string
    where: string
}

export const MC_OVERRIDES: McOverride[] = [
    { ecosystem: 'npm, Yarn, pnpm', where: 'overrides, resolutions or pnpm.overrides in package.json' },
    { ecosystem: 'Python', where: 'a pinned line in requirements.txt or requirements.in, or override-dependencies for uv' },
    { ecosystem: 'Go', where: 'an indirect require in go.mod' },
    { ecosystem: 'Rust', where: 'the lockfile only, so Cargo.toml does not change' },
    { ecosystem: 'Maven', where: 'dependencyManagement in pom.xml' },
    { ecosystem: 'PHP', where: 'the child added to require in composer.json' },
    { ecosystem: 'Ruby', where: 'a pinned gem line in the Gemfile' },
]

export interface McView {
    name: string
    desc: string
}

export const MC_VIEWS: McView[] = [
    { name: 'Workflow', desc: 'Packages grouped by what needs you. Each one opens into its version history, the problems in its resolved tree and the routes for fixing them.' },
    { name: 'Text', desc: 'The final content of every file: the manifests as they will be committed and the lockfiles generated from them.' },
    { name: 'Diff', desc: 'What changed in each file, with a reason beside each line and unchanged stretches folded away.' },
]

export const MC_LOCK_ECOSYSTEMS = 'npm, Yarn, pnpm, Go, Cargo, Poetry, uv, Bundler and Composer'

export const MC_SHIP: McItem[] = [
    { title: 'Update the pull request we started', desc: 'Branches that begin with vulnetix/, opened by the Vulnesis bot or labelled safe-harbour are found for you, with their failing checks. Pushing replaces their changes with your selection.' },
    { title: 'Or open a new one', desc: 'The base branch is detected, the branch name follows the pattern of your earlier ones, and the title, description and labels are filled in for you to edit.' },
    { title: 'See the checks that read your manifests first', desc: 'After you push, the checks about manifests and lockfiles lead the list, so a failing lockfile check is the first thing you see.' },
    { title: 'Or take the files', desc: 'Without the GitHub App, on another host, or with read-only access, you download the edited manifests and the lockfiles and carry on curating.' },
]

export const MC_COVERAGE = 'The editor writes package.json, requirements.txt and requirements.in, pyproject.toml, go.mod, Cargo.toml, pom.xml, composer.json and Gemfile. Every other manifest we read is shown and listed as not edited yet.'
