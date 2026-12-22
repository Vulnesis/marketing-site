// The /features/guardian page and its crawler copy (the `/features/guardian` entry in
// src/ssr/pages.ts) both render from this module, so a source, a table, a template, a pack
// or an answer reads the same to people and to crawlers. The two diagrams in
// src/components/guardian-marketing/ take their geometry from here (heroLanes, loopLayout,
// loopPath), with a test, never from a component. Docs: .repo/guardian-marketing.md.
//
// Every claim is a fact from the siem repository's docs (billing.md, datasets.md, aws.md,
// cloudflare.md, dsl.md, rules.md, triggers.md, tenant-isolation.md) or from vdb-site's
// factory_templates_guardian.go. The template count on the page is GD_TEMPLATES.length,
// never a typed number; the test pins the ids to the Go test's list. Never write
// "realtime": rules run about every two minutes.

import { GUARDIAN_SMALLEST_PACK, packPriceWords } from './guardian-packs'

export const GD_PATH = `/features/guardian`

/** The window title. SeoPageLayout appends " | Vulnesis". */
export const GD_TITLE = `Guardian: the Vulnesis SIEM for AWS and Cloudflare logs`

export const GD_DESCRIPTION = `Guardian is the Vulnesis SIEM. AWS and Cloudflare logs land beside every sandbox, firewall and sensor decision, with Sigma rules about every two minutes.`

export const GD_KEYWORDS = `Guardian, SIEM, Vulnesis SIEM, AWS VPC flow logs, Route 53 Resolver query logs, CloudTrail, Cloudflare Logpush, WAF events, Sigma rules, SigmaHQ, detection engineering, indicators of compromise, security investigation agents, Software Factory, Keleustes Sandbox, Package Firewall, AI Firewall, runtime sensor, ingest pack, log ingest pricing`

// ── page copy ───────────────────────────────────────────────────────────────────────

export interface GdSectionCopy {
    id: string
    eyebrow: string
    h2: string
    lede: string
}

export const GD_HERO = {
    eyebrow: `Guardian, the Vulnesis SIEM`,
    h1: `Your AWS and Cloudflare logs land in the same tables as every Vulnesis decision`,
    lede: `Keleustes Sandbox egress, firewall and runtime sensor decisions are already rows in Guardian. Add your VPC flow logs, Route 53 queries, CloudTrail and Cloudflare logs beside them, and let Sigma rules read everything about every two minutes. A fired trigger starts a Software Factory investigation on a Keleustes Sandbox; after a person approves, the fix is written as a draft pull request when the resource is in code.`,

    /** What a buyer needs, beside the buy button: the plan and the smallest pack's price, from guardian-packs.ts. */
    requires: `Business plan plus an ingest pack from ${packPriceWords(GUARDIAN_SMALLEST_PACK.priceCents)} a month. Enterprise is quoted.`,
}

export const GD_SECTIONS: Record<string, GdSectionCopy> = {
    already: {
        id: `already`,
        eyebrow: `Already in your tables`,
        h2: `Every Vulnesis decision is already a row`,
        lede: `Before you send a log line, Guardian holds the decisions the rest of the Resolve Platform made about your estate.`,
    },
    sources: {
        id: `sources`,
        eyebrow: `Your own logs`,
        h2: `Your AWS and Cloudflare logs land beside them`,
        lede: `One CloudFormation stack and a set of Logpush jobs, both launched from the Resolve Platform. Guardian holds no AWS credentials for ingest and forgets your Cloudflare token once the jobs exist.`,
    },
    detect: {
        id: `detect`,
        eyebrow: `Search and rules`,
        h2: `Search in one editor, then let rules run about every two minutes`,
        lede: `The search language and Sigma share one editor and translate both ways, so the search you refine becomes the rule that watches for it.`,
    },
    workflows: {
        id: `workflows`,
        eyebrow: `From alert to draft pull request`,
        h2: `A fired trigger starts a Software Factory workflow`,
        lede: `The Guardian templates ship in Software Factory: investigate on a Keleustes Sandbox with read-only cloud access, ask a person, write the fix.`,
    },
    trust: {
        id: `trust`,
        eyebrow: `What an agent can and cannot do`,
        h2: `Agents only read, and a person approves every change`,
        lede: `The parts of Guardian that touch your accounts only read, and the part that writes waits for you.`,
    },
    packs: {
        id: `packs`,
        eyebrow: `Packaging`,
        h2: `Three ingest packs, bought where the logs are connected`,
        lede: `Guardian is an add-on to the Business or Enterprise plan, sold as a monthly ingest pack. Rows from Vulnesis's own producers do not count against it.`,
    },
    faq: {
        id: `faq`,
        eyebrow: `Questions`,
        h2: `Questions teams ask before they connect a log`,
        lede: ``,
    },
}

export const GD_CTA = {
    h2: `Start with the rows Vulnesis already holds for you`,
    body: `A demo opens Guardian on the sandbox egress and firewall rows your organisation already has, connects one AWS region or one Cloudflare zone, and runs a trigger's dry run over the last 24 hours. Nothing is applied to your account by an agent.`,
}

export interface GdPart {
    title: string
    body: string
}

/** The h3s the page and the crawler copy both draw, keyed by where they sit. */
export const GD_SUBHEADS = {
    aws: `AWS`,
    cloudflare: `Cloudflare`,
    tables: `Seven tables`,
    search: `The search language`,
    ruleSources: `Where rules come from`,
    alerts: `Where an alert goes`,
    levers: `A trigger's levers`,
} as const

/** The line above the destination marks; the crawler copy follows it with the labels. */
export const GD_ALERTS_LEDE = `To any messaging connection, or by email:`

export interface GdLink {
    text: string
    to: string
}

// ── already in your tables ──────────────────────────────────────────────────────────

export type GdTableName = `net_events` | `dns_events` | `waf_events` | `http_events` | `cloud_audit` | `product_events` | `ioc_indicators`

export interface GdProducer {
    id: string
    product: string

    /** The table or tables datasets.md lists the producer under. */
    tables: GdTableName[]
    body: string
    link: GdLink
}

