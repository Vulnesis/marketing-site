// The /about copy. AboutUs.vue and the crawler copy in src/ssr/pages.ts both read it. It states
// what the site already says elsewhere (the home FAQ on the founders, the mission page on open
// standards, the open source page on licences) and nothing else: no customer count, no
// market claim, no ranking. The three Software Factory facts come from the pinned Belai
// constant. Docs: .repo/software-factory-marketing.md.

import { BELAI_AGENT_COUNT_TEXT } from './belai-builtins'
import { VDB_SOURCES } from './marketing-counts'

export const ABOUT_META = {
    title: `About Vulnesis: the team behind Software Factory`,
    description: `Vulnesis reconciles ${VDB_SOURCES} vulnerability sources and runs Software Factory agents on that data. Meet the founders and read how the company works.`,
    keywords: `about Vulnesis, Vulnesis founders, Christopher Langton, Sean Marshall, vulnerability data, Software Factory, Startmate, open source security`,
}

export const ABOUT_HERO = {
    title: `Security tooling built on corrected vulnerability data`,
    description: `Vulnesis reconciles ${VDB_SOURCES} vulnerability sources, runs scanners and agents on that data, and hands people verified pull requests to approve. Software Factory is the part that does the fixing: ${BELAI_AGENT_COUNT_TEXT} on a Keleustes Sandbox, with every change approved by a person.`,
    primary: { label: `Get a free API key`, to: `/resolve/register` },
    secondary: { label: `See Software Factory`, to: `/features/software-factory` },
}

export const ABOUT_MISSION = {
    h2: `Our mission`,
    paragraphs: [
        `We think the tools a team runs should start from correct vulnerability records, and that the fix for bad data has to be built in the open.`,
        `The longer answer is about data. Vulnerability records got worse, every security tool is downstream of them, and a fix is only as good as the record it starts from.`,
    ],
    link: { label: `Read the full mission`, to: `/mission` },
    values: [
        { icon: `mdi-file-document-multiple-outline`, title: `Open standards`, body: `CycloneDX, SPDX, SARIF, OpenVEX and STIX in and out, and an IETF draft for cloud resources.` },
        { icon: `mdi-account-check-outline`, title: `People approve`, body: `Agents do the work, and a person approves the changes that matter.` },
        { icon: `mdi-source-branch`, title: `Free means free`, body: `The Community tier does not expire, and the code scanner is AGPL-3.0.` },
    ],
}

export const ABOUT_VISION = {
    eyebrow: `What we are building toward`,
    h2: `A queue only people can empty`,
    body: `We want every finding to arrive with an owner, the evidence behind it and a pull request that has already passed its gates, so people spend their time on decisions.`,
    card: {
        title: `Software Factory`,
        body: `Findings, issues and failing builds go through decision steps, ${BELAI_AGENT_COUNT_TEXT} and quality gates that are plain rules. A person approves the changes that matter, and each run keeps its trace and evidence.`,
        link: { label: `How Software Factory works`, to: `/features/software-factory` },
    },
}

export const ABOUT_PEOPLE = {
    h2: `Who builds it`,
    lede: `Founded by Christopher Langton and Sean Marshall.`,
    storyTitle: `Our story`,
    story: [
        `Vulnesis was formerly called Vulnetix. It started from security teams buried in vulnerability alerts and manual reporting, with little time left for proactive work.`,
        `Before starting Vulnesis, the founders built internal versions of it for 4 enterprise companies and government organisations.`,
        `Christopher Langton (CISO and CTO) has spent 20+ years in enterprise security and holds a NSW Government Innovation Award. Sean Marshall (CEO) is an exited founder who has been building products for just as long.`,
    ],
    people: [
        { name: `Christopher Langton`, role: `CISO and CTO` },
        { name: `Sean Marshall`, role: `CEO` },
    ],
    milestones: [
        { year: `2024 Q3`, event: `MVP` },
        { year: `2024 Q4`, event: `Founded` },
        { year: `2025 Q1`, event: `Startmate` },
    ],
}

export const ABOUT_WORK = {
    h2: `How we work`,
    lede: `Four commitments you can check on other pages of this site.`,
    items: [
        { icon: `mdi-github`, title: `Open source where it can be`, body: `The CLI is AGPL-3.0, Belai and the agent plugin are Apache-2.0, and the SSVC SDKs are MIT.`, to: `/open-source`, link: `Every open source project` },
        { icon: `mdi-file-document-outline`, title: `Specifications in public`, body: `CRIT is an active IETF draft, so the next tool can implement it too.`, to: `/mission`, link: `Why we write specifications` },
        { icon: `mdi-account-check-outline`, title: `People approve`, body: `Software Factory does not merge code. A person approves the plan, the change or the publish.`, to: `/features/software-factory`, link: `How approval works` },
        { icon: `mdi-database-search-outline`, title: `Sources in the open`, body: `The ${VDB_SOURCES} sources behind the vulnerability database are listed, so you can see where a record came from.`, to: `/vdb`, link: `Explore the VDB` },
    ],
}

export const ABOUT_CONTACT = {
    h2: `Talk to us`,
    body: `Whether you want to protect your organisation or join the team, write to team@vulnes.is.`,
    primary: { label: `Get a free API key`, to: `/resolve/register` },
    email: { label: `Contact us`, href: `mailto:team@vulnes.is` },
    discord: { label: `Community`, href: `https://discord.gg/AjRacqqNWX` },
    support: { label: `Support`, href: `mailto:support@vulnes.is` },
}
