// The note at the top of the Strix launch article (/articles/announcing-strix). The chat
// drawer that article describes has been retired. The article stays as a record, so it
// says so plainly and says where the three personas went. The Vue page and the crawler
// copy in src/ssr/pages.ts both read this module, and the profile names are held to
// BELAI_BUILTIN_PROFILES by its test.

import { BELAI_AGENT_COUNT_TEXT } from './belai-builtins'

export const PIX_RETIRED_NOTE = {
    label: `Update, October 2026`,
    body: `The Strix chat drawer this article describes has been retired. Rubber Duck, Kremvax and Dark Avenger live on as the names of three of the ${BELAI_AGENT_COUNT_TEXT} in Software Factory: Rubber Duck is belai:vuln-scout, Kremvax is belai:patcher and Dark Avenger is belai:verifier. They now scan, patch and verify in sessions on a Keleustes Sandbox, and Strix answers on the phone through Strix Call. This page stays as the record of what shipped in July 2026.`,
    links: [
        { text: `Software Factory`, to: `/features/software-factory` },
        { text: `The agent fleet`, to: `/features/software-factory#crews` },
        { text: `Strix Call`, to: `/features/software-factory#call` },
    ],
}

export const PIX_ARTICLE_SUBTITLE = `Strix was the AI assistant inside the Resolve Platform, grounded in your findings, your SBOMs and the calls your team had already made. What shipped in July 2026 was how you asked: one assistant, three modes, each tuned to a different kind of question.`

export const PIX_ARTICLE_DESC = `In July 2026 Strix, the Resolve Platform AI assistant, gained three modes: Rubber Duck, Kremvax and Dark Avenger. The chat drawer was retired in October 2026, and the three names now belong to built-in Software Factory agents (belai:vuln-scout, belai:patcher and belai:verifier) that run in sessions on a Keleustes Sandbox. This page is the historical record.`

export const PIX_ARTICLE_CTA = {
    h2: `Ask the right question, the right way.`,
    sub: `Strix now answers on the phone, and the built-in agents work sessions and workflows on a Keleustes Sandbox. See the agent fleet, or request a demo.`,
}
