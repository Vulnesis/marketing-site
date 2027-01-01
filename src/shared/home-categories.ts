// The home page's category section (#categories). Every category a buyer may have on a
// shortlist is stated as its acronym and in full, with what Vulnesis does for it, so the
// words read for people and index for crawlers. Only categories that are true of the product
// today belong here: the eyebrow counts this list, and the page shows all of it.
// Counts come from the modules that own them, never typed here.

import { AI_FIREWALL_PROVIDERS } from './ai-features-copy'
import { BELAI_BUILTIN_COUNTS } from './belai-builtins'
import { DOCS } from './docs-links'
import { DOCUMENTED_TOOL_COUNT } from './integrations-page'
import { VDB_SOURCES } from './marketing-counts'

export interface HomeCategory {
    /** The short name a buyer searches for. Unique over the whole section. */
    abbr: string
    full: string
    description: string
    link: { text: string; to?: string; href?: string }
}

export interface HomeCategoryGroup {
    id: string
    title: string
    /** The Vulnesis product, or products, behind the group. */
    product: string
    items: HomeCategory[]
}

const SF = { text: `See Software Factory`, to: `/features/software-factory` }
const GUARDIAN = { text: `See Guardian`, to: `/features/guardian` }
const PLATFORM = { text: `See the platform`, to: `/platform` }
const BROKER = { text: `See Access Broker`, to: `/features/access-broker` }
const NHI = { text: `Read about non-human identities`, to: `/articles/announcing-non-human-identities` }
const AI_FIREWALL = { text: `See AI Firewall`, to: `/features/ai-firewall` }
const CLOUD = { text: `See cloud security`, href: DOCS.cloudSecurity }
const SENSOR = { text: `See the sensor`, href: DOCS.sensor }