export const GD_PRODUCERS: GdProducer[] = [
    {
        id: `pix`,
        product: `Keleustes Sandbox`,
        tables: [`net_events`],
        body: `Every sandbox's egress decisions, allowed or refused, with source pix.`,
        link: { text: `Keleustes Sandbox`, to: `/features/keleustes-sandbox` },
    },
    {
        id: `package-firewall`,
        product: `Package Firewall`,
        tables: [`product_events`],
        body: `Each install-time decision the firewall made on a package.`,
        link: { text: `Package Firewall`, to: `/features/package-firewall` },
    },
    {
        id: `ai-firewall`,
        product: `AI Firewall`,
        tables: [`product_events`],
        body: `Each decision on a model call or a held capability.`,
        link: { text: `AI Firewall`, to: `/features/ai-firewall` },
    },
    {
        id: `sensor`,
        product: `Runtime sensor`,
        tables: [`dns_events`, `net_events`],
        body: `The DNS guard's and the egress proxy's decisions on your workloads, sent with vulnesis-sensor --forward siem.`,
        link: { text: `Runtime sensors`, to: `/resolve/sensor` },
    },
    {
        id: `api`,
        product: `Vulnesis API`,
        tables: [`http_events`],
        body: `The access log of your organisation's calls to the Vulnesis API.`,
        link: { text: `Vulnesis API`, to: `/vdb` },
    },
]

export const GD_PRODUCERS_CLOSE = `Internal producers (the sandboxes, the firewalls, the sensor and the Vulnesis API) are not counted against the pack.`

// ── your own logs ───────────────────────────────────────────────────────────────────

export const GD_AWS: GdPart[] = [
    { title: `VPC flow logs`, body: `All VPCs or the ones you list, at 60 s aggregation, through Firehose.` },
    { title: `Route 53 Resolver query logs`, body: `Every query your VPCs resolve, with the answers.` },
    { title: `CloudTrail management events`, body: `Management write events, through an EventBridge rule, while a trail logs them. Read-only calls do not reach EventBridge.` },
    { title: `Within seconds`, body: `Firehose buffers 0 s and 1 MB, so a record leaves your account within seconds.` },
    { title: `Failed batches kept 14 days`, body: `In a bucket in your account.` },
]

export const GD_CLOUDFLARE: GdPart[] = [
    { title: `Logpush jobs with an HTTP destination`, body: `Created from the integrations page with a token Guardian checks and then forgets, or create them yourself with the destination string the page shows.` },
    { title: `Zone datasets`, body: `firewall_events, dns_logs and http_requests (sampled on request).` },
    { title: `Account datasets`, body: `gateway_dns, gateway_network, dns_firewall_logs, network_analytics_logs, audit_logs_v2 and workers_trace_events.` },
    { title: `Cloudflare's own limits`, body: `Cloudflare allows four Logpush jobs per zone, and which datasets your account can push depends on its Cloudflare plan.` },
]

export interface GdTable {
    name: GdTableName
    holds: string
}

export const GD_TABLES: GdTable[] = [
    { name: `net_events`, holds: `flow records and connection decisions` },
    { name: `dns_events`, holds: `DNS queries` },
    { name: `waf_events`, holds: `WAF matches` },
    { name: `http_events`, holds: `HTTP requests` },
    { name: `cloud_audit`, holds: `control-plane changes` },
    { name: `product_events`, holds: `product decisions and audit` },
    { name: `ioc_indicators`, holds: `the daily indicator snapshot from Vulnesis VDB` },
]

export const GD_ROW_NOTE = `Every row carries the tenant, the event time, the ingest time, a minted event id, the source, the host and the raw fields, and IPv4 columns carry integer companions so a CIDR match is a BETWEEN.`

// ── search and rules ────────────────────────────────────────────────────────────────

/** The dsl.md example shortened: one suffix and the max(ts) aggregate removed, without its project and limit stages. Every stage and operator is from that file. */
export const GD_SEARCH_SAMPLE = [
    `dns_events`,
    `| where qname endswith ('.duckdns.org', '.no-ip.org') and src_ip in 10.0.0.0/8`,
    `| stats count() as hits, dc(src_ip) as sources by qname, host`,
    `| where hits >= 5`,
    `| sort -hits`,
]

export const GD_SEARCH_CAPTION = `Show SQL prints the statement Guardian runs, with your tenant's scope already in it.`

export const GD_SEARCH: GdPart[] = [
    { title: `Stages`, body: `table | where | stats | timechart | sort | limit, plus join ioc_indicators to keep rows on the indicator list.` },
    { title: `Predicates`, body: `contains, startswith, in (list), and IPv4 CIDR with in 10.0.0.0/8.` },
    { title: `Saved searches`, body: `500 per organisation, and a saved search becomes a rule, a trigger or a scheduled send.` },
    { title: `Window and retention`, body: `A search reads at most 30 days, and retention is 31 days on every pack.` },
]

export const GD_RULE_SOURCES: GdPart[] = [
    { title: `Sigma rules you write`, body: `In the editor, in the search language or in Sigma.` },
    { title: `Uploaded files`, body: `Your existing Sigma YAML, as it is.` },
    { title: `SigmaHQ`, body: `For the mapped logsources, imported weekly.` },
    { title: `Vulnesis Countermeasures`, body: `By reference, recompiled when the body changes and keeping your suppressions.` },
    { title: `Indicator rules`, body: `ioc-dns and ioc-net join dns_events or net_events against ioc_indicators.` },
]

export const GD_RULE_CADENCE = `Each rule is a scheduled query over your tenant's rows, run about every two minutes and deduplicated per row and per group, so the next sweep repeats nothing. The levers are a threshold (count, window, group by), suppressions written into the rule, a quiet period, a per-run cap and the interval.`

export type GdDestinationId = `slack` | `teams` | `google_chat` | `discord` | `jira` | `github` | `webhook` | `email`

export interface GdDestination {
    id: GdDestinationId
    label: string
}

export const GD_ALERT_DESTINATIONS: GdDestination[] = [
    { id: `slack`, label: `Slack` },
    { id: `teams`, label: `Microsoft Teams` },
    { id: `google_chat`, label: `Google Chat` },
    { id: `discord`, label: `Discord` },
    { id: `jira`, label: `Jira` },
    { id: `github`, label: `GitHub Issues` },
    { id: `webhook`, label: `Signed webhooks` },
    { id: `email`, label: `Email` },
]

