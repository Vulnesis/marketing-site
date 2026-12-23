// Software Factory as a stage on the platform, mission and about pages. Each page reads its
// block from here, and so does its crawler copy in src/ssr/pages.ts, so a visitor and a
// crawler get the same words. Counts come from the Belai constant pinned in
// belai-builtins.test.ts. Docs: .repo/software-factory-marketing.md.

import { BELAI_AGENT_COUNT_TEXT, BELAI_BUILTIN_COUNTS } from './belai-builtins'

export interface StageLink {
    label: string
    to: string
}

/** The Remediate stage of the platform loop: agents write the fix and people approve it. */
export const PLATFORM_REMEDIATE = {
    step: `03 · Remediate`,
    title: `Agents write the fix, people approve it`,
    body: `Software Factory runs ${BELAI_AGENT_COUNT_TEXT} in ${BELAI_BUILTIN_COUNTS.crews} crews that patch, test and open the pull request on a Keleustes Sandbox, and checkpoints queue what needs a person. Safe Harbour starts images from a hardened base and pins clean versions, so less needs patching, and defences cover what cannot be patched today.`,
    modules: [
        { label: `Software Factory`, to: `/features/software-factory` },
        { label: `Keleustes Sandbox`, to: `/features/keleustes-sandbox` },
        { label: `Agents and Strix`, to: `/features/ai#triage` },
        { label: `Safe Harbour`, to: `/features/safe-patching` },
        { label: `Dependency curator`, to: `/features/manifest-curator` },
        { label: `Campaigns`, to: `/features/campaigns` },
        { label: `Virtual patching`, to: `/features/virtual-patching` },
        { label: `Package Firewall`, to: `/features/package-firewall` },
        { label: `AI Firewall`, to: `/features/ai-firewall` },
    ] as StageLink[],
}

/** The mission band that says what corrected data is for. */
export const MISSION_FIX = {
    id: `from-data-to-fix`,
    eyebrow: `What the data is for`,
    h2: `A fix is only as good as the record it starts from`,
    paragraphs: [
        `An agent that patches a vulnerability needs the affected range, the fixed version and the exploit evidence to be right. If they are wrong, it patches the wrong version quickly. That is the same data problem as above, with a faster consequence.`,
        `Software Factory takes findings from the reconciled data through decision steps, ${BELAI_AGENT_COUNT_TEXT} and plain-rule quality gates, and returns pull requests that a person approves. Every run keeps its trace and evidence, in files you can read.`,
    ],
    link: { label: `How Software Factory works`, to: `/features/software-factory` } as StageLink,
}