/** Three columns on a wide screen, each with its groups from top to bottom. */
export const HOME_CATEGORY_COLUMNS: HomeCategoryGroup[][] = [
    [
        {
            id: `exposure`,
            title: `Exposure and posture`,
            product: `Resolve`,
            items: [
                { abbr: `ASPM`, full: `Application Security Posture Management`, description: `One live view across every repository, scanner and environment, with an owner and business context on each finding.`, link: PLATFORM },
                { abbr: `UVM`, full: `Unified Vulnerability Management`, description: `Findings from every source, deduplicated and normalised into one prioritised queue.`, link: PLATFORM },
                { abbr: `ASOC`, full: `Application Security Orchestration and Correlation`, description: `Results from ${DOCUMENTED_TOOL_COUNT} documented security tools on one schema. Four scanners that agree become one decision.`, link: { text: `See the integrations`, to: `/integrations` } },
                { abbr: `CTEM`, full: `Continuous Threat Exposure Management`, description: `Exposure is scored against reachability and live exploit intelligence, then checked again as the intelligence moves.`, link: PLATFORM },
                { abbr: `RBVM`, full: `Risk-Based Vulnerability Management`, description: `Findings ranked by a strategy your organisation orders: malware, KEV, EPSS, Coalition ESS, CVSS, CWSS and your own scores.`, link: { text: `How risk prioritization works`, to: `/features/risk-prioritization` } },
                { abbr: `EASM`, full: `External Attack Surface Management`, description: `The routes, APIs, hosts and cloud resources that are reachable from outside, and whether any of it is exploitable.`, link: { text: `See attack surface`, to: `/features/attack-surface` } },
            ],
        },
        {
            id: `code`,
            title: `Code and supply chain`,
            product: `CLI, Package Firewall`,
            items: [
                { abbr: `AST`, full: `Application Security Testing`, description: `SAST, secrets, infrastructure as code and container scanning in one command.`, link: { text: `See SAST`, to: `/features/sast` } },
                { abbr: `SCA`, full: `Software Composition Analysis`, description: `Dependencies across 35+ ecosystems, with reachability and a safe version to move to.`, link: { text: `See SCA`, to: `/features/sca` } },
                { abbr: `SSCS`, full: `Software Supply Chain Security`, description: `Package Firewall refuses malicious, end-of-life and out-of-policy packages before they install.`, link: { text: `See Package Firewall`, to: `/features/package-firewall` } },
            ],
        },
        {
            id: `cloud`,
            title: `Cloud`,
            product: `Cloud scanner`,
            items: [
                { abbr: `CSPM`, full: `Cloud Security Posture Management`, description: `A daily sweep of your AWS accounts that names the resource, and the CVE or control it fails.`, link: CLOUD },
                { abbr: `CNAPP`, full: `Cloud-Native Application Protection Platform`, description: `Infrastructure code, container images, AWS resources and running workloads, in one queue.`, link: CLOUD },
            ],
        },
    ],
    [
        {
            id: `inventory`,
            title: `Inventory and evidence`,
            product: `Resolve`,
            items: [
                { abbr: `SBOM`, full: `Software Bill of Materials`, description: `The software in your code and on your hosts, with its vulnerabilities, end-of-life dates and safe upgrades.`, link: { text: `See SCA`, to: `/features/sca` } },
                { abbr: `CBOM`, full: `Cryptography Bill of Materials`, description: `Every algorithm, certificate and library found, classed for post-quantum (PQC) readiness and ready to report.`, link: { text: `See CBOM`, to: `/features/cbom` } },
                { abbr: `AI-BOM`, full: `AI Bill of Materials`, description: `AI agents, SDKs, models and MCP servers, found in code, on developer machines and in AI Firewall traffic.`, link: { text: `See AI-BOM`, to: `/features/ai-bom` } },
                { abbr: `GRC`, full: `Governance, Risk and Compliance`, description: `Reports for ISO 27001, PCI DSS, the EU AI Act, the Cyber Resilience Act and NIST AI RMF, from the same findings.`, link: { text: `See reporting`, to: `/features/reports` } },
            ],
        },
        {
            id: `ai`,
            title: `AI security`,
            product: `AI Firewall`,
            items: [
                { abbr: `AI TRiSM`, full: `AI Trust, Risk and Security Management`, description: `Decide which providers, models, tools and skills your teams may use, and keep a log of every decision.`, link: AI_FIREWALL },
                { abbr: `AI-SPM`, full: `AI Security Posture Management`, description: `The AI you declared beside the AI that was seen running, so undeclared use stands out.`, link: { text: `See AI features`, to: `/features/ai` } },
                { abbr: `AI gateway`, full: `One address for every model`, description: `One base URL in front of ${AI_FIREWALL_PROVIDERS} model providers, with your own keys in a vault. Prompts are never stored.`, link: AI_FIREWALL },
                { abbr: `Guardrails`, full: `AI runtime guardrails`, description: `Rules on prompts and answers: redact personal data, block secrets, catch prompt injection, hold a request for a person.`, link: AI_FIREWALL },
            ],
        },
        {
            id: `agents`,
            title: `Agents that do the work`,
            product: `Software Factory`,
            items: [
                { abbr: `AVR`, full: `Automated Vulnerability Remediation`, description: `Agents write and test the fix, then open a draft pull request with the evidence. A person approves it.`, link: SF },
                { abbr: `AI SOC`, full: `AI SOC agents and threat hunting`, description: `A Guardian trigger starts an agent that hunts through your logs and cloud, then asks a person before it writes the fix.`, link: GUARDIAN },
                { abbr: `AI agents`, full: `Agentic AI for engineering`, description: `${BELAI_BUILTIN_COUNTS.profiles} built-in agents in ${BELAI_BUILTIN_COUNTS.crews} crews for triage, review, tests, upgrades, merge conflicts and planning.`, link: SF },
            ],
        },
    ],
    [
        {
            id: `detect`,
            title: `Detection and response`,
            product: `Guardian`,
            items: [
                { abbr: `SIEM`, full: `Security Information and Event Management`, description: `AWS and Cloudflare logs beside every firewall and sensor decision, read by Sigma rules about every two minutes.`, link: GUARDIAN },
                { abbr: `SOAR`, full: `Security Orchestration, Automation and Response`, description: `A rule that fires starts a workflow: investigate, ask a person, write the fix, tell the channel.`, link: GUARDIAN },
                { abbr: `TDIR`, full: `Threat Detection, Investigation and Response`, description: `One search language from the first query to a saved rule, a trigger and the investigation it starts.`, link: GUARDIAN },
                { abbr: `TIP`, full: `Threat Intelligence Platform`, description: `${VDB_SOURCES} vulnerability, exploit and malware sources, served as an API and as STIX feeds.`, link: { text: `See the VDB`, to: `/vdb` } },
            ],
        },
        {
            id: `hosts`,
            title: `Hosts and workloads`,
            product: `Sensor provisioning`,
            items: [
                { abbr: `EDR`, full: `Endpoint Detection and Response`, description: `A Linux sensor that checks programs, lookups and connections against your rules, then reports, holds or blocks.`, link: SENSOR },
                { abbr: `XDR`, full: `Extended Detection and Response`, description: `Sensor, network, DNS, WAF and cloud audit events in one place, under one set of rules.`, link: GUARDIAN },
                { abbr: `CWPP`, full: `Cloud Workload Protection Platform`, description: `The same sensor as a sidecar, on every Kubernetes node or as a Lambda layer.`, link: SENSOR },
                { abbr: `WAAP`, full: `Web Application and API Protection`, description: `Virtual patches for flaws you cannot fix today, run by the sensor or deployed to AWS WAF.`, link: { text: `See virtual patching`, to: `/features/virtual-patching` } },
            ],
        },
        {
            id: `access`,
            title: `Access and control`,
            product: `Access Broker`,
            items: [
                { abbr: `ZTNA`, full: `Zero Trust Network Access`, description: `A sign-in, a check and a log on each request to your own apps and APIs. Clients change only the host name.`, link: BROKER },
                { abbr: `CASB`, full: `Cloud Access Security Broker`, description: `One checkpoint in front of the apps and services you add, with lists, conditions and a record of who used what.`, link: BROKER },
                { abbr: `NHI`, full: `Non-Human Identity Management`, description: `See what acts for a person and what works on its own, who answers for it, and let agents use keys they never hold.`, link: NHI },
            ],
        },
    ],
]

export const HOME_CATEGORY_COUNT = HOME_CATEGORY_COLUMNS.flat().reduce((n, g) => n + g.items.length, 0)

/** The category open in each column when the page loads, so the section shows what a row answers. */
export const HOME_CATEGORY_OPEN = [`CTEM`, `AI-BOM`, `SIEM`]

/** The group open on a phone, where the groups fold. */
export const HOME_CATEGORY_GROUP_OPEN = `agents`

export const HOME_CATEGORIES = {
    eyebrow: `One platform, ${HOME_CATEGORY_COUNT} security categories`,
    h2: `Retire the point tools and their dashboards`,
    lede: `Find the category on your shortlist, and see which part of Vulnesis covers it.`,
}