export const GD_SENDS_NOTE = `A scheduled send delivers a saved search as a table and chart, a link to the search and, on email, a CSV, hourly to monthly, skipped when empty or sent as an all-clear.`

// ── workflows ───────────────────────────────────────────────────────────────────────

export const GD_TRIGGER_LEVERS: GdPart[] = [
    { title: `At least N rows`, body: `In a window, counted per field.` },
    { title: `A cooldown per group`, body: `The same group does not fire again until it ends.` },
    { title: `At most N fires per hour`, body: `For the trigger as a whole.` },
    { title: `Business hours`, body: `In a time zone, or outside them.` },
    { title: `Rows as context`, body: `Capped, with the columns you choose.` },
    { title: `A dry run`, body: `Over the last 24 hours, shows how often it would have fired.` },
    { title: `No rows, no fire`, body: `A query that returns no rows never fires.` },
]

export const GD_TRIGGER_DESTINATIONS = `A trigger fires into a Software Factory workflow (a FactorySourceEvent with source siem), a messaging connection, or email.`

export type GdTemplateGroup = `aws` | `cloudflare` | `vulnetix`

export interface GdTemplate {

    /** The template id in vdb-site's factory_templates_guardian.go. */
    id: string
    group: GdTemplateGroup

    /** The Go template's Name with the "Guardian: " prefix removed. */
    name: string

    /** The name without its provider, for the chip under a group header. */
    short: string

    /** Only the Keleustes Sandbox egress template, which does not use the investigator or the remediator. */
    note?: string
}

export const GD_TEMPLATE_GROUPS: { id: GdTemplateGroup; title: string }[] = [
    { id: `aws`, title: `AWS` },
    { id: `cloudflare`, title: `Cloudflare` },
    { id: `vulnetix`, title: `Vulnesis and any source` },
]

export const GD_TEMPLATES: GdTemplate[] = [
    { id: `guardian-aws-net-egress`, group: `aws`, name: `AWS egress to a new or flagged destination`, short: `Egress to a new or flagged destination` },
    { id: `guardian-aws-net-lateral`, group: `aws`, name: `AWS lateral movement inside a VPC`, short: `Lateral movement inside a VPC` },
    { id: `guardian-aws-net-exposure`, group: `aws`, name: `AWS admin or database port open to the internet`, short: `Admin or database port open to the internet` },
    { id: `guardian-aws-dns-ioc`, group: `aws`, name: `AWS DNS query for an indicator`, short: `DNS query for an indicator` },
    { id: `guardian-aws-dns-dga`, group: `aws`, name: `AWS NXDOMAIN burst or generated names`, short: `NXDOMAIN burst or generated names` },
    { id: `guardian-aws-audit-tamper`, group: `aws`, name: `AWS logging or detection turned off`, short: `Logging or detection turned off` },
    { id: `guardian-aws-audit-exposure`, group: `aws`, name: `AWS resource made public`, short: `Resource made public` },
    { id: `guardian-aws-audit-identity`, group: `aws`, name: `AWS risky identity activity`, short: `Risky identity activity` },
    { id: `guardian-aws-waf-spike`, group: `aws`, name: `AWS WAF block spike`, short: `WAF block spike` },
    { id: `guardian-cf-waf-spike`, group: `cloudflare`, name: `Cloudflare WAF block spike`, short: `WAF block spike` },
    { id: `guardian-cf-waf-cve`, group: `cloudflare`, name: `Cloudflare managed rule names a CVE`, short: `Managed rule names a CVE` },
    { id: `guardian-cf-http-stuffing`, group: `cloudflare`, name: `Cloudflare credential stuffing on a login path`, short: `Credential stuffing on a login path` },
    { id: `guardian-cf-dns-ioc`, group: `cloudflare`, name: `Cloudflare DNS query for an indicator`, short: `DNS query for an indicator` },
    { id: `guardian-cf-net-newdest`, group: `cloudflare`, name: `Cloudflare new external destination`, short: `New external destination` },
    { id: `guardian-cf-audit-change`, group: `cloudflare`, name: `Cloudflare risky account change`, short: `Risky account change` },
    {
        id: `guardian-sandbox-egress`,
        group: `vulnetix`,
        name: `Keleustes Sandbox egress`,
        short: `Keleustes Sandbox egress`,
        note: `Hands the rows to belai:egress-reviewer, which files a ticket for an allow or deny rule a person confirms in the Resolve Platform. No investigator, no remediator.`,
    },
    { id: `guardian-ioc-anywhere`, group: `vulnetix`, name: `indicator seen anywhere`, short: `Indicator seen anywhere` },
]

export const templatesIn = (group: GdTemplateGroup): GdTemplate[] => GD_TEMPLATES.filter(t => t.group === group)

export const GD_INVESTIGATORS = [`belai:guardian-aws-investigator`, `belai:guardian-cloudflare-investigator`] as const
export const GD_REMEDIATOR = `belai:guardian-remediator`

/** The investigator's verdict words, from guardianInvestigateTail in the Go file. */
export const GD_VERDICTS = [`benign`, `needs_change`, `incident`] as const

export const GD_DECISION = {
    name: `needs_remediation`,
    question: `Does the investigation propose a change to the estate?`,
    outcomes: [`remediate`, `no_change`] as const,
}

export const GD_CHAIN = `The investigator writes what happened, the evidence and a verdict of benign, needs_change or incident. A person approves before belai:guardian-remediator writes anything; a benign fire still notifies and files the card.`

// ── trust ───────────────────────────────────────────────────────────────────────────

export interface GdTrustItem extends GdPart {
    glyph: string
}

export const GD_TRUST: GdTrustItem[] = [
    { glyph: `⊙`, title: `Reads only`, body: `Investigators read through an AWS read-only role you deploy as a second, optional stack, or a Cloudflare API token you chose to keep in the vault.` },
    { glyph: `⊘`, title: `Nothing applied by an agent`, body: `An agent proposes the change; a person approves it before anything reaches a cloud account.` },
    { glyph: `¶`, title: `Every claim cites its source`, body: `The documentation page the agent fetched or the command it ran, and anything unverified is written as "not verified".` },
    { glyph: `⊡`, title: `Your tenant from the token`, body: `The tenant comes from the verified identity or the ingest token, never from input.` },
    { glyph: `▣`, title: `A scope the query cannot reach`, body: `Every query is wrapped in a per-tenant CTE the query text cannot reach.` },
    { glyph: `◷`, title: `Checked every hour`, body: `An hourly self-test asks for one tenant's row as a different tenant, on production data, and mails a platform alert on any cross-tenant row.` },
    { glyph: `∴`, title: `No credentials for ingest`, body: `Guardian holds no AWS credentials for ingest and forgets your Cloudflare token once the jobs exist (you choose whether the vault keeps it for investigations).` },
]

