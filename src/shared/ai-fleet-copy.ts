// The /features/ai copy that used to describe the retired Strix chat drawer and its three
// modes. It now describes the built-in agent fleet and Strix Call. ai-features.vue, its
// section components and the crawler copy in src/ssr/pages.ts all read this module, and
// the counts come from the Belai constant that belai-builtins.test.ts pins. Docs:
// .repo/software-factory-marketing.md.

import { BELAI_BUILTIN_COUNTS } from './belai-builtins'
import { HOME_AI, homeFleetItems } from './home-software-factory'
import { PIX_PA_PATH } from './pix-pocket'

export const AI_PAGE = {
    title: `AI features: agent fleet, Strix, the AI Firewall and AI compliance`,
    description: `${BELAI_BUILTIN_COUNTS.profiles} built-in agents fix findings and Strix coordinates them by phone. Coding agents check every dependency, and the AI Firewall governs model calls.`,
    keywords: `AI security, Software Factory agents, built-in agents, Strix Call, AI remediation, AI coding agents, MCP server, agent skills, Claude Code security, Belai, AI Firewall, LLM gateway, AI inventory, AIBOM, AI bill of materials, EU AI Act, NIST AI RMF, ISO 42001, agent governance`,
    heroLede: `Built-in agents work findings into pull requests, and Strix coordinates them by phone. Your coding agents check every dependency before they add it. The AI Firewall governs every model call, and the AI inventory shows what your teams actually run. All of it reads the same reconciled vulnerability data.`,
    jump: { stage: `Remediate`, title: `Agents and Strix`, detail: `${BELAI_BUILTIN_COUNTS.profiles} built-in agents, Strix Call` },
}

export const AI_FLEET = {
    eyebrow: HOME_AI.eyebrow,
    h2: `${BELAI_BUILTIN_COUNTS.profiles} built-in agents, and Strix to coordinate them`,
    lede: HOME_AI.lede,
    points: [
        ...homeFleetItems().map(f => ({ title: f.title, body: f.description })),
        {
            title: `We pay the data cost once, upstream`,
            body: `Every advisory is reconciled against the package registry, the distribution advisory and the upstream commit before it reaches you. A wrong affected-version range costs one developer the same hour whether the finding was real or not, and that is the bill bad data sends every team running a scanner on raw CVE feeds.`,
        },
    ],
    call: {
        title: `Call Strix`,
        body: `Strix takes calls from the Resolve Platform header and the installed app. It answers questions about your runs, sessions and hosts, and it reads a plan back before it starts or stops a session, acting only on a plain yes.`,
        link: { text: `Run the factory by phone`, to: `/features/software-factory#call` },
    },
    links: [
        { text: `Strix Personal Assistant`, to: PIX_PA_PATH },
        { text: `Software Factory and its agent fleet`, to: `/features/software-factory#crews` },
        { text: `Announcing Strix (historical)`, to: `/articles/announcing-strix` },
    ],
}

export const AI_SANDBOX = {
    h2: `Hand the queue to agents that never clock off.`,
    body: `A crew of built-in agents works a finding to a draft pull request, with System One decisions, plain-rule quality gates and a person approving. The Software Factory is what you run; the Keleustes Sandbox is the machine it runs on, with controlled egress.`,
}

export const AI_LD_DESCRIPTION = `Built-in Software Factory agents and Strix Call, dependency checks for AI coding agents, the AI Firewall gateway, and an AI inventory that feeds EU AI Act, NIST AI RMF and ISO/IEC 42001 reports.`