// ── packs ───────────────────────────────────────────────────────────────────────────

export interface GdPack {
    id: string
    name: string
    ingestPerDay: string
    pricePerMonth: string
    queryBudgetPerDay: string
    rules: number
    triggers: number
    sends: number
}

/** billing.md "Packs", 2026-10-31. */
export const GD_PACKS: GdPack[] = [
    { id: `guardian_5`, name: `Guardian 5`, ingestPerDay: `5 GB a day`, pricePerMonth: `$599 a month`, queryBudgetPerDay: `50 GiB`, rules: 50, triggers: 25, sends: 25 },
    { id: `guardian_25`, name: `Guardian 25`, ingestPerDay: `25 GB a day`, pricePerMonth: `$2,490 a month`, queryBudgetPerDay: `250 GiB`, rules: 200, triggers: 100, sends: 100 },
    { id: `guardian_100`, name: `Guardian 100`, ingestPerDay: `100 GB a day`, pricePerMonth: `$8,900 a month`, queryBudgetPerDay: `1 TiB`, rules: 500, triggers: 250, sends: 250 },
]

export const GD_ENTERPRISE_LINE = `Enterprise is by quote.`

export const GD_CAP_LINE = `You are told at 80% and 100% of the day's cap, and past 150% ingest is refused with a 429 so the sender keeps the batch.`

/** billing.md paragraph 3, kept to the figures there. */
export const GD_COMPARISON = `Against vendor list prices in October 2026, Sumo Logic Cloud SIEM charges 40 Flex credits per GB ingested (about $6 per GB at $0.15 a credit) and Datadog Cloud SIEM $5 per GB analyzed plus $0.10 per GB of log ingest. Guardian 5 works out to about $4.00 per GB and Guardian 100 to about $2.97, over a 30-day month at the full cap.`

// `buy=guardian` opens the pack picker on the log source, as the pricing card does.
export const GD_BUY_LINK: GdLink = { text: `Start Guardian under Log sources`, to: `/resolve/integrations?category=logs&buy=guardian` }

/** The trust section's pointer, one sentence with a link rather than a row. */
export const GD_TRUST_POINTERS = {
    before: `People approve in`,
    factory: { text: `Software Factory`, to: `/features/software-factory` },
    after: `, where the run trace and the evidence are the record.`,
}

// ── cross-references ────────────────────────────────────────────────────────────────

export interface GdXref extends GdLink {
    id: string

    /** The sections the link is drawn in. */
    where: string[]
    line: string
}

export const GD_XREFS: GdXref[] = [
    {
        id: `pix-sandbox`,
        text: `Keleustes Sandbox`,
        to: `/features/keleustes-sandbox`,
        where: [`already`],
        line: `Every sandbox's egress decisions are already a Guardian source, in net_events with source pix. The Guardian investigators run on a Keleustes Sandbox, behind its controlled egress and the AI Firewall and Package Firewall gates.`,
    },
    {
        id: `package-firewall`,
        text: `Package Firewall`,
        to: `/features/package-firewall`,
        where: [`already`],
        line: `Package Firewall decisions arrive as product_events. A firewall review ticket and a Guardian alert can start the same kind of workflow.`,
    },
    {
        id: `ai-firewall`,
        text: `AI Firewall`,
        to: `/features/ai-firewall`,
        where: [`already`],
        line: `AI Firewall decisions arrive as product_events, so a held capability and a sandbox egress refusal sit in the same table and the same rules read both.`,
    },
    {
        id: `runtime`,
        text: `Runtime sensors`,
        to: `/resolve/sensor`,
        where: [`already`],
        line: `The sensor runs in EC2, EMR, EKS, ECS and Lambda workloads, applies your virtual patches and countermeasures, and holds a match in guard mode until a person decides. Its decisions reach Guardian with vulnesis-sensor --forward siem.`,
    },
    {
        id: `compute`,
        text: `Cloud scanning`,
        to: `/resolve/runtime`,
        where: [`sources`],
        line: `The compute pass finds what is running in a connected AWS account, grouped by resource family. Guardian's AWS stack is a second, separate stack you launch.`,
    },
    {
        id: `countermeasures`,
        text: `Countermeasures`,
        to: `/features/countermeasures`,
        where: [`detect`],
        line: `Countermeasures builds Sigma, YARA, STIX 2.1 and OpenIOC from real exploits for your vulnerabilities. A Countermeasure Sigma rule is enabled in Guardian by reference and recompiled when its body changes.`,
    },
    {
        id: `vdb`,
        text: `Vulnerability database`,
        to: `/vdb`,
        where: [`detect`],
        line: `ioc_indicators is a daily snapshot of Vulnesis VDB's indicators, so any log joins against them.`,
    },
    {
        id: `software-factory`,
        text: `Software Factory`,
        to: `/features/software-factory`,
        where: [`workflows`],
        line: `The Guardian templates are Software Factory templates and the agents are built-in Belai profiles. People approve, and the output is a draft pull request with its run trace and evidence.`,
    },
    {
        id: `crews`,
        text: `Agents and crews`,
        to: `/features/software-factory#crews`,
        where: [`workflows`],
        line: `The investigators and the remediator are built-in Belai agents, listed with the rest of the fleet.`,
    },
    {
        id: `virtual-patching`,
        text: `Virtual Patching`,
        to: `/features/virtual-patching`,
        where: [`workflows`],
        line: `Blocking rules for Snort, Suricata, ModSecurity, nginx, AWS WAF, Cloudflare WAF and layer 7. When a Cloudflare managed rule names a CVE, the template proposes the matching Cloudflare WAF virtual patch as a custom rule and the upgrade to the fixed version Vulnesis names.`,
    },
    {
        id: `pricing`,
        text: `Pricing`,
        to: `/pricing`,
        where: [`packs`],
        line: `Pack prices and the plans Guardian attaches to are on the pricing page.`,
    },
    {
        id: `log-sources`,
        text: GD_BUY_LINK.text,
        to: GD_BUY_LINK.to,
        where: [`packs`],
        line: `You buy a pack and connect Cloudflare on the Integrations page under Log sources; the AWS stack's launch link and your ingest tokens are on Guardian Sources.`,
    },
]

export const xrefsIn = (section: string): GdXref[] => GD_XREFS.filter(x => x.where.includes(section))

export const xref = (id: string): GdXref => GD_XREFS.find(x => x.id === id) ?? GD_XREFS[0]

// ── FAQ ─────────────────────────────────────────────────────────────────────────────

export interface GdFaq {
    q: string
    a: string
}

export const GD_FAQ: GdFaq[] = [
    {
        q: `Do I need to send logs before Guardian shows anything?`,
        a: `No. For an organisation with Guardian, Keleustes Sandbox egress, Package Firewall and AI Firewall decisions, the runtime sensor's DNS guard and egress proxy, and the Vulnesis API access log are already rows, and they are not counted against the ingest pack.`,
    },
    {
        q: `How long does a record take to become an alert?`,
        a: `Firehose buffers 0 s and 1 MB, so a record leaves your account within seconds. Rules run about every two minutes and read up to two minutes behind now, so a record is read a few minutes after it lands, and a row alerts once.`,
    },
    {
        q: `What does Guardian need in my AWS or Cloudflare account?`,
        a: `For AWS, one CloudFormation stack from the launch link: Firehose streams with your ingest token as the access key, flow logs, Resolver query logging and an EventBridge rule for CloudTrail management write events. Guardian holds no AWS credentials. For Cloudflare, Logpush jobs the integrations page creates with a token it checks and then forgets, or jobs you create with the destination string the page shows. The read-only investigation role is a second, optional stack.`,
    },
    {
        q: `Which Cloudflare datasets can I send?`,
        a: `Per zone: firewall_events, dns_logs and http_requests (sampled on request). Per account: gateway_dns, gateway_network, dns_firewall_logs, network_analytics_logs, audit_logs_v2 and workers_trace_events. Cloudflare allows four jobs per zone, and which datasets an account can push depends on its Cloudflare plan, and the integrations page names each dataset Cloudflare refused for your account.`,
    },
    {
        q: `Can I keep using my own Sigma rules?`,
        a: `Yes. Upload your files, pick from the SigmaHQ import for the mapped logsources, refreshed weekly, or enable a Vulnesis Countermeasure by reference. The editor shows the same detection in the search language and in Sigma, and a suppression is written into the rule, so a Countermeasure keeps your suppressions when its body changes.`,
    },
    {
        q: `Can an agent change my cloud account?`,
        a: `No. The investigators read through an AWS read-only role you deploy or a Cloudflare API token you chose to keep in the vault, and nothing is applied to a cloud account by an agent. After a person approves, the remediator writes the change as a draft pull request when the resource is managed in a connected repository; otherwise the exact commands, with their blast radius, go in the ticket.`,
    },
    {
        q: `What happens when I send more than my pack allows?`,
        a: `You are told at 80% and at 100% of the day's cap. Past 150%, ingest is refused with a 429 until the day ends, so the sender keeps the batch: Firehose parks it in the error bucket in your account for 14 days, and Logpush retries and then marks the job failing in your Cloudflare dashboard. Nothing is dropped without you knowing.`,
    },
]

// ── the hero line: lanes into seven tables ──────────────────────────────────────────
//
// Each lane is a producer or a customer log and ends at the table datasets.md assigns it.
// The Vulnesis lanes are lit before a customer connects anything; the customer lanes are
// dashed until the visitor presses "After". The ioc lane is the daily VDB snapshot.

export type GdLaneKind = `vulnetix` | `aws` | `cloudflare` | `vdb`

export interface GdLane {
    id: string
    kind: GdLaneKind
    label: string
    table: GdTableName
}

export const GD_LANES: GdLane[] = [
    { id: `pix`, kind: `vulnetix`, label: `Keleustes Sandbox egress`, table: `net_events` },
    { id: `package-firewall`, kind: `vulnetix`, label: `Package Firewall`, table: `product_events` },
    { id: `ai-firewall`, kind: `vulnetix`, label: `AI Firewall`, table: `product_events` },
    { id: `sensor-dns`, kind: `vulnetix`, label: `Sensor DNS guard`, table: `dns_events` },
    { id: `sensor-egress`, kind: `vulnetix`, label: `Sensor egress proxy`, table: `net_events` },
    { id: `api`, kind: `vulnetix`, label: `Vulnesis API log`, table: `http_events` },
    { id: `aws-flow`, kind: `aws`, label: `VPC flow logs`, table: `net_events` },
    { id: `aws-dns`, kind: `aws`, label: `Route 53 queries`, table: `dns_events` },
    { id: `aws-cloudtrail`, kind: `aws`, label: `CloudTrail events`, table: `cloud_audit` },
    { id: `cf-waf`, kind: `cloudflare`, label: `WAF events`, table: `waf_events` },
    { id: `cf-dns`, kind: `cloudflare`, label: `DNS, Gateway DNS`, table: `dns_events` },
    { id: `cf-net`, kind: `cloudflare`, label: `Gateway network`, table: `net_events` },
    { id: `cf-http`, kind: `cloudflare`, label: `HTTP requests`, table: `http_events` },
    { id: `cf-audit`, kind: `cloudflare`, label: `Audit log`, table: `cloud_audit` },
    { id: `ioc`, kind: `vdb`, label: `VDB indicators, daily`, table: `ioc_indicators` },
]

export const GD_LANE_GROUPS: { kind: GdLaneKind; title: string }[] = [
    { kind: `vulnetix`, title: `Already rows` },
    { kind: `aws`, title: `Your AWS` },
    { kind: `cloudflare`, title: `Your Cloudflare` },
    { kind: `vdb`, title: `Vulnesis VDB` },
]

export const GD_EXITS = [
    { id: `messaging`, lines: [`Alert to`, `messaging`] },
    { id: `workflow`, lines: [`Trigger starts`, `a workflow`] },
    { id: `send`, lines: [`Scheduled`, `send`] },
] as const

export const GD_TICK_LABEL = `rules read every row, about every two minutes`

export const GD_HERO_ARIA = `Guardian takes Keleustes Sandbox egress, Package Firewall, AI Firewall, runtime sensor and Vulnesis API rows, plus your AWS and Cloudflare logs, into seven tables that rules read about every two minutes, and sends alerts to messaging, triggers into a workflow and scheduled sends.`

export interface GdPoint {
    x: number
    y: number
}

export type GdLayoutKind = `wide` | `tall`

export interface GdPlacedLane extends GdLane {

    /** Where the lane starts, at the right edge of its label. */
    start: GdPoint

    /** The SVG path from the start, along the lane, bending into the table. */
    d: string
}

export interface GdPlacedTable extends GdTable {
    x: number
    y: number
    w: number
    h: number
}

export interface GdHeroLayout {
    kind: GdLayoutKind
    width: number
    height: number
    lanes: GdPlacedLane[]
    groups: { kind: GdLaneKind; title: string; y: number }[]
    tables: GdPlacedTable[]

    /** The table block, which the rule tick sweeps across. */
    block: { x: number; y: number; w: number; h: number }
    tick: { label: GdPoint }
    exits: { id: string; lines: readonly string[]; d: string; at: GdPoint }[]
}

const LANE_STEP = 26
const GROUP_GAP = 42

/** The lanes, grouped and spaced, with the y of each group's title. */
const laneRows = (top: number): { lanes: { lane: GdLane; y: number }[]; groups: { kind: GdLaneKind; title: string; y: number }[] } => {
    const lanes: { lane: GdLane; y: number }[] = []
    const groups: { kind: GdLaneKind; title: string; y: number }[] = []
    let y = top

    for (const g of GD_LANE_GROUPS) {
        groups.push({ ...g, y })
        y += 18
        for (const lane of GD_LANES.filter(l => l.kind === g.kind)) {
            lanes.push({ lane, y })
            y += LANE_STEP
        }
        y += GROUP_GAP - LANE_STEP
    }

    return { lanes, groups }
}

export const heroLanes = (kind: GdLayoutKind): GdHeroLayout => {
    const wide = kind === `wide`
    const width = wide ? 760 : 340
    const startX = wide ? 190 : 150
    const bendX = wide ? 262 : 196
    const rows = laneRows(wide ? 40 : 46)
    const lastLaneY = rows.lanes[rows.lanes.length - 1].y

    // The table block spans the lanes, so the last lane bends into the block, never below it.
    const block = wide ? { x: 372, y: 40, w: 136, h: lastLaneY + 22 - 40 } : { x: 212, y: 40, w: 120, h: lastLaneY + 22 - 40 }
    const tableH = wide ? 36 : 30
    const tableStep = block.h / GD_TABLES.length
    const firstTable = block.y + tableStep / 2
    const tables: GdPlacedTable[] = GD_TABLES.map((t, i) => ({ ...t, x: block.x, y: Math.round(firstTable + i * tableStep - tableH / 2), w: block.w, h: tableH }))

    const lanes: GdPlacedLane[] = rows.lanes.map(({ lane, y }) => {
        const t = tables.find(x => x.name === lane.table) ?? tables[0]
        const ty = t.y + t.h / 2
        const c1 = bendX + (block.x - bendX) * 0.55

        return { ...lane, start: { x: startX, y }, d: `M ${startX} ${y} H ${bendX} C ${c1} ${y}, ${c1} ${ty}, ${block.x} ${ty}` }
    })

    const mid = block.y + block.h / 2
    const right = block.x + block.w

    const exits = wide
        ? GD_EXITS.map((e, i) => {
            const ey = mid + (i - 1) * 120
            const at = { x: 600, y: ey }

            return { id: e.id, lines: e.lines, at, d: `M ${right} ${mid} C ${right + 40} ${mid}, ${right + 30} ${ey}, ${at.x - 18} ${ey}` }
        })
        : GD_EXITS.map((e, i) => {
            const ex = 60 + i * 110
            const from = { x: block.x + block.w / 2, y: block.y + block.h }
            const at = { x: ex, y: from.y + 70 }

            return { id: e.id, lines: e.lines, at, d: `M ${from.x} ${from.y} C ${from.x} ${from.y + 36}, ${ex} ${from.y + 20}, ${ex} ${at.y - 18}` }
        })

    const height = wide ? block.y + block.h + 40 : block.y + block.h + 150

    return {
        kind,
        width,
        height,
        lanes,
        groups: rows.groups,
        tables,
        block,
        tick: { label: wide ? { x: block.x + block.w / 2, y: height - 14 } : { x: width / 2, y: height - 8 } },
        exits,
    }
}

// ── the investigation loop ──────────────────────────────────────────────────────────
//
// The shape of the vdb-site graph: a rule tick, the trigger's counter gate, the fire as a
// FactorySourceEvent, the investigator on a Keleustes Sandbox with a one-way valve to the cloud
// account, the needs_remediation decision, the person's gate, the remediator and its two
// exits, then notify and the card, whose rows land back in product_events and close the ring.

export type LoopOutcome = typeof GD_DECISION.outcomes[number]

export type LoopStationId = `rule` | `gate` | `fire` | `investigator` | `decision` | `approval` | `remediator` | `output` | `notify` | `card`

export interface LoopStation {
    id: LoopStationId
    label: string
    sub: string

    /** The person's gate is drawn with a person; the decision as a diamond. */
    shape: `node` | `person` | `diamond` | `gate`
}

export const LOOP_STATIONS: LoopStation[] = [
    { id: `rule`, label: `Rule tick`, sub: `every two minutes`, shape: `node` },
    { id: `gate`, label: `Trigger levers`, sub: `at least N rows`, shape: `gate` },
    { id: `fire`, label: `Fire`, sub: `source siem`, shape: `node` },
    { id: `investigator`, label: `Investigator`, sub: `on a sandbox`, shape: `node` },
    { id: `decision`, label: `needs_remediation`, sub: `change needed?`, shape: `diamond` },
    { id: `approval`, label: `A person approves`, sub: `the remediation`, shape: `person` },
    { id: `remediator`, label: `Remediator`, sub: `writes the fix`, shape: `node` },
    { id: `output`, label: `Draft pull request`, sub: `PR or commands`, shape: `node` },
    { id: `notify`, label: `Notify`, sub: `on the card`, shape: `node` },
    { id: `card`, label: `Card`, sub: `to product_events`, shape: `node` },
]

export const loopStation = (id: LoopStationId): LoopStation => LOOP_STATIONS.find(s => s.id === id) ?? LOOP_STATIONS[0]

/** The stations a packet passes for an outcome; only remediate includes the approval and the remediator. */
export const loopPath = (outcome: LoopOutcome): LoopStationId[] => (outcome === `remediate`
    ? [`rule`, `gate`, `fire`, `investigator`, `decision`, `approval`, `remediator`, `output`, `notify`, `card`]
    : [`rule`, `gate`, `fire`, `investigator`, `decision`, `notify`, `card`])

export const LOOP_OUTCOME_WORDS: Record<LoopOutcome, { label: string; readout: string }> = {
    remediate: {
        label: `Remediate`,
        readout: `The investigation proposes a change. A person approves it, belai:guardian-remediator writes it as a draft pull request when the resource is managed in a connected repository, otherwise the exact commands, with their blast radius, go in the ticket, and the run notifies and files the card.`,
    },
    no_change: {
        label: `No change`,
        readout: `The investigation proposes no change. The run skips the approval and the remediation, still notifies, and files the card, so a benign fire is on record.`,
    },
}

export const GD_LOOP_ARIA = `A Guardian trigger fires into a Software Factory workflow: an investigator on a Keleustes Sandbox reads the cloud account, a decision asks whether to change anything, a person approves, and the remediator writes a draft pull request or the commands with their blast radius, with the run's card recorded back in Guardian.`

export interface LoopPlacedStation extends LoopStation, GdPoint {}

/** Where an edge's word sits, centred; rotate is -90 when it runs along a vertical edge. */
export interface LoopEdgeLabel extends GdPoint {
    rotate: number
}

export interface LoopLayout {
    kind: GdLayoutKind
    width: number
    height: number
    stations: LoopPlacedStation[]

    /** The sandbox outline around the investigator. */
    sandbox: { x: number; y: number; w: number; h: number }

    /** The customer's cloud account, read through the one-way valve. */
    cloud: { x: number; y: number; w: number; h: number }

    /** The no_change chord from the decision to notify. */
    chord: string

    /** The return from the card to the rule tick through product_events. */
    ring: string
    ringLabel: LoopEdgeLabel

    /** The decision's two exits, named on the edge they take. */
    labels: Record<LoopOutcome, LoopEdgeLabel>
}

const place = (points: Record<LoopStationId, GdPoint>): LoopPlacedStation[] => LOOP_STATIONS.map(s => ({ ...s, ...points[s.id] }))

export const loopLayout = (kind: GdLayoutKind): LoopLayout => {
    if (kind === `wide`) {
        const stations = place({
            rule: { x: 90, y: 130 },
            gate: { x: 210, y: 70 },
            fire: { x: 330, y: 70 },
            investigator: { x: 450, y: 70 },
            decision: { x: 560, y: 190 },
            approval: { x: 560, y: 310 },
            remediator: { x: 450, y: 400 },
            output: { x: 330, y: 400 },
            notify: { x: 210, y: 400 },
            card: { x: 90, y: 400 },
        })

        return {
            kind,
            width: 680,
            height: 470,
            stations,
            sandbox: { x: 396, y: 22, w: 108, h: 72 },
            cloud: { x: 588, y: 34, w: 84, h: 68 },
            chord: `M 560 190 C 520 260, 320 250, 210 400`,
            ring: `M 90 400 L 90 130`,
            ringLabel: { x: 70, y: 265, rotate: -90 },
            labels: { remediate: { x: 606, y: 254, rotate: 0 }, no_change: { x: 404, y: 246, rotate: 0 } },
        }
    }

    const stations = place({
        rule: { x: 100, y: 50 },
        gate: { x: 100, y: 130 },
        fire: { x: 100, y: 210 },
        investigator: { x: 100, y: 300 },
        decision: { x: 100, y: 400 },
        approval: { x: 100, y: 480 },
        remediator: { x: 100, y: 560 },
        output: { x: 100, y: 640 },
        notify: { x: 100, y: 720 },
        card: { x: 100, y: 800 },
    })

    return {
        kind,
        width: 360,
        height: 850,
        stations,
        sandbox: { x: 46, y: 252, w: 108, h: 96 },
        cloud: { x: 250, y: 266, w: 102, h: 68 },
        chord: `M 100 400 C 42 440, 42 680, 100 720`,
        ring: `M 100 800 L 24 800 L 24 50 L 100 50`,
        ringLabel: { x: 12, y: 425, rotate: -90 },
        labels: { remediate: { x: 156, y: 446, rotate: 0 }, no_change: { x: 44, y: 560, rotate: -90 } },
    }
}

/** The polyline a packet follows for an outcome: the stations in order, then the ring back to the rule. */
export const loopRoute = (layout: LoopLayout, outcome: LoopOutcome): string => {
    const ids = loopPath(outcome)
    const at = (id: LoopStationId): GdPoint => layout.stations.find(s => s.id === id) ?? layout.stations[0]
    const parts: string[] = []

    ids.forEach((id, i) => {
        const p = at(id)

        if (i === 0) parts.push(`M ${p.x} ${p.y}`)
        else if (outcome === `no_change` && id === `notify`) parts.push(layout.chord.replace(/^M [\d.]+ [\d.]+ /, ``))
        else parts.push(`L ${p.x} ${p.y}`)
    })
    parts.push(layout.ring.replace(/^M [\d.]+ [\d.]+ /, ``))

    return parts.join(` `)
}

const seg = (a: GdPoint, b: GdPoint): number => Math.hypot(b.x - a.x, b.y - a.y)

/**
 * Where the packet pauses: at the trigger gate until the count is met and at the person's gate.
 * Fractions are by straight-line length between stations, close enough for the timing.
 */
export const loopPacketTiming = (layout: LoopLayout, outcome: LoopOutcome): { keyPoints: string; keyTimes: string } => {
    const ids = loopPath(outcome)
    const pts = ids.map(id => layout.stations.find(s => s.id === id) ?? layout.stations[0])
    const ringPts = layout.ring.split(/\s+L\s+/).map(p => p.replace(/^M\s+/, ``).split(` `).map(Number)).map(([x, y]) => ({ x, y }))
    const all = [...pts, ...ringPts.slice(1)]
    const lengths: number[] = [0]

    for (let i = 1; i < all.length; i += 1) lengths.push(lengths[i - 1] + seg(all[i - 1], all[i]))

    const total = lengths[lengths.length - 1] || 1
    const pauses = ids.map((id, i) => ({ id, at: lengths[i] / total })).filter(p => p.id === `gate` || p.id === `approval`)
    const keyPoints: number[] = [0]
    const keyTimes: number[] = [0]
    const pauseShare = 0.12
    const moving = 1 - pauseShare * pauses.length
    let t = 0

    for (const p of pauses) {
        const prev = keyPoints[keyPoints.length - 1]

        t += (p.at - prev) * moving
        keyPoints.push(p.at, p.at)
        keyTimes.push(t, t + pauseShare)
        t += pauseShare
    }
    keyPoints.push(1)
    keyTimes.push(1)

    return { keyPoints: keyPoints.map(v => v.toFixed(4)).join(`;`), keyTimes: keyTimes.map(v => v.toFixed(4)).join(`;`) }
}

// ── structured data ─────────────────────────────────────────────────────────────────

export const GD_ORIGIN = `https://www.vulnes.is`
export const GD_OG_IMAGE = `https://www.vulnes.is/images/og.png`

export const GD_BREADCRUMB: { name: string; to: string }[] = [
    { name: `Home`, to: `/` },
    { name: `Features`, to: `/features/code-scanner` },
    { name: `Guardian`, to: GD_PATH },
]

export const GD_FEATURE_LIST: string[] = [
    `Keleustes Sandbox egress, Package Firewall, AI Firewall, runtime sensor and Vulnesis API rows, not counted against the ingest pack`,
    `AWS VPC flow logs, Route 53 Resolver query logs and CloudTrail management events through one CloudFormation stack`,
    `Cloudflare Logpush datasets for zones and accounts, with a token Guardian checks and then forgets`,
    `Seven tables: ${GD_TABLES.map(t => t.name).join(`, `)}`,
    `A search language and Sigma in one editor, translated both ways, with Show SQL`,
    `Rules from your own Sigma, uploaded files, SigmaHQ, Vulnesis Countermeasures and indicator rules, run about every two minutes`,
    `Alerts to ${GD_ALERT_DESTINATIONS.map(d => d.label).join(`, `)}`,
    `Triggers with levers and a dry run, into a Software Factory workflow, a messaging connection or email`,
    `Scheduled sends as a table and chart with a link, and a CSV on email, hourly to monthly`,
    `${GD_TEMPLATES.length} Software Factory templates with investigators on a Keleustes Sandbox and a remediator that, after a person approves, writes a draft pull request`,
    `Read-only cloud access for agents, a person's approval before any change, and the tenant from the token`,
    `${GD_PACKS.length} ingest packs with 31 days of retention`,
]

/** A JSON-LD value: the shapes schema.org blocks are made of, so no node is typed as unknown. */
export type JsonLdValue = string | number | boolean | JsonLdValue[] | { [key: string]: JsonLdValue }
export type JsonLdNode = Record<string, JsonLdValue>

const ORG_LD: JsonLdNode = { '@type': `Organization`, name: `Vulnesis`, url: GD_ORIGIN }

/**
 * The schema.org blocks for the page, one object per type, each with its own `@context`.
 * The crawler copy emits them as separate JSON-LD scripts; the Vue page wraps the same
 * objects in one `@graph`.
 */
export const guardianLd = (): JsonLdNode[] => {
    const url = `${GD_ORIGIN}${GD_PATH}`
    const context = `https://schema.org`

    return [
        {
            '@context': context,
            '@type': `WebPage`,
            '@id': `${url}#webpage`,
            url,
            name: GD_TITLE,
            description: GD_DESCRIPTION,
            isPartOf: { '@type': `WebSite`, name: `Vulnesis`, url: GD_ORIGIN },
            about: { '@id': `${url}#service` },
            breadcrumb: { '@id': `${url}#breadcrumb` },
            primaryImageOfPage: { '@type': `ImageObject`, url: GD_OG_IMAGE },
        },
        {
            '@context': context,
            '@type': `Service`,
            '@id': `${url}#service`,
            name: `Vulnesis Guardian`,
            description: GD_DESCRIPTION,
            url,
            serviceType: `Security information and event management`,
            provider: ORG_LD,
            areaServed: `Worldwide`,
            hasOfferCatalog: {
                '@type': `OfferCatalog`,
                name: `Guardian features`,
                itemListElement: GD_FEATURE_LIST.map(name => ({ '@type': `Offer`, itemOffered: { '@type': `Service`, name } })),
            },
        },
        {
            '@context': context,
            '@type': `SoftwareApplication`,
            '@id': `${url}#software`,
            name: `Vulnesis Guardian`,
            description: GD_DESCRIPTION,
            url,
            applicationCategory: `SecurityApplication`,
            operatingSystem: `Web`,
            featureList: GD_FEATURE_LIST,
            publisher: ORG_LD,
        },
        {
            '@context': context,
            '@type': `BreadcrumbList`,
            '@id': `${url}#breadcrumb`,
            itemListElement: GD_BREADCRUMB.map((b, i) => ({ '@type': `ListItem`, position: i + 1, name: b.name, item: `${GD_ORIGIN}${b.to}` })),
        },
        {
            '@context': context,
            '@type': `FAQPage`,
            '@id': `${url}#faq`,
            mainEntity: GD_FAQ.map(f => ({ '@type': `Question`, name: f.q, acceptedAnswer: { '@type': `Answer`, text: f.a } })),
        },
    ]
}

/** The same blocks as one graph, for the page to inject after it mounts. */
export const guardianGraph = (): JsonLdNode => ({
    '@context': `https://schema.org`,
    '@graph': guardianLd().map(({ '@context': _context, ...rest }) => rest),
})
