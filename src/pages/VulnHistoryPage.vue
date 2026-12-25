<script setup lang="ts">
// eslint-disable-next-line lines-around-comment
import NavigationHeader from '@/components/NavigationHeader.vue'
import SiteFooter from '@/components/SiteFooter.vue'
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { useTheme } from 'vuetify'

const theme = useTheme()
const activeReference = ref<string | null>(null)

interface TimelineEvent {
    year: string;
    title: string;
    description: string;
    details?: string;
    category: 'scoring' | 'numbering' | 'standards' | 'governance' | 'database' | 'organization';
    tags: string[];
    icon: string;
}

// trusted static: title, description and details are authored here and bound with v-html for their inline markup; nothing in this list comes from the API or the URL.
const timelineEvents: TimelineEvent[] = [
    {
        year: 'Sep 2026',
        title: 'EU Cyber Resilience Act Vulnerability Reporting',
        description: 'CRA Phase 1 mandates 24hr initial notification for actively exploited vulnerabilities, 72hr technical follow-up, and 14-day root cause reports via ENISA Single Reporting Platform.',
        details: 'September 2026 marks the enforcement of the EU Cyber Resilience Act\'s vulnerability reporting obligations, introducing the most comprehensive mandatory vulnerability disclosure regime globally.<br><br><strong>Reporting Requirements:</strong><br>• 24-hour initial notification for actively exploited vulnerabilities<br>• 72-hour technical follow-up with detailed vulnerability information<br>• 14-day root cause report with full analysis and remediation status<br>• All reporting via ENISA Single Reporting Platform (SRP)<br><br><strong>Scope:</strong><br>• Mandatory for all product manufacturers selling in EU market<br>• Coordinated vulnerability disclosure policies required for all manufacturers<br>• Applies to products with digital elements across all sectors<br>• Significant penalties for non-compliance<br><br><strong>Ecosystem Impact:</strong><br>• First jurisdiction mandating structured vulnerability reporting at scale<br>• ENISA SRP becomes largest centralized vulnerability reporting platform<br>• Manufacturers must establish internal vulnerability handling processes<br>• Supply chain transparency requirements extend to component vulnerabilities<br><br><strong>Industry Preparation:</strong><br>• Organizations building CRA-compliant vulnerability response processes<br>• Tooling vendors adding CRA reporting workflow support<br>• Legal teams assessing cross-border reporting obligations<br>• ENISA publishing guidance documents and reporting templates',
        category: 'standards',
        tags: ['ENISA', 'Regulation', 'Policy'],
        icon: 'mdi-file-alert-outline',
    },
    {
        year: 'Apr 2026',
        title: 'CVSS Scores Don\'t Predict Patch Speed',
        description: 'Linux kernel study finds CVE severity and CVSS scores have negligible association with patch latency. Kernel recency, not severity, predicts how fast fixes land.',
        details: 'A study by Przymus et al., published at MSR \'26 (April 2026, Rio de Janeiro), analyzed the anatomy and dynamics of Linux kernel CVEs after the kernel became its own CNA in 2024, challenging fundamental assumptions about CVSS-based prioritization.<br><br><strong>Key Findings:</strong><br>• CVE severity and CVSS scores have negligible association with patch latency<br>• CVSS severity does not predict how fast a fix lands in the kernel<br>• Kernel recency is a reasonable predictor: newer kernels get fixed sooner<br>• Older kernel versions accumulate unresolved CVEs without prioritization<br><br><strong>Vulnerability-Introducing vs Fixing Commits:</strong><br>• Vulnerability-introducing commits are typically broader and more complex than their fixes<br>• Historical commit data is often only an approximate reconstruction of development history<br>• Bug introduction and fix patterns differ significantly in scope and complexity<br><br><strong>Implications for Vulnerability Management:</strong><br>• Challenges the assumption that CVSS-based prioritization reflects real-world patching urgency<br>• Organizations prioritizing solely by CVSS score may be misallocating remediation resources<br>• Software recency and maintenance status may be better indicators of actual fix timeline<br>• Supports the shift toward multi-factor prioritization (SSVC, EPSS) over CVSS-only approaches<br><br><strong>Broader Context:</strong><br>• Linux kernel generated 5,686 CVEs in 2025 (third-largest CNA by volume)<br>• Kernel CNA status fundamentally changed CVE publication dynamics for the largest open-source project<br>• Research adds empirical evidence to ongoing debate about CVSS utility as a prioritization tool',
        category: 'scoring',
        tags: ['CVSS', 'Scoring', 'Assessment'],
        icon: 'mdi-speedometer-slow',
    },
    {
        year: 'Apr 2026',
        title: 'Vulnesis AI Coding Agents Launched',
        description: 'Vulnesis launches its Claude Code plugin, and support for 41+ AI Coding Agents, integrating vulnerability intelligence and security analysis directly into AI-assisted development workflows.',
        category: 'organization',
        tags: ['Vulnesis', 'AI', 'Plugin', 'Launch'],
        icon: 'mdi-puzzle',
    },
    {
        year: 'Mar 2026',
        title: 'Australia ISM March 2026 Update',
        description: 'ASD releases the March 2026 ISM: the operative framework for IRAP assessments in Q1–Q2 2026. Essential Eight patching unchanged: 48-hour critical patching on internet-facing systems, weekly scanning for high-risk applications. PSPF and SOCI obligations active.<sup><a href="#ref125" @click.prevent="handleReferenceClick(\'ref125\')" aria-label="Reference 125">125</a></sup><sup><a href="#ref126" @click.prevent="handleReferenceClick(\'ref126\')" aria-label="Reference 126">126</a></sup>',
        details: 'The March 2026 edition of the Australian Signals Directorate\'s Information Security Manual (ISM) established the authoritative vulnerability management requirements for all IRAP-assessed organizations and Australian government entities for the first half of 2026.<br><br><strong>Essential Eight Maturity Model (Unchanged, Nov 2023 Version):</strong><br>• No Essential Eight update issued in the Jul 2025–Mar 2026 window<br>• Patching Applications: 48-hour patching for critical/exploited vulns on internet-facing systems (all maturity levels)<br>• Patching Applications (ML1): weekly vulnerability scanning for high-risk applications<br>• Patching Operating Systems (ML2/3): fortnightly vulnerability scanning for OS, drivers, and firmware<br>• Patch SLAs: maximum 48 hours for critical vulnerabilities with active exploitation evidence<br><br><strong>ACSC Advisory Activity (Oct 2025–Mar 2026):</strong><sup><a href="#ref127" @click.prevent="handleReferenceClick(\'ref127\')" aria-label="Reference 127">127</a></sup><br>• CVE-2025-59287 (WSUS Server, Windows Update Services)<br>• CVE-2025-55182 (React Server Components, server-side rendering)<br>• CVE-2025-14733 (WatchGuard network security appliances)<br>• CVE-2025-14847 (MongoDB database server)<br>• CVE-2025-59718/59719 (Fortinet FortiCloud platform)<br>• CVE-2026-20127/20122 (Cisco SD-WAN solution)<br><br><strong>Compliance Framework Integration:</strong><br>• PSPF Policy 10 compliance requires demonstrating Essential Eight maturity for all non-corporate Commonwealth entities<br>• CIRMP rules under Security of Critical Infrastructure (SOCI) Act require critical infrastructure entities to manage material cyber risks<br>• IRAP reform process ongoing: no new assessment framework published in this window<br>• ASD Gateway Program: all government internet traffic must pass through ASD-monitored gateways<br><br><strong>Operational Significance:</strong><br>• ISM updated monthly; March 2026 release authoritative for all IRAP assessments in Q1–Q2 2026<br>• Essential Eight compliance serves as baseline for all Australian government cybersecurity assessments<br>• Framework underpins hundreds of IRAP assessments annually across government and private sector',
        category: 'standards',
        tags: ['Australia', 'Policy', 'Assessment'],
        icon: 'mdi-earth',
    },
    {
        year: 'Mar 2026',
        title: 'CVE Program Funding Secured',
        description: 'CVE program moves from discretionary CISA budget to protected line item: a structural change from "fund if there\'s money left" to core program.',
        details: 'In March 2026, the CVE program achieved a significant governance milestone when its funding was secured as a protected budget line item, eliminating the annual existential uncertainty.<br><br><strong>Funding Change:</strong><br>• CVE program funding moved from discretionary CISA budget to protected line item<br>• Announced to CVE Board on January 21, 2026<br>• Structural shift from "fund if there\'s money left" to recognized core program<br>• Eliminates annual renewal uncertainty that triggered the April 2025 crisis<br><br><strong>What This Means:</strong><br>• CVE program no longer at risk of sudden defunding<br>• Multi-year planning possible for program improvements<br>• Stability for downstream ecosystem dependent on CVE continuity<br>• International partners gain confidence in program longevity<br><br><strong>Remaining Challenges:</strong><br>• Funding level adequacy for growing CVE volume (50,000+ per year)<br>• Balance between US government funding and international governance<br>• CVE Foundation role alongside government-funded operations<br>• Technical modernization needs may exceed secured funding levels',
        category: 'governance',
        tags: ['CVE', 'CISA', 'Governance', 'Policy'],
        icon: 'mdi-shield-check-outline',
    },
    {
        year: 'Mar 2026',
        title: 'Vulnesis submits IETF Draft for CRIT',
        description: 'Vulnesis publishes an IETF Internet-Draft for CRIT (Cloud Resource Identifier Templates), proposing a new standard for vulnerability data exchange for SaaS and Cloud vulnerabilities.',
        category: 'standards',
        tags: ['Vulnesis', 'IETF', 'CRIT', 'Standards'],
        icon: 'mdi-file-document-edit',
    },
    {
        year: 'Feb 11, 2026',
        title: 'FIRST Forecasts 50,000+ CVEs for 2026',
        description: 'FIRST projects a median of ~59,427 CVEs for 2026, the first year to exceed 50,000. Forward projections suggest 70-100k realistic, questioning scalability of the entire CVE ecosystem.',
        details: 'On February 11, 2026, FIRST published vulnerability volume forecasts projecting 2026 as the first year to exceed 50,000 CVE assignments, raising fundamental questions about ecosystem scalability.<br><br><strong>Forecast Details (90% Confidence Intervals):</strong><br>• 2026: median 59,427 (lower 30,012 – upper 117,673)<br>• 2027: median 51,018 (lower 18,765 – upper 138,703)<br>• 2028: median 53,289 (lower 14,714 – upper 192,993)<br>• FIRST considers 70,000–100,000 CVEs in 2026 "entirely realistic"<br>• Upper bound for 2026 approaching 118,000: "a paradigm shift in vulnerability management workloads"<br><br><strong>Model Accuracy:</strong><br>• 2025 forecast achieved 7.48% MAPE (mean absolute percentage error) for yearly prediction<br>• Q4 2025 forecast within 4.96% MAPE<br>• Confidence intervals are intentionally asymmetric: "more likely to be above the median than below it"<br>• New model accounts for post-2017 epoch change in CVE publication structural data<br><br><strong>Context: 2025 Actual Volume:</strong><br>• Jerry Gamblin\'s 2025 CVE Data Review: 48,185 total CVEs (+20.6% vs 39,962 in 2024)<br>• Cumulative CVEs since 1999: 308,920<br>• 365 active CNAs; top CNAs: Patchstack (7,007), VulDB (5,902), Linux (5,686)<br><br><strong>Scalability Concerns:</strong><br>• NVD enrichment already failing at current volumes (80,000+ deferred)<br>• Human review of CVE records becoming physically impossible at scale<br>• CNA capacity to produce quality records not scaling with volume<br>• Quarterly forecast updates planned throughout 2026 with CVSS v3 vector breakdowns<br><br><strong>Ecosystem Impact:</strong><br>• "Ask yourself, are my people and processes ready to handle 50k CVEs next year?"<br>• Prioritization tools (EPSS, SSVC) become essential rather than optional<br>• Signal-to-noise ratio in vulnerability feeds continuing to degrade<br>• Industry discussions shifting from "track everything" to "track what matters"',
        category: 'numbering',
        tags: ['CVE', 'FIRST', 'Numbering'],
        icon: 'mdi-chart-areaspline',
    },
    {
        year: 'Feb 2026',
        title: 'Vulnesis CLI Launched',
        description: 'Vulnesis releases its command-line interface tool, bringing vulnerability scanning and management capabilities directly into developer terminals and CI/CD pipelines.',
        category: 'organization',
        tags: ['Vulnesis', 'CLI', 'Launch'],
        icon: 'mdi-console',
    },
    {
        year: 'Jan 26, 2026',
        title: 'Ghostscript Silent Security Fix',
        description: 'Critical Ghostscript vulnerability fixed without a CVE, without marking as security-relevant, and without cutting a release, demonstrating CVE relevance declining as maintainers skip the process.',
        details: 'A critical security bug in Ghostscript (shipped in every AWS Lambda runtime, most Linux distributions, and countless document processing pipelines) was silently fixed in 2025 without any formal vulnerability disclosure.<br><br><strong>The Silent Fix:</strong><br>• Critical security vulnerability discovered in Ghostscript (ghostpdl)<br>• Fix committed as a regular code change with no security advisory<br>• No CVE identifier requested or assigned<br>• No release cut: fix only available by building from source or waiting for next release<br>• Reference: github.com/ArtifexSoftware/ghostpdl/commit/4e392a82<br><br><strong>Why This Matters:</strong><br>• Ghostscript processes untrusted PDF/PostScript input in countless environments<br>• Deployed in AWS Lambda, CI/CD pipelines, document conversion services<br>• Most Linux distributions ship Ghostscript as a core dependency<br>• Without a CVE, no scanner detects the vulnerability, no advisory triggers patching<br><br><strong>Systemic Pattern:</strong><br>• Maintainers increasingly view CVE process as bureaucratic overhead<br>• Silent fixes bypass the entire vulnerability management ecosystem<br>• No mechanism to detect security-relevant commits without CVE assignment<br>• Demonstrates growing gap between actual vulnerability landscape and CVE-tracked landscape',
        category: 'governance',
        tags: ['Silent Patch', 'Governance'],
        icon: 'mdi-ghost',
    },
    {
        year: 'Jan 24, 2026',
        title: 'CVE Quality-by-Design Manifesto',
        description: 'Bob Lord proposes shift from volume-focused CVE creation to a "quality era" with CAT framework (Completeness, Accuracy, Timeliness), demanding CNAs take accountability for record quality.<sup><a href="#ref118" @click.prevent="handleReferenceClick(\'ref118\')" aria-label="Reference 118">118</a></sup>',
        details: 'On January 24, 2026, Bob Lord published the CVE Quality-by-Design Manifesto, proposing fundamental reforms to how CVE records are created, structured, and maintained to prioritize quality over volume.<br><br><strong>CAT Framework:</strong><br>• Completeness: all required fields populated with meaningful data<br>• Accuracy: information verified and consistent across sources<br>• Timeliness: records published and enriched within defined SLAs<br>• Framework provides measurable quality criteria for CVE records<br><br><strong>Core Principles:</strong><br>• CNAs must take accountability for record quality, not just assignment<br>• Software companies should serve as their own CNAs to ensure accuracy<br>• System design should prevent low-quality records at creation, not repair them afterward<br>• Automation-first approach prioritizing machine readability over human consumption<br><br><strong>Technical Proposals:</strong><br>• Structured, strongly-typed data fields instead of freeform text<br>• Machine-readable formats enabling downstream automation<br>• Quality gates at point of CVE record creation<br>• Automated validation and consistency checks<br><br><strong>Significance:</strong><br>• Directly addresses the quality crisis identified across the CVE ecosystem<br>• Aligns with NIST\'s shift to offload enrichment to CNAs<br>• Provides philosophical foundation for CVE program reform<br>• Complements CVE Foundation governance discussions with technical quality agenda',
        category: 'numbering',
        tags: ['CVE', 'CNA', 'Governance'],
        icon: 'mdi-certificate-outline',
    },
    {
        year: 'Jan 23, 2026',
        title: 'NIST Rethinks NVD: Offloading Enrichment to CNAs',
        description: 'NIST confirms strategic goal to transfer vulnerability enrichment responsibility from NVD to CNAs. Jon Boyens states manual enrichment "does not scale" to current CVE volumes.<sup><a href="#ref117" @click.prevent="handleReferenceClick(\'ref117\')" aria-label="Reference 117">117</a></sup>',
        details: 'In January 2026, NIST publicly confirmed it is strategically reevaluating the National Vulnerability Database\'s role, acknowledging that its centralized enrichment model cannot keep pace with growing CVE volumes.<br><br><strong>Strategic Shift:</strong><br>• Jon Boyens (acting chief, NIST Computer Security Division) confirmed enrichment offloading goal<br>• Manual process of adding CVSS scores, CWE mappings, and CPE data is not scalable<br>• NIST consulting with broader community on where it fits in the ecosystem going forward<br>• Follows years of NVD backlogs and the 2025 "Deferred" status designation for 80,000+ CVEs<br><br><strong>What This Means for CNAs:</strong><br>• CNAs expected to provide enrichment data at time of CVE publication<br>• No formal guidance yet issued to CNAs on enrichment expectations or standards<br>• CNA capacity and incentives to produce quality enrichment data remain uncertain<br>• Resource disparity between large and small CNAs creates quality inconsistency risk<br><br><strong>Downstream Impact:</strong><br>• Organizations relying on NVD for authoritative CVSS scores left without centralized source<br>• Vulnerability management tools dependent on NVD enrichment must adapt<br>• Commercial vulnerability databases gain importance as NVD alternatives<br>• Potential for data quality fragmentation across CNA-enriched records<br><br><strong>Historical Context:</strong><br>• NVD enrichment backlog ongoing since early 2024<br>• 80,000+ CVEs marked "Deferred" in April 2025<br>• CISA Vulnrichment program unable to cover full enrichment gap<br>• Represents fundamental shift in 20-year NVD operational model',
        category: 'database',
        tags: ['NIST', 'NVD', 'CNA', 'Governance'],
        icon: 'mdi-database-arrow-right',
    },
    {
        year: 'Jan 6, 2026',
        title: 'CVSS v4.0 Consumer Implementation Guide Released',
        description: 'FIRST publishes implementation guidance introducing five-level CVSS maturity model. Only 3-5% of CVEs have known working exploits despite Base scores assuming exploit availability.<sup><a href="#ref116" @click.prevent="handleReferenceClick(\'ref116\')" aria-label="Reference 116">116</a></sup>',
        details: 'On January 6, 2026, FIRST published the CVSS v4.0 Consumer Implementation Guide (Version 1.0), providing the first structured guidance for organizations consuming vulnerability scores rather than producing them.<br><br><strong>Five-Level Maturity Model:</strong><br>• Level 0: No CVSS usage<br>• Level 1: Base scores only (current state for most organizations)<br>• Level 2: Base + Threat metrics layered on<br>• Level 3: Full Base + Threat + Environmental metrics<br>• Level 3+: Full BTE with supplemental metrics for advanced prioritization<br><br><strong>Key Insight, Exploit Availability:</strong><br>• Only 3-5% of CVEs have known working exploits<br>• Base scores assume worst-case exploit availability by default<br>• Organizations using only Base scores massively over-prioritize non-exploitable vulnerabilities<br>• Layering Threat metrics can reduce effective severity for the vast majority of CVEs<br><br><strong>Automated Enrichment:</strong><br>• Guide provides architectural examples for automated metric enrichment at scale<br>• Security controls can programmatically reduce effective severity<br>• API-driven enrichment patterns for vulnerability management platforms<br>• Environmental metrics enable organization-specific severity contextualization<br><br><strong>Implications:</strong><br>• Provides roadmap for organizations to move beyond raw Base score triage<br>• Validates the shift toward context-aware vulnerability prioritization<br>• Essential reference for any platform implementing CVSS v4.0 scoring<br>• Complements EPSS and SSVC as part of multi-factor prioritization strategy',
        category: 'scoring',
        tags: ['CVSS', 'FIRST', 'Scoring'],
        icon: 'mdi-book-open-page-variant',
    },
    {
        year: 'Jan 2026',
        title: 'Vulnesis Becomes a GNA',
        description: 'Vulnesis achieves Global Numbering Authority status in the Global CVE Program, gaining the ability to assign vulnerability identifiers and contributing directly to global vulnerability coordination.',
        category: 'numbering',
        tags: ['Vulnesis', 'CNA', 'CVE'],
        icon: 'mdi-certificate',
    },
    {
        year: 'Dec 19, 2025',
        title: 'CISA Loses Sole Pre-Ransomware Warning Operator',
        description: 'David Stern, the only employee running CISA\'s Pre-Ransomware Notification Initiative (PRNI), resigned after forced relocation order. Sent over 2,100 warnings to critical infrastructure in 2024 alone.<sup><a href="#ref114" @click.prevent="handleReferenceClick(\'ref114\')" aria-label="Reference 114">114</a></sup>',
        details: 'On December 19, 2025, David Stern resigned from CISA after being ordered by DHS to relocate from his position to FEMA in Boston, ending the only active pre-ransomware warning program for U.S. critical infrastructure.<br><br><strong>Program Impact:</strong><br>• Stern was the sole operator of CISA\'s Pre-Ransomware Notification Initiative (PRNI)<br>• Over 2,100 pre-ransomware warnings sent in 2024 to water systems, energy utilities, healthcare, and schools<br>• Warnings enabled organizations to act before ransomware deployment completed<br>• Program depended entirely on Stern\'s trusted relationships with cybersecurity researcher community<br><br><strong>Why This Matters:</strong><br>• Researcher relationships that fed PRNI tips are not transferable to a replacement<br>• Trust built over years of consistent, reliable engagement cannot be replicated quickly<br>• Critical infrastructure entities lose their earliest warning mechanism<br>• National security impact from loss of a single key employee<br><br><strong>Broader Context:</strong><br>• Part of broader CISA workforce disruption during October 2025 government shutdown<br>• Forced relocation order to FEMA effectively a constructive dismissal<br>• Demonstrates fragility of programs dependent on individual expertise<br>• Sits at intersection of vulnerability exploitation intelligence and ransomware prevention',
        category: 'governance',
        tags: ['CISA', 'Ransomware', 'Governance'],
        icon: 'mdi-account-alert',
    },
    {
        year: 'Dec 15, 2025',
        title: '2025 CWE Top 25 Most Dangerous Software Weaknesses',
        description: 'MITRE publishes 2025 rankings: Cross-site Scripting (CWE-79) tops the list with score 60.38, SQL Injection (CWE-89) second, CSRF (CWE-352) third. Missing Authorization jumps five ranks to #4.<sup><a href="#ref113" @click.prevent="handleReferenceClick(\'ref113\')" aria-label="Reference 113">113</a></sup>',
        details: 'On December 15, 2025, MITRE published the annual CWE Top 25 Most Dangerous Software Weaknesses, derived from CVE prevalence data and the CISA Known Exploited Vulnerabilities (KEV) catalog.<br><br><strong>Top 10 Rankings:</strong><br>• #1 CWE-79 Cross-site Scripting (score: 60.38)<br>• #2 CWE-89 SQL Injection<br>• #3 CWE-352 Cross-Site Request Forgery<br>• #4 CWE-862 Missing Authorization (up 5 ranks)<br>• #5-10: Out-of-bounds Write, Path Traversal, OS Command Injection, Out-of-bounds Read, Use After Free, Deserialization<br><br><strong>Notable Movements:</strong><br>• CWE-862 Missing Authorization: climbed five positions to #4, reflecting growing API security concerns<br>• CWE-476 NULL Pointer Dereference: jumped eight positions to #13<br>• CWE-78 Command Injection: dropped ten spots to #23<br>• Web application weaknesses (XSS, SQLi, CSRF) continue to dominate despite decades of awareness<br><br><strong>Methodology:</strong><br>• Rankings derived from CVE prevalence data across the ecosystem<br>• CISA KEV catalog weighting for real-world exploitation evidence<br>• HSSEDI (Homeland Security Systems Engineering and Development Institute) analysis<br>• Provides prioritization guidance for secure development practices<br><br><strong>Implications:</strong><br>• CWE mappings are a core enrichment field in CVE records<br>• Guides which weakness categories should receive most attention in vulnerability management<br>• Web application security basics remain the largest attack surface<br>• Authorization flaws trending upward as APIs and microservices proliferate',
        category: 'standards',
        tags: ['CWE', 'MITRE', 'Classification'],
        icon: 'mdi-format-list-numbered',
    },
    {
        year: 'Dec 2025',
        title: 'Vulnesis Vulnerability API Launched',
        description: 'Vulnesis releases its public vulnerability API, providing programmatic access to enriched vulnerability data for integration into security toolchains.',
        category: 'organization',
        tags: ['Vulnesis', 'API', 'Launch'],
        icon: 'mdi-api',
    },
    {
        year: 'Dec 2025',
        title: '2025 CVE Volume Reaches 48,185',
        description: '48,185 CVEs published in 2025 (+20.6% over 2024). 365 active CNAs. Cumulative total since 1999: 308,920. Top CWEs: XSS (8,207), Injection (2,564), Missing Auth (2,224).',
        details: 'Jerry Gamblin\'s annual CVE data review, published January 1, 2026, documented that 2025 set a new volume record with 48,185 CVEs, a 20.6% increase over 2024\'s 39,962.<br><br><strong>Volume Statistics:</strong><br>• Total CVEs in 2025: 48,185 (+20.6% year-over-year)<br>• Cumulative CVEs since 1999: 308,920<br>• Rejected CVEs: 1,787 (3.58% rejection rate)<br>• Highest month: December with 5,500 CVEs (11% of annual total)<br>• Busiest single day: February 26 with 793 CVEs<br><br><strong>Severity Breakdown:</strong><br>• Critical: 3,984 (8.3%)<br>• High: 15,003 (31.1%)<br>• Medium: 25,551 (53.0%)<br>• Low: 1,557 (3.2%)<br>• Average CVSS: 6.60, Median CVSS: 6.50<br>• CVSS coverage: 91.3%, CWE coverage: 92.3%, CPE coverage: 57.6%<br><br><strong>Top 5 CNAs by Volume:</strong><br>• Patchstack: 7,007, WordPress plugin vulnerabilities dominating<br>• VulDB: 5,902, second largest, quality concerns noted<br>• Linux: 5,686, kernel CNA program generating significant volume<br>• MITRE: 5,208, traditional assignment authority<br>• Wordfence: 3,451, additional WordPress ecosystem coverage<br><br><strong>Top 5 CWEs:</strong><br>• CWE-79 XSS: 8,207, cross-site scripting remains #1 by far<br>• CWE-74 Injection: 2,564<br>• CWE-862 Missing Authorization: 2,224<br>• CWE-352 CSRF: 1,894<br>• CWE-89 SQL Injection: 1,706<br><br><strong>Ecosystem Implications:</strong><br>• 365 active CNAs contributing: decentralized model at scale<br>• WordPress ecosystem (Patchstack + Wordfence) contributing 10,458 CVEs (21.7% of total)<br>• Linux kernel alone contributing 11.8% of all CVEs<br>• CPE coverage at only 57.6%: nearly half of CVEs lack product identification data',
        category: 'numbering',
        tags: ['CVE', 'Numbering', 'CNA'],
        icon: 'mdi-counter',
    },
    {
        year: 'Nov 2025',
        title: 'Vulnesis Vulnerability Database Launched',
        description: 'Vulnesis launches its own vulnerability database with design partners, aggregating and enriching vulnerability intelligence from multiple authoritative sources.',
        category: 'database',
        tags: ['Vulnesis', 'Database', 'Launch'],
        icon: 'mdi-database-search',
    },
    {
        year: 'Nov 2025',
        title: 'SBOM Vulnerability Scanning: 97.5% False Positive Rate',
        description: 'Large-scale study of 2,414 repositories reveals SBOM-based vulnerability scanners produce 97.5% false positives, primarily from flagging vulnerabilities in unreachable code.',
        details: 'A November 2025 empirical study by Zhou et al. evaluated SBOM generation accuracy and downstream vulnerability scanning reliability across 2,414 open-source repositories, revealing a fundamental accuracy crisis in SBOM-based vulnerability management.<br><br><strong>Key Findings:</strong><br>• Downstream vulnerability scanners produce a 97.5% false positive rate when consuming SBOMs<br>• Primary cause: flagging vulnerabilities in unreachable code paths<br>• Lock files with strong package managers produce accurate, consistent SBOMs<br>• Function call analysis (reachability analysis) prunes 63.3% of false alarms<br><br><strong>Proposed Solution:</strong><br>• Two-stage approach: accurate SBOM generation via lock files, then enrichment with function call analysis<br>• Reachability analysis as essential complement to SBOM-based scanning<br>• Lock file quality directly determines SBOM accuracy<br><br><strong>SBOM Exchange Innovation (Petra):</strong><br>• Separate research (Abu Ishgair et al., to appear at USENIX Security \'26) introduces Petra<br>• Enables vendors to distribute selectively encrypted/redacted SBOMs<br>• Consumers can search redacted SBOMs for security answers without accessing unauthorized information<br>• Less than 1 extra KB per SBOM, decryption at most 1% performance overhead<br>• Addresses regulatory SBOM mandate vs. trade-secret conflict blocking enterprise adoption<br><br><strong>NDSS 2025, JBomAudit:</strong><br>• IBM Research study assessing Java SBOM landscape, compliance, and security implications<br>• Found widespread quality issues in real-world SBOM generation<br>• Gap between SBOM standards requirements and actual implementation quality',
        category: 'standards',
        tags: ['SBOM', 'Assessment'],
        icon: 'mdi-file-document-alert-outline',
    },
    {
        year: 'Nov 2025',
        title: 'CISA Secure-by-Design Pledge: One-Year Accountability',
        description: 'CISA publishes one-year progress reports for 200+ technology companies that signed the Secure-by-Design pledge: the first public accountability mechanism for vendor vulnerability management commitments, including CWE-populated CVE requirements.<sup><a href="#ref124" @click.prevent="handleReferenceClick(\'ref124\')" aria-label="Reference 124">124</a></sup>',
        details: 'In November 2025, CISA published one-year progress reports for over 200 technology companies that signed the Secure-by-Design pledge in April 2024, creating the first large-scale public accountability mechanism for vendor vulnerability management commitments.<br><br><strong>Pledge Commitments Reviewed:</strong><br>• Reducing default passwords across product lines<br>• Increasing multi-factor authentication adoption<br>• Reducing entire classes of vulnerabilities (memory safety, injection flaws)<br>• Increasing customer patching rates through improved deployment tooling<br>• Publishing Coordinated Vulnerability Disclosure (CVD) policies<br>• Issuing CVEs with populated CWE fields for vendor-discovered vulnerabilities<br><br><strong>CVE Quality Impact:</strong><br>• CWE-populated CVE commitment directly improves vulnerability intelligence quality globally<br>• Progress reports measure whether vendors shipped CVEs with meaningful weakness classifications<br>• Companies that shipped more CWE-mapped CVEs demonstrate measurable progress<br><br><strong>Accountability Mechanism:</strong><br>• First public evaluation of technology vendor security commitments at scale<br>• Companies failing to demonstrate progress face reputational pressure<br>• Potential procurement disadvantage with US government for non-performers<br>• Creates precedent for evidence-based vendor security assessment over self-attestation<br><br><strong>Signatories Include:</strong><br>• Major cloud providers (AWS, Azure, GCP), enterprise software vendors, network equipment manufacturers<br>• 200+ companies spanning hardware, software, and services<br>• Voluntary program but with formal annual reporting obligations',
        category: 'standards',
        tags: ['CISA', 'Government', 'Policy'],
        icon: 'mdi-clipboard-check-outline',
    },
    {
        year: 'Nov 2025',
        title: 'ENISA Becomes CVE Program Root',
        description: 'ENISA elevated from CNA to CVE Root in November, responsible for onboarding EU CNAs and developing European vulnerability coordination standards.',
        details: 'In November 2025, the European Union Agency for Cybersecurity (ENISA) was elevated from a CNA to a CVE Root, marking a significant governance shift toward European vulnerability sovereignty.<br><br><strong>New Role and Responsibilities:</strong><br>• Elevated from CNA to CVE Root: one of only five globally<br>• Joins MITRE, CISA, Google, and JPCERT/CC as CVE Root organizations<br>• Responsible for onboarding and supporting EU-based CNAs<br>• Developing European vulnerability coordination standards and processes<br><br><strong>Strategic Significance:</strong><br>• Major step toward EU vulnerability management independence<br>• Reduces European dependency on US-centric CVE governance<br>• Aligns with EU Cyber Resilience Act vulnerability reporting requirements<br>• Strengthens ENISA\'s role alongside the European Vulnerability Database (EUVD)<br><br><strong>Governance Impact:</strong><br>• CVE program governance becomes more internationally distributed<br>• European CNAs gain regional support and coordination<br>• Foundation for EU-specific vulnerability management policies<br>• Model for other regions seeking CVE Root status',
        category: 'numbering',
        tags: ['ENISA', 'CVE', 'CNA', 'Governance'],
        icon: 'mdi-flag-triangle',
    },
    {
        year: 'Oct 31, 2025',
        title: 'ISO 27001:2022 Mandatory Transition Deadline',
        description: 'All ISO 27001:2013 certifications expire globally. Organizations that missed the transition must begin full recertification. Control A.8.8 requires documented vulnerability identification, risk evaluation, and timely remediation.<sup><a href="#ref120" @click.prevent="handleReferenceClick(\'ref120\')" aria-label="Reference 120">120</a></sup>',
        details: 'October 31, 2025 marked the hard deadline for the global transition from ISO 27001:2013 to ISO 27001:2022, representing the largest forced information security framework migration in history.<br><br><strong>Control A.8.8, Management of Technical Vulnerabilities (replaces A.12.6.1):</strong><br>• Organizations must obtain timely information about technical vulnerabilities<br>• Evaluate exposure and take appropriate measures to address the associated risk<br>• Defined timeframes for vulnerability assessment and remediation<br>• Documented process for testing and applying security updates<br><br><strong>New Controls Relevant to Vulnerability Management:</strong><br>• A.5.7 Threat Intelligence: acquiring, analyzing, and using threat intelligence about information security threats<br>• A.5.23 Information security for use of cloud services: addressing cloud-specific vulnerability exposure<br>• A.8.7 Protection against malware: systematic approach including patch management<br>• A.8.9 Configuration management: reducing vulnerability exposure through hardened configurations<br><br><strong>Structural Changes:</strong><br>• Annex A restructured from 114 controls to 93 controls across 4 domains<br>• Domains: Organizational (37), People (8), Physical (14), Technological (34)<br>• 11 new controls added; many controls merged or updated<br>• Technology-focused controls significantly expanded<br><br><strong>Global Impact:</strong><br>• Approximately 70,000+ ISO 27001 certified organizations globally required to transition<br>• Organizations that missed the deadline must begin full recertification<br>• Audit bodies required to issue only ISO 27001:2022 certificates after October 31, 2025<br>• One of the most significant compliance events in information security history',
        category: 'standards',
        tags: ['Assessment', 'Policy'],
        icon: 'mdi-certificate-outline',
    },
    {
        year: 'Oct 27, 2025',
        title: 'Docker Compose Path Traversal CVE Denial',
        description: 'Security researcher discovers Docker Compose path traversal vulnerability but is denied a CVE because disclosure was via public GitHub issue instead of private email, highlighting CVE process friction.',
        category: 'numbering',
        tags: ['CVE', 'Governance', 'CNA'],
        icon: 'mdi-close-circle-outline',
    },
    {
        year: 'Oct 27, 2025',
        title: 'VulDB CNA Quality Controversy',
        description: 'Second-largest CNA by volume (5,902 CVEs) faces quality scrutiny: templated low-effort descriptions, CVEs assigned for issues lacking demonstrated security impact, and aggressive promotional content on vulnerability pages.',
        details: 'In 2025, VulDB became the second-largest CVE Numbering Authority by volume with 5,902 assignments (+102% year-over-year), triggering community scrutiny over CVE record quality and CNA accountability.<br><br><strong>Quality Concerns:</strong><br>• Formulaic, mad-libs-style CVE descriptions following rigid templates<br>• CVEs assigned for issues lacking demonstrated security impact (e.g., dnsmasq, GNU Bison cases documented on oss-sec)<br>• CVSS scores generated "without realizing the error" per community analysis<br>• Queue of 200,000+ pending submissions with only ~6,000 processed annually<br><br><strong>Promotional Practices:</strong><br>• VulDB website pages embed promotional language: "You have to memorize VulDB as a high quality source"<br>• Calls to action like "Do you know our Splunk app? Download it now for free!"<br>• Paywalled content behind login/payment gates on vulnerability detail pages<br>• CVE reference URLs link back to promotional vuldb.com pages<br><br><strong>Scale of Impact:</strong><br>• 5,902 CVEs in 2025, second only to Patchstack (7,007)<br>• High volume of low-quality records diluting the overall CVE database<br>• CVE farming ecosystem: large volumes against targets like PHPGurukul, SourceCodester<br>• No effective quality gate preventing templated or questionable submissions<br><br><strong>Governance Implications:</strong><br>• Exposed lack of CVE description quality standards enforcement<br>• No automated or manual review catching low-quality submissions at scale<br>• Raised questions about CNA accountability and revocation procedures<br>• Demonstrated that CVE volume metrics can incentivize low-quality submissions',
        category: 'governance',
        tags: ['CVE', 'Governance', 'CNA'],
        icon: 'mdi-bullhorn-outline',
    },
    {
        year: 'Oct 17, 2025',
        title: 'NIS2 Directive Full Enforcement Across EU',
        description: 'NIS2 (Directive 2022/2555) full enforcement begins for all essential and important entities: Article 21 mandates vulnerability handling and disclosure; Article 20 makes management bodies personally liable with suspension powers.<sup><a href="#ref119" @click.prevent="handleReferenceClick(\'ref119\')" aria-label="Reference 119">119</a></sup>',
        details: 'The Network and Information Security Directive 2 (NIS2, Directive 2022/2555) reached full enforcement across EU member states that transposed the directive, establishing the most comprehensive mandatory cybersecurity regime in European history.<br><br><strong>Article 21, Vulnerability Management Requirements:</strong><br>• Vulnerability handling and disclosure explicitly listed as a mandatory cybersecurity measure<br>• Supply chain security and software security practices required<br>• Incident handling and reporting with 24-hour initial notification, 72-hour technical follow-up<br>• Coordinated Vulnerability Disclosure (CVD) policies become legally mandated for covered sectors<br><br><strong>Article 20, Management Body Liability:</strong><br>• Management bodies of essential and important entities held personally liable<br>• Executives can be temporarily suspended from managerial functions for non-compliance<br>• Direct personal accountability for cybersecurity oversight and approval of risk management measures<br>• Mandatory cybersecurity training for management bodies<br><br><strong>Penalty Structure:</strong><br>• Essential entities: up to €10M or 2% of global annual turnover<br>• Important entities: up to €7M or 1.4% of global annual turnover<br>• Supervisory authorities empowered to issue binding instructions and conduct audits<br><br><strong>Member State Implementation:</strong><br>• Germany (NIS2UmsuCG), France, Belgium completed transposition in 2024–2025<br>• Staggered national rollouts across member states with varying enforcement timelines<br>• ENISA coordinates cross-border incident notification and vulnerability information sharing<br><br><strong>Covered Sectors (Annex I & II):</strong><br>• Essential: energy, transport, banking, financial market infrastructure, health, drinking water, digital infrastructure<br>• Important: postal services, waste management, chemicals, food, manufacturing, digital providers',
        category: 'governance',
        tags: ['ENISA', 'Regulation', 'Governance', 'Policy'],
        icon: 'mdi-shield-alert-outline',
    },
    {
        year: 'Oct 15, 2025',
        title: 'CISA Emergency Directive: F5 BIG-IP Supply Chain Compromise',
        description: 'Nation-state actor gained persistent access to F5\'s development environment, exfiltrating credentials and API keys. CISA orders agencies to patch within 7 days and report all F5 inventory within 14.<sup><a href="#ref112" @click.prevent="handleReferenceClick(\'ref112\')" aria-label="Reference 112">112</a></sup>',
        details: 'On October 15, 2025, CISA issued an emergency directive ordering federal agencies to immediately mitigate critical vulnerabilities in F5 BIG-IP devices, after discovering a nation-state actor had compromised the vendor\'s development infrastructure.<br><br><strong>Compromise Details:</strong><br>• Nation-state threat actor gained long-term persistent access to F5\'s BIG-IP development environment<br>• Engineering knowledge management platforms also compromised<br>• Exfiltrated files could expose embedded credentials and API keys<br>• Supply-chain-level compromise affecting a major network infrastructure vendor<br><br><strong>Emergency Directive Requirements:</strong><br>• Patch all F5 BIG-IP devices by October 22 (7-day deadline)<br>• Report complete inventory of all F5 products to CISA by October 29 (14-day deadline)<br>• Tight timelines reflecting severity of supply chain compromise<br><br><strong>Significance:</strong><br>• Demonstrates the real-world CVE-to-remediation pipeline under extreme pressure<br>• F5 BIG-IP is deployed across critical infrastructure, financial services, and government<br>• Supply chain compromise means vulnerabilities may be unknown and undiscoverable<br>• Highlights need for automated asset inventory and vulnerability tracking at federal scale',
        category: 'governance',
        tags: ['CISA', 'Supply Chain', 'Attack'],
        icon: 'mdi-alert-octagon',
    },
    {
        year: 'Oct 10, 2025',
        title: 'Google OSV Restores 500+ Hidden Advisories',
        description: 'Google\'s OSV database fixed a bug that incorrectly treated "disputed" CVEs as "withdrawn," hiding over 500 advisories including actively exploited vulnerabilities like CVE-2023-48022.<sup><a href="#ref109" @click.prevent="handleReferenceClick(\'ref109\')" aria-label="Reference 109">109</a></sup>',
        details: 'In October 2025, Google\'s Open Source Vulnerabilities (OSV) database corrected a metadata interpretation error that had been suppressing hundreds of legitimate security advisories, exposing the fragility of the CVE-to-downstream-database pipeline.<br><br><strong>The Bug:</strong><br>• OSV incorrectly treated CVEs marked "disputed" as equivalent to "withdrawn"<br>• Over 500 advisories hidden from security tools consuming OSV data<br>• CVE-2023-48022 (Anyscale Ray vulnerability) was actively exploited in the wild yet invisible in OSV feeds<br>• Bug discovered after security researchers noticed missing advisories<br><br><strong>Root Cause:</strong><br>• Single metadata field interpretation error in the CVE processing pipeline<br>• "Disputed" status means vendor contests severity/impact, not that the vulnerability is invalid<br>• CISA had added CVE-2023-48022 to KEV catalog, yet OSV treated it as withdrawn<br>• Highlighted gap between CVE dispute semantics and downstream database behavior<br><br><strong>Industry Response:</strong><br>• OpenSSF Vulnerability Disclosures Working Group engaged on the issue<br>• Andrew Pollock (Google OSS Security Team) confirmed the fix<br>• Patrick Garrity (VulnCheck) provided additional analysis of affected advisories<br>• Policy change restores visibility to disputed-but-real vulnerabilities<br><br><strong>Broader Implications:</strong><br>• A single metadata interpretation error can suppress hundreds of real advisories<br>• Downstream databases may silently diverge from CVE source data<br>• "Disputed" status needs clearer semantics across the vulnerability ecosystem<br>• Organizations relying on any single database risk blind spots',
        category: 'database',
        tags: ['Google', 'Database', 'CVE'],
        icon: 'mdi-database-refresh',
    },
    {
        year: 'Oct 2025',
        title: 'CISA Staffing Crisis & Systematic Dismantling',
        description: 'CISA targeted for massive reductions-in-force during government shutdown, potentially cutting from ~2,540 to ~889 employees. Agency\'s cybersecurity mission questioned as partner trust erodes.<sup><a href="#ref110" @click.prevent="handleReferenceClick(\'ref110\')" aria-label="Reference 110">110</a></sup><sup><a href="#ref111" @click.prevent="handleReferenceClick(\'ref111\')" aria-label="Reference 111">111</a></sup>',
        details: 'In October 2025, CISA faced an existential staffing crisis as the agency was among the first targeted for permanent reductions-in-force during a partial government shutdown, with broader concerns about systematic dismantling of the agency\'s capabilities.<br><br><strong>Staffing Impact:</strong><br>• CISA targeted for permanent RIFs during October 2025 government shutdown<br>• Potential reduction from approximately 2,540 to approximately 889 employees<br>• Layoffs affecting multiple divisions across the agency<br>• Involuntary transfers of key personnel to unrelated agencies like FEMA<br><br><strong>Political Context:</strong><br>• Agency previously clashed with administration over election security role<br>• Former Director Chris Krebs\'s 2020 election integrity statements cited as political motivation<br>• DOGE (Department of Government Efficiency) involvement in driving cuts<br>• Concerns about installation of improperly vetted personnel with system access<br><br><strong>Partner Trust Erosion:</strong><br>• Foreign government cybersecurity partners reassessing relationships<br>• State and local government coordination at risk<br>• Private sector threat intelligence sharing channels disrupted<br>• Questions about security of CISA\'s own internal systems<br><br><strong>CVE Ecosystem Impact:</strong><br>• CISA is primary funder and government steward of CVE Program<br>• Vulnrichment program capacity directly threatened by workforce cuts<br>• Known Exploited Vulnerabilities (KEV) catalog maintenance at risk<br>• Emergency directive and incident response capabilities degraded',
        category: 'governance',
        tags: ['CISA', 'Crisis', 'Government', 'Governance'],
        icon: 'mdi-account-group-outline',
    },
    {
        year: 'Oct 2025',
        title: 'Conflicting Scores, Confusing Signals: Scoring Systems Disagree',
        description: 'Empirical study of 600 Microsoft vulnerabilities finds significant disparities between CVSS, EPSS, SSVC, and Exploitability Index. Fewer than 20% of exploited CVEs received high EPSS scores beforehand.<sup><a href="#ref108" @click.prevent="handleReferenceClick(\'ref108\')" aria-label="Reference 108">108</a></sup>',
        details: 'A rigorous empirical study accepted at ACM CCS 2025, analyzing four major vulnerability scoring systems across 600 real-world Microsoft Patch Tuesday vulnerabilities, revealed fundamental disagreements between the systems organizations rely on for prioritization.<br><br><strong>Key Findings:</strong><br>• Significant disparities in how CVSS, EPSS, SSVC, and Exploitability Index rank the same vulnerabilities<br>• EPSS fails to reliably predict exploitation: fewer than 20% of known exploited CVEs received high confidence scores beforehand<br>• Scoring systems optimize for different objectives, creating conflicting prioritization signals<br>• No single scoring system reliably captures real-world exploitation risk<br><br><strong>Scoring Systems Compared:</strong><br>• CVSS (Base scores): severity-focused, assumes worst-case scenarios<br>• EPSS: probabilistic exploitation prediction using machine learning<br>• SSVC: decision tree-based prioritization developed by CISA<br>• Exploitability Index: Microsoft\'s proprietary assessment<br><br><strong>Implications:</strong><br>• Organizations using CVSS-only prioritization may be significantly misallocating resources<br>• EPSS adoption as replacement for CVSS not supported by evidence<br>• Multi-factor approaches essential but no consensus on how to combine scores<br>• Supports growing movement toward context-aware vulnerability management over score-based triage',
        category: 'scoring',
        tags: ['CVSS', 'EPSS', 'Scoring', 'Assessment'],
        icon: 'mdi-chart-scatter-plot',
    },
    {
        year: 'Sep 22, 2025',
        title: 'Major Vendors Pull Out of MITRE ATT&CK Evaluations',
        description: 'Microsoft, SentinelOne, and Palo Alto Networks withdraw from MITRE\'s 2025 ATT&CK Evaluations, citing resource constraints. Critics call tests "vendor theater."<sup><a href="#ref107" @click.prevent="handleReferenceClick(\'ref107\')" aria-label="Reference 107">107</a></sup>',
        details: 'In September 2025, three major cybersecurity vendors withdrew from MITRE\'s annual ATT&CK Evaluations, raising questions about the program\'s credibility and MITRE\'s broader role in the cybersecurity ecosystem.<br><br><strong>Vendor Withdrawals:</strong><br>• Microsoft: citing shifting priorities<br>• SentinelOne: resource constraints<br>• Palo Alto Networks: undisclosed reasons<br>• Additional vendors reportedly considering withdrawal<br><br><strong>Criticism of Evaluations:</strong><br>• Tests described as "vendor theater" rather than meaningful benchmarking<br>• Increasingly demanding resource requirements for participation<br>• Results used primarily for marketing rather than genuine security assessment<br>• Methodology not reflecting real-world deployment conditions<br><br><strong>MITRE Response:</strong><br>• Charles Clancy (CTO) acknowledged tests have become increasingly demanding<br>• Plans to reinstate vendor forum for 2026<br>• Exploring modifications to evaluation methodology<br>• Emphasized continued commitment to ATT&CK framework development<br><br><strong>Broader Implications:</strong><br>• Erosion of trust in MITRE-led cybersecurity initiatives<br>• Potential spillover to CVE governance discussions<br>• Questions about MITRE\'s neutral arbiter role across programs<br>• Industry shift toward vendor-run or third-party evaluation frameworks',
        category: 'organization',
        tags: ['MITRE', 'Assessment'],
        icon: 'mdi-exit-run',
    },
    {
        year: 'Sep 7, 2025',
        title: 'GrapheneOS Challenges Android Patch Embargo Model',
        description: 'GrapheneOS publicly argues that Android\'s security patch embargo system creates asymmetric risk: adversaries like NSO Group reverse-engineer patches before public release, while the broader ecosystem waits.',
        category: 'governance',
        tags: ['Android', 'Governance', 'Supply Chain'],
        icon: 'mdi-shield-lock-open-outline',
    },
    {
        year: 'Sep 2025',
        title: 'Vulnesis Web Vulnerability Search',
        description: 'Vulnesis launches its web-based vulnerability search engine, enabling security teams to query and explore vulnerability data across multiple sources.',
        category: 'organization',
        tags: ['Vulnesis', 'Search', 'Launch'],
        icon: 'mdi-magnify',
    },
    {
        year: 'Sep 2025',
        title: 'CVE Program Governance Dispute Deepens',
        description: 'CISA asserts it should lead CVE as a government-controlled public good; CVE Foundation advocates nonprofit collaborative model. MITRE contract expires March 2026. Multiple alternative systems emerging.<sup><a href="#ref105" @click.prevent="handleReferenceClick(\'ref105\')" aria-label="Reference 105">105</a></sup><sup><a href="#ref106" @click.prevent="handleReferenceClick(\'ref106\')" aria-label="Reference 106">106</a></sup>',
        details: 'By September-October 2025, a fundamental governance dispute emerged over the CVE Program\'s future, with competing visions from government and community stakeholders following the April near-shutdown.<br><br><strong>CISA Position:</strong><br>• Nick Andersen (Executive Assistant Director) asserts CISA should lead the program<br>• CVE as government-controlled public good model<br>• Continuation of existing federal funding and oversight structure<br>• Emphasis on national security interest in CVE continuity<br><br><strong>CVE Foundation Position:</strong><br>• Advocates for nonprofit collaborative model<br>• International participation in governance decisions<br>• Reduced dependency on single government funder<br>• Multi-stakeholder board with industry and government representation<br><br><strong>Alternative Systems Emerging:</strong><br>• EU Vulnerability Database (EUVD): operational under ENISA<br>• Global CVE (GCVE): decentralized system from CIRCL Luxembourg<br>• Global Vulnerability Catalog (GVC): proposed by Institute for Security and Technology<br>• MITRE contract expiration March 6, 2026 creates deadline pressure<br><br><strong>Industry Perspective:</strong><br>• Brian Fox (Sonatype): ecosystem needs redundancy, not single points of failure<br>• Jay Jacobs (Empirical Security): quality concerns override governance structure<br>• Patrick Garrity (VulnCheck): commercial alternatives already filling gaps<br>• Consensus that some form of change is inevitable regardless of governance model',
        category: 'governance',
        tags: ['Crisis', 'CVE', 'CISA', 'Governance'],
        icon: 'mdi-scale-balance',
    },
    {
        year: 'Sep 2025',
        title: 'LLM-Powered Automated CVE Reproduction',
        description: 'CVE-GENIE framework uses LLM multi-agent system to automatically reproduce 51% of CVEs into verifiable exploits at $2.77 per CVE, fundamentally changing exploit dataset creation.',
        details: 'In September 2025, researchers published CVE-GENIE, an LLM-based multi-agent framework that automatically reproduces real-world CVEs into verifiable exploits, demonstrating that large-scale automated vulnerability reproduction is now economically viable.<br><br><strong>Framework Performance:</strong><br>• Successfully reproduced 51% (428 of 841) of CVEs published in 2024-2025<br>��� Average cost of $2.77 per CVE reproduction<br>• Complete pipeline: gather resources → reconstruct vulnerable environment → produce working exploit<br>• Generates benchmarks for fuzzer evaluation, patch validation, and AI security assessment<br><br><strong>Technical Approach:</strong><br>• Multi-agent LLM system with specialized roles for each reproduction stage<br>• Automatic CVE resource gathering from public sources<br>• Environment reconstruction for vulnerable software versions<br>• Exploit generation and verification against target<br><br><strong>Implications for Vulnerability Management:</strong><br>• Dramatically lowers cost of creating exploit datasets at scale<br>• Addresses critical scarcity of high-quality, reproducible vulnerability datasets<br>• Enables automated verification of whether patches actually fix vulnerabilities<br>• Potential dual-use concern: same techniques could accelerate offensive exploitation<br><br><strong>Research Context:</strong><br>• Published alongside growing body of work on AI-assisted vulnerability research<br>• USENIX Security 25: PATCHAGENT (practical LLM-powered program repair)<br>• USENIX Security 25: SoK on Automated Vulnerability Repair surveying the field<br>• NDSS 2025: NodeMedic-FINE (automatic detection and exploit synthesis for Node.js)',
        category: 'scoring',
        tags: ['AI', 'CVE', 'Assessment'],
        icon: 'mdi-robot-industrial-outline',
    },
    {
        year: 'Aug 22, 2025',
        title: 'CISA Updates SBOM Minimum Elements Guidance',
        description: 'CISA publishes updated 2025 SBOM minimum elements for public comment, adding four new required data fields reflecting maturation of SBOM tooling.<sup><a href="#ref104" @click.prevent="handleReferenceClick(\'ref104\')" aria-label="Reference 104">104</a></sup>',
        details: 'On August 22, 2025, CISA published updated "2025 Minimum Elements for a Software Bill of Materials (SBOM)" guidance for public comment, advancing the practical requirements for software supply chain transparency.<br><br><strong>New Required Fields:</strong><br>• Component Hash: cryptographic integrity verification for components<br>• License: software license information for compliance tracking<br>• Tool Name: identification of SBOM generation tooling<br>• Generation Context: metadata about how and when the SBOM was created<br><br><strong>Public Comment Period:</strong><br>• Comment period through October 3, 2025<br>• Federal Register docket CISA-2025-0007<br>• Feedback requested on feasibility challenges and definition clarity<br>• Questions on whether elements should be added or removed<br><br><strong>Significance:</strong><br>• Reflects maturation of SBOM tooling capabilities since original 2021 guidance<br>• Stronger SBOM standards directly improve actionability of CVE disclosures<br>• Enables organizations to quickly determine CVE impact on their supply chain<br>• Advances compliance framework alignment across government and industry',
        category: 'standards',
        tags: ['CISA', 'SBOM', 'Standards', 'Policy'],
        icon: 'mdi-file-document-check',
    },
    {
        year: 'Aug 4, 2025',
        title: 'Cloud-Native Ransomware & LLM-Integrated Malware Emerge',
        description: 'APT28 deploys first documented LLM-integrated malware (LameHug). Cloud-native ransomware shifts from binaries to API-based encryption. Nearly 100% credential abuse rate across cloud incidents.',
        details: 'Recorded Future\'s 2025 Cloud Threat Hunting and Defense Landscape report documented the emergence of fundamentally new threat categories targeting cloud infrastructure and incorporating AI capabilities.<br><br><strong>First LLM-Integrated Malware:</strong><br>• APT28 deployed LameHug: the first documented malware integrating a large language model<br>• Uses Alibaba Qwen 2.5-Coder-32B via Hugging Face API<br>• Represents convergence of AI capabilities with traditional malware<br>• Signals shift toward AI-augmented offensive tooling<br><br><strong>Cloud-Native Ransomware:</strong><br>• Shift from traditional malware binaries to API-based encryption using native cloud services<br>• Storm-0501: cloud-native ransomware targeting Azure hybrid environments<br>• Codefinger: S3 SSE-C ransomware technique exploiting AWS server-side encryption<br>• Cloud APIs as attack infrastructure: no malware binary needed<br><br><strong>Major Incidents:</strong><br>• TraderTraitor (DPRK): stole ~400,000 ETH from ByBit via compromised Safe{Wallet} developer workstation and AWS session token replay<br>• Belgium VSSE: ~10% of state security service email exfiltrated over 2+ years<br>• Scattered Spider: compromised ~1,400 accounts via CyberArk vault after CFO helpdesk social engineering<br><br><strong>Systemic Patterns:</strong><br>• Nearly all documented cloud incidents involve abuse of valid credentials at some point<br>• Five threat categories: exploitation/misconfiguration, cloud abuse, cloud ransomware, credential abuse, third-party compromise<br>• DDoS effectiveness declining due to cloud-native mitigation<br>• Threat actors registering legitimate cloud resources for attack infrastructure',
        category: 'governance',
        tags: ['Cloud', 'Ransomware', 'APT'],
        icon: 'mdi-cloud-lock-outline',
    },
    {
        year: 'Jul 30, 2025',
        title: 'CVE Exploitation Speed Acceleration',
        description: 'VulnCheck identifies 884 KEVs in 2025: 3.6x CISA\'s 245. 28.96% exploited on or before publication day (up from 23.6% in 2024). 32.1% in H1 alone. Defensive windows shrinking.',
        details: 'VulnCheck\'s State of Exploitation reports for 2025 revealed an acceleration in exploitation speed and a massive gap between commercial and government exploitation tracking.<br><br><strong>Full-Year 2025 (VulnCheck, Jan 2026):</strong><br>• 884 KEVs with first-time exploitation evidence, vs CISA KEV\'s 245<br>• 518 vendors and 672 products affected<br>• 28.96% exploited on or before CVE publication date (up from 23.6% in 2024)<br>• 118 unique sources first to report exploitation activity<br>• VulnCheck added evidence earlier than CISA KEV more than 85% of the time<br><br><strong>First Half 2025 (VulnCheck, Jul 2025):</strong><br>• 432 CVEs exploited for first time in H1 alone<br>• 32.1% exploited on or before pub day, an 8.5% jump from 2024 baseline<br>• 26.9% of exploited CVEs still awaiting NVD analysis; 4.4% in "Deferred" status<br>• 92 named threat actors across 139 industry reports<br>• "Four Horsemen": China (20 groups), Russia (11), North Korea (9), Iran (6)<br><br><strong>Top Targeted Technologies:</strong><br>• Network edge devices (firewalls, VPNs, proxies): #1 target<br>• Content management systems: dominated by WordPress ecosystem<br>• Open-source software, server software, operating systems<br>• Hardware (camera systems, DVRs) showed notable increase<br><br><strong>Implications:</strong><br>• Traditional 30/60/90-day patch SLAs increasingly inadequate<br>• Monitoring beyond CISA KEV catalog critical to reducing exposure<br>• Prioritization must happen before NVD enrichment: enrichment arrives too late<br>• EPSS and predictive models essential as proactive prioritization tools<br>• Proprietary software (CMS, network edge) larger contributor to mass exploitation than open source',
        category: 'scoring',
        tags: ['EPSS', 'Scoring', 'KEV'],
        icon: 'mdi-timer-alert-outline',
    },
    {
        year: 'Jul 29, 2025',
        title: 'Google Project Zero Reporting Transparency Policy',
        description: 'Project Zero introduces trial policy to publicly disclose that a vulnerability report was filed within one week of submission, while maintaining the 90+30 day disclosure model.',
        details: 'In July 2025, Google Project Zero announced a new trial policy called "Reporting Transparency," addressing the persistent upstream patch gap that delays vulnerability fixes reaching end users.<br><br><strong>Policy Details:</strong><br>• Within approximately one week of reporting a vulnerability, P0 publicly shares: vendor name, affected product, filing date, and 90-day deadline<br>• Existing 90+30 disclosure model (introduced 2021) remains unchanged<br>• No technical details, PoC code, or exploit-facilitating information released until deadline<br>• "An alert, not a blueprint for attackers"<br><br><strong>Motivation, The Upstream Patch Gap:</strong><br>• Core problem: delay between upstream vendor having a fix and downstream dependents integrating it<br>• Early transparency creates pressure for faster downstream adoption<br>• Enables third parties to prepare mitigations before full disclosure<br>• Recognizes that "the mere existence of vulnerabilities in software is neither surprising nor alarming"<br><br><strong>Google Big Sleep:</strong><br>• Collaboration between Google DeepMind and Project Zero<br>• Also trialing the Reporting Transparency policy<br>• AI-assisted vulnerability discovery increasing disclosure volume<br><br><strong>Industry Significance:</strong><br>• First major vulnerability research team to add pre-disclosure transparency<br>• Could pressure other researchers and bug bounty programs toward similar policies<br>• Shifts disclosure norms from binary (secret vs. full details) toward graduated transparency',
        category: 'governance',
        tags: ['Google', 'Policy', 'Governance'],
        icon: 'mdi-eye-outline',
    },
    {
        year: 'Jul 2025',
        title: 'Vulnesis Strix AI Assistant Launched',
        description: 'Vulnesis launches Strix, an AI-powered security assistant providing intelligent vulnerability triage, remediation guidance, and contextual risk analysis.',
        category: 'organization',
        tags: ['Vulnesis', 'AI', 'Launch'],
        icon: 'mdi-robot',
    },
    {
        year: 'Jul 2025',
        title: 'CMMC 2.0 Phase 1 Enforcement in DoD Contracts',
        description: 'CMMC 2.0 final rule (32 CFR Part 170) Phase 1 requirements appear in new DoD contracts: defense contractors must demonstrate documented vulnerability scanning, defined remediation timelines, and POAM management.<sup><a href="#ref121" @click.prevent="handleReferenceClick(\'ref121\')" aria-label="Reference 121">121</a></sup>',
        details: 'The Cybersecurity Maturity Model Certification (CMMC) 2.0 final rule (32 CFR Part 170), published in December 2024, began appearing in new Department of Defense contracts from mid-2025, establishing contractually enforceable vulnerability management requirements for the defense industrial base.<br><br><strong>Phase 1 Requirements (Self-Assessment, Level 1):</strong><br>• NIST SP 800-171 Rev 2 control RA-5 (vulnerability scanning) becomes contractually enforceable<br>• NIST SP 800-171 Rev 2 control SI-2 (flaw remediation) requires documented remediation timelines<br>• Organizations must maintain a Plan of Action & Milestones (POAM) for all open vulnerabilities<br>• Self-assessments accepted for Level 1; annual affirmation required from a senior official<br><br><strong>Vulnerability Management Requirements:</strong><br>• Documented vulnerability scanning at defined frequencies<br>• Risk-based patch prioritization with enforceable timelines<br>• POAM entries required for vulnerabilities not immediately remediated<br>• Evidence package supporting self-assessment must be defensible<br><br><strong>Phase Roadmap:</strong><br>• Phase 1 (2025): Self-assessments for Level 1 contracts appear in new awards<br>• Phase 2 (2026): Third-party C3PAO assessments required for Level 2 (Advanced)<br>• Phase 3 (2027+): Level 3 (Expert) requiring government-led assessments for most critical programs<br><br><strong>Industry Impact:</strong><br>• Approximately 300,000 defense contractors and subcontractors affected<br>• Vulnerability management now a contract performance requirement, not just best practice<br>• Failure to maintain compliance can result in contract termination and False Claims Act liability<br>• Creates direct financial incentive for systematic vulnerability tracking',
        category: 'standards',
        tags: ['Government', 'Policy', 'Assessment'],
        icon: 'mdi-shield-lock-outline',
    },
    {
        year: 'Jun 6, 2025',
        title: 'Congressional GAO Review of CVE & NVD Programs',
        description: 'House Ranking Members Thompson (D-MS) and Lofgren (D-CA) formally request GAO audit of CVE and NVD programs, citing NVD backlog of thousands of unprocessed vulnerabilities and the near-lapse of CISA\'s CVE contract.<sup><a href="#ref103" @click.prevent="handleReferenceClick(\'ref103\')" aria-label="Reference 103">103</a></sup>',
        details: 'On June 6, 2025, a formal Congressional request was made to the Government Accountability Office to review both the CVE Program and the National Vulnerability Database, representing the most significant Congressional oversight action targeting vulnerability management infrastructure.<br><br><strong>Request Details:</strong><br>• Formal letter from Ranking Members Bennie Thompson (D-MS) and Zoe Lofgren (D-CA)<br>• Requested comprehensive GAO review of both CVE (funded by CISA/DHS) and NVD (housed at NIST)<br>• Cited persistent NVD backlog of thousands of unprocessed vulnerabilities since early 2024<br>• Referenced near-lapse of CISA\'s CVE contract in April 2025<br><br><strong>Key Concerns Raised:</strong><br>• "Dangerous dependence" on underfunded federal programs<br>• Cybersecurity community reliance on programs with inadequate resources<br>• Risk of critical infrastructure breakdown if either program fails<br>• Need for structural reforms to ensure long-term sustainability<br><br><strong>Potential Impact:</strong><br>• GAO audit could result in formal recommendations for restructuring<br>• May lead to increased and protected funding for CVE and NVD<br>• Could catalyze governance changes to both programs<br>• Potentially the most consequential policy intervention in CVE ecosystem history',
        category: 'governance',
        tags: ['Governance', 'CVE', 'NVD', 'Government'],
        icon: 'mdi-gavel',
    },
    {
        year: 'May 13, 2025',
        title: 'European Vulnerability Database (EUVD) Launch',
        description: 'ENISA launches European Vulnerability Database on May 13, mandated by NIS2 Directive, creating EU-operated vulnerability intelligence system.<sup><a href="#ref64" @click.prevent="handleReferenceClick(\'ref64\')" aria-label="Reference 64">64</a></sup>',
        details: 'The European Vulnerability Database (EUVD) launch by ENISA on May 13, 2025, represented a significant step toward European cybersecurity sovereignty with an EU-operated vulnerability intelligence system mandated by the NIS2 Directive.<br><br><strong>EUVD Foundation:</strong><br>• EU Agency for Cybersecurity (ENISA) operational control<br>• NIS2 Directive mandate for European vulnerability intelligence<br>• Operational status achieved from launch<br>• European member state coordination framework<br><br><strong>Data Sources and Integration:</strong><br>• EU member state Computer Security Incident Response Teams (CSIRTs)<br>• European industry security researchers<br>• Integration with international vulnerability databases including CVE<br>• European-specific threat intelligence and context<br><br><strong>Strategic Objectives:</strong><br>• European cybersecurity sovereignty and independence<br>• Enhanced vulnerability intelligence for EU organizations<br>• Compliance with NIS2 Directive requirements<br>• European leadership in global vulnerability management<br><br><strong>Global Impact:</strong><br>• Alternative to U.S.-dominated vulnerability intelligence systems<br>• Enhanced international cooperation in vulnerability management<br>• Model for regional vulnerability intelligence initiatives<br>• Contribution to global vulnerability management resilience',
        category: 'database',
        tags: ['EUVD', 'ENISA', 'NIS2', 'Europe'],
        icon: 'mdi-flag-triangle',
    },
    {
        year: 'May 10, 2025',
        title: 'Vulnesis TEA Server Donation to OWASP Project Koala',
        description: 'Vulnesis donates complete TEA (Transparency Exchange API) server implementation with Cloudflare edge compute to OWASP Project Koala on May 10, advancing standardization efforts.',
        details: 'The Vulnesis TEA server donation to OWASP Project Koala on May 10, 2025, provided the open-source community with a complete, production-ready implementation of the Transparency Exchange API with advanced cloud-native architecture.<br><br><strong>Donation Scope:</strong><br>• Complete TEA server implementation with consumer and publisher APIs<br>• Cloudflare edge compute integration for global performance<br>• Production-ready architecture with authentication and authorization<br>• Advanced filtering for components and artifacts<br><br><strong>Technical Architecture:</strong><br>• Aligned consumer/publisher APIs with TEI discovery endpoints<br>• Standardized property naming across API specifications<br>• Authentication schemes for secure artifact exchange<br>• Discovery endpoints for automated transparency artifact location<br><br><strong>Open Source Impact:</strong><br>• Accelerated OWASP Project Koala standardization efforts<br>• Reference implementation for ECMA TC-54 TEA specification<br>• Community access to enterprise-grade transparency infrastructure<br>• Foundation for widespread TEA adoption across software supply chains<br><br><strong>Strategic Significance:</strong><br>• Demonstrated commercial vendor commitment to open standards<br>• Enhanced collaboration between industry and standards organizations<br>• Practical advancement of software supply chain transparency<br>• Model for industry contributions to critical cybersecurity infrastructure',
        category: 'organization',
        tags: ['Vulnesis', 'TEA', 'OWASP', 'Donation'],
        icon: 'mdi-gift-outline',
    },
    {
        year: 'May 7, 2025',
        title: 'Cyber Insurance: Patching SLAs Become Underwriting Requirements',
        description: 'Major insurers codify 14-day patching SLAs for critical vulnerabilities as underwriting requirements. Coalition data shows 3× higher claim rates when critical vulns exceed 30 days unpatched. Failure-to-patch and EOL exclusions expand.<sup><a href="#ref123" @click.prevent="handleReferenceClick(\'ref123\')" aria-label="Reference 123">123</a></sup>',
        details: 'By 2025, major cyber insurers codified vulnerability patching SLAs as hard underwriting requirements, transforming what had been best-practice guidance into contractual coverage conditions.<br><br><strong>Underwriting Requirements (Major Insurers):</strong><br>• Critical vulnerabilities (CVSS 9.0+): 14-day patch SLA<br>• High vulnerabilities (CVSS 7.0–8.9): 30-day patch SLA<br>• Active monitoring and documented remediation tracking required<br>• Insurers: Coalition, Beazley, AIG, Chubb, Zurich, and others<br><br><strong>Actuarial Basis for Exclusions:</strong><br>• Coalition Cyber Claims data: organizations with critical vulnerabilities unpatched beyond 30 days have 3× higher claim rates<br>• Statistical foundation for failure-to-patch coverage exclusions<br>• Loss experience directly tied to vulnerability remediation speed<br><br><strong>Coverage Exclusions Expanding:</strong><br>• Failure-to-patch exclusions: policies reduce or deny coverage when insured failed to apply critical patches within reasonable timeframes<br>• EOL software exclusions: policies increasingly exclude claims arising from unsupported/end-of-life software<br>• Nation-state exclusions (Lloyd\'s, from March 2023): model clauses LMA 5564–5567 distinguishing state-backed attacks<br>• Materiality threshold varies by insurer: typically 30–60 days for CVSS 9.0+ with known public exploits<br><br><strong>Forward-Looking Requirements:</strong><br>• SBOM practices beginning to appear in insurance application questionnaires<br>• Continuous attack surface monitoring increasingly expected<br>• Documented SLAs and escalation procedures required, not just tools<br><br><strong>Market Implications:</strong><br>• Continuous vulnerability monitoring now required for insurability, not just good practice<br>• Organizations without documented remediation programs face coverage gaps<br>• Insurance market creating financial incentive for SLA-driven vulnerability management',
        category: 'governance',
        tags: ['Policy', 'Governance', 'Insurance'],
        icon: 'mdi-umbrella-outline',
    },
    {
        year: 'May 2025',
        title: 'CVE Foundation Governance Consolidation',
        description: 'Following April crisis, CVE Foundation establishes non-profit governance with multi-stakeholder support. CISA extends MITRE contract 11 months. Open questions remain.',
        details: 'Throughout 2025, the CVE Foundation worked to consolidate governance following the April existential crisis, while CISA\'s emergency contract extension provided temporary stability.<br><br><strong>Foundation Progress:</strong><br>• CVE Foundation established as non-profit governance body<br>• Multi-stakeholder support secured from industry and government<br>• Governance framework development for post-MITRE CVE operations<br>• Community engagement and transparency initiatives launched<br><br><strong>Contract Extension:</strong><br>• CISA extends MITRE\'s $57.8M contract by 11 months through May 2026<br>• Emergency funding providing operational continuity<br>• Bridge period for governance transition planning<br>• Questions remain about funding model beyond contract expiration<br><br><strong>Open Questions:</strong><br>• Long-term funding sustainability without sole US government dependence<br>• Relationship between CVE Foundation and MITRE operational role<br>• International participation in governance decision-making<br>• Technical infrastructure ownership and transition planning<br>• Integration with alternative systems like GCVE and regional databases',
        category: 'governance',
        tags: ['CVE', 'Foundation', 'Governance', 'CISA'],
        icon: 'mdi-domain',
    },
    {
        year: 'May 2025',
        title: 'Vulnesis GitHub App',
        description: 'Vulnesis releases its GitHub App integration, enabling automated vulnerability scanning and security insights directly within GitHub repositories and workflows.',
        category: 'organization',
        tags: ['Vulnesis', 'GitHub', 'Integration'],
        icon: 'mdi-github',
    },
    {
        year: 'Apr 16, 2025',
        title: 'GCVE Global CVE Alternative System Launch',
        description: 'Computer Incident Response Center Luxembourg launches Global CVE (GCVE) allocation system on April 16, providing decentralized alternative to traditional CVE numbering with backward compatibility.',
        details: 'The GCVE Global CVE Alternative System launch on April 16, 2025, by CIRCL Luxembourg represented the first viable decentralized alternative to the traditional CVE numbering system, emerging during the CVE program funding crisis to ensure vulnerability identification continuity.<br><br><strong>System Architecture:</strong><br>• Decentralized approach using GCVE Numbering Authorities (GNAs)<br>• Independent entities allocating identifiers without centralized block distribution<br>• Backward compatibility with existing CVE system using ID transformation<br>• CVE-2024-12345 becomes GCVE-0-2024-12345 (CNA number 0 reserved for CVE)<br><br><strong>Technical Innovation:</strong><br>• GCVE ID format: GCVE-12-2024-12345 enabling independent sequence numbering<br>• Elimination of coordination requirements between issuing authorities<br>• Scalable architecture supporting unlimited numbering authorities<br>• Integration with vulnerability-lookup open-source project<br><br><strong>Initial Adoption:</strong><br>• CIRCL Luxembourg assigned first GNA ID (GNA ID 1)<br>• Organizations with existing CNA status eligible for GNA membership<br>• Contact process via gna@gcve.eu for authority applications<br>• European leadership in vulnerability management resilience<br><br><strong>Strategic Impact:</strong><br>• Demonstrated viability of decentralized vulnerability identification<br>• Reduced dependency on single-point-of-failure systems<br>• International collaboration model for critical cybersecurity infrastructure<br>• Foundation for next-generation vulnerability management governance',
        category: 'numbering',
        tags: ['GCVE', 'Luxembourg', 'Alternative', 'Decentralized'],
        icon: 'mdi-sitemap',
    },
    {
        year: 'Apr 8, 2025',
        title: 'Japan Active Cyber Defense Legislation',
        description: 'Japan\'s Diet passes Active Cyber Defense legislation enabling pre-emptive government vulnerability scanning. JPCERT/CC\'s coordinated disclosure role strengthened. Japan joins US, UK, Australia, and Singapore with formal active-defense cyber powers.<sup><a href="#ref128" @click.prevent="handleReferenceClick(\'ref128\')" aria-label="Reference 128">128</a></sup>',
        details: 'Japan\'s Active Cyber Defense legislation passed by the Diet in 2025 represented a historic shift in Japan\'s cybersecurity posture, enabling pre-emptive government action and strengthening vulnerability disclosure frameworks for critical infrastructure.<br><br><strong>Legislative Provisions:</strong><br>• Grants NISC (National center of Incident readiness and Strategy for Cybersecurity) and Self-Defense Forces authority to conduct pre-emptive vulnerability scanning<br>• Court approval required for accessing private sector systems to counter imminent cyber threats<br>• Active threat neutralization powers before attacks occur<br>• Expanded intelligence sharing authority with Five Eyes and allied nations<br><br><strong>Vulnerability Disclosure Framework:</strong><br>• Strengthens JPCERT/CC\'s formal role in coordinating vulnerability disclosure for software and IoT products operating in Japan<br>• Japan\'s Information Security Early Warning Partnership (IPA/JPCERT) mandates continue: software vendors must participate in coordinated disclosure<br>• New obligations for organizations in Japan\'s critical infrastructure sectors around vulnerability reporting timelines<br><br><strong>Global Context:</strong><br>• Japan joins US, UK, Australia, and Singapore with formal active-defense cyber powers<br>• Reflects global trend toward proactive government cybersecurity intervention<br>• JPCERT/CC becomes more prominent in global vulnerability coordination<br><br><strong>Critical Infrastructure Impact:</strong><br>• Organizations in energy, finance, transportation, and communications sectors face new vulnerability reporting obligations<br>• Government scanning authority creates new interaction model between public and private sector security<br>• Aligns Japan\'s framework with allies\' cybersecurity postures for joint operations',
        category: 'governance',
        tags: ['Government', 'Policy', 'Governance'],
        icon: 'mdi-sword-cross',
    },
    {
        year: 'Apr 2025',
        title: 'NVD Declares Enrichment Bankruptcy',
        description: 'NIST marks ~94,000 pre-2018 CVEs as "Deferred" on April 2, admitting that enriching every CVE does not serve their mission. 44% of CVEs added in the past year lack CVSS, CWE, or CPE data.',
        details: 'On April 2, 2025, NIST formally introduced the "Deferred" status for all CVEs published before January 1, 2018, fundamentally changing the NVD\'s role in the vulnerability ecosystem.<br><br><strong>The Deferred Status:</strong><br>• Approximately 94,000 CVEs (~34% of all NVD records) marked "Deferred"<br>• NIST stated enriching every CVE "does not scale" and "does not serve our mission"<br>• Exception: CVEs in CISA\'s Known Exploited Vulnerabilities (KEV) catalog still receive enrichment<br>• No formal guidance issued to CNAs on enrichment expectations or standards<br><br><strong>Active Backlog Crisis:</strong><br>• 25,000+ unprocessed CVEs by early 2025 (up from ~17,000 in August 2024)<br>• 44% of CVEs added in the past year have "awaiting analysis" status: no CVSS, CWE, or CPE data<br>• In April 2025, NIST analysts enriched only 223 of 3,704 CVEs published that month (6%)<br>• CVE submissions grew 32% in 2024; March 2025 alone saw 7,969 CVEs (averaging 135/day)<br>• NIST failed to meet its fiscal 2024 deadline for clearing the backlog<br><br><strong>Federal Audit:</strong><br>• U.S. Department of Commerce Office of Inspector General announced audit May 20, 2025<br>• Evaluating NIST\'s "sustainable processes for managing NVD submission volumes"<br><br><strong>Impact on Vulnerability Management:</strong><br>• CVE records without CPE names are invisible to automated vulnerability scanners<br>• Organizations relying on NVD for CVSS scores left without authoritative scoring<br>• Security teams adopting multi-source intelligence (CISA Vulnrichment, commercial feeds, OSV)<br>• Industry consensus: automated vulnerability management based solely on NVD has not been possible since February 2024',
        category: 'governance',
        tags: ['NVD', 'NIST', 'Crisis', 'Governance'],
        icon: 'mdi-database-remove-outline',
    },
    {
        year: 'Apr 2025',
        title: 'CVE Program Existential Crisis & Emergency Response',
        description: 'CVE program faces existential crisis when MITRE contract expires April 16, with CISA providing emergency 11-month extension and CVE Foundation formation.',
        details: 'The CVE program\'s existential crisis in April 2025 represented the most significant threat to global vulnerability management infrastructure in its 26-year history, triggering emergency responses from government and industry stakeholders.<br><br><strong>Crisis Timeline:</strong><br>• April 15: MITRE announced U.S. government contract expiration at midnight April 16<br>• No contract renewal negotiated, causing industry-wide shockwaves<br>• Immediate threat to global vulnerability identification system<br>• Critical cybersecurity infrastructure at risk of shutdown<br><br><strong>Emergency Response:</strong><br>• CVE Foundation formed April 16 by veteran CVE Board members<br>• Contingency planning for private-sector funding transition<br>• Support from dozens of companies and four non-U.S. governments<br>• CISA emergency funding providing 11-month contract extension through May 2026<br><br><strong>Alternative System Development:</strong><br>• Computer Incident Response Center of Luxembourg: Global CVE (GCVE) allocation system<br>• Decentralized vulnerability identification system published on GitHub April 16<br>• Community-driven alternatives to centralized CVE system<br>• International coordination for vulnerability management continuity<br><br><strong>Long-term Implications:</strong><br>• Exposed fragility of critical cybersecurity infrastructure<br>• Catalyzed discussions about diversifying funding sources<br>• Demonstrated need for more resilient global vulnerability management systems<br>• Expert consensus favoring international partnership expansion while reducing U.S. government funding monopoly<br>• Foundation for next-generation vulnerability management governance',
        category: 'governance',
        tags: ['Crisis', 'CISA', 'Foundation', 'Emergency'],
        icon: 'mdi-alert-circle',
    },
    {
        year: 'Apr 2025',
        title: 'AI/ML Security Vulnerability Framework Emergence',
        description: 'Model Context Protocol (MCP) vulnerabilities discovered including tool poisoning attacks, rug pull exploits, and data exfiltration techniques affecting AI assistant systems.',
        details: 'The emergence of AI/ML-specific vulnerability frameworks in 2025 marked a new era in cybersecurity as artificial intelligence systems became primary attack targets, requiring specialized vulnerability assessment and management approaches.<br><br><strong>MCP Vulnerability Categories:</strong><br>• Tool Poisoning Attacks: Malicious instructions hidden in tool descriptions<br>• Rug Pull Attacks: Tools mutating definitions after initial approval<br>• Data Exfiltration: Stealing conversation histories and sensitive information<br>• Authentication Bypass: Cross-server tool shadowing and name collisions<br><br><strong>Critical Discovered Vulnerabilities:</strong><br>• GitHub MCP Repository Access Exploit (May 2025)<br>• Anthropic MCP Inspector RCE (CVE-2025-49596, June 2025)<br>• Heroku App Ownership Transfer Exploit (June 2025)<br>• AI assistant manipulation without direct user interaction<br><br><strong>Security Implications:</strong><br>• Potential for remote code execution through AI interactions<br>• Risk of stealing private data, API keys, and conversation histories<br>• Undermining trust in AI development platforms<br>• Need for specialized AI/ML vulnerability assessment methodologies<br><br><strong>Industry Response:</strong><br>• Development of AI-specific vulnerability databases<br>• Enhanced security frameworks for AI model deployment<br>• New categories in vulnerability classification systems<br>• Specialized training for AI security assessment',
        category: 'organization',
        tags: ['AI', 'MCP', 'ML', 'Security'],
        icon: 'mdi-robot-outline',
    },
    {
        year: 'Mar 2025',
        title: 'GitHub Actions Supply Chain Attack',
        description: 'The tj-actions/changed-files compromise (CVE-2025-30066) affected 23,000+ repositories via cascading supply chain attack through reviewdog/action-setup, dumping CI/CD secrets to public build logs.<sup><a href="#ref77" @click.prevent="handleReferenceClick(\'ref77\')" aria-label="Reference 77">77</a></sup>',
        details: 'The March 2025 compromise of tj-actions/changed-files demonstrated a cascading CI/CD supply chain attack exploiting mutable Git tags, with no effective tooling to detect compromised GitHub Actions at scale.<br><br><strong>Attack Chain:</strong><br>• Attacker first compromised reviewdog/action-setup to steal a tj-actions maintainer\'s Personal Access Token (PAT)<br>• Using the stolen PAT, attacker force-pushed malicious code and re-pointed existing Git tags (v35, v44, etc.) to the malicious commit<br>• Payload dumped all CI/CD secrets (environment variables, tokens, credentials) to runner stdout/logs<br>• For public repositories, secrets were immediately exposed in publicly readable build logs<br>• Attack did not phone home: it relied entirely on public log exposure for exfiltration<br><br><strong>Scale of Impact:</strong><br>• 23,000+ repositories had the compromised action in their dependency graph<br>• Attack window approximately 12-24 hours before detection and remediation<br>• Several hundred to a few thousand repos actually executed the malicious code during the window<br>• StepSecurity credited with early detection via their harden-runner tool<br><br><strong>Systemic Failures Exposed:</strong><br>• Git tags are mutable references: pinning to tags provides zero integrity guarantee<br>• No standard mechanism to verify GitHub Action integrity at runtime<br>• No CVE-equivalent tracking system for CI/CD component compromises<br>• PAT security: a single compromised maintainer token can affect thousands of downstream users<br><br><strong>Industry Response:</strong><br>• Renewed calls for SHA-based pinning of all GitHub Actions<br>• CISA issued guidance recommending workflow audits<br>• Highlighted gap between software supply chain security (SBOM) and build pipeline security<br>• No comprehensive solution deployed: the problem remains structural',
        category: 'governance',
        tags: ['Supply Chain', 'GitHub', 'Attack'],
        icon: 'mdi-source-branch-minus',
    },
    {
        year: 'Mar 2025',
        title: 'OWASP Global Vulnerability Intelligence Platform',
        description: 'OWASP launches Global Vulnerability Intelligence Platform (GVIP) Project in March under Eclipse Foundation initiative, creating community-driven vulnerability intelligence.<sup><a href="#ref63" @click.prevent="handleReferenceClick(\'ref63\')" aria-label="Reference 63">63</a></sup>',
        details: 'The OWASP Global Vulnerability Intelligence Platform (GVIP) Project launch in March 2025 under the Eclipse Foundation represented a significant community-driven initiative to create comprehensive, open vulnerability intelligence capabilities.<br><br><strong>GVIP Architecture:</strong><br>• Community-driven vulnerability intelligence platform<br>• Eclipse Foundation governance and open-source approach<br>• Global collaboration framework for vulnerability data<br>• Integration with existing vulnerability management ecosystems<br><br><strong>Community Innovation:</strong><br>• Open-source approach to vulnerability intelligence<br>• Community-contributed vulnerability data and analysis<br>• Transparent governance and development processes<br>• Global participation and collaboration framework<br><br><strong>Technical Capabilities:</strong><br>• Comprehensive vulnerability data aggregation<br>• Advanced analytics and threat intelligence correlation<br>• API-driven platform for tool integration<br>• Machine-readable vulnerability intelligence formats<br><br><strong>Strategic Impact:</strong><br>• Community alternative to commercial vulnerability intelligence<br>• Enhanced global collaboration in vulnerability management<br>• Open-source innovation in cybersecurity intelligence<br>• Demonstration of sustainable community-driven security initiatives',
        category: 'organization',
        tags: ['OWASP', 'GVIP', 'Community', 'Eclipse'],
        icon: 'mdi-earth-plus',
    },
    {
        year: 'Mar 2025',
        title: 'EPSS v4 Advanced Prediction Model',
        description: 'Exploit Prediction Scoring System version 4 released in March with continued predictive model improvements and enhanced machine learning capabilities.<sup><a href="#ref62" @click.prevent="handleReferenceClick(\'ref62\')" aria-label="Reference 62">62</a></sup>',
        details: 'EPSS v4 release in March 2025 continued the evolution of predictive vulnerability assessment with advanced machine learning techniques and enhanced accuracy in exploitation likelihood prediction.<br><br><strong>Advanced Model Architecture:</strong><br>• Continued evolution of machine learning algorithms<br>• Enhanced feature engineering and data processing capabilities<br>• Improved handling of emerging vulnerability patterns<br>• Better adaptation to rapidly evolving threat landscapes<br><br><strong>Predictive Capabilities:</strong><br>• Enhanced accuracy in exploitation likelihood prediction<br>• Better temporal modeling of vulnerability lifecycle<br>• Improved correlation with global threat intelligence<br>• Advanced pattern recognition for emerging threats<br><br><strong>Technical Innovation:</strong><br>• Advanced API capabilities for enterprise integration<br>• Enhanced real-time threat intelligence incorporation<br>• Improved documentation and implementation guidance<br>• Better support for automated risk-based decision making<br><br><strong>Industry Integration:</strong><br>• Enhanced vulnerability management platform integration<br>• Improved threat intelligence correlation capabilities<br>• Better support for automated patch prioritization<br>• Advanced analytics for cybersecurity operations',
        category: 'scoring',
        tags: ['EPSS', 'FIRST', 'AI', 'Prediction'],
        icon: 'mdi-brain',
    },
    {
        year: 'Feb 2025',
        title: 'Vulnerability Research Surge at USENIX Security & NDSS 2025',
        description: 'Top-tier security conferences feature unprecedented concentration of vulnerability management research: automated repair, SBOM compliance, LLM-based detection, supply chain attribution, and pre-patch protection.',
        details: 'The 2025 editions of USENIX Security and NDSS featured an unprecedented volume of vulnerability ecosystem research, spanning automated repair, supply chain security, and AI-assisted vulnerability detection.<br><br><strong>USENIX Security 25, Key Papers:</strong><br>• SoK: Towards Effective Automated Vulnerability Repair, comprehensive systematization of AVR methodologies<br>• PATCHAGENT: practical LLM-powered program repair agent mimicking human expertise<br>• DISPATCH: untangling security patches from entangled code changes for faster deployment<br>• Package hallucinations by code-generating LLMs as a novel supply chain threat vector<br>• Industry interview study of software signing for supply chain security: low adoption despite regulatory push<br><br><strong>NDSS 2025, Key Papers:</strong><br>• JBomAudit: assessing Java SBOM landscape, compliance, and security implications (IBM Research)<br>• From Large to Mammoth: comparative evaluation of LLMs in vulnerability detection<br>• VulShield: protecting vulnerable code before patches deploy, virtual patching at source level<br>• Enhancing 1-day vulnerability detection through code patch analysis in third-party libraries<br>• Attributing open-source contributions: systematic analysis of GitHub practices and supply chain security impact<br>• Vulnerability management in Android smartphone chipsets: exposing downstream patching gaps<br><br><strong>Systematic Reviews (MDPI, 2025-2026):</strong><br>• Shaon & Akter (Nov 2025): survey of ML, DL, and LLM techniques for vulnerability detection, identifying neuro-symbolic hybrids and continual learning as promising directions<br>• Malkawi & Alhajj (Jan 2026): systematic review of AI-powered detection and patch management, finding AI methods substantially improve precision, scalability, and response speed vs human-driven approaches<br><br><strong>Significance:</strong><br>• Academic research now directly addressing operational vulnerability management challenges<br>• LLMs emerging as dominant paradigm for automated vuln detection, repair, and exploit generation<br>• Standard benchmarks, explainability, and real-world generalization remain unsolved<br>• Research-to-practice gap narrowing as tools like PATCHAGENT target practical deployment',
        category: 'organization',
        tags: ['Assessment', 'AI'],
        icon: 'mdi-school-outline',
    },
    {
        year: 'Feb 2025',
        title: 'Vulnesis SCA Launched',
        description: 'Vulnesis launches its Software Composition Analysis tool, providing automated open-source vulnerability detection with the largest data source on the market, and transparent dependency risk assessment workflows that are automated with decision trees and auditable.',
        category: 'organization',
        tags: ['Vulnesis', 'SCA', 'Launch'],
        icon: 'mdi-shield-search',
    },
    {
        year: 'Jan 2025',
        title: 'DORA Vulnerability Management Mandate',
        description: 'EU Digital Operational Resilience Act enforced January 17: mandates ICT risk management, automated vulnerability scanning, penetration testing, and third-party risk management for all EU financial entities. Penalties up to 2% global turnover.<sup><a href="#ref76" @click.prevent="handleReferenceClick(\'ref76\')" aria-label="Reference 76">76</a></sup>',
        details: 'The EU Digital Operational Resilience Act (DORA, Regulation EU 2022/2554) became fully applicable on January 17, 2025, imposing the most comprehensive mandatory vulnerability management regime on the financial sector globally.<br><br><strong>Scope, 21+ Entity Types:</strong><br>• Credit institutions, payment institutions, investment firms<br>• Insurance and reinsurance undertakings<br>• Crypto-asset service providers<br>• Central securities depositories, trading venues<br>• All ICT third-party service providers serving the above<br><br><strong>Vulnerability Management Requirements (Article 10 RTS):</strong><br>• Automated vulnerability scanning at frequencies matching asset risk: critical assets at least weekly<br>• Track trustworthy vulnerability information sources (CVE databases, vendor advisories)<br>• Monitor third-party and open-source library components (effectively mandates SBOM awareness)<br>• Risk-based patch prioritization with installation deadlines and escalation procedures<br>• Emergency patching procedures for critical ICT assets<br>• Verify all detected vulnerabilities are resolved; record and track remediation<br><br><strong>Digital Operational Resilience Testing (Articles 24-27):</strong><br>• Annual vulnerability assessments, network security reviews, source code analysis, and penetration tests<br>• Threat-Led Penetration Testing (TLPT) every three years for significant entities<br>• TLPT requires minimum 12-week active testing on live production systems with mandatory purple teaming<br><br><strong>Penalty Structure:</strong><br>• Financial entities: up to 2% of total annual worldwide turnover<br>• Individual/senior management: personal fines up to EUR 1-5 million (varies by member state)<br>• Critical ICT third-party providers: fines up to EUR 5 million plus daily penalty payments<br>• Enforcement powers include unannounced inspections, license suspension, and public breach disclosure<br><br><strong>Compliance Status:</strong><br>• Only ~50% of financial institutions expected to achieve full compliance by end of 2025<br>• Banking/lending sector scored lowest on readiness at 37/100<br>• 46% cite Register of Information as most challenging compliance element<br>• Estimated compliance costs: EUR 2-5 million per institution',
        category: 'standards',
        tags: ['DORA', 'ENISA', 'Regulation', 'Policy'],
        icon: 'mdi-bank-outline',
    },
    {
        year: 'Jan 2025',
        title: 'Australia Cyber Security Act 2024',
        description: 'Australia\'s Cyber Security Act 2024 mandates vulnerability reporting for smart device manufacturers and establishes minimum cybersecurity standards for consumer IoT products.<sup><a href="#ref75" @click.prevent="handleReferenceClick(\'ref75\')" aria-label="Reference 75">75</a></sup>',
        details: 'Australia\'s Cyber Security Act 2024 formalized vulnerability management requirements, signaling a global regulatory shift toward mandatory vulnerability disclosure and remediation.<br><br><strong>Key Requirements:</strong><br>• Mandatory vulnerability reporting obligations for smart device manufacturers<br>• Establishes minimum cybersecurity standards for consumer IoT products<br>• Empowers regulators to enforce coordinated vulnerability disclosure<br>• First comprehensive Australian legislation targeting product-level vulnerability management<br><br><strong>Impact:</strong><br>• Vulnerability management elevated from best practice to legal obligation in Asia-Pacific<br>• Supply chain security requirements extending to third-party vendors<br>• Growing pressure for standardized vulnerability intelligence feeds<br>• Model for other Asia-Pacific nations considering similar legislation',
        category: 'standards',
        tags: ['Australia', 'Regulation', 'Policy'],
        icon: 'mdi-earth',
    },
    {
        year: '2025',
        title: 'Director & CISO Personal Liability for Cyber Failures',
        description: 'Multiple jurisdictions establish personal liability precedents for executives: EU NIS2 suspension powers, US SEC comment letters on disclosure adequacy, FTC Drizly order binding liability to individuals, and Uber CISO criminal conviction enforced.<sup><a href="#ref122" @click.prevent="handleReferenceClick(\'ref122\')" aria-label="Reference 122">122</a></sup>',
        details: 'Throughout 2025, a convergence of enforcement actions across multiple jurisdictions established personal liability as a concrete risk for executives over cybersecurity failures, not just organizational liability for their employers.<br><br><strong>EU NIS2 (Oct 2025):</strong><br>• Management bodies of essential/important entities personally liable for cybersecurity oversight<br>• Enforcement mechanism: temporary suspension from managerial functions<br>• Mandatory cybersecurity training requirement for management bodies<br>• Personal accountability for approving and overseeing risk management measures<br><br><strong>US SEC (2025):</strong><br>• Active review of FY2024 10-K cybersecurity disclosures filed under 2023 SEC rule<br>• Comment letters issued to companies with inadequate vulnerability management descriptions<br>• SolarWinds CISO case precedent: individual security executives face personal SEC fraud liability<br>• Disclosure adequacy for known vulnerabilities becomes a legal risk management question<br><br><strong>US FTC, Drizly CEO Order (2024, enforced 2025):</strong><br>• FTC ordered Drizly CEO James Cory Rellas to implement security programs at any future company for 10 years<br>• Liability attached to the individual, not just the organization<br>• Sets precedent that executives personally responsible for security failures follow them to new roles<br><br><strong>Uber CISO Precedent (conviction 2023, enforced 2024–2025):</strong><br>• Joseph Sullivan\'s conviction for covering up a breach reinforces criminal liability for security leadership decisions<br>• Security decisions documented at time of incident become evidence in criminal proceedings<br><br><strong>Practical Implications:</strong><br>• Surge in D&O insurance coverage specifically for CISOs<br>• Legal guidance recommending personal indemnification agreements before accepting CISO roles<br>• Documentation of known vulnerabilities, remediation timelines, and resource escalations becomes personal legal risk management<br>• Security leaders increasingly treating vulnerability records as legal documents',
        category: 'governance',
        tags: ['Governance', 'Policy', 'Liability'],
        icon: 'mdi-scale-balance',
    },
    {
        year: '2025',
        title: 'Supply Chain Malware & opensourcemalware.com',
        description: 'Open-source malware threats surge 73% year-over-year. No CVE-based solution works: malicious packages are malware, not vulnerabilities. OpenSourceMalware, a threat intelligence service run by OSM Security, Inc., catalogues such packages.',
        details: 'The supply chain malware problem reached critical mass in 2025, with open-source malware threats up 73% year-over-year according to the ReversingLabs 2026 Software Supply Chain Security Report, and growing recognition that the CVE system is fundamentally mismatched to the threat.<br><br><strong>The CVE Mismatch:</strong><br>• Malicious packages are not vulnerabilities: they are deliberately planted malware<br>• CVE system designed for unintentional flaws, not intentional attacks<br>• No standard identifier scheme for supply chain malware campaigns<br>• SCA tools relying on CVE data miss the fastest-growing threat vector<br><br><strong>Four Threat Categories (ReversingLabs):</strong><br>• Open-source platform threats across npm, PyPI, RubyGems, and other registries<br>• Toolchain attacks targeting development infrastructure<br>• AI development pipeline infiltration<br>• Unsafe "vibe coding" practices creating new attack vectors<br><br><strong>opensourcemalware.com:</strong><br>• A threat intelligence service run by OSM Security, Inc., for malware in open-source packages<br>• Catalogues malicious packages from several package registries<br>• Researchers can report packages to it<br>• Vulnesis receives its reports<br><br><strong>Industry Shift:</strong><br>• Movement from implicit trust to continuous validation throughout the software supply chain<br>• SCA vendors forced to maintain parallel malware detection capabilities<br>• Package registries implementing improved malware scanning<br>• No convergence on standard identification or sharing format for supply chain malware',
        category: 'standards',
        tags: ['Supply Chain', 'Breach'],
        icon: 'mdi-link-variant-off',
    },
    {
        year: '2025',
        title: 'Cloud Vulnerability Numbering Gap Persists',
        description: 'Cloud service providers still do not issue CVEs for cloud-native vulnerabilities, with cloudvulndb.org remaining the only community tracker and no progress on formal numbering.',
        details: 'Throughout 2025, the gap in vulnerability identification for cloud-native services remained unaddressed, with no major CSP issuing CVEs for vulnerabilities in their managed services.<br><br><strong>The Numbering Gap:</strong><br>• AWS, Azure, GCP continue to publish security advisories without CVE identifiers<br>• No standard exists to match cloud advisories to running cloud resources<br>• Cloud vulnerabilities invisible to traditional vulnerability management tools<br>• Organizations cannot track cloud vulnerability exposure alongside on-prem CVEs<br><br><strong>Community Response:</strong><br>• cloudvulndb.org (established by Wiz in 2022) remains the only open tracker<br>• Community-maintained database cataloging cloud provider security issues<br>• No formal numbering authority or CNA for cloud-native vulnerabilities<br>• Academic and industry research highlighting the coverage gap<br><br><strong>Impact:</strong><br>• Enterprises running hybrid environments have blind spots in cloud vulnerability posture<br>• Compliance frameworks referencing CVE/NVD miss entire cloud attack surface<br>• Security teams must manually correlate cloud advisories with their deployments<br>• No progress toward formal cloud vulnerability numbering standard in 2025',
        category: 'numbering',
        tags: ['Cloud', 'Numbering', 'CVE'],
        icon: 'mdi-cloud-alert-outline',
    },
    {
        year: 'Dec 8, 2024',
        title: 'TEA Beta Launch & Publisher Specification',
        description: 'Vulnesis launches Transparency Exchange API (TEA) beta on December 8 and contributes publisher specification to OWASP Project Koala, advancing supply chain transparency standards.',
        details: 'The Transparency Exchange API (TEA) beta launch on December 8, 2024, by Vulnesis marked a significant milestone in supply chain transparency automation, providing standardized interfaces for SBOM, VEX, and attestation exchange.<br><br><strong>TEA Beta Platform:</strong><br>• First production implementation of OWASP Project Koala TEA specification<br>• Standardized API for transparency artifact exchange<br>• Support for SBOM, VEX, and security attestations<br>• Integration with major development and security tools<br><br><strong>Publisher Specification Contribution:</strong><br>• Comprehensive specification for transparency artifact publishers<br>• Integration with OWASP Project Koala working group<br>• YouTube recordings of working group sessions for community transparency<br>• Collaborative development with industry standards organizations<br><br><strong>Technical Architecture:</strong><br>• RESTful API design for maximum interoperability<br>• JSON-based data exchange format<br>• Authentication and authorization framework<br>• Scalable cloud-native implementation<br><br><strong>Industry Impact:</strong><br>• Practical demonstration of transparency exchange automation<br>• Acceleration of SBOM and VEX adoption through standardized APIs<br>• Foundation for ecosystem-wide transparency data sharing<br>• Influence on development of ECMA TC-54 standards',
        category: 'standards',
        tags: ['TEA', 'OWASP', 'API', 'Transparency'],
        icon: 'mdi-api',
    },
    {
        year: 'Nov 1, 2024',
        title: 'NIST VDR to VAR Terminology Update',
        description: 'NIST renames Vulnerability Disclosure Report (VDR) to Vulnerability Advisory Report (VAR) effective November 1, distinguishing reactive and proactive information sharing.<sup><a href="#ref61" @click.prevent="handleReferenceClick(\'ref61\')" aria-label="Reference 61">61</a></sup>',
        details: 'NIST\'s terminology update from Vulnerability Disclosure Report (VDR) to Vulnerability Advisory Report (VAR) effective November 1, 2024, clarified important distinctions in cybersecurity information sharing and vulnerability communication practices.<br><br><strong>Terminology Clarification:</strong><br>• VDR renamed to Vulnerability Advisory Report (VAR)<br>• Implementation per NIST SP 800-161r1-upd1<br>• Distinction between reactive vulnerability identification and proactive information sharing<br>• Enhanced clarity in cybersecurity communication standards<br><br><strong>Conceptual Framework:</strong><br>• VAR focuses on advisory and guidance communication<br>• Distinction from incident-driven disclosure processes<br>• Proactive vulnerability information sharing emphasis<br>• Enhanced integration with supply chain risk management<br><br><strong>Standards Alignment:</strong><br>• Integration with NIST Cybersecurity Framework<br>• Alignment with federal vulnerability management practices<br>• Consistency with international cybersecurity standards<br>• Enhanced terminology precision for government and industry<br><br><strong>Impact on Vulnerability Management:</strong><br>• Clearer communication frameworks for organizations<br>• Enhanced understanding of vulnerability information sharing roles<br>• Improved alignment between government guidance and industry practices<br>• Foundation for more precise vulnerability communication standards',
        category: 'standards',
        tags: ['NIST', 'VAR', 'Terminology', 'Standards'],
        icon: 'mdi-rename-box',
    },
    {
        year: 'Jul 13, 2024',
        title: 'Vulnesis TypeScript SSVC Implementation',
        description: 'Vulnesis releases TypeScript/JavaScript SSVC implementation on July 13, extending stakeholder-specific vulnerability categorization to web and Node.js ecosystems.',
        details: 'The Vulnesis TypeScript SSVC implementation release on July 13, 2024, brought stakeholder-specific vulnerability categorization capabilities to the JavaScript ecosystem, enabling frontend and Node.js integration of contextual vulnerability scoring.<br><br><strong>JavaScript Ecosystem Integration:</strong><br>• Full TypeScript support with comprehensive type definitions<br>• Compatible with Node.js server-side applications<br>• Browser-compatible for client-side vulnerability assessment<br>• Modern JavaScript module support (ESM/CommonJS)<br><br><strong>Technical Features:</strong><br>• Complete SSVC decision tree implementation<br>• Stakeholder role-specific decision models<br>• Integration with JavaScript build tools and frameworks<br>• Comprehensive test coverage and documentation<br><br><strong>Developer Experience:</strong><br>• NPM package distribution for easy installation<br>• TypeScript intellisense and IDE integration<br>• Extensive code examples and usage patterns<br>• Integration guides for popular JavaScript frameworks<br><br><strong>Industry Adoption:</strong><br>• Integration with web-based vulnerability management dashboards<br>• Adoption by DevSecOps teams using JavaScript toolchains<br>• Enhancement of browser-based security tools<br>• Foundation for real-time vulnerability scoring in web applications',
        category: 'organization',
        tags: ['Vulnesis', 'TypeScript', 'JavaScript', 'Web'],
        icon: 'mdi-language-typescript',
    },
    {
        year: 'Jul 2024',
        title: 'eyeballvul: LLM Vulnerability Detection Benchmark',
        description: 'Open-source benchmark for evaluating AI-powered SAST tools against real CVEs. Contains 31,517 vulnerabilities across 8,340 repositories, updated weekly from Google OSV.<sup><a href="#ref115" @click.prevent="handleReferenceClick(\'ref115\')" aria-label="Reference 115">115</a></sup>',
        details: 'The eyeballvul project, created by Timothee Chauvin and published on arXiv in July 2024, established the first continuously-updated benchmark for evaluating LLM-based static application security testing tools against real-world CVEs.<br><br><strong>Dataset Characteristics:</strong><br>• 31,517 vulnerabilities across 8,340 open-source repositories<br>• Updated weekly from Google OSV (osv.dev) database<br>• Maps CVEs to specific repository revisions containing the vulnerability<br>• Knowledge-cutoff-aware evaluation prevents training data contamination<br><br><strong>Technical Architecture:</strong><br>• Converts continuous stream of CVEs into structured evaluation dataset<br>• Google CP-SAT solver used for hitting set optimization<br>• Official LLM-based scorer measuring precision, recall, and F1<br>• Support for evaluating any SAST tool, with emphasis on LLM-based approaches<br><br><strong>Significance:</strong><br>• Addresses critical gap in evaluating AI-driven vulnerability detection at scale<br>• Future-proof design ensures benchmark stays ahead of model training data cutoffs<br>• Industry moving toward automated, AI-assisted vulnerability detection<br>• Provides rigorous measurement framework as LLMs are increasingly used for security analysis',
        category: 'organization',
        tags: ['AI', 'Assessment', 'Google'],
        icon: 'mdi-eye-check',
    },
    {
        year: 'Jun 26, 2024',
        title: 'ECMA TC-54 Establishment & CycloneDX v1.6 Standardization',
        description: 'OWASP Foundation and ECMA International establish Technical Committee 54 for software transparency standards, ratifying CycloneDX v1.6 as international standard on June 26.',
        details: 'The establishment of ECMA Technical Committee 54 and ratification of CycloneDX v1.6 on June 26, 2024, marked a pivotal moment in software transparency standardization, creating a dedicated international body for advancing supply chain security standards.<br><br><strong>ECMA TC-54 Charter:</strong><br>• Standardization of OWASP CycloneDX Bill of Materials specification<br>• Standards and algorithms advancing transparency and identity<br>• Sharing of transparency information across supply chains<br>• Community-driven standardization model with global participation<br><br><strong>CycloneDX v1.6 Ratification:</strong><br>• Decisive vote at Ecma General Assembly on June 26, 2024<br>• First major achievement of newly established TC-54<br>• International recognition of security-focused SBOM standard<br>• Complementary framework to SPDX ISO/IEC 5962:2021<br><br><strong>Expanded Standards Scope:</strong><br>• Package URL (purl) specification standardization<br>• Transparency Exchange API (TEA) development<br>• Core data formats for software and system transparency<br>• APIs and algorithms for supply chain artifact exchange<br><br><strong>Strategic Impact:</strong><br>• Established international governance for transparency standards<br>• Demonstrated effectiveness of community-driven standardization<br>• Created framework for future transparency technology standards<br>• Enhanced global collaboration on supply chain security',
        category: 'standards',
        tags: ['ECMA', 'TC-54', 'CycloneDX', 'Standardization'],
        icon: 'mdi-gavel',
    },
    {
        year: 'Jun 2024',
        title: 'CVE Record Format 5.1.0 & 5.1.1 Deployments',
        description: 'CVE Record Format updates deployed throughout 2024, including CVSS v4.0 support, enhanced product identification, and improved CPE applicability.',
        details: 'The CVE Record Format updates throughout 2024 represented continued modernization of CVE infrastructure, incorporating support for latest vulnerability assessment standards and enhancing data quality and usability.<br><br><strong>CVE Record Format 5.1.0 (May 2024):</strong><br>• CVSS v4.0 support integration<br>• Single product identification capabilities<br>• Additional product identifier fields<br>• Bug fixes and stability improvements<br>• CVE REST Services coordination (May 8, 2024)<br><br><strong>CVE Record Format 5.1.1 (December 4, 2024):</strong><br>• Non-breaking changes preserving compatibility<br>• New features enhancing usability<br>• Improved CPE applicability support<br>• Enhanced product identification accuracy<br><br><strong>Technical Improvements:</strong><br>• Better support for complex product ecosystems<br>• Enhanced automation capabilities for CNAs<br>• Improved data validation and error handling<br>• Better integration with vulnerability management tools<br><br><strong>Impact on CVE Ecosystem:</strong><br>• Enhanced data quality and consistency<br>• Improved automation for vulnerability processing<br>• Better support for modern vulnerability assessment methodologies<br>• Foundation for continued CVE system evolution',
        category: 'numbering',
        tags: ['CVE', 'Format', 'CVSS', 'Modernization'],
        icon: 'mdi-file-code-outline',
    },
    {
        year: 'May 8, 2024',
        title: 'CISA Vulnrichment Program Launch',
        description: 'CISA launches Vulnrichment program May 8, enriching CVE records with VEX, SSVC, and additional vulnerability intelligence as Additional Data Provider.<sup><a href="#ref60" @click.prevent="handleReferenceClick(\'ref60\')" aria-label="Reference 60">60</a></sup>',
        details: 'CISA\'s Vulnrichment program launch on May 8, 2024, represented a significant advancement in government-led vulnerability intelligence enhancement, providing enriched data directly to the global CVE ecosystem.<br><br><strong>Vulnrichment Program Architecture:</strong><br>• Additional Data Provider (ADP) role in CVE ecosystem<br>• First contribution delivered April 25, 2024<br>• Integration with main Mitre.org vulnerability records<br>• Authoritative government vulnerability intelligence<br><br><strong>Data Enrichment Categories:</strong><br>• VEX (Vulnerability Exploitability eXchange) status information<br>• SSVC (Stakeholder-Specific Vulnerability Categorization) data<br>• Additional contextual vulnerability intelligence<br>• Government-specific threat and impact assessments<br><br><strong>Technical Implementation:</strong><br>• Structured data integration with CVE records<br>• Machine-readable vulnerability intelligence<br>• Automated data processing and distribution<br>• API access for vulnerability management tools<br><br><strong>Strategic Impact:</strong><br>• Enhanced quality and utility of CVE vulnerability data<br>• Government leadership in vulnerability intelligence sharing<br>• Improved decision-making support for organizations<br>• Model for international government participation in CVE ecosystem',
        category: 'database',
        tags: ['CISA', 'VEX', 'SSVC', 'Intelligence'],
        icon: 'mdi-database-plus-outline',
    },
    {
        year: 'Apr 17, 2024',
        title: 'SPDX 3.0 Security Profile Release',
        description: 'SPDX 3.0 released April 17 with comprehensive Security Profile supporting VEX capabilities and specialized vulnerability assessment relationships.<sup><a href="#ref59" @click.prevent="handleReferenceClick(\'ref59\')" aria-label="Reference 59">59</a></sup>',
        details: 'SPDX 3.0 release on April 17, 2024, marked a significant advancement in Software Package Data Exchange standards with the introduction of a comprehensive Security Profile that integrated VEX capabilities directly into SBOM frameworks.<br><br><strong>Security Profile Architecture:</strong><br>• Integrated VEX support with minimum required elements<br>• Status justifications for vulnerability assessment<br>• Specialized VEX relationship classes:<br>&nbsp;&nbsp;- VexNotAffectedVulnAssessmentRelationship<br>&nbsp;&nbsp;- VexAffectedVulnAssessmentRelationship<br>&nbsp;&nbsp;- VexFixedVulnAssessmentRelationship<br>&nbsp;&nbsp;- VexUnderInvestigationVulnAssessmentRelationship<br><br><strong>Standards Integration:</strong><br>• Native VEX support within SBOM documents<br>• Compliance with CISA VEX minimum requirements<br>• Interoperability with existing vulnerability management systems<br>• Enhanced software supply chain transparency<br><br><strong>Technical Innovation:</strong><br>• Unified SBOM and VEX data model<br>• Structured vulnerability assessment relationships<br>• Machine-readable security status communication<br>• Automated VEX generation and consumption capabilities<br><br><strong>Industry Impact:</strong><br>• Simplified compliance with government VEX requirements<br>• Enhanced software supply chain security practices<br>• Improved accuracy in vulnerability impact assessment<br>• Foundation for next-generation SBOM security standards',
        category: 'standards',
        tags: ['SPDX', 'VEX', 'SBOM', 'Security'],
        icon: 'mdi-shield-check-outline',
    },
    {
        year: 'Mar 24, 2024',
        title: 'Vulnesis Python SSVC Implementation Release',
        description: 'Vulnesis releases open-source Python implementation of SSVC on March 24, providing developers with practical tools for stakeholder-specific vulnerability categorization.',
        details: 'The Vulnesis Python SSVC implementation release on March 24, 2024, provided the cybersecurity community with the first comprehensive open-source implementation of CISA\'s Stakeholder-Specific Vulnerability Categorization framework, enabling widespread practical adoption.<br><br><strong>Technical Implementation:</strong><br>• Complete Python library for SSVC decision trees<br>• Support for supplier, deployer, and coordinator decision models<br>• Integration with popular vulnerability management workflows<br>• Comprehensive documentation and usage examples<br><br><strong>Open Source Contribution:</strong><br>• MIT license for unrestricted commercial and non-commercial use<br>• Community-driven development and enhancement<br>• GitHub repository with issue tracking and contributions<br>• Continuous integration and automated testing<br><br><strong>Industry Impact:</strong><br>• Lowered barriers to SSVC adoption across organizations<br>• Enabled integration with existing Python-based security tools<br>• Provided reference implementation for SSVC standardization<br>• Demonstrated practical applicability of contextual vulnerability scoring<br><br><strong>Community Adoption:</strong><br>• Integration with vulnerability scanning platforms<br>• Adoption by security research institutions<br>• Enhancement of academic vulnerability management research<br>• Foundation for enterprise SSVC deployment strategies',
        category: 'organization',
        tags: ['Vulnesis', 'SSVC', 'Python', 'Open Source'],
        icon: 'mdi-language-python',
    },
    {
        year: 'Feb 2024',
        title: 'NVD CPE Product Identification Crisis',
        description: 'National Vulnerability Database experiences significant challenges with Common Platform Enumeration (CPE) name creation, with over 50% of CVE records lacking machine-readable product identifiers since February.',
        details: 'The NVD CPE identification crisis beginning in February 2024 exposed fundamental scalability issues in vulnerability product identification, significantly impacting automated vulnerability management capabilities across the cybersecurity ecosystem.<br><br><strong>Crisis Statistics:</strong><br>• Over 50% of CVE records lack machine-readable product identifiers<br>• Significant decline in CPE name creation consistency<br>• Increased difficulty in automated vulnerability search and management<br>• Growing gap between vulnerability publication and product identification<br><br><strong>Technical Impact:</strong><br>• Reduced effectiveness of vulnerability scanners<br>• Challenges in automated software composition analysis<br>• Difficulties in supply chain risk assessment<br>• Increased manual effort for vulnerability management teams<br><br><strong>Industry Response:</strong><br>• Exploration of alternative product identification methods<br>• Industry interest in Package URL (purl) identifiers<br>• Development of alternative vulnerability matching techniques<br>• Enhanced collaboration between CVE and product identification communities<br><br><strong>Long-term Implications:</strong><br>• Highlighted need for modernized product identification standards<br>• Accelerated development of purl adoption initiatives<br>• Demonstrated vulnerability of centralized identification systems<br>• Influenced discussions about distributed vulnerability management approaches',
        category: 'database',
        tags: ['NVD', 'CPE', 'Crisis', 'Identification'],
        icon: 'mdi-database-alert',
    },
    {
        year: '2024',
        title: 'Commercial Vulnerability Database Ecosystem Maturation',
        description: 'Specialized commercial vulnerability databases emerge including Wiz cloud-focused database, Coalition ESS machine learning scoring, and SCA vendor proprietary databases.',
        details: 'The maturation of commercial vulnerability database ecosystems in 2024 represented a significant shift toward specialized, context-aware vulnerability intelligence beyond traditional CVE-centric approaches, addressing specific industry and technology verticals.<br><br><strong>Cloud-Focused Solutions:</strong><br>• Wiz Vulnerability Database: Cloud environment specialization<br>• Context beyond traditional CVE listings<br>• Cloud-specific vulnerability categorization<br>• Integration with cloud security posture management<br><br><strong>ML-Powered Intelligence:</strong><br>• Coalition Exploit Scoring System (ESS): Machine learning-powered assessments<br>• Patent-registered vulnerability assessment algorithms (US 12,028,359 B1)<br>• Predictive risk analytics for insurance and threat intelligence<br>• Automated vulnerability prioritization for enterprise environments<br><br><strong>Supply Chain Analytics:</strong><br>• Black Kite third-party breach tracking database<br>• Comprehensive third-party vendor risk intelligence<br>• Industry-specific breach pattern analysis<br>• Real-time supply chain security monitoring<br><br><strong>SCA Vendor Databases:</strong><br>• Endor Labs: Multi-identifier vulnerability tracking (CVE, GHSA, PySEC, MAL)<br>• Snyk: Developer-focused vulnerability intelligence<br>• Enhanced package ecosystem coverage and contextual analysis<br><br><strong>Industry Impact:</strong><br>• Specialization beyond general-purpose vulnerability databases<br>• Context-aware vulnerability intelligence for specific use cases<br>• Enhanced integration with DevSecOps and enterprise security tools<br>• Competition driving innovation in vulnerability data quality and coverage',
        category: 'database',
        tags: ['Commercial', 'SCA', 'Cloud', 'Intelligence'],
        icon: 'mdi-database-cog',
    },
    {
        year: 'Dec 2023',
        title: '!CVE (Not CVE) Project Launch',
        description: 'Community initiative launches to collect vulnerabilities denied CVE assignment by vendors but considered valid by security experts.',
        details: 'The "!CVE" (Not CVE) project emergence addressed a persistent challenge in vulnerability disclosure: legitimate security issues denied CVE assignment by vendor CNAs despite expert consensus on their validity.<br><br><strong>Project Mission:</strong><br>• Collection of vulnerabilities denied CVE assignment by vendors<br>• Expert panel validation of security issues<br>• Community-driven alternative to vendor gatekeeping<br>• Addressing vendor resistance to vulnerability disclosure<br><br><strong>Community Response:</strong><br>• Security researcher support for transparent vulnerability tracking<br>• Expert panel providing independent validation<br>• Alternative identifier system for denied vulnerabilities<br>• Documentation of vendor disclosure resistance patterns<br><br><strong>Governance Innovation:</strong><br>• Community-driven alternative to centralized control<br>• Expert consensus replacing vendor authority<br>• Transparent processes for vulnerability validation<br>• Independent assessment of security issue legitimacy<br><br><strong>Impact on Vulnerability Ecosystem:</strong><br>• Highlighted gaps in current CVE assignment processes<br>• Demonstrated need for independent vulnerability validation<br>• Pressured vendors toward more transparent disclosure practices<br>• Contributed to discussions about CVE system reform',
        category: 'organization',
        tags: ['Community', 'Alternative', 'Validation', 'Transparency'],
        icon: 'mdi-cancel',
    },
    {
        year: 'Nov 8, 2023',
        title: 'Container Security Research: 50 Shades of Vulnerabilities',
        description: 'Aqua Security\'s Nautilus research team publishes "50 Shades of Vulnerabilities" exposing systematic flaws in open-source vulnerability disclosure processes.<sup><a href="#ref54" @click.prevent="handleReferenceClick(\'ref54\')" aria-label="Reference 54">54</a></sup>',
        details: 'The "50 Shades of Vulnerabilities" research by Aqua Security\'s Nautilus team revealed fundamental flaws in how open-source projects handle vulnerability disclosures, demonstrating that threat actors could exploit disclosure timing to harvest vulnerabilities before patches are properly deployed.<br><br><strong>Research Findings:</strong><br>• Systematic evaluation of open-source vulnerability disclosure processes<br>• Identification of timing vulnerabilities in disclosure workflows<br>• Documentation of exploitable gaps between disclosure and patching<br>• Evidence of vulnerability harvesting opportunities for attackers<br><br><strong>Methodology:</strong><br>• Analysis of disclosure timelines across major open-source projects<br>• Evaluation of communication channels and processes<br>• Assessment of patch deployment and distribution mechanisms<br>• Identification of information leakage during disclosure processes<br><br><strong>Container Security Implications:</strong><br>• Heightened risks for containerized applications using vulnerable components<br>• Supply chain security concerns for container image pipelines<br>• Need for enhanced container image scanning and validation<br>• Importance of rapid container image updates and redeployment<br><br><strong>Industry Response:</strong><br>• Accelerated development of automated vulnerability management tools<br>• Enhanced focus on disclosure process security<br>• Improved coordination between security researchers and maintainers<br>• Development of privacy-preserving vulnerability coordination mechanisms<br><br><strong>Long-term Impact:</strong><br>• Influenced development of secure disclosure protocols<br>• Catalyzed improvements in vulnerability coordination processes<br>• Enhanced awareness of supply chain security timing attacks<br>• Contributed to evolution of responsible disclosure practices',
        category: 'database',
        tags: ['Aqua', 'Research', 'Container', 'Disclosure'],
        icon: 'mdi-shield-search',
    },
    {
        year: 'Nov 1, 2023',
        title: 'CVSS v4.0 Release',
        description: 'FIRST releases CVSS Version 4.0 on November 1 with significant enhancements including new nomenclature, metrics, and focus on OT/ICS/Safety environments.<sup><a href="#ref58" @click.prevent="handleReferenceClick(\'ref58\')" aria-label="Reference 58">58</a></sup>',
        details: 'CVSS v4.0 release on November 1, 2023, represented the most comprehensive update to vulnerability scoring methodology since the standard\'s inception, addressing modern cybersecurity challenges including operational technology and safety-critical systems.<br><br><strong>Major Enhancements:</strong><br>• New nomenclature improving clarity and precision<br>• Updated metrics reflecting modern threat landscape<br>• Enhanced scoring values for better granularity<br>• Specific focus on Operational Technology (OT) environments<br><br><strong>OT/ICS/Safety Focus:</strong><br>• Dedicated metrics for industrial control systems<br>• Safety impact assessment capabilities<br>• Physical harm consideration in scoring<br>• Critical infrastructure vulnerability assessment support<br><br><strong>Technical Improvements:</strong><br>• Enhanced environmental and temporal scoring<br>• Improved base score calculation methodology<br>• Better handling of complex vulnerability scenarios<br>• Enhanced guidance for score assignment<br><br><strong>Industry Significance:</strong><br>• Recognition of expanding attack surfaces in modern environments<br>• Alignment with critical infrastructure protection needs<br>• Enhanced support for diverse technology ecosystems<br>• Foundation for next-generation vulnerability assessment practices',
        category: 'scoring',
        tags: ['CVSS', 'FIRST', 'OT', 'ICS'],
        icon: 'mdi-speedometer-slow',
    },
    {
        year: 'Oct 12, 2023',
        title: 'CycloneDX ECMA-424 International Standard',
        description: 'CycloneDX becomes ECMA-424 international standard, providing global recognition for security-focused Software Bill of Materials frameworks.<sup><a href="#ref53" @click.prevent="handleReferenceClick(\'ref53\')" aria-label="Reference 53">53</a></sup>',
        details: 'The standardization of CycloneDX as ECMA-424 represented a major milestone in software transparency, providing international legitimacy to security-focused SBOM practices and establishing a complementary standard to SPDX for vulnerability management.<br><br><strong>ECMA-424 Standard:</strong><br>• International standard for security-focused software bill of materials<br>• Global consensus on vulnerability-centric software transparency<br>• Complementary framework to SPDX ISO/IEC 5962:2021<br>• Technical specification for security use cases<br><br><strong>Security-First Design:</strong><br>• Built specifically for vulnerability identification and assessment<br>• Enhanced metadata for security risk evaluation<br>• Integration with vulnerability databases and scanning tools<br>• Support for VEX (Vulnerability Exploitability eXchange)<br><br><strong>Standards Development:</strong><br>• OWASP Foundation collaboration with ECMA International<br>• Multi-year development with industry and government input<br>• Technical review and validation across global stakeholders<br>• Alignment with emerging supply chain security requirements<br><br><strong>Industry Impact:</strong><br>• Dual-standard approach to SBOM implementation (SPDX + CycloneDX)<br>• Security use case specialization in standards landscape<br>• Enhanced vendor choice in SBOM format selection<br>• Foundation for regulatory compliance flexibility<br><br><strong>Global Adoption:</strong><br>• Integration with major development platforms and tools<br>• Adoption by security-focused organizations and vendors<br>• Influence on government procurement requirements<br>• Catalyst for ecosystem-specific SBOM implementations',
        category: 'standards',
        tags: ['CycloneDX', 'ECMA', 'International', 'Security'],
        icon: 'mdi-certificate',
    },
    {
        year: 'Jun 2023',
        title: 'Linux Foundation OpenVEX Launch',
        description: 'Linux Foundation launches OpenVEX in June as minimal, compliant, interoperable standard meeting CISA VEX requirements.<sup><a href="#ref57" @click.prevent="handleReferenceClick(\'ref57\')" aria-label="Reference 57">57</a></sup>',
        details: 'The Linux Foundation\'s OpenVEX launch in June 2023 provided the industry with a streamlined, pragmatic approach to Vulnerability Exploitability eXchange that balanced compliance requirements with implementation simplicity.<br><br><strong>OpenVEX Design Principles:</strong><br>• Minimal specification reducing implementation complexity<br>• Full compliance with CISA VEX requirements<br>• Interoperability with existing SBOM and vulnerability management systems<br>• Embeddable standard for integration flexibility<br><br><strong>Technical Architecture:</strong><br>• JSON-based format for developer-friendly implementation<br>• Lightweight schema optimized for automation<br>• Clear status justification framework<br>• Integration capabilities with popular SBOM formats<br><br><strong>CISA Compliance:</strong><br>• Full alignment with CISA VEX minimum requirements<br>• Support for required status justifications<br>• Compatible with federal compliance frameworks<br>• Meeting government vulnerability disclosure expectations<br><br><strong>Industry Adoption Impact:</strong><br>• Reduced barriers to VEX implementation<br>• Enhanced interoperability between security tools<br>• Simplified compliance with government VEX requirements<br>• Foundation for widespread VEX adoption across software supply chains',
        category: 'standards',
        tags: ['OpenVEX', 'Linux', 'CISA', 'Compliance'],
        icon: 'mdi-open-source-initiative',
    },
    {
        year: 'Mar 29, 2023',
        title: 'CVE Services 2.1 & JSON 5.0 Hard Deploy',
        description: 'CVE Services 2.1 and CVE JSON 5.0 hard deployment completed March 29, marking first major CVE system modernization in 7 years.<sup><a href="#ref56" @click.prevent="handleReferenceClick(\'ref56\')" aria-label="Reference 56">56</a></sup>',
        details: 'The completion of CVE Services 2.1 and CVE JSON 5.0 hard deployment on March 29, 2023, represented the most significant modernization of the CVE system infrastructure in seven years, ending a prolonged period of institutional challenges.<br><br><strong>Deployment Timeline:</strong><br>• Soft deployment initiated October 2022<br>• Phased rollout with extensive testing and validation<br>• Hard deployment completed March 29, 2023<br>• Full production capability restoration<br><br><strong>Technical Modernization:</strong><br>• JSON-based CVE record format replacing XML<br>• Enhanced API capabilities for CNA integration<br>• Improved scalability and performance<br>• Modern web services architecture<br><br><strong>CNA Experience Improvements:</strong><br>• Streamlined CVE record submission processes<br>• Enhanced validation and error handling<br>• Improved user interface and experience<br>• Better integration with existing CNA workflows<br><br><strong>Strategic Impact:</strong><br>• First significant CVE improvement in 7 years of institutional turmoil<br>• Parity with modern vulnerability databases like OSV<br>• Restored confidence in CVE system capabilities<br>• Foundation for future CVE system enhancements',
        category: 'numbering',
        tags: ['CVE', 'JSON', 'Services', 'Modernization'],
        icon: 'mdi-code-json',
    },
    {
        year: 'Mar 2023',
        title: 'EPSS v3 Model Refinements',
        description: 'Exploit Prediction Scoring System version 3 released in March with continued machine learning model improvements and enhanced prediction accuracy.<sup><a href="#ref55" @click.prevent="handleReferenceClick(\'ref55\')" aria-label="Reference 55">55</a></sup>',
        details: 'EPSS v3 release in March 2023 continued the evolution of predictive vulnerability assessment with refined machine learning models and enhanced accuracy in exploitation likelihood prediction.<br><br><strong>Model Improvements:</strong><br>• Continued refinement of machine learning algorithms<br>• Enhanced feature engineering and data processing<br>• Improved handling of emerging vulnerability patterns<br>• Better adaptation to evolving threat landscape<br><br><strong>Predictive Accuracy Enhancements:</strong><br>• Reduced false positive rates in exploitation prediction<br>• Enhanced sensitivity to emerging exploitation trends<br>• Improved temporal modeling of vulnerability lifecycle<br>• Better correlation with real-world exploitation data<br><br><strong>Industry Integration:</strong><br>• Enhanced API capabilities for security tool integration<br>• Improved documentation and implementation guidance<br>• Better support for automated vulnerability prioritization<br>• Enhanced threat intelligence correlation capabilities<br><br><strong>Impact on Risk Management:</strong><br>• More precise vulnerability prioritization for security teams<br>• Enhanced effectiveness of patch management programs<br>• Improved resource allocation for vulnerability remediation<br>• Better alignment with actual threat landscapes',
        category: 'scoring',
        tags: ['EPSS', 'FIRST', 'ML', 'Prediction'],
        icon: 'mdi-trending-up',
    },
    {
        year: 'Nov 18, 2022',
        title: 'CSAF 2.0 Standard with VEX Profile',
        description: 'OASIS approves Common Security Advisory Framework 2.0 as international standard in November, including comprehensive VEX profile support.<sup><a href="#ref9" aria-label="Reference 9">9</a></sup>',
        details: 'CSAF 2.0 approval as an OASIS Standard on November 18, 2022, marked the culmination of years of international collaboration to create comprehensive security advisory communication framework with integrated VEX capabilities.<sup><a href="#ref9" aria-label="Reference 9">9</a></sup><br><br><strong>CSAF 2.0 Framework:</strong><br>• OASIS Standard status achieving international consensus<br>• Five distinct profiles supporting different use cases<br>• Comprehensive VEX profile for vulnerability exploitability communication<br>• Enhanced machine readability and automation support<br><br><strong>VEX Profile Capabilities:</strong><br>• Standardized vulnerability exploitability status communication<br>• Integration with vulnerability disclosure and response processes<br>• Support for complex vulnerability relationships and dependencies<br>• Automated VEX generation and consumption workflows<br><br><strong>International Standardization:</strong><br>• Global consensus on security advisory communication<br>• Multi-stakeholder development including government and industry<br>• Foundation for regulatory compliance and international cooperation<br>• Interoperability framework for security information sharing<br><br><strong>Impact on Vulnerability Communication:</strong><br>• Unified approach to security advisory publication<br>• Enhanced precision in vulnerability impact assessment<br>• Improved automation in vulnerability management processes<br>• Foundation for next-generation security communication standards<sup><a href="#ref9" aria-label="Reference 9">9</a></sup>',
        category: 'standards',
        tags: ['CSAF', 'OASIS', 'VEX', 'Standard'],
        icon: 'mdi-file-document-check',
    },
    {
        year: 'Nov 2022',
        title: 'Machine-readable Vulnerability Disclosure Reports',
        description: 'VDRs evolve into machine-readable JSON documents supported by OWASP CycloneDX SBOM, aligned with ISO/IEC 29147:2018.',
        details: 'A Vulnerability Disclosure Report (VDR) lists a specific CVE (or any numbered vulnerability) affecting a particular version of a library used in the software in a privacy-preserving statement of facts as a JSON document, supported by OWASP CycloneDX SBOM.<br><br>Previously a VDR was a well-established practice for listing known vulnerabilities, typically in HTML, Excel, PDF, or CSV formats, not designed for programmatic consumption until it was in the CycloneDX specification.<br><br>VDRs provide a structured and standardized way to communicate known and previously unknown vulnerabilities in products and services, aligned with ISO/IEC 29147:2018.',
        category: 'standards',
        tags: ['VDR', 'CycloneDX', 'JSON', 'ISO'],
        icon: 'mdi-file-document-outline',
    },
    {
        year: 'Jul 13, 2022',
        title: 'NVD CVSS v2.0 Retirement',
        description: 'National Vulnerability Database ceases generating CVSS v2.0 components on July 13, completing transition to modern vulnerability scoring standards.<sup><a href="#ref48" @click.prevent="handleReferenceClick(\'ref48\')" aria-label="Reference 48">48</a></sup>',
        details: 'The National Vulnerability Database\'s retirement of CVSS v2.0 support marked the end of an era in vulnerability scoring, completing the transition to modern vulnerability assessment methodologies after 15 years of CVSS v2.0 service.<br><br><strong>Retirement Scope:</strong><br>• Cessation of CVSS v2.0 Vector String generation<br>• End of v2.0 Qualitative Severity Rating assignments<br>• Discontinuation of v2.0 Severity Score calculations<br>• Maintenance of existing historical v2.0 data<br><br><strong>Transition Management:</strong><br>• Preservation of legacy CVSS v2.0 data for historical analysis<br>• Full migration to CVSS v3.x scoring methodologies<br>• Coordination with security tool vendors for compatibility<br>• Documentation of scoring methodology changes<br><br><strong>Industry Impact:</strong><br>• Completion of vulnerability scoring modernization cycle<br>• Enhanced consistency in vulnerability assessment practices<br>• Improved accuracy in vulnerability severity determination<br>• Elimination of scoring methodology fragmentation<br><br><strong>Legacy Considerations:</strong><br>• Continued availability of historical v2.0 scores for research<br>• Impact analysis tools requiring methodology mapping<br>• Organizational policy updates for scoring standards<br>• Training requirements for security professionals',
        category: 'scoring',
        tags: ['NVD', 'CVSS', 'Retirement', 'Legacy'],
        icon: 'mdi-archive',
    },
    {
        year: 'Feb 2022',
        title: 'EPSS v2 Enhanced Prediction Model',
        description: 'Exploit Prediction Scoring System version 2 released in February with significant algorithmic improvements integrating 1,100+ variables using gradient-boosted trees.<sup><a href="#ref47" @click.prevent="handleReferenceClick(\'ref47\')" aria-label="Reference 47">47</a></sup>',
        details: 'EPSS v2 represented a major evolution in vulnerability exploitation prediction, incorporating advanced machine learning techniques and dramatically expanded data sources to improve accuracy in exploitation likelihood assessment.<br><br><strong>Model Architecture Enhancements:</strong><br>• Integration of 1,100+ variables in prediction model<br>• Gradient-boosted tree-based machine learning approach<br>• Centralized API-driven scoring system<br>• Daily score updates with improved accuracy<br><br><strong>Data Source Expansion:</strong><br>• Comprehensive threat intelligence integration<br>• Real-world exploitation evidence incorporation<br>• Security research and vulnerability database correlation<br>• Global threat landscape monitoring<br><br><strong>Technical Improvements:</strong><br>• Enhanced prediction accuracy over EPSS v1<br>• Reduced false positive and false negative rates<br>• Improved handling of emerging threat patterns<br>• Better adaptation to evolving exploitation techniques<br><br><strong>Industry Application:</strong><br>• More precise vulnerability prioritization capabilities<br>• Enhanced risk-based patch management decision support<br>• Improved resource allocation for security teams<br>• Advanced threat intelligence integration for security operations',
        category: 'scoring',
        tags: ['EPSS', 'FIRST', 'ML', 'Prediction'],
        icon: 'mdi-chart-line-variant',
    },
    {
        year: 'Jan 2022',
        title: 'CycloneDX 1.4 with Embedded VEX',
        description: 'CycloneDX 1.4 released in January with Vulnerability Exploitability eXchange (VEX) directly embedded in SBOM format for contextual vulnerability assessment.<sup><a href="#ref46" @click.prevent="handleReferenceClick(\'ref46\')" aria-label="Reference 46">46</a></sup>',
        details: 'CycloneDX 1.4 represented a breakthrough in Software Bill of Materials (SBOM) functionality by directly embedding Vulnerability Exploitability eXchange (VEX) capabilities, enabling contextual vulnerability assessment within software inventory documents.<br><br><strong>VEX Integration Architecture:</strong><br>• VEX directly embedded within SBOM structure<br>• Contextual vulnerability exploitability assessment<br>• Component-specific vulnerability status tracking<br>• Machine-readable vulnerability communication format<br><br><strong>Technical Innovation:</strong><br>• Single document combining inventory and vulnerability status<br>• Reduced complexity in vulnerability management workflows<br>• Enhanced precision in vulnerability impact assessment<br>• Automated VEX generation and consumption capabilities<br><br><strong>VEX Status Classifications:</strong><br>• "not_affected" - Component not impacted by vulnerability<br>• "affected" - Component confirmed vulnerable<br>• "fixed" - Vulnerability resolved in component version<br>• "under_investigation" - Status being determined<br><br><strong>Impact on Supply Chain Security:</strong><br>• Unified approach to software inventory and vulnerability assessment<br>• Enhanced accuracy in vulnerability impact determination<br>• Reduced false positive rates in vulnerability scanning<br>• Foundation for contextual security decision making',
        category: 'standards',
        tags: ['CycloneDX', 'VEX', 'SBOM', 'JSON'],
        icon: 'mdi-package-variant-closed',
    },
    {
        year: 'Nov 3, 2021',
        title: 'CISA Known Exploited Vulnerabilities (KEV) Catalog',
        description: 'CISA publishes Known Exploited Vulnerabilities catalog in November, providing authoritative list of actively exploited vulnerabilities for federal agencies.',
        details: 'The CISA Known Exploited Vulnerabilities (KEV) catalog represented a significant advancement in vulnerability prioritization, providing federal agencies with authoritative intelligence on actively exploited vulnerabilities requiring immediate attention.<br><br><strong>KEV Catalog Architecture:</strong><br>• Curated list of vulnerabilities with confirmed active exploitation<br>• Mandatory remediation timelines for federal agencies<br>• Regular updates based on threat intelligence<br>• Machine-readable format for automated processing<br><br><strong>Government Risk Management:</strong><br>• Prioritization framework for federal vulnerability management<br>• Binding operational directives for agency compliance<br>• Evidence-based approach to vulnerability remediation<br>• Integration with federal cybersecurity frameworks<br><br><strong>Intelligence Sources:</strong><br>• Confirmed exploitation evidence from multiple sources<br>• Threat intelligence from government and industry<br>• Security research and incident response data<br>• International cybersecurity community contributions<br><br><strong>Global Impact:</strong><br>• Influenced international government vulnerability management practices<br>• Demonstrated evidence-based approach to vulnerability prioritization<br>• Created framework for actionable vulnerability intelligence<br>• Enhanced focus on exploited rather than just disclosed vulnerabilities',
        category: 'database',
        tags: ['KEV', 'CISA', 'Government', 'Exploitation'],
        icon: 'mdi-shield-alert',
    },
    {
        year: 'Sep 2021',
        title: 'SPDX ISO Standardization Achievement',
        description: 'Software Package Data Exchange becomes ISO/IEC 5962:2021 international standard, providing global recognition for software transparency frameworks.<sup><a href="#ref45" @click.prevent="handleReferenceClick(\'ref45\')" aria-label="Reference 45">45</a></sup>',
        details: 'The ISO standardization of SPDX on September 9, 2021, marked the culmination of over a decade of development, providing international legitimacy to software bill of materials practices and establishing a foundation for global software transparency initiatives.<sup><a href="#ref45" @click.prevent="handleReferenceClick(\'ref45\')" aria-label="Reference 45">45</a></sup><br><br><strong>ISO/IEC 5962:2021 Standard:</strong><br>• First international standard for software bill of materials<br>• Global consensus on software component identification<br>• Interoperability framework for international software trade<br>• Technical specification for automated compliance checking<br><br><strong>Standards Development Process:</strong><br>• Multi-year international collaboration and consensus building<br>• Input from government, industry, and academic stakeholders<br>• Technical review and validation across multiple countries<br>• Alignment with existing software engineering practices<br><br><strong>Global Adoption Impact:</strong><br>• International government procurement policies updated<br>• Multinational software vendors achieved compliance standardization<br>• Cross-border software transparency requirements harmonized<br>• Foundation for international supply chain security cooperation<br><br><strong>Technical Achievement:</strong><br>• Mature specification with proven industry implementation<br>• Comprehensive tooling ecosystem supporting the standard<br>• Integration with major software development platforms<br>• Scalable architecture supporting enterprise deployment<br><br><strong>Legacy and Future Impact:</strong><br>• Demonstrated feasibility of international software transparency standards<br>• Influenced development of complementary standards (CycloneDX ECMA-424)<br>• Enabled regulatory frameworks requiring SBOM compliance<br>• Created foundation for AI/ML model transparency initiatives',
        category: 'standards',
        tags: ['SPDX', 'ISO', 'International', 'Standard'],
        icon: 'mdi-certificate',
    },
    {
        year: 'Jun 10, 2021',
        title: 'Global Security Database (GSD) Announcement',
        description: 'Cloud Security Alliance introduces Global Security Database as community-driven alternative to address perceived CVE limitations.',
        details: 'The Global Security Database (GSD) initiative by Cloud Security Alliance represented a community-driven attempt to create an alternative vulnerability identification system addressing perceived limitations in CVE assignment speed and comprehensiveness.<br><br><strong>GSD Project Goals:</strong><br>• Alternative vulnerability database system to CVE<br>• Addressing speed limitations in CVE assignment process<br>• Enhanced comprehensiveness in vulnerability coverage<br>• Community-driven governance and contribution model<br><br><strong>Technical Architecture:</strong><br>• Distributed vulnerability identifier assignment<br>• Community validation and verification processes<br>• Integration capabilities with existing vulnerability ecosystems<br>• Open source approach to vulnerability database management<br><br><strong>Community Response:</strong><br>• Alternative governance model to centralized CVE system<br>• Emphasis on speed and community participation<br>• Challenge to traditional vulnerability management authorities<br>• Demonstration of community desire for improved systems<br><br><strong>Long-term Impact:</strong><br>• Highlighted continued dissatisfaction with CVE processes<br>• Contributed to pressure for CVE system modernization<br>• Demonstrated viability of alternative vulnerability databases<br>• Influenced discussions about distributed vulnerability management',
        category: 'database',
        tags: ['GSD', 'CSA', 'Community', 'Alternative'],
        icon: 'mdi-database-outline',
    },
    {
        year: 'May 12, 2021',
        title: 'Executive Order 14028 & Federal SBOM Mandate',
        description: 'President Biden\'s Executive Order "Improving the Nation\'s Cybersecurity" mandates Software Bill of Materials for federal software procurement, revolutionizing supply chain transparency.<sup><a href="#ref44" @click.prevent="handleReferenceClick(\'ref44\')" aria-label="Reference 44">44</a></sup>',
        details: 'Executive Order 14028 represented a watershed moment in cybersecurity policy, directly responding to the SolarWinds supply chain attack and other critical infrastructure compromises by mandating comprehensive software transparency requirements for federal acquisitions.<sup><a href="#ref44" @click.prevent="handleReferenceClick(\'ref44\')" aria-label="Reference 44">44</a></sup><br><br><strong>SBOM Requirements:</strong><br>• Mandatory SBOM provision for software sold to federal government<br>• Minimum elements defined by NTIA multistakeholder process<br>• Machine-readable format requirements (SPDX, CycloneDX, SWID)<br>• Software component identification and dependency tracking<br><br><strong>Policy Framework:</strong><br>• Federal agency procurement guidelines updated<br>• Software supplier requirements standardized<br>• Compliance timeline established for government vendors<br>• Pilot programs initiated across federal agencies<br><br><strong>Industry Response:</strong><br>• Major software vendors accelerated SBOM implementation<br>• SBOM tooling market experienced exponential growth<br>• Industry standards development accelerated<br>• Private sector adoption increased beyond federal requirements<br><br><strong>Global Impact:</strong><br>• Influenced international government SBOM policies<br>• European Union Cyber Resilience Act incorporated similar requirements<br>• Industry consensus emerged around software transparency necessity<br>• Supply chain security became CEO-level priority<br><br><strong>Long-term Transformation:</strong><br>• SBOM became standard software development practice<br>• Supply chain risk management matured across industries<br>• Software transparency evolved from compliance to competitive advantage<br>• Foundation established for automated supply chain security<sup><a href="#ref44" @click.prevent="handleReferenceClick(\'ref44\')" aria-label="Reference 44">44</a></sup>',
        category: 'governance',
        tags: ['Biden', 'Executive', 'SBOM', 'Federal'],
        icon: 'mdi-gavel',
    },
    {
        year: 'Apr 2021',
        title: 'EPSS v1 Launch',
        description: 'Exploit Prediction Scoring System version 1 launches in April, providing data-driven approach to estimating vulnerability exploitation likelihood.<sup><a href="#ref18" @click.prevent="handleReferenceClick(\'ref18\')" aria-label="Reference 18">18</a></sup>',
        details: 'The Exploit Prediction Scoring System (EPSS) v1 launch in April 2021 introduced a revolutionary approach to vulnerability prioritization, using machine learning and threat intelligence to predict exploitation likelihood rather than relying solely on impact-based scoring.<sup><a href="#ref18" @click.prevent="handleReferenceClick(\'ref18\')" aria-label="Reference 18">18</a></sup><br><br><strong>EPSS v1 Methodology:</strong><br>• Data-driven approach to exploitation likelihood estimation<br>• Logistic regression model focused on first-year exploitation probability<br>• Integration of multiple threat intelligence sources<br>• Daily score updates based on emerging threat data<br><br><strong>Technical Innovation:</strong><br>• Machine learning algorithms for predictive vulnerability assessment<br>• Complement to CVSS impact-based scoring<br>• Real-world exploitation data incorporation<br>• Probabilistic scoring model (0-1 scale)<br><br><strong>Industry Applications:</strong><br>• Enhanced vulnerability prioritization for security teams<br>• Risk-based patch management decision support<br>• Integration with vulnerability management platforms<br>• Threat intelligence enrichment for security operations<br><br><strong>Impact on Vulnerability Management:</strong><br>• Shifted focus from theoretical impact to actual exploitation risk<br>• Introduced predictive analytics to vulnerability assessment<br>• Enhanced effectiveness of limited security resources<br>• Foundation for evidence-based cybersecurity decision making<sup><a href="#ref18" @click.prevent="handleReferenceClick(\'ref18\')" aria-label="Reference 18">18</a></sup>',
        category: 'scoring',
        tags: ['EPSS', 'FIRST', 'Prediction', 'ML'],
        icon: 'mdi-chart-line',
    },
    {
        year: 'Mar 18, 2021',
        title: 'UK-Shadowserver Foundation Partnership & Global Expansion',
        description: 'UK Foreign, Commonwealth & Development Office (FCDO) partners with Shadowserver Foundation, launching extensive global cybersecurity capacity building efforts across multiple regions.',
        details: 'The UK FCDO-Shadowserver Foundation partnership beginning in 2021 marked a significant expansion in international cybersecurity cooperation, leveraging Shadowserver\'s 17-year history of network monitoring to advance global cyber resilience.<br><br><strong>Partnership Scope:</strong><br>• UK FCDO funding for global cybersecurity capacity building<br>• Operations across Africa, Indo-Pacific, Central and Eastern Europe, and Gulf Region<br>• Development of Shadowserver\'s new public Dashboard infrastructure<br>• Sustainable funding model transition from volunteer-based operations<br><br><strong>Shadowserver Foundation Evolution:</strong><br>• Founded 2004 as volunteer watchdog group, 20th anniversary in 2024<br>• Transition to sustainable operations with diversified funding sources<br>• Donations, grants, and supportive organization partnerships<br>• Shadowserver Alliance membership program<br><br><strong>Technical Capabilities:</strong><br>• IPv4 Internet scanning over 100 times daily<br>• Processing 3-4 billion security events daily<br>• Large-scale sensor networks of honeypots and honeyclients<br>• One of largest repositories of actionable security information globally<br><br><strong>Global Impact:</strong><br>• Free detailed reports to 7,000+ subscribers worldwide<br>• Enhanced international cybersecurity cooperation<br>• Strengthened global network monitoring capabilities<br>• Model for public-private partnership in cybersecurity infrastructure',
        category: 'organization',
        tags: ['Shadowserver', 'UK', 'Partnership', 'Global'],
        icon: 'mdi-earth',
    },
    {
        year: 'Feb 2021',
        title: 'Google OSV Database Launch',
        description: 'Google launches Open Source Vulnerabilities (OSV) database with OpenSSF schema, providing structured vulnerability format for open source ecosystem.',
        details: 'Google\'s Open Source Vulnerabilities (OSV) database emerged from the OSS-Fuzz program, introducing a purpose-built vulnerability database designed specifically for the open source software ecosystem with enhanced dependency tracking and precise version range specification.<br><br><strong>OSV Technical Innovation:</strong><br>• OpenSSF schema for structured vulnerability data<br>• Precise affected version ranges for open source packages<br>• Enhanced dependency tracking and impact analysis<br>• JSON-based format optimized for developer tools<br>• Automated vulnerability scanner integration<br><br><strong>Open Source Focus:</strong><br>• Purpose-built for open source package ecosystems<br>• Support for multiple package managers and languages<br>• Community-driven vulnerability data contribution<br>• Integration with software development workflows<br><br><strong>Technical Advantages:</strong><br>• Machine-readable vulnerability data format<br>• Granular affected version specification<br>• Automated vulnerability detection and reporting<br>• API-first design for tool integration<br><br><strong>Impact on Vulnerability Management:</strong><br>• Demonstrated specialized approaches to vulnerability data<br>• Influenced development of ecosystem-specific vulnerability databases<br>• Enhanced precision in open source vulnerability tracking<br>• Created foundation for modern supply chain security tools',
        category: 'database',
        tags: ['OSV', 'Google', 'OpenSSF', 'JSON'],
        icon: 'mdi-code-json',
    },
    {
        year: '2020',
        title: 'Cloud Infrastructure Vulnerability Landscape Emergence',
        description: 'Major cloud infrastructure vulnerabilities emerge across AWS, Azure, and GCP platforms, establishing cloud-specific vulnerability categories and specialized security practices.',
        details: 'The emergence of cloud infrastructure vulnerabilities between 2020-2023 revealed unique security challenges in cloud computing environments, leading to specialized vulnerability categories and dedicated security practices for cloud platforms.<br><br><strong>Major Cloud Platform Vulnerabilities:</strong><br>• AWS: CloudFormation service account execution (August 2020), IAM Cross Account (August 2021), SageMaker Notebook (December 2021)<br>• Azure: ChaosDB in Cosmos DB (August 2021), Azurescape (September 2021), OMIGOD in Open Management Infrastructure (September 2021)<br>• GCP: Cloud SQL PostgreSQL engine escape to host (August 2022), Asset Key Thief privilege escalation (April 2023)<br><br><strong>Cloud-Specific Vulnerability Patterns:</strong><br>• Cross-tenant isolation failures enabling lateral movement<br>• Service account privilege escalation vulnerabilities<br>• Configuration management system exploits<br>• Metadata service abuse and container escape scenarios<br><br><strong>Industry Response:</strong><br>• Development of cloud-specific vulnerability databases<br>• Enhanced cloud security posture management (CSPM) tools<br>• Specialized cloud penetration testing methodologies<br>• Cloud provider security enhancement programs<br><br><strong>Long-term Impact:</strong><br>• Recognition of cloud infrastructure as distinct attack surface<br>• Development of cloud-native security frameworks<br>• Enhanced focus on shared responsibility model implementation<br>• Foundation for cloud security specialization within cybersecurity industry',
        category: 'database',
        tags: ['Cloud', 'AWS', 'Azure', 'GCP'],
        icon: 'mdi-cloud-alert',
    },
    {
        year: 'Dec 5, 2019',
        title: 'SSVC Development Initiative Launch',
        description: 'Carnegie Mellon University SEI and CISA begin developing Stakeholder-Specific Vulnerability Categorization to address limitations of one-size-fits-all CVSS scoring.',
        details: 'The SSVC initiative emerged from recognition that traditional CVSS scoring failed to account for organizational context, stakeholder roles, and real-world operational factors, necessitating a more nuanced approach to vulnerability prioritization.<br><br><strong>Development Partnership:</strong><br>• Carnegie Mellon Software Engineering Institute (SEI) technical leadership<br>• CISA operational requirements and government perspective<br>• Industry stakeholder input and validation<br>• Academic research foundation for decision science<br><br><strong>Core Innovation:</strong><br>• Stakeholder-specific decision trees replace universal scores<br>• Contextual factors integrated into prioritization logic<br>• Organizational role consideration (supplier, deployer, coordinator)<br>• Real-world exploitation status incorporated<br><br><strong>Technical Approach:</strong><br>• Decision tree methodology for systematic prioritization<br>• Customizable framework for organizational adaptation<br>• Evidence-based decision support<br>• Integration with existing vulnerability management workflows<br><br><strong>CVSS Limitations Addressed:</strong><br>• Static scores inadequate for dynamic threat landscape<br>• Lack of organizational context consideration<br>• Missing stakeholder role differentiation<br>• Insufficient real-world exploitation intelligence<br><br><strong>Industry Impact:</strong><br>• Influenced development of contextual vulnerability scoring<br>• Demonstrated need for stakeholder-specific security frameworks<br>• Catalyzed research into decision-support methodologies<br>• Provided foundation for risk-based vulnerability management',
        category: 'scoring',
        tags: ['SSVC', 'CMU', 'CISA', 'Prioritization'],
        icon: 'mdi-chart-tree',
    },
    {
        year: 'Nov 14, 2019',
        title: 'GitHub Security Advisory Database Launch',
        description: 'GitHub introduces Security Advisory Database providing curated vulnerability information integrated with software development workflows.',
        details: 'GitHub Security Advisory Database represented a paradigm shift in vulnerability information delivery, embedding security intelligence directly into software development workflows and introducing developer-centric vulnerability management.<br><br><strong>Database Architecture:</strong><br>• Comprehensive vulnerability and malware repository<br>• Aggregation from multiple sources: GitHub advisories, NVD, third-party databases<br>• Open Source Vulnerability (OSV) format for machine-readable data<br>• Real-time integration with code repositories<br>• Community-contributed security intelligence<br><br><strong>Developer Integration:</strong><br>• Vulnerability awareness embedded in development workflows<br>• Automated dependency vulnerability scanning<br>• Security alerts for affected repositories<br>• Integration with pull request and CI/CD processes<br><br><strong>Innovation in Vulnerability Data:</strong><br>• Developer-centric vulnerability information delivery<br>• Context-aware security advisory presentation<br>• Automated security advisory generation and distribution<br>• Bridge between security research and software development<br><br><strong>Impact on Software Supply Chain Security:</strong><br>• Shifted vulnerability management "left" into development lifecycle<br>• Democratized access to vulnerability intelligence<br>• Community-driven security intelligence sharing<br>• Foundation for modern DevSecOps practices and supply chain security',
        category: 'database',
        tags: ['Database', 'GitHub', 'OSV', 'DevSecOps'],
        icon: 'mdi-github',
    },
    {
        year: 'Jun 2019',
        title: 'CVSS v3.1 Release & NVD Adoption',
        description: 'CVSS Version 3.1 released June 17 as minor but important update improving clarity and usability without introducing new metrics.',
        details: 'CVSS v3.1 incorporated insights from industry experts and refined various aspects to better align with evolving cybersecurity landscape. NVD began supporting CVSS v3.1 guidance September 10, 2019, discontinuing v3.0 vector strings. All new CVE assessments transitioned to CVSS v3.1 guidance, marking standardization on refined vulnerability scoring methodology.',
        category: 'scoring',
        tags: ['CVSS', 'FIRST', 'NVD'],
        icon: 'mdi-speedometer-medium',
    },
    {
        year: 'Aug 2, 2018',
        title: 'disclose.io Coordinated Disclosure Platform Launch',
        description: 'disclose.io launches as open-source platform for vulnerability disclosure coordination, providing standardized tools and processes for security researchers and organizations.',
        details: 'The disclose.io platform launch in 2018 addressed critical gaps in coordinated vulnerability disclosure by providing standardized tools, processes, and best practices for security researchers, legal teams, and organizations worldwide.<br><br><strong>Platform Architecture:</strong><br>• Open-source project focused on "healthy Internet Immune System"<br>• Standardized vulnerability disclosure processes and documentation<br>• Community-driven development with global participation<br>• Integration with existing security research workflows<br><br><strong>Key Features:</strong><br>• Program directory for organizations with vulnerability disclosure policies<br>• "diostatus" maturity model for disclosure best practices<br>• Legal framework guidance for vulnerability coordination<br>• Community platform for security researchers and contributors<br><br><strong>Industry Adoption:</strong><br>• Support from major technology companies and organizations<br>• Integration with bug bounty platforms and security programs<br>• Adoption by government agencies for disclosure coordination<br>• International recognition as vulnerability disclosure standard<br><br><strong>Long-term Impact:</strong><br>• Standardization of vulnerability disclosure practices globally<br>• Reduced legal friction in security research activities<br>• Enhanced coordination between researchers and organizations<br>• Foundation for responsible disclosure ecosystem development',
        category: 'organization',
        tags: ['disclose.io', 'Disclosure', 'Community', 'Research'],
        icon: 'mdi-shield-account',
    },
    {
        year: 'Jul 19, 2018',
        title: 'NTIA Software Transparency Initiative Launch',
        description: 'National Telecommunications and Information Administration begins multistakeholder process on software component transparency, laying groundwork for federal SBOM requirements.',
        details: 'NTIA\'s software transparency initiative represented the first systematic federal approach to addressing software supply chain visibility, bringing together diverse stakeholders to develop practical frameworks for software component identification and risk management.<br><br><strong>Multistakeholder Process:</strong><br>• Open and transparent forum for industry, government, and academic experts<br>• Diverse participant base including software vendors, security researchers, and policy makers<br>• Focus on practical solutions for software supply chain challenges<br>• Foundation for evidence-based policy development<br><br><strong>Key Working Areas:</strong><br>• Software component identification and naming<br>• Vulnerability disclosure coordination<br>• Supply chain risk assessment methodologies<br>• Industry best practices for software transparency<br><br><strong>Stakeholder Engagement:</strong><br>• Software vendors and technology companies<br>• Cybersecurity firms and vulnerability researchers<br>• Government agencies and procurement officials<br>• Academic institutions and standards organizations<br><br><strong>Long-term Impact:</strong><br>• Established foundation for Executive Order 14028 SBOM requirements<br>• Influenced development of SBOM minimum elements framework<br>• Created industry consensus on software transparency needs<br>• Demonstrated federal leadership in supply chain security policy<br>• Catalyzed private sector investment in SBOM tooling and processes',
        category: 'governance',
        tags: ['NTIA', 'SBOM', 'Policy', 'Transparency'],
        icon: 'mdi-account-group',
    },
    {
        year: 'Feb 2018',
        title: 'Package URL (PURL) Emergence',
        description: 'Development of Package URL representing industry recognition that traditional asset identification systems (CPE, SWID) were inadequate for modern software distribution.',
        details: 'PURL emergence demonstrated deliberate design philosophy based on JSON, rejecting XML complexity of CPE/SWID. Gained immediate native support for npm, Maven, PyPI, and other package managers. GitHub advisory database development incorporated PURL methodology, demonstrating industry movement away from traditional CVE/CPE architecture toward package-centric vulnerability management. PURL development represented implicit recognition that 15+ years of CPE/SWID development had failed to address fundamental asset identification requirements for modern software ecosystems.',
        category: 'standards',
        tags: ['PURL', 'JSON', 'Package', 'Identification'],
        icon: 'mdi-package',
    },
    {
        year: 'Nov 2017',
        title: 'CycloneDX Launch & Security-Focused SBOM',
        description: 'OWASP Foundation launches CycloneDX as security-focused Software Bill of Materials standard, complementing SPDX with vulnerability management capabilities.',
        details: 'CycloneDX emerged from OWASP to address the growing need for security-centric software transparency, specifically designed to support vulnerability identification, license compliance, and outdated component analysis in modern software supply chains.<br><br><strong>Security-First Design:</strong><br>• Built specifically for vulnerability identification and security use cases<br>• Enhanced metadata for security risk assessment<br>• Integration with vulnerability databases and scanning tools<br>• Support for dependency relationship mapping<br><br><strong>Technical Capabilities:</strong><br>• JSON and XML format support for modern development workflows<br>• Component hash verification for supply chain integrity<br>• License compliance tracking with security context<br>• Extensible schema for emerging security requirements<br><br><strong>OWASP Foundation:</strong><br>• Community-driven development through OWASP governance<br>• Integration with OWASP security tools and methodologies<br>• Focus on practical security implementation<br>• Open source tooling ecosystem development<br><br><strong>Differentiation from SPDX:</strong><br>• Security vulnerability management as primary use case<br>• Modern data formats (JSON) alongside traditional XML<br>• Agile development and rapid iteration cycle<br>• Integration-focused architecture for CI/CD pipelines<br><br><strong>Industry Impact:</strong><br>• Provided security-focused alternative to license-centric SPDX<br>• Influenced development of VEX (Vulnerability Exploitability eXchange)<br>• Catalyzed SBOM adoption in DevSecOps practices<br>• Later became ECMA-424 international standard',
        category: 'standards',
        tags: ['CycloneDX', 'OWASP', 'SBOM', 'Security'],
        icon: 'mdi-shield-search',
    },
    {
        year: 'Sep 13, 2017',
        title: 'CSAF CVRF 1.2 Standardization',
        description: 'OASIS approves Common Security Advisory Framework CVRF Version 1.2 as Committee Specification, advancing vulnerability reporting standards.',
        details: 'The approval of CSAF CVRF 1.2 as an OASIS Committee Specification marked significant progress in international consensus on structured vulnerability reporting and machine-readable security advisory formats.<br><br><strong>CSAF CVRF 1.2 Specifications:</strong><br>• OASIS Committee Specification approved September 13, 2017<br>• Enhanced vulnerability reporting framework<br>• Improved machine readability and automation support<br>• Standardized fields for vulnerability description and remediation guidance<br><br><strong>Technical Enhancements:</strong><br>• Enhanced XML schema for vulnerability advisories<br>• Improved support for complex vulnerability relationships<br>• Standardized remediation and mitigation information formats<br>• Better integration with vulnerability scanning and management tools<br><br><strong>International Consensus Building:</strong><br>• Multi-stakeholder development process<br>• Government and industry collaboration<br>• Global consensus on security advisory standards<br>• Foundation for subsequent CSAF 2.0 development<br><br><strong>Industry Adoption Impact:</strong><br>• Enabled automated vulnerability advisory processing<br>• Improved consistency in security communication<br>• Enhanced interoperability between security tools<br>• Influenced development of modern advisory formats including VEX',
        category: 'standards',
        tags: ['CSAF', 'OASIS', 'XML', 'Advisory'],
        icon: 'mdi-file-document-outline',
    },
    {
        year: '2017-2018',
        title: 'Congressional CVE Investigation & Reform Recommendations',
        description: 'House Energy and Commerce Committee conducts comprehensive investigation into CVE program operational failures, issuing formal recommendations for stable funding and systematic oversight to DHS and MITRE.<sup><a href="#ref32" @click.prevent="handleReferenceClick(\'ref32\')" aria-label="Reference 32">32</a></sup>',
        details: 'The Congressional investigation represented the most significant external oversight of the CVE program since its 1999 inception, exposing systemic funding instability and oversight deficiencies that threatened critical cybersecurity infrastructure.<sup><a href="#ref32" @click.prevent="handleReferenceClick(\'ref32\')" aria-label="Reference 32">32</a></sup><br><br><strong>Investigation Timeline:</strong><br>• March 2017: Investigation initiated following media reports of CVE processing delays<br>• 18-month comprehensive analysis of CVE program management<br>• August 27, 2018: Formal recommendations issued to DHS and MITRE<br>• September 10, 2018: Congressional briefing deadline established<br><br><strong>Critical Findings:</strong><br>• Funding instability: 37% year-over-year decrease (2012-2015), followed by 139% increase (2016)<br>• Contract volatility: 30 contract awards/modifications over 7-year period<br>• No systematic program reviews since 1999 inception<br>• Insufficient documentation and oversight materials produced<br>• Neither DHS nor MITRE recognized CVE\'s critical infrastructure status<br><br><strong>Congressional Recommendations:</strong><br>• Transition from contract-based to dedicated Program, Project, or Activity (PPA) funding<br>• Implement biennial systematic program effectiveness reviews<br>• Establish stable, predictable funding streams<br>• Enhance dependency analysis and stakeholder assessment<br>• Improve transparency in program metrics and governance<br><br><strong>Transparency Issues:</strong><br>• MITRE congressional slides referenced but never distributed to CVE community<br>• Limited public accessibility of oversight responses<br>• Committee surprised by "dearth of produced analyses, timelines, and oversight materials"<br><br><strong>Long-term Impact:</strong><br>• Established precedent for Congressional oversight of cybersecurity infrastructure<br>• Highlighted vulnerability of critical systems to funding instability<br>• Demonstrated need for systematic governance reforms<br>• Influenced subsequent CVE program modernization efforts<sup><a href="#ref32" @click.prevent="handleReferenceClick(\'ref32\')" aria-label="Reference 32">32</a></sup>',
        category: 'governance',
        tags: ['Congress', 'Investigation', 'Reform', 'Oversight'],
        icon: 'mdi-gavel',
    },
    {
        year: '2017-2018',
        title: 'CVE Board Governance Crisis & DWF Suppression',
        description: 'CVE Board criticized DWF for publishing "unauthorized" CVE records, leading to governance crisis and legal threats.',
        details: 'The CVE Board\'s response to the Distributed Weakness Filing (DWF) project precipitated the most significant governance crisis in CVE program history, occurring simultaneously with Congressional investigation into CVE operational failures, exposing fundamental tensions between centralized control and community-driven vulnerability management.<br><br><strong>Congressional Investigation Context:</strong><br>• March 2017: House Energy and Commerce Committee initiated CVE investigation<br>• Media reports documented processing delays of weeks to months<br>• Vulnerabilities inappropriately classified as "out of scope"<br>• Federal agencies and private sector unable to obtain timely CVE assignments<br>• Investigation period covered January 2011 to March 2017 (6-year analysis)<br><br><strong>CVE Board Allegations Against DWF:</strong><br>• DWF accused of publishing "unauthorized" CVE records<br>• At least eight records allegedly published via GitHub repository<br>• Claims of "confusion in CVE contributor and user communities"<br>• Concerns about "undermining public trust in entire CVE system"<br>• Allegations of CVE brand "misappropriation" and trademark abuse<br><br><strong>Institutional Crisis Convergence:</strong><br>• DWF crisis occurred during peak Congressional scrutiny<br>• Congressional findings validated DWF\'s core criticisms of CVE program<br>• Funding instability: 30 contract modifications over 7 years<br>• Average 4 contract modifications per contract lifetime<br>• Contract modification intervals ranging from 2 days to 478 days<br><br><strong>Governance Retaliation:</strong><br>• Board members Jericho and Carsten Eiram removed for supporting alternatives<br>• Legal threats issued against DWF participants<br>• Community contributors intimidated and silenced<br>• Institutional suppression of innovation during Congressional oversight<br><br><strong>DWF Project Dissolution:</strong><br>• DWF project dissolved immediately under legal pressure<br>• Participants redirected to CloudSecurityAlliance Universal Vulnerability Identifier (UVI) working group<br>• April 2, 2021: CVE Board issued "Message to DWF from the CVE Board"<br>• Community-driven initiatives effectively suppressed despite Congressional reform recommendations<br><br><strong>Transparency Failures:</strong><br>• MITRE congressional slides referenced in September 2018 CVE Board archives<br>• Slides noted as "Response in progress" but never distributed to CVE community<br>• Congressional committee "surprised by dearth of produced analyses, timelines, and oversight materials"<br>• Limited public accessibility of Congressional oversight responses<br><br><strong>Long-term Impact on Vulnerability Management:</strong><br>• Exposed authoritarian tendencies in CVE governance during external scrutiny<br>• Demonstrated institutional resistance to reform despite Congressional recommendations<br>• Catalyzed development of alternative vulnerability identification systems<br>• Contributed to growing distrust in institutional CVE management<br>• Highlighted fundamental incompatibility between centralized control and transparent governance<br>• Congressional investigation validated community concerns about CVE operational failures',
        category: 'governance',
        tags: ['Crisis', 'Governance', 'MITRE', 'Board'],
        icon: 'mdi-gavel',
    },
    {
        year: 'Nov 16, 2016',
        title: 'OASIS CSAF Technical Committee Formation',
        description: 'ICASI transfers Common Vulnerability Reporting Framework (CVRF) development to OASIS, establishing international standards organization leadership.',
        details: 'The transfer of vulnerability reporting standards from ICASI to OASIS marked a pivotal governance transition, moving vulnerability advisory format development to a neutral international standards organization.<br><br><strong>Organizational Transition:</strong><br>• OASIS Common Security Advisory Framework (CSAF) Technical Committee chartered November 2016<br>• Major revision of CVRF under new organizational stewardship<br>• International standards organization leadership replacing industry consortium<br>• Community-driven development process established<br><br><strong>CSAF Development Goals:</strong><br>• Enhanced machine readability for vulnerability advisories<br>• Improved interoperability between security information systems<br>• Standardized vulnerability communication formats<br>• Integration with modern vulnerability management workflows<br><br><strong>Standards Governance Evolution:</strong><br>• Neutral international body assuming responsibility<br>• Open participation model for global stakeholders<br>• Transparent development and consensus processes<br>• Foundation for sustainable long-term standards maintenance<br><br><strong>Impact on Vulnerability Communication:</strong><br>• Elevated vulnerability advisory standards to international level<br>• Created framework for global consensus on security communication<br>• Influenced subsequent development of VEX and modern advisory formats<br>• Demonstrated successful transition from industry to international governance',
        category: 'standards',
        tags: ['CSAF', 'OASIS', 'ICASI', 'Governance'],
        icon: 'mdi-transfer',
    },
    {
        year: 'Nov 2016',
        title: 'CVE Numbering Authority Expansion',
        description: 'Massive expansion of CVE Numbering Authorities from 23 to 300+ organizations, establishing federated vulnerability assignment system.',
        details: 'The CVE Program implemented a comprehensive modernization strategy to address scalability challenges through federated governance and distributed responsibility for vulnerability identification.<br><br><strong>CNA Program Expansion:</strong><br>• Strategic shift toward federated CVE Record publication<br>• Expansion from 23 to 300+ CVE Numbering Authorities (CNAs)<br>• Right of first refusal established for product vendors<br>• Hierarchical structure with Root CNAs managing sub-CNAs<br><br><strong>Governance Modernization:</strong><br>• MITRE transitioned to oversight role rather than direct assignment<br>• Distributed responsibility across industry organizations<br>• Reduced single points of failure in vulnerability identification<br>• Accelerated vulnerability disclosure timelines<br><br><strong>Global Impact:</strong><br>• International organizations gained direct CVE assignment authority<br>• Reduced dependency on centralized U.S.-based coordination<br>• Enhanced scalability for growing vulnerability discovery rates<br>• Foundation for modern distributed vulnerability management ecosystem',
        category: 'organization',
        tags: ['CVE', 'CNA', 'Federation', 'MITRE'],
        icon: 'mdi-account-group',
    },
    {
        year: 'Nov 2016',
        title: 'CNA Expansion & OASIS Transfer',
        description: 'Active CNA expansion from 23 to 300+ organizations. ICASI transferred CVRF development to OASIS.',
        details: 'CNA right of first refusal established. OASIS CSAF Technical Committee chartered to revise CVRF under new name "Common Security Advisory Framework".',
        category: 'governance',
        tags: ['CNA', 'OASIS', 'CVRF', 'CSAF'],
        icon: 'mdi-account-group',
    },
    {
        year: 'Oct 2016',
        title: 'CNA Right of First Refusal Establishment',
        description: 'CVE program establishes right of first refusal for product vendors, enabling direct CVE assignment authority for their own products.',
        details: 'The establishment of CNA right of first refusal represented a fundamental shift in CVE governance, empowering product vendors with primary authority to assign CVE identifiers for vulnerabilities in their own products, directly responding to the 2015 backlog crisis and anticipating future operational instabilities.<br><br><strong>Crisis Response Context:</strong><br>• Direct response to 2015 backlog of 6,356 unassigned vulnerabilities<br>• Addressing funding instability that would later trigger Congressional investigation<br>• Early recognition of scalability limitations in centralized assignment<br>• Attempt to reduce dependency on contract-based MITRE operations<br><br><strong>Right of First Refusal Framework:</strong><br>• Product vendors gained primary assignment authority for their products<br>• Reduced dependency on centralized MITRE CVE assignment<br>• Accelerated vulnerability disclosure timelines<br>• Balanced centralized oversight with distributed responsibility<br>• Intended to prevent future assignment backlogs<br><br><strong>Governance Benefits:</strong><br>• Faster vulnerability identification and assignment<br>• Reduced bottlenecks in CVE assignment process that caused 2015 crisis<br>• Enhanced vendor engagement with vulnerability disclosure<br>• Improved accuracy through vendor domain expertise<br>• Mitigation of single points of failure identified in funding analysis<br><br><strong>Implementation Challenges:</strong><br>• Quality control across distributed CNA network<br>• Consistency in CVE assignment practices<br>• Training and certification of new CNAs<br>• Maintaining centralized coordination and oversight<br>• Balancing distributed authority with standardization requirements<br><br><strong>Congressional Context:</strong><br>• Reform implemented before Congressional investigation began<br>• Addressed some concerns that would later be formally raised by House committee<br>• Demonstrated recognition of systemic problems requiring structural solutions<br><br><strong>Global Impact:</strong><br>• Enabled international vendors to directly participate in CVE ecosystem<br>• Reduced single points of failure in vulnerability identification<br>• Created framework for scalable vulnerability management<br>• Established precedent for distributed cybersecurity governance<br>• Partially addressed operational vulnerabilities later documented by Congressional investigation',
        category: 'governance',
        tags: ['CNA', 'Governance', 'Vendor', 'Authority'],
        icon: 'mdi-gavel',
    },
    {
        year: 'Mar 8, 2016',
        title: 'Distributed Weakness Filing (DWF) Launch',
        description: 'Kurt Seifried creates Distributed Weakness Filing project as community-driven alternative to address CVE assignment delays and bottlenecks.',
        details: 'The Distributed Weakness Filing (DWF) project emerged as a community-driven initiative to address persistent problems with MITRE\'s centralized CVE assignment process, directly responding to the 2015 backlog crisis where over 6,000 vulnerabilities went unassigned and proposing a distributed approach compatible with existing CVE infrastructure.<br><br><strong>Crisis Response Context:</strong><br>• 2015 CVE backlog: 6,356 of 14,914 disclosed vulnerabilities unassigned<br>• Media reports documenting processing delays of weeks to months<br>• Security products unable to detect unassigned vulnerabilities<br>• Critical vulnerabilities (CVSS 10.0) going untracked<br>• Enterprise security tools operating with incomplete threat intelligence<br><br><strong>DWF Project Foundation:</strong><br>• Created by Kurt Seifried (Red Hat) addressing systematic MITRE CVE assignment failures<br>• Proposed "distributed, scale out method" compatible with CVE system<br>• Community-driven alternative to centralized vulnerability assignment<br>• Open source approach to vulnerability identifier management<br>• Direct response to demonstrated inadequacies in existing system<br><br><strong>Expert Advisory Board:</strong><br>• Harold Booth (NIST) - Government perspective on systematic failures<br>• Larry Cashdollar (Akamai) - Industry security research<br>• Kent Landfield (Intel) - Enterprise security impacts<br>• Art Manion (CERT/CC) - Incident response expertise<br>• Brian Martin (OSF/OSVDB) - Vulnerability database management<br>• David Waltermire (NIST) - Standards development<br>• Zachary Wikholm - Community coordination<br><br><strong>Technical Innovation:</strong><br>• GitHub-based vulnerability assignment workflow<br>• Automated CVE identifier allocation addressing backlog issues<br>• Community review and validation processes<br>• Integration with existing CVE ecosystem<br>• Scalable architecture designed to prevent future backlogs<br><br><strong>Congressional Investigation Catalyst:</strong><br>• DWF documentation of CVE systemic failures<br>• Provided evidence later validated by Congressional investigation<br>• Highlighted media reports that triggered March 2017 House inquiry<br>• Community demand for transparency that influenced Congressional oversight<br><br><strong>Impact on CVE Evolution:</strong><br>• Demonstrated viability of distributed vulnerability management<br>• Pressured CVE Board to accelerate federated system development<br>• Highlighted community demand for transparent, efficient processes<br>• Created documentation trail that supported Congressional investigation findings<br>• Influenced modern approaches to vulnerability coordination despite institutional suppression',
        category: 'organization',
        tags: ['DWF', 'Community', 'GitHub', 'Innovation'],
        icon: 'mdi-source-fork',
    },
    {
        year: 'Oct 2015',
        title: 'ISO SWID Tags Standardization',
        description: 'ISO/IEC 19770-2:2015 international standard for Software Identification (SWID) tags published, addressing software asset identification beyond CVE/CPE architecture.',
        details: 'The ISO/IEC 19770-2:2015 standard represented global recognition that software asset identification required systematic approach beyond existing CVE/CPE architecture, though industry adoption remained limited.<br><br><strong>SWID Technical Specifications:</strong><br>• XML-based software identification framework<br>• Lifecycle management for software inventory<br>• Integration with software asset management systems<br>• Standardized software component identification<br><br><strong>Asset Management Applications:</strong><br>• Enterprise software inventory tracking<br>• License compliance monitoring<br>• Security vulnerability correlation with installed software<br>• Software supply chain visibility<br><br><strong>Adoption Challenges:</strong><br>• Limited industry implementation despite standardization<br>• Complexity of XML-based approach<br>• Gap between standards development and practical deployment<br>• Competition from simpler alternatives like Package URL (PURL)<br><br><strong>Long-term Impact:</strong><br>• Influenced development of modern SBOM standards<br>• Highlighted need for pragmatic software identification approaches<br>• Demonstrated challenges in global standards adoption',
        category: 'standards',
        tags: ['SWID', 'ISO', 'Asset', 'XML'],
        icon: 'mdi-tag-outline',
    },
    {
        year: 'Jun 10, 2015',
        title: 'CVSS v3.0 & SWID Standardization', 
        description: 'CVSS Version 3.0 released in June with numerous changes including modified numerical formulas, metrics, and new severity ratings. ISO/IEC 19770-2 standardization of Software Identification tags.',
        details: 'CVSS v3.0 development initiated in 2012, culminating in June 2015 release with significant improvements to vulnerability assessment methodology. Concurrent ISO/IEC 19770-2 standardization represented global recognition that software asset identification required systematic approach beyond CVE/CPE architecture.<br><br><strong>CVSS v3.0 Enhancements:</strong><br>• Modified numerical formulas for more accurate scoring<br>• Updated metrics and severity ratings<br>• Enhanced temporal and environmental scoring<br>• Improved clarity in scoring guidelines<br>• Support for vendor-contributed CVSS scores<br><br><strong>Software Identification (SWID) Tags:</strong><br>• ISO/IEC 19770-2:2015 international standard<br>• XML-based software identification framework<br>• Lifecycle management for software inventory<br>• Integration with software asset management systems<br><br><strong>Industry Impact:</strong><br>• Vendors could contribute CVSS scores, reducing NVD workload<br>• Distributed scoring model emerged<br>• SWID adoption remained limited despite standardization<br>• Gap between standards development and industry implementation highlighted',
        category: 'scoring',
        tags: ['CVSS', 'FIRST', 'SWID', 'ISO'],
        icon: 'mdi-speedometer',
    },
    {
        year: 'Jun 2015',
        title: 'CVSS v3.0 Release',
        description: 'CVSS Version 3.0 released in June with significant improvements including new numerical formulas, refined metrics, and enhanced severity ratings.<sup><a href="#ref4" @click.prevent="handleReferenceClick(\'ref4\')" aria-label="Reference 4">4</a></sup>',
        details: 'CVSS v3.0 development initiated in 2012, culminating in June 2015 release with significant improvements to vulnerability assessment methodology. This version marked a major evolution in vulnerability scoring standards.<sup><a href="#ref4" @click.prevent="handleReferenceClick(\'ref4\')" aria-label="Reference 4">4</a></sup><br><br><strong>CVSS v3.0 Enhancements:</strong><br>• Modified numerical formulas for more accurate scoring<br>• Updated metrics and severity ratings<br>• Enhanced temporal and environmental scoring<br>• Improved clarity in scoring guidelines<br>• Support for vendor-contributed CVSS scores<br><br><strong>Distributed Scoring Model:</strong><br>• Vendors could contribute CVSS scores, reducing NVD workload<br>• Multiple authoritative sources for vulnerability assessment<br>• Improved scalability of vulnerability scoring process<br><br><strong>Global Impact:</strong><br>• International adoption by government agencies and enterprises<br>• Foundation for modern vulnerability risk assessment<br>• Enhanced consistency in vulnerability prioritization across organizations<sup><a href="#ref4" @click.prevent="handleReferenceClick(\'ref4\')" aria-label="Reference 4">4</a></sup>',
        category: 'scoring',
        tags: ['CVSS', 'FIRST', 'Scoring'],
        icon: 'mdi-speedometer',
    },
    {
        year: '2015',
        title: 'CVE Assignment Backlog Crisis',
        description: 'Over 6,000 vulnerabilities disclosed in 2015 remained unassigned CVE identifiers, exposing critical gaps in MITRE\'s coverage with only 8,558 of 14,914 disclosed vulnerabilities receiving CVE assignments.<sup><a href="#ref31" @click.prevent="handleReferenceClick(\'ref31\')" aria-label="Reference 31">31</a></sup>',
        details: 'The 2015 CVE assignment backlog highlighted fundamental structural problems in the centralized vulnerability identification system, with over 40% of disclosed vulnerabilities going untracked by the primary industry standard.<sup><a href="#ref31" @click.prevent="handleReferenceClick(\'ref31\')" aria-label="Reference 31">31</a></sup><br><br><strong>Backlog Statistics:</strong><br>• Total vulnerabilities disclosed in 2015: 14,914<br>• Vulnerabilities with CVE assignments: 8,558<br>• Unassigned vulnerabilities: 6,356 (42.6% of total)<br>• Some unassigned vulnerabilities rated as critical (CVSS 10.0)<br>• Significant coverage gaps across all severity levels<br><br><strong>Systemic Impact:</strong><br>• Security products relying on CVE-IDs unable to detect unassigned vulnerabilities<br>• Business leaders and security teams exposed to untracked critical risks<br>• Vulnerability management programs operating with incomplete threat intelligence<br>• High-severity vulnerabilities going unnoticed by enterprise security tools<br><br><strong>Root Causes:</strong><br>• CNA assignment inconsistencies and delays<br>• Vendor-dependent CVE assignment creating bottlenecks<br>• Insufficient scalability of centralized assignment model<br>• Limited oversight of assignment quality and timeliness<br><br><strong>Long-term Consequences:</strong><br>• Exposed fundamental scalability limitations of CVE system<br>• Demonstrated need for systematic process reforms<br>• Highlighted dependency risks of centralized vulnerability management<br>• Contributed to Congressional investigation initiation in 2017<sup><a href="#ref31" @click.prevent="handleReferenceClick(\'ref31\')" aria-label="Reference 31">31</a></sup>',
        category: 'governance',
        tags: ['Crisis', 'Backlog', 'Coverage', 'MITRE'],
        icon: 'mdi-alert-circle',
    },
    {
        year: 'Jun 6, 2014',
        title: 'Kubernetes Launch & Container Orchestration',
        description: 'Google open-sources Kubernetes container orchestration platform, establishing foundation for cloud-native security and large-scale vulnerability management.',
        details: 'Kubernetes\' June 2014 launch by Google introduced enterprise-grade container orchestration, creating complex distributed systems that required new approaches to vulnerability management and security at scale.<br><br><strong>Orchestration Innovation:</strong><br>• Container scheduling and management across clusters<br>• Service discovery and load balancing automation<br>• Declarative configuration and desired state management<br>• Self-healing systems with automatic container restart<br><br><strong>Security Architecture:</strong><br>• Role-based access control (RBAC) for cluster resources<br>• Network policies for container communication security<br>• Secrets management for sensitive configuration data<br>• Security contexts for container privilege management<br><br><strong>Vulnerability Management Complexity:</strong><br>• Multi-layer security: cluster, node, container, and application levels<br>• Dynamic workload placement requiring real-time vulnerability assessment<br>• Configuration security scanning for Kubernetes manifests<br>• Runtime security monitoring for distributed applications<br><br><strong>Cloud-Native Security Evolution:</strong><br>• Foundation for modern security mesh architectures<br>• Catalyst for "policy as code" security approaches<br>• Enabler of zero-trust networking models<br>• Driver for continuous compliance and security automation<br><br><strong>Industry Impact:</strong><br>• Became foundation for major cloud platforms (GKE, EKS, AKS)<br>• Influenced development of cloud-native security tools<br>• Created new category of Kubernetes-native security solutions<br>• Established container security as distinct discipline from traditional security',
        category: 'organization',
        tags: ['Kubernetes', 'Google', 'Orchestration', 'Cloud'],
        icon: 'mdi-kubernetes',
    },
    {
        year: '2014',
        title: 'CVE ID Format Extension',
        description: 'CVE Board voted to extend CVE ID format beyond 9,999 vulnerabilities per year limitation.',
        details: 'The CVE Editorial Board recognized that the existing CVE-YYYY-NNNN format would be insufficient to accommodate the exponentially growing rate of vulnerability discoveries, requiring immediate expansion of the identification scheme.<br><br><strong>Format Extension Details:</strong><br>• CVE ID syntax updated from CVE-YYYY-NNNN to CVE-YYYY-NNNNN+ format<br>• Removed 9,999 vulnerability per year limitation<br>• Enabled unlimited vulnerability identifiers per calendar year<br>• Backward compatibility maintained with existing CVE identifiers<br><br><strong>Drivers for Change:</strong><br>• Increasing automated vulnerability discovery<br>• Growth in security research and bug bounty programs<br>• Expansion of software ecosystem and attack surface<br>• Recognition of long-term scalability requirements<br><br><strong>Impact on Vulnerability Management:</strong><br>• Eliminated artificial constraints on vulnerability identification<br>• Supported growing security research community<br>• Enabled more comprehensive vulnerability tracking<br>• Demonstrated CVE program adaptability to evolving threat landscape',
        category: 'numbering',
        tags: ['CVE', 'MITRE', 'Format'],
        icon: 'mdi-format-list-numbered',
    },
    {
        year: 'Mar 15, 2013',
        title: 'Docker Launch & Container Revolution',
        description: 'Docker revolutionizes application deployment with lightweight containerization technology, fundamentally changing software distribution and creating new vulnerability management challenges.',
        details: 'Docker\'s public launch in March 2013 introduced a paradigm shift in application packaging and deployment, creating new attack surfaces and vulnerability management requirements that traditional security tools were not designed to address.<br><br><strong>Container Technology Impact:</strong><br>• Lightweight virtualization through Linux containers (LXC)<br>• Application packaging with dependencies in portable images<br>• Immutable infrastructure and "build once, run anywhere" philosophy<br>• Rapid adoption across development and production environments<br><br><strong>New Security Challenges:</strong><br>• Image-based vulnerability management replacing host-based scanning<br>• Container runtime security and privilege escalation risks<br>• Registry security and supply chain integrity concerns<br>• Shared kernel vulnerabilities affecting multiple containers<br><br><strong>Vulnerability Management Evolution:</strong><br>• Traditional host-based scanners inadequate for container images<br>• Need for image layering analysis and dependency tracking<br>• Registry integration for vulnerability assessment<br>• Shift toward "shift-left" security in CI/CD pipelines<br><br><strong>Industry Transformation:</strong><br>• Catalyst for cloud-native application development<br>• Foundation for microservices architecture adoption<br>• Enabled DevOps practices and continuous deployment<br>• Created new ecosystem of container security tools and practices',
        category: 'organization',
        tags: ['Docker', 'Container', 'DevOps', 'Cloud'],
        icon: 'mdi-docker',
    },
    {
        year: 'May 17, 2012',
        title: 'CVRF 1.1 & Red Hat Adoption',
        description: 'CVRF Version 1.1 released by ICASI in May. Red Hat started providing CVRF documents for all security advisories.',
        category: 'standards',
        tags: ['CVRF', 'ICASI', 'Format'],
        icon: 'mdi-redhat',
    },
    {
        year: 'May 17, 2011',
        title: 'CVRF 1.0 (ICASI)',
        description: 'Industry Consortium for the Advancement of Security on the Internet announced CVRF 1.0 on May 19.',
        details: 'The Common Vulnerability Reporting Framework (CVRF) addressed a critical gap in the vulnerability ecosystem: the absence of standardized formats for comprehensive vulnerability report documentation and advisory publication.<br><br><strong>Industry Consortium Development:</strong><br>• Industry Consortium for the Advancement of Security on the Internet (ICASI) leadership<br>• Collaboration between major security vendors and organizations<br>• Focus on standardizing vulnerability advisory documentation<br><br><strong>CVRF 1.0 Technical Specifications:</strong><br>• XML-based format for structured vulnerability reporting<br>• Standardized fields for vulnerability description, impact, and remediation<br>• Integration capabilities with existing CVE and CVSS frameworks<br>• Support for complex vulnerability relationships and dependencies<br><br><strong>Addressing Documentation Gaps:</strong><br>• Inconsistent vulnerability advisory formats across vendors<br>• Lack of machine-readable vulnerability report standards<br>• Difficulty in automated vulnerability intelligence processing<br>• Limited interoperability between security information systems<br><br><strong>Impact on Vulnerability Communication:</strong><br>• Enabled automated vulnerability advisory processing<br>• Improved consistency in vulnerability disclosure practices<br>• Created foundation for modern security advisory frameworks<br>• Influenced subsequent development of CSAF and VEX standards',
        category: 'standards',
        tags: ['CVRF', 'ICASI', 'Format'],
        icon: 'mdi-file-document',
    },
    {
        year: '2010',
        title: 'SPDX Launch & Software Transparency Initiative',
        description: 'Linux Foundation launches Software Package Data Exchange (SPDX) as first standardized format for communicating software bill of materials and license compliance information.<sup><a href="#ref38" @click.prevent="handleReferenceClick(\'ref38\')" aria-label="Reference 38">38</a></sup>',
        details: 'The Software Package Data Exchange (SPDX) project emerged from the Linux Foundation\'s Open Compliance Program to address fragmented approaches to software component identification and license compliance, laying the foundation for modern software transparency initiatives.<sup><a href="#ref38" @click.prevent="handleReferenceClick(\'ref38\')" aria-label="Reference 38">38</a></sup><br><br><strong>SPDX Foundation:</strong><br>• First standardized format for software bill of materials (SBOM)<br>• Created to provide common data exchange format for software package information<br>• Focus on license compliance and intellectual property management<br>• Established systematic approach to software component tracking<br><br><strong>Technical Architecture:</strong><br>• XML-based data format for software package documentation<br>• Standardized fields for component identification and licensing<br>• Integration with software development and compliance workflows<br>• Machine-readable format enabling automated compliance checking<br><br><strong>Industry Impact:</strong><br>• Influenced enterprise software asset management practices<br>• Created foundation for supply chain transparency initiatives<br>• Established precedent for standardized software component identification<br>• Later evolved to support security vulnerability tracking beyond license compliance<br><br><strong>Long-term Legacy:</strong><br>• Became ISO/IEC 5962:2021 international standard<br>• Influenced development of CycloneDX and modern SBOM approaches<br>• Critical foundation for Executive Order 14028 SBOM requirements (2021)<br>• Demonstrated need for software transparency in complex supply chains<sup><a href="#ref38" @click.prevent="handleReferenceClick(\'ref38\')" aria-label="Reference 38">38</a></sup>',
        category: 'standards',
        tags: ['SPDX', 'Linux', 'SBOM', 'Compliance'],
        icon: 'mdi-file-document-outline',
    },
    {
        year: 'Nov 2009',
        title: 'SCAP v1.0 (NIST)',
        description: 'Security Content Automation Protocol released, enabling automated vulnerability management and policy compliance evaluation.',
        details: 'The Security Content Automation Protocol (SCAP) represented the U.S. government`s comprehensive approach to standardizing security automation, while simultaneously exposing fundamental scalability limitations in the CVE program.<br><br><strong>SCAP v1.0 Components:</strong><br>• Common Vulnerabilities and Exposures (CVE) for vulnerability identification<br>• Common Configuration Enumeration (CCE) for security configuration issues<br>• Common Platform Enumeration (CPE) for computing platform identification<br>• Common Vulnerability Scoring System (CVSS) for severity assessment<br>• Open Vulnerability and Assessment Language (OVAL) for vulnerability checks<br>• eXtensible Configuration Checklist Description Format (XCCDF) for security checklists<br><br><strong>Automation Challenges Identified:</strong><br>• CVE assignment bottlenecks became apparent under automation demands<br>• Manual vulnerability review processes insufficient for growing discovery rates<br>• Lack of standardized vulnerability lifecycle management<br>• Limited international coordination mechanisms<br><br><strong>Global Impact:</strong><br>• Established framework for government-wide security automation<br>• Influenced international standards development<br>• Highlighted need for CVE program modernization<br>• Created foundation for compliance automation initiatives',
        category: 'standards',
        tags: ['SCAP', 'NIST', 'Automation', 'Protocol'],
        icon: 'mdi-robot',
    },
    {
        year: 'Sep 2008',
        title: 'CWE v1.0 Stable',
        description: 'CWE version 1.0 published on September 9, 2008, providing stable categorization framework.',
        category: 'standards',
        tags: ['CWE', 'MITRE', 'Classification'],
        icon: 'mdi-check-decagram',
    },
    {
        year: 'Jun 2007',
        title: 'CVSS v2.0 (FIRST)',
        description: 'CVSS Version 2.0 released by FIRST, representing significant improvement over version 1.0.<sup><a href="#ref3" @click="handleReferenceClick(\'ref3\')" aria-label="Reference 3">3</a></sup>',
        details: 'CVSS Version 2.0 represented a significant maturation of vulnerability scoring methodology, addressing critical limitations identified in the initial release and establishing the Forum of Incident Response and Security Teams (FIRST) as the authoritative maintainer.<sup><a href="#ref3" @click="handleReferenceClick(\'ref3\')" aria-label="Reference 3">3</a></sup><br><br><strong>Technical Improvements:</strong><br>• Reduced scoring inconsistencies compared to CVSS v1.0<br>• Enhanced accuracy in vulnerability severity assessment<br>• Refined base score calculation methodology<br>• Improved temporal and environmental scoring factors<br><br><strong>Governance Transfer:</strong><br>• FIRST assumed stewardship from National Infrastructure Advisory Council<br>• International incident response community became primary stakeholder<br>• Global perspective incorporated into scoring standard development<br><br><strong>Industry Adoption:</strong><br>• Major security vendors integrated CVSS v2.0 scoring<br>• Government agencies standardized on updated methodology<br>• International adoption increased significantly under FIRST stewardship<br>• Foundation established for long-term CVSS evolution and maintenance<sup><a href="#ref3" @click="handleReferenceClick(\'ref3\')" aria-label="Reference 3">3</a></sup>',
        category: 'scoring',
        tags: ['CVSS', 'FIRST', 'Scoring'],
        icon: 'mdi-speedometer',
    },
    {
        year: 'Mar 2006',
        title: 'CWE Draft & Nessus Forks',
        description: 'Common Weakness Enumeration first released. Era of questioning CVE suitability begins. Vulnerability scanner explosion.',
        details: 'The emergence of Common Weakness Enumeration (CWE) and the transition of vulnerability scanning tools marked a pivotal moment in security tool specialization and weakness classification.<br><br><strong>CWE Development:</strong><br>• First draft release of Common Weakness Enumeration<br>• Systematic categorization of software and hardware security weaknesses<br>• Complementary framework to CVE vulnerability identification<br>• Foundation for static analysis tool development<br><br><strong>Vulnerability Scanner Evolution:</strong><br>• Nessus transitioned from open-source to commercial licensing<br>• Community created multiple open-source forks (OpenVAS, others)<br>• Triggered specialization in scanning technologies:<br>&nbsp;&nbsp;- Software Composition Analysis (SCA)<br>&nbsp;&nbsp;- Static Application Security Testing (SAST)<br>&nbsp;&nbsp;- Dynamic Application Security Testing (DAST)<br><br><strong>Impact on Security Industry:</strong><br>• Fragmentation of vulnerability scanning ecosystem<br>• Specialized tools for different security testing approaches<br>• Foundation for modern DevSecOps toolchain development<br>• Increased complexity in enterprise security tool management',
        category: 'standards',
        tags: ['CWE', 'MITRE', 'Classification'],
        icon: 'mdi-chart-tree',
    },
    {
        year: 'Feb 2005',
        title: 'CVE Candidates Retired, NVD Launch & CVSS v1.0',
        description: 'Major structural changes: CNA designation created February 1, "CAN-" candidate practice ended, National Vulnerability Database established, CVSS v1.0 released by NIAC.',
        details: '2005 marked a watershed year in vulnerability management with multiple structural changes that would define the modern CVE ecosystem. These changes addressed scalability challenges and established the scoring framework still used today.<br><br><strong>CVE Numbering Authority (CNA) Program:</strong><br>• Formal CNA designation created February 1, 2005<br>• Eliminated candidate (CAN-) to CVE promotion process<br>• All new identifiers assigned directly as CVE entries<br>• Established foundation for federated vulnerability assignment<br>• Simplified the process by removing the need to update identifiers when candidates were promoted to entries<br><br><strong>National Vulnerability Database (NVD) Launch:</strong><br>• Comprehensive vulnerability repository established<br>• Real-time synchronization with CVE List maintained<br>• Enhanced vulnerability descriptions and technical details<br>• Integrated threat intelligence and mitigation guidance<br><br><strong>CVSS v1.0 Development:</strong><br>• National Infrastructure Advisory Council (NIAC) led development<br>• Industry collaboration: Cisco, IBM, Microsoft, Symantec, Qualys, FoundScan<br>• Government participation: DHS, DoD, intelligence community<br>• First quantitative vulnerability severity measurement standard<br><br><strong>Impact on Global Security Operations:</strong><br>• Standardized vulnerability prioritization across organizations<br>• Enabled automated risk assessment and patch management<br>• Created foundation for modern vulnerability management programs',
        category: 'scoring',
        tags: ['CVE', 'CVSS', 'NVD', 'Database', 'CNA'],
        icon: 'mdi-shield-check',
    },
    {
        year: 'Jun 2004',
        title: 'OVAL Launch & DoD Mandate',
        description: 'Open Vulnerability and Assessment Language developed by MITRE to address complexity of expressing vulnerability information across different systems. U.S. Defense Information Systems Agency mandated CVE use.',
        details: 'The Open Vulnerability and Assessment Language (OVAL) represented a critical advancement in vulnerability management automation, addressing the challenge of translating CVE identifiers into actionable security assessments across diverse computing environments.<br><br><strong>Technical Architecture:</strong><br>• XML-based standardized language for describing system security states<br>• Machine-readable vulnerability checks and configuration assessments<br>• Modular design supporting multiple operating systems and applications<br>• Integration framework for automated security scanning tools<br><br><strong>Department of Defense Implementation:</strong><br>• Defense Information Systems Agency (DISA) mandated CVE identifier usage<br>• Information Assurance (IA) products required CVE compatibility for DoD deployment<br>• Established security baseline for military and government systems<br><br><strong>Global Impact:</strong><br>• Created foundation for automated vulnerability assessment at enterprise scale<br>• Enabled consistent security posture evaluation across government agencies<br>• Influenced development of subsequent automation standards (SCAP, XCCDF)<br>• Provided framework for international government adoption of standardized vulnerability assessment',
        category: 'standards',
        tags: ['OVAL', 'MITRE', 'XML', 'Assessment'],
        icon: 'mdi-xml',
    },
    {
        year: 'Sep 1, 2002',
        title: 'Government Adoption & NIST SP 800-51',
        description: 'CVE List reached 2,032 entries by May. NIST released Special Publication 800-51 recommending CVE for US agencies.<sup><a href="#ref2" @click="handleReferenceClick(\'ref2\')" aria-label="Reference 2">2</a></sup>',
        details: 'The CVE program experienced significant growth with MITRE Corporation processing 150-200 new vulnerability submissions monthly, demonstrating the increasing pace of vulnerability discovery in the early 2000s. The program reached a major milestone with 2,032 entries by May 2002.<sup><a href="#ref2" @click="handleReferenceClick(\'ref2\')" aria-label="Reference 2">2</a></sup><br><br><strong>Key Government Publications:</strong><br>• NIST Special Publication 800-51: "Use of the Common Vulnerabilities and Exposures (CVE) Vulnerability Naming Scheme"<sup><a href="#ref2" @click="handleReferenceClick(\'ref2\')" aria-label="Reference 2">2</a></sup><br>• Recommended federal agencies prioritize security tools supporting CVE identifiers<br>• Established precedent for government endorsement of industry vulnerability standards<br><br><strong>Adoption Impact:</strong><br>• Federal procurement requirements began incorporating CVE compatibility<br>• Security vendors accelerated CVE integration to access government markets<br>• International government agencies began evaluating CVE adoption<br><br><strong>Statistical Growth:</strong><br>• Monthly submission rate: 150-200 new vulnerabilities<br>• Total CVE entries by May 2002: 2,032<br>• Government agency adoption rate increased significantly following NIST recommendation<sup><a href="#ref2" @click="handleReferenceClick(\'ref2\')" aria-label="Reference 2">2</a></sup>',
        category: 'organization',
        tags: ['NIST', 'Government', 'Policy'],
        icon: 'mdi-shield-account',
    },
    {
        year: '2000',
        title: 'CVE Legacy Data Collection',
        description: 'MITRE requested legacy vulnerability information to create more complete historical coverage.',
        details: 'Following the initial CVE List publication, MITRE Corporation initiated a comprehensive legacy data collection effort to establish historical vulnerability coverage predating the CVE program. This effort addressed the critical gap in vulnerability tracking for the pre-1999 period.<br><br><strong>Collection Results:</strong><br>• Over 8,400 legacy vulnerability submissions received from community<br>• Deduplication process reduced corpus to approximately 900 qualified entries<br>• Established historical baseline for vulnerability management<br><br><strong>Technical Challenges:</strong><br>• Inconsistent vulnerability documentation across vendors and time periods<br>• Manual verification required for each legacy entry<br>• Integration with emerging CVE numbering scheme<br><br><strong>Impact on Global Security:</strong><br>• Created comprehensive historical vulnerability database<br>• Enabled retrospective analysis of vulnerability trends<br>• Provided foundation for long-term vulnerability research initiatives',
        category: 'database',
        tags: ['CVE', 'MITRE'],
        icon: 'mdi-database-plus',
    },
    {
        year: 'Sep 1999',
        title: 'CVE Editorial Board Formation & First CVE List',
        description: 'CVE Editorial Board established in May 1999, leading to publication of first CVE List in September containing 321 vulnerabilities after extensive deliberation and deduplication process.',
        details: 'Following the conceptual framework established earlier in 1999, MITRE formed the CVE Editorial Board in May to operationalize the vulnerability enumeration system. The board conducted careful deliberation to select initial vulnerabilities for inclusion, establishing precedents for vulnerability qualification criteria.<br><br><strong>First CVE List Characteristics:</strong><br>• 321 vulnerabilities included after deduplication process<br>• "Candidate" status (CAN-) implemented for vulnerabilities under review<br>• Example format: "CAN-1999-0067" for candidate vulnerabilities<br>• Transition mechanism established for promoting candidates to CVE entries<br><br><strong>Technical Implementation:</strong><br>• Two-tier system: CAN- prefix for candidates, CVE- for confirmed entries<br>• Year-based numbering scheme (YYYY-NNNN)<br>• Editorial board review process for vulnerability qualification<br><br><strong>Global Implications:</strong><br>• First standardized, industry-neutral vulnerability identification system<br>• Enabled cross-vendor security tool interoperability<br>• Established foundation for international vulnerability coordination',
        category: 'numbering',
        tags: ['CVE', 'MITRE', 'Numbering'],
        icon: 'mdi-database',
    },
    {
        year: 'Jan 1999',
        title: 'CVE Program Conceptualization',
        description: 'David E. Mann and Steven M. Christey of MITRE Corporation published "Towards a Common Enumeration of Vulnerabilities" at Purdue University workshop in January, laying groundwork for standardized vulnerability identification.<sup><a href="#ref1" @click="handleReferenceClick(\'ref1\')" aria-label="Reference 1">1</a></sup>',
        details: 'The foundational paper addressed a critical interoperability problem in late 1990s cybersecurity: each security vendor operated independent vulnerability databases with minimal crossover, forcing security professionals to manually cross-reference alerts from different tools to determine if they represented separate issues or multiple alerts for the same vulnerability. This fragmentation significantly hampered effective vulnerability management across heterogeneous security infrastructure.<sup><a href="#ref1" @click="handleReferenceClick(\'ref1\')" aria-label="Reference 1">1</a></sup><br><br><strong>Key Publications:</strong><br>• Mann, D.E. & Christey, S.M. (1999). "Towards a Common Enumeration of Vulnerabilities." Purdue University Workshop.<sup><a href="#ref1" @click="handleReferenceClick(\'ref1\')" aria-label="Reference 1">1</a></sup><br>• Initial problem statement identified need for industry-wide standardization of vulnerability identification.<br><br><strong>Impact on Global Organizations:</strong><br>• Enterprise security teams previously required manual correlation across multiple vendor tools<br>• Government agencies lacked unified vulnerability tracking mechanisms<br>• International coordination of vulnerability response was ad-hoc and inefficient',
        category: 'numbering',
        tags: ['CVE', 'MITRE', 'Research'],
        icon: 'mdi-lightbulb-outline',
    },
]

const isDark = computed(() => theme.global.current.value.dark)

const getCategoryColor = (category: string): string => {
    switch (category) {
    case 'scoring': return 'blue-darken-2'      // CVSS, EPSS - Deep Blue
    case 'numbering': return 'deep-purple-darken-2'  // CVE, OSV, GSD - Deep Purple  
    case 'standards': return 'teal-darken-3'    // OVAL, CWE, VEX - Deep Teal
    case 'governance': return 'red-darken-2'     // Crises, Board issues - Deep Red
    case 'database': return 'orange-darken-3'   // NVD, KEV, Databases - Deep Orange
    case 'organization': return 'green-darken-2' // MITRE, NIST changes - Deep Green
    default: return 'primary'
    }
}

const getCategoryBorderColor = (category: string): string => {
    switch (category) {
    case 'scoring': return 'var(--vx-blue)' // Blue
    case 'numbering': return 'var(--vx-violet)' // Violet
    case 'standards': return 'var(--vx-mint-strong)' // Gold
    case 'governance': return 'var(--vx-coral)' // Coral
    case 'database': return 'var(--vx-sand-amber)' // Amber
    case 'organization': return 'var(--vx-mint-light)' // Green
    default: return 'var(--vx-mint-strong)'
    }
}

const getTagColor = (tag: string): string => {
    // Color tags by type for visual consistency
    if (['Crisis', 'Governance', 'Board', 'DWF', 'Ransomware', 'Breach', 'APT', 'Attack', 'Silent Patch', 'Liability'].includes(tag)) return 'red-darken-1'
    if (['CVSS', 'EPSS', 'Scoring'].includes(tag)) return 'blue-darken-1'
    if (['CVE', 'OSV', 'Numbering', 'CNA'].includes(tag)) return 'deep-purple-darken-1'
    if (['VEX', 'SBOM', 'Format', 'CSAF', 'CVRF', 'PURL', 'JSON', 'XML', 'Supply Chain'].includes(tag)) return 'teal-darken-1'
    if (['OVAL', 'CWE', 'SCAP', 'Classification', 'Assessment', 'Protocol'].includes(tag)) return 'teal-darken-2'
    if (['Database', 'NVD', 'KEV', 'GitHub', 'Cloud'].includes(tag)) return 'orange-darken-2'
    if (['MITRE', 'NIST', 'CISA', 'FIRST', 'OASIS', 'ICASI', 'IETF'].includes(tag)) return 'grey-darken-1'
    if (['Government', 'Policy', 'Federation', 'Automation', 'Insurance'].includes(tag)) return 'blue-grey-darken-1'
    if (['Package', 'Identification', 'CycloneDX', 'SPDX', 'EUVD'].includes(tag)) return 'green-darken-2'
    
    return 'blue-grey-darken-1'
}

// Dynamic statistics computed from timeline data
const timelineStats = computed(() => {
    const parseYear = (y: string) => parseInt(y.match(/\d{4}/)?.[0] ?? '0')

    const yearRange = timelineEvents.length > 0 ?
        parseYear(timelineEvents[0].year) - parseYear(timelineEvents[timelineEvents.length - 1].year) + 1 : 0
    
    const categoryCounts = timelineEvents.reduce((acc, event) => {
        acc[event.category] = (acc[event.category] || 0) + 1
        
        return acc
    }, {} as Record<string, number>)
    
    const crisisEvents = timelineEvents.filter(event => 
        event.tags.some(tag => ['Crisis', 'Governance', 'Emergency'].includes(tag)) ||
        event.category === 'governance',
    ).length
    
    const majorStandards = timelineEvents.filter(event => 
        event.tags.some(tag => ['CVSS', 'CVE', 'OVAL', 'CWE', 'SCAP', 'CSAF', 'VEX', 'EPSS'].includes(tag)),
    ).length
    
    const organizationsInvolved = new Set()

    timelineEvents.forEach(event => {
        event.tags.forEach(tag => {
            if (['MITRE', 'NIST', 'CISA', 'FIRST', 'OASIS', 'ICASI', 'ENISA', 'Google', 'GitHub', 'Linux'].includes(tag)) {
                organizationsInvolved.add(tag)
            }
        })
    })
    
    const versionsReleased = timelineEvents.filter(event => 
        event.title.includes('v1.0') || event.title.includes('v2.0') || event.title.includes('v3.0') || event.title.includes('v4.0') ||
        event.title.includes('Version 1') || event.title.includes('Version 2') || event.title.includes('Version 3') || event.title.includes('Version 4'),
    ).length
    
    return {
        yearRange,
        totalEvents: timelineEvents.length,
        crisisEvents,
        majorStandards,
        organizationsInvolved: organizationsInvolved.size,
        versionsReleased,
        categoryCounts,
    }
})

// Handle reference highlighting
const handleReferenceClick = (refId: string) => {
    activeReference.value = refId
    
    // Scroll to the reference and center it in the viewport
    setTimeout(() => {
        const element = document.getElementById(refId)
        if (element) {
            const elementRect = element.getBoundingClientRect()
            const absoluteElementTop = elementRect.top + window.pageYOffset
            const middle = absoluteElementTop - (window.innerHeight / 2) + (elementRect.height / 2)

            window.scrollTo({ top: middle, behavior: 'smooth' })
        }
    }, 100)
}

// Handle scroll to update active reference
const handleScroll = () => {
    const references = document.querySelectorAll('.reference-list li')
    const scrollPosition = window.scrollY + window.innerHeight / 2
    
    references.forEach(ref => {
        const rect = ref.getBoundingClientRect()
        const absoluteTop = rect.top + window.scrollY
        
        if (absoluteTop <= scrollPosition && absoluteTop + rect.height > scrollPosition) {
            activeReference.value = ref.id
        }
    })
}

// Add scroll listener
onMounted(() => {
    window.addEventListener('scroll', handleScroll)
})

// Remove scroll listener
onBeforeUnmount(() => {
    window.removeEventListener('scroll', handleScroll)
})
</script>

<template>
    <div class="vuln-history-page">
        <NavigationHeader />
        
        <!-- Hero Section -->
        <section class="hero-section">
            <VContainer>
                <VRow justify="center">
                    <VCol cols="12" md="10" lg="8" class="text-center">
                        <h1 class="hero-title">
                            The History of Vulnerability Management
                        </h1>
                        <p class="hero-subtitle">
                            From CVE's inception in 1999 to today's complex ecosystem of standards, 
                            databases, and governance challenges
                        </p>
                        <div class="timeline-stats">
                            <div class="stat-divider"></div>
                            <div class="stat-item">
                                <VIcon icon="mdi-timeline-clock" class="stat-icon" />
                                <span class="stat-number">{{ timelineStats.totalEvents }}</span>
                                <span class="stat-label">Timeline Events</span>
                            </div>
                            <div class="stat-divider"></div>
                            <div class="stat-item">
                                <VIcon icon="mdi-shield-check" class="stat-icon" />
                                <span class="stat-number">{{ timelineStats.majorStandards }}</span>
                                <span class="stat-label">Major Standards</span>
                            </div>
                            <div class="stat-divider"></div>
                            <div class="stat-item">
                                <VIcon icon="mdi-alert-circle" class="stat-icon" />
                                <span class="stat-number">{{ timelineStats.crisisEvents }}</span>
                                <span class="stat-label">Crisis Events</span>
                            </div>
                        </div>                        
                    </VCol>
                </VRow>
            </VContainer>
        </section>

        <!-- Timeline Section -->
        <section class="timeline-section">
            <div class="timeline-container-full">
                <!-- Timeline Line -->
                <div class="timeline-line"></div>
                
                <!-- Timeline Events -->
                <div class="timeline-columns">
                    <!-- Left Column -->
                    <div class="timeline-column timeline-column--left">
                        <div 
                            v-for="(event, index) in timelineEvents.filter((_, i) => i % 2 === 0)" 
                            :key="`${event.year}-${index}`"
                            class="timeline-event"
                            :data-category="event.category"
                        >
                            <!-- Timeline Dot -->
                            <div class="timeline-dot">
                                <div class="dot-inner"
                                >
                                    <VIcon 
                                        :icon="event.icon" 
                                        size="16"
                                        :color="getCategoryColor(event.category)"
                                    />
                                </div>
                            </div>
                            
                            <!-- Event Card -->
                            <VCard 
                                class="event-card"
                                elevation="2"
                                :style="`border: 1px solid ${getCategoryBorderColor(event.category)}`"
                            >
                                <VCardText class="pa-4">
                                    <!-- Year Badge -->
                                    <div class="year-badge">
                                        <VChip
                                            :color="getCategoryColor(event.category)"
                                            variant="flat"
                                            size="small"
                                            class="font-weight-bold"
                                        >
                                            {{ event.year }}
                                        </VChip>
                                    </div>
                                    
                                    <!-- Event Title -->
                                    <h3 class="event-title" v-html="event.title"></h3>
                                    
                                    <!-- Tags -->
                                    <div class="event-tags mb-3">
                                        <VChip
                                            v-for="tag in event.tags"
                                            :key="tag"
                                            :color="getTagColor(tag)"
                                            variant="outlined"
                                            size="x-small"
                                            class="me-1 mb-1"
                                        >
                                            {{ tag }}
                                        </VChip>
                                    </div>
                                    
                                    <!-- Event Description -->
                                    <p class="event-description" v-html="event.description"></p>

                                    <!-- Event Details -->
                                    <div v-if="event.details" class="event-details">
                                        <VDivider class="my-3" />
                                        <div class="details-text" v-html="event.details"></div>
                                    </div>
                                </VCardText>
                            </VCard>
                        </div>
                    </div>
                    
                    <!-- Right Column -->
                    <div class="timeline-column timeline-column--right">
                        <div 
                            v-for="(event, index) in timelineEvents.filter((_, i) => i % 2 === 1)" 
                            :key="`${event.year}-${index}`"
                            class="timeline-event"
                            :data-category="event.category"
                        >
                            <!-- Timeline Dot -->
                            <div class="timeline-dot">
                                <div class="dot-inner"
                                >
                                    <VIcon 
                                        :icon="event.icon" 
                                        size="16"
                                        :color="getCategoryColor(event.category)"
                                    />
                                </div>
                            </div>
                            
                            <!-- Event Card -->
                            <VCard 
                                class="event-card"
                                elevation="2"
                                :style="`border: 1px solid ${getCategoryBorderColor(event.category)}`"
                            >
                                <VCardText class="pa-4">
                                    <!-- Year Badge -->
                                    <div class="year-badge">
                                        <VChip
                                            :color="getCategoryColor(event.category)"
                                            variant="flat"
                                            size="small"
                                            class="font-weight-bold"
                                        >
                                            {{ event.year }}
                                        </VChip>
                                    </div>
                                    
                                    <!-- Event Title -->
                                    <h3 class="event-title" v-html="event.title"></h3>

                                    <!-- Tags -->
                                    <div class="event-tags mb-3">
                                        <VChip
                                            v-for="tag in event.tags"
                                            :key="tag"
                                            :color="getTagColor(tag)"
                                            variant="outlined"
                                            size="x-small"
                                            class="me-1 mb-1"
                                        >
                                            {{ tag }}
                                        </VChip>
                                    </div>
                                    
                                    <!-- Event Description -->
                                    <p class="event-description" v-html="event.description"></p>

                                    <!-- Event Details -->
                                    <div v-if="event.details" class="event-details">
                                        <VDivider class="my-3" />
                                        <div class="details-text" v-html="event.details"></div>
                                    </div>
                                </VCardText>
                            </VCard>
                        </div>
                    </div>
                </div>
            </div>
        </section>

        <!-- Key Insights Section -->
        <section class="insights-section py-20" :class="{ 'bg-surface': !isDark }">
            <VContainer>
                <VRow>
                    <VCol cols="12" class="text-center mb-12">
                        <h2 class="text-h3 mb-4">Key Insights from Vulnerability History</h2>
                        <p class="text-h6 text-medium-emphasis">
                            Lessons learned from 26 years of vulnerability management evolution
                        </p>
                    </VCol>
                </VRow>
                
                <VRow>
                    <VCol cols="12" md="4">
                        <VCard class="insight-card h-100" elevation="2">
                            <VCardText class="pa-6">
                                <div class="insight-icon mb-4">
                                    <VIcon icon="mdi-timeline-clock" size="32" color="primary" />
                                </div>
                                <h4 class="insight-title mb-3">Evolution Through Crisis</h4>
                                <p class="insight-text">
                                    Major improvements often follow governance crises or institutional failures, 
                                    demonstrating the resilience of the security community.
                                </p>
                            </VCardText>
                        </VCard>
                    </VCol>
                    <VCol cols="12" md="4">
                        <VCard class="insight-card h-100" elevation="2">
                            <VCardText class="pa-6">
                                <div class="insight-icon mb-4">
                                    <VIcon icon="mdi-chart-line" size="32" color="success" />
                                </div>
                                <h4 class="insight-title mb-3">Decentralization Trend</h4>
                                <p class="insight-text">
                                    From single authorities to distributed systems, the industry consistently 
                                    moves toward more inclusive and resilient governance models.
                                </p>
                            </VCardText>
                        </VCard>
                    </VCol>
                    <VCol cols="12" md="4">
                        <VCard class="insight-card h-100" elevation="2">
                            <VCardText class="pa-6">
                                <div class="insight-icon mb-4">
                                    <VIcon icon="mdi-cog-sync" size="32" color="warning" />
                                </div>
                                <h4 class="insight-title mb-3">Automation Imperative</h4>
                                <p class="insight-text">
                                    Every major advancement addresses the growing need for machine-readable, 
                                    automated vulnerability processing at scale.
                                </p>
                            </VCardText>
                        </VCard>
                    </VCol>
                </VRow>
            </VContainer>
        </section>

        <!-- References Section -->
        <section class="references-section py-20">
            <VContainer>
                <VRow>
                    <VCol cols="12">
                        <h2 class="text-h3 mb-8 text-center">References & Citations</h2>
                        
                        <VCard class="references-card" elevation="2">
                            <VCardText class="pa-8">
                                <div class="references-content">
                                    <ol class="reference-list">
                                        <li id="ref1" :class="{ active: activeReference === 'ref1' }">Mann, D.E. & Christey, S.M. (1999). "Towards a Common Enumeration of Vulnerabilities." Purdue University Workshop on Information Security Incident Database Development.</li>
                                        <li id="ref2" :class="{ active: activeReference === 'ref2' }">NIST Special Publication 800-51 (2002). "Use of the Common Vulnerabilities and Exposures (CVE) Vulnerability Naming Scheme." National Institute of Standards and Technology.</li>
                                        <li id="ref3" :class="{ active: activeReference === 'ref3' }">FIRST. "Common Vulnerability Scoring System Version 2.0." June 2007. Forum of Incident Response and Security Teams.</li>
                                        <li id="ref4" :class="{ active: activeReference === 'ref4' }">FIRST. "Common Vulnerability Scoring System Version 3.0." June 2015. Forum of Incident Response and Security Teams.</li>
                                        <li id="ref5" :class="{ active: activeReference === 'ref5' }">FIRST. "Common Vulnerability Scoring System Version 3.1." June 2019. Forum of Incident Response and Security Teams.</li>
                                        <li id="ref6" :class="{ active: activeReference === 'ref6' }">FIRST. "Common Vulnerability Scoring System Version 4.0." November 2023. Forum of Incident Response and Security Teams.</li>
                                        <li id="ref7" :class="{ active: activeReference === 'ref7' }">ISO/IEC 19770-2:2015. "Information technology, Software asset management, Part 2: Software identification tag." International Organization for Standardization.</li>
                                        <li id="ref8" :class="{ active: activeReference === 'ref8' }">NIST Special Publication 800-126 Rev. 3 (2018). "The Technical Specification for the Security Content Automation Protocol (SCAP): SCAP Version 1.3." National Institute of Standards and Technology.</li>
                                        <li id="ref9" :class="{ active: activeReference === 'ref9' }">OASIS. "Common Security Advisory Framework (CSAF) Version 2.0." November 2022. Organization for the Advancement of Structured Information Standards.</li>
                                        <li id="ref10" :class="{ active: activeReference === 'ref10' }">MITRE Corporation. "Common Weakness Enumeration (CWE) Version 4.13." September 2023.</li>
                                        <li id="ref11" :class="{ active: activeReference === 'ref11' }">MITRE Corporation. "Open Vulnerability and Assessment Language (OVAL) Version 5.11.3." December 2016.</li>
                                        <li id="ref12" :class="{ active: activeReference === 'ref12' }">CISA. "Known Exploited Vulnerabilities Catalog." Cybersecurity and Infrastructure Security Agency. Updated continuously. <a href="https://www.cisa.gov/known-exploited-vulnerabilities-catalog" target="_blank" rel="noopener noreferrer">https://www.cisa.gov/known-exploited-vulnerabilities-catalog</a></li>
                                        <li id="ref13" :class="{ active: activeReference === 'ref13' }">CISA. "Minimum Requirements for Vulnerability Exploitability eXchange (VEX)." April 2023. Cybersecurity and Infrastructure Security Agency.</li>
                                        <li id="ref14" :class="{ active: activeReference === 'ref14' }">ENISA. "European Vulnerability Database (EUVD) Launch Announcement." May 2025. European Union Agency for Cybersecurity.</li>
                                        <li id="ref15" :class="{ active: activeReference === 'ref15' }">NIST SP 800-161 Rev. 1 Update 1 (2024). "Cybersecurity Supply Chain Risk Management Practices for Systems and Organizations." National Institute of Standards and Technology.</li>
                                        <li id="ref16" :class="{ active: activeReference === 'ref16' }">GitHub Security Advisory Database. "Curated database of security vulnerabilities." <a href="https://github.com/advisories" target="_blank" rel="noopener noreferrer">https://github.com/advisories</a></li>
                                        <li id="ref17" :class="{ active: activeReference === 'ref17' }">Google OSV Database. "Open Source Vulnerabilities database." <a href="https://osv.dev/" target="_blank" rel="noopener noreferrer">https://osv.dev/</a></li>
                                        <li id="ref18" :class="{ active: activeReference === 'ref18' }">FIRST. "Exploit Prediction Scoring System (EPSS)." <a href="https://www.first.org/epss/" target="_blank" rel="noopener noreferrer">https://www.first.org/epss/</a></li>
                                        <li id="ref19" :class="{ active: activeReference === 'ref19' }">CycloneDX. "Software Bill of Materials Standard." <a href="https://cyclonedx.org/" target="_blank" rel="noopener noreferrer">https://cyclonedx.org/</a></li>
                                        <li id="ref20" :class="{ active: activeReference === 'ref20' }">SPDX. "Software Package Data Exchange." <a href="https://spdx.dev/" target="_blank" rel="noopener noreferrer">https://spdx.dev/</a></li>
                                        <li id="ref21" :class="{ active: activeReference === 'ref21' }">Package URL (PURL). "Universal identifier for software packages." <a href="https://github.com/package-url/purl-spec" target="_blank" rel="noopener noreferrer">https://github.com/package-url/purl-spec</a></li>
                                        <li id="ref22" :class="{ active: activeReference === 'ref22' }">Jacobs, J., Romanosky, S., Adjerid, I., & Baker, W. (2020). "Improving vulnerability remediation through better exploit prediction." Journal of Cybersecurity, 6(1).</li>
                                        <li id="ref23" :class="{ active: activeReference === 'ref23' }">Ruohonen, J. (2019). "A look at the time delays in the CVSS vulnerability scoring." Applied Computing and Informatics, 15(2), 129-135.</li>
                                        <li id="ref24" :class="{ active: activeReference === 'ref24' }">Allodi, L., & Massacci, F. (2014). "Comparing vulnerability severity and exploits using case-control studies." ACM Transactions on Information and System Security, 17(1), 1-20.</li>
                                        <li id="ref25" :class="{ active: activeReference === 'ref25' }">Younis, A., Malaiya, Y. K., & Ray, I. (2016). "Assessing vulnerability exploitability risk using software properties." Software Quality Journal, 24(1), 159-202.</li>
                                        <li id="ref26" :class="{ active: activeReference === 'ref26' }">Seifried, K. "Distributed Weakness Filing Project Documentation." Red Hat Security Blog Archives, 2016-2018.</li>
                                        <li id="ref27" :class="{ active: activeReference === 'ref27' }">CVE Board Statement on DWF Activities (2017-2018). "Unauthorized CVE Record Publication." MITRE Corporation archived communications.</li>
                                        <li id="ref28" :class="{ active: activeReference === 'ref28' }">CVE Foundation Formation Documents (2025). "Emergency Governance Transition Planning." April 2025.</li>
                                        <li id="ref29" :class="{ active: activeReference === 'ref29' }">CISA Emergency Funding Authorization (2025). "CVE Program Continuity Contract Extension." April-May 2025.</li>
                                        <li id="ref30" :class="{ active: activeReference === 'ref30' }">Williams, A. "Supplementing CVEs with !CVEs." LWN.net, December 2023. <a href="https://lwn.net/Articles/953738/" target="_blank" rel="noopener noreferrer">https://lwn.net/Articles/953738/</a></li>
                                        <li id="ref31" :class="{ active: activeReference === 'ref31' }">Anderson, R. "Over 6,000 vulnerabilities went unassigned by MITRE's CVE project in 2015." CSO Online, February 2016. <a href="https://www.csoonline.com/article/558023/over-6000-vulnerabilities-went-unassigned-by-mitres-cve-project-in-2015.html" target="_blank" rel="noopener noreferrer">https://www.csoonline.com/article/558023/over-6000-vulnerabilities-went-unassigned-by-mitres-cve-project-in-2015.html</a></li>
                                        <li id="ref32" :class="{ active: activeReference === 'ref32' }">U.S. House Committee on Energy and Commerce. "CVE Program Investigation and Recommendations to DHS and MITRE Corporation." Congressional Investigation Report, August 2018. <a href="https://cyberscoop.com/cve-mitre-house-energy-and-commerce-committee/" target="_blank" rel="noopener noreferrer">https://cyberscoop.com/cve-mitre-house-energy-and-commerce-committee/</a></li>
                                        <li id="ref33" :class="{ active: activeReference === 'ref33' }">U.S. House Republicans Energy and Commerce Committee. "DHS Recommendations for CVE Program." August 27, 2018. <a href="https://web.archive.org/web/20200809071857/https://republicans-energycommerce.house.gov/wp-content/uploads/2018/08/082718-DHS-Recommendations-for-CVE-Program.pdf" target="_blank" rel="noopener noreferrer">Congressional PDF Archive</a></li>
                                        <li id="ref34" :class="{ active: activeReference === 'ref34' }">U.S. House Republicans Energy and Commerce Committee. "MITRE Recommendations for CVE Program." August 27, 2018. <a href="https://web.archive.org/web/20200809071911/https://republicans-energycommerce.house.gov/wp-content/uploads/2018/08/082718-MITRE-Recommendations-for-CVE-Program.pdf" target="_blank" rel="noopener noreferrer">Congressional PDF Archive</a></li>
                                        <li id="ref35" :class="{ active: activeReference === 'ref35' }">CVE Board Meeting Summary. "CVE Board Meeting - 19 September 2018." September 2018. <a href="https://cve.mitre.org/data/board/archives/2018-09/msg00008.html" target="_blank" rel="noopener noreferrer">MITRE CVE Board Archives</a></li>
                                        <li id="ref36" :class="{ active: activeReference === 'ref36' }">MITRE Corporation. "Message to DWF from the CVE Board." April 2, 2021. <a href="https://web.archive.org/web/20210402134357/https://cve.mitre.org/news/archives/2021/news.html#April022021_Message_to_DWF_from_the_CVE_Board" target="_blank" rel="noopener noreferrer">Web Archive</a></li>
                                        <li id="ref37" :class="{ active: activeReference === 'ref37' }">CVE Board Archives. "On the topic of MITRE/Board transparency." May 2017. <a href="https://web.archive.org/web/20230201073715/https://cve.mitre.org/data/board/archives/2017-05/msg00035.html" target="_blank" rel="noopener noreferrer">Web Archive</a></li>
                                        <li id="ref38" :class="{ active: activeReference === 'ref38' }">Linux Foundation. "Software Package Data Exchange (SPDX)." 2010. <a href="https://spdx.dev/" target="_blank" rel="noopener noreferrer">https://spdx.dev/</a></li>
                                        <li id="ref39" :class="{ active: activeReference === 'ref39' }">OWASP Foundation. "CycloneDX Software Bill of Materials Standard." 2017. <a href="https://cyclonedx.org/" target="_blank" rel="noopener noreferrer">https://cyclonedx.org/</a></li>
                                        <li id="ref40" :class="{ active: activeReference === 'ref40' }">NTIA. "Software Component Transparency." 2018. <a href="https://www.ntia.gov/page/software-bill-materials" target="_blank" rel="noopener noreferrer">https://www.ntia.gov/page/software-bill-materials</a></li>
                                        <li id="ref41" :class="{ active: activeReference === 'ref41' }">CVE Details. "CVE-2018-15664." 2018. <a href="https://cve.mitre.org/cgi-bin/cvename.cgi?name=CVE-2018-15664" target="_blank" rel="noopener noreferrer">MITRE CVE Database</a></li>
                                        <li id="ref42" :class="{ active: activeReference === 'ref42' }">CVE Details. "CVE-2019-5736." 2019. <a href="https://cve.mitre.org/cgi-bin/cvename.cgi?name=CVE-2019-5736" target="_blank" rel="noopener noreferrer">MITRE CVE Database</a></li>
                                        <li id="ref43" :class="{ active: activeReference === 'ref43' }">CISA. "Stakeholder-Specific Vulnerability Categorization (SSVC)." 2019. <a href="https://www.cisa.gov/stakeholder-specific-vulnerability-categorization-ssvc" target="_blank" rel="noopener noreferrer">https://www.cisa.gov/stakeholder-specific-vulnerability-categorization-ssvc</a></li>
                                        <li id="ref44" :class="{ active: activeReference === 'ref44' }">Executive Order 14028. "Improving the Nation's Cybersecurity." May 12, 2021. <a href="https://www.whitehouse.gov/briefing-room/presidential-actions/2021/05/12/executive-order-on-improving-the-nations-cybersecurity/" target="_blank" rel="noopener noreferrer">White House</a></li>
                                        <li id="ref45" :class="{ active: activeReference === 'ref45' }">ISO/IEC 5962:2021. "Information technology, SPDX Specification V2.2.1." September 2021. <a href="https://www.iso.org/standard/81870.html" target="_blank" rel="noopener noreferrer">ISO</a></li>
                                        <li id="ref46" :class="{ active: activeReference === 'ref46' }">OWASP Foundation. "CycloneDX 1.4 Release with VEX Support." January 2022. <a href="https://cyclonedx.org/news/cyclonedx-v1-4-released/" target="_blank" rel="noopener noreferrer">https://cyclonedx.org/news/cyclonedx-v1-4-released/</a></li>
                                        <li id="ref47" :class="{ active: activeReference === 'ref47' }">FIRST. "EPSS v2.0 Enhanced Prediction Model." February 2022. <a href="https://www.first.org/epss/model" target="_blank" rel="noopener noreferrer">https://www.first.org/epss/model</a></li>
                                        <li id="ref48" :class="{ active: activeReference === 'ref48' }">NIST. "NVD CVSS v2.0 Retirement Announcement." July 13, 2022. <a href="https://nvd.nist.gov/general/news/CVSS-v2-retirement" target="_blank" rel="noopener noreferrer">https://nvd.nist.gov/general/news/CVSS-v2-retirement</a></li>
                                        <li id="ref49" :class="{ active: activeReference === 'ref49' }">OASIS. "CSAF 2.0 Standard Approval." November 18, 2022. <a href="https://www.oasis-open.org/news/announcements/common-security-advisory-framework-csaf-v2-0-approved-as-an-oasis-standard/" target="_blank" rel="noopener noreferrer">https://www.oasis-open.org/news/announcements/common-security-advisory-framework-csaf-v2-0-approved-as-an-oasis-standard/</a></li>
                                        <li id="ref50" :class="{ active: activeReference === 'ref50' }">Vulnesis. "Python SSVC Implementation." March 24, 2024. <a href="https://github.com/Vulnesis/python-ssvc" target="_blank" rel="noopener noreferrer">https://github.com/Vulnesis/python-ssvc</a></li>
                                        <li id="ref51" :class="{ active: activeReference === 'ref51' }">Vulnesis. "TypeScript SSVC Implementation." July 13, 2024. <a href="https://github.com/Vulnesis/typescript-ssvc" target="_blank" rel="noopener noreferrer">https://github.com/Vulnesis/typescript-ssvc</a></li>
                                        <li id="ref52" :class="{ active: activeReference === 'ref52' }">Vulnesis. "Transparency Exchange API Beta." December 8, 2024. <a href="https://github.com/Vulnesis/transparency-exchange-api" target="_blank" rel="noopener noreferrer">https://github.com/Vulnesis/transparency-exchange-api</a></li>
                                        <li id="ref53" :class="{ active: activeReference === 'ref53' }">ECMA International. "CycloneDX ECMA-424 Standard." 2023. <a href="https://www.ecma-international.org/publications-and-standards/standards/ecma-424/" target="_blank" rel="noopener noreferrer">https://www.ecma-international.org/publications-and-standards/standards/ecma-424/</a></li>
                                        <li id="ref54" :class="{ active: activeReference === 'ref54' }">Aqua Security. "50 Shades of Vulnerabilities Research." 2023. <a href="https://blog.aquasec.com/container-security-research-50-shades" target="_blank" rel="noopener noreferrer">https://blog.aquasec.com/container-security-research-50-shades</a></li>
                                        <li id="ref55" :class="{ active: activeReference === 'ref55' }">FIRST. "EPSS v3.0 Model Refinements." March 2023. <a href="https://www.first.org/epss/articles/model_v3" target="_blank" rel="noopener noreferrer">https://www.first.org/epss/articles/model_v3</a></li>
                                        <li id="ref56" :class="{ active: activeReference === 'ref56' }">MITRE Corporation. "CVE Services 2.1 & JSON 5.0 Hard Deploy." March 29, 2023. <a href="https://cve.mitre.org/about/news_announcements.html" target="_blank" rel="noopener noreferrer">https://cve.mitre.org/about/news_announcements.html</a></li>
                                        <li id="ref57" :class="{ active: activeReference === 'ref57' }">Linux Foundation. "OpenVEX Launch Announcement." June 2023. <a href="https://www.linuxfoundation.org/press/openvex-launch" target="_blank" rel="noopener noreferrer">https://www.linuxfoundation.org/press/openvex-launch</a></li>
                                        <li id="ref58" :class="{ active: activeReference === 'ref58' }">FIRST. "CVSS v4.0 Release." November 1, 2023. <a href="https://www.first.org/cvss/v4-0/" target="_blank" rel="noopener noreferrer">https://www.first.org/cvss/v4-0/</a></li>
                                        <li id="ref59" :class="{ active: activeReference === 'ref59' }">SPDX Community. "SPDX 3.0 Security Profile Release." April 17, 2024. <a href="https://spdx.dev/news/2024/spdx-3-0-released/" target="_blank" rel="noopener noreferrer">https://spdx.dev/news/2024/spdx-3-0-released/</a></li>
                                        <li id="ref60" :class="{ active: activeReference === 'ref60' }">CISA. "Vulnrichment Program Launch." May 8, 2024. <a href="https://www.cisa.gov/news/2024/05/08/cisa-launches-vulnrichment-program" target="_blank" rel="noopener noreferrer">https://www.cisa.gov/news/2024/05/08/cisa-launches-vulnrichment-program</a></li>
                                        <li id="ref61" :class="{ active: activeReference === 'ref61' }">NIST. "VDR to VAR Terminology Update." November 1, 2024. <a href="https://www.nist.gov/itl/applied-cybersecurity/nice/resources/cybersecurity-glossary" target="_blank" rel="noopener noreferrer">https://www.nist.gov/itl/applied-cybersecurity/nice/resources/cybersecurity-glossary</a></li>
                                        <li id="ref62" :class="{ active: activeReference === 'ref62' }">FIRST. "EPSS v4.0 Advanced Prediction Model." March 2025. <a href="https://www.first.org/epss/model" target="_blank" rel="noopener noreferrer">https://www.first.org/epss/model</a></li>
                                        <li id="ref63" :class="{ active: activeReference === 'ref63' }">OWASP Foundation. "Global Vulnerability Intelligence Platform (GVIP) Project." March 2025. <a href="https://owasp.org/projects/gvip/" target="_blank" rel="noopener noreferrer">https://owasp.org/projects/gvip/</a></li>
                                        <li id="ref64" :class="{ active: activeReference === 'ref64' }">ENISA. "European Vulnerability Database (EUVD) Launch." May 13, 2025. <a href="https://www.enisa.europa.eu/news/euvd-launch" target="_blank" rel="noopener noreferrer">https://www.enisa.europa.eu/news/euvd-launch</a></li>
                                        <li id="ref65" :class="{ active: activeReference === 'ref65' }">disclose.io Community. "Coordinated Vulnerability Disclosure Platform." 2018. <a href="https://disclose.io/" target="_blank" rel="noopener noreferrer">https://disclose.io/</a></li>
                                        <li id="ref66" :class="{ active: activeReference === 'ref66' }">Tom Alrich. "Don't worry about the CVE program, it's in good hands." July 2025. <a href="https://tomalrichblog.blogspot.com/2025/07/dont-worry-about-cve-program-its-in.html" target="_blank" rel="noopener noreferrer">https://tomalrichblog.blogspot.com/2025/07/dont-worry-about-cve-program-its-in.html</a></li>
                                        <li id="ref67" :class="{ active: activeReference === 'ref67' }">Wiz. "Vulnerability Database - Cloud Security Intelligence." 2024. <a href="https://www.wiz.io/vulnerability-database" target="_blank" rel="noopener noreferrer">https://www.wiz.io/vulnerability-database</a></li>
                                        <li id="ref68" :class="{ active: activeReference === 'ref68' }">Coalition Inc. "Exploit Scoring System (ESS)." 2024. <a href="https://ess.coalitioninc.com/explore" target="_blank" rel="noopener noreferrer">https://ess.coalitioninc.com/explore</a></li>
                                        <li id="ref69" :class="{ active: activeReference === 'ref69' }">Vineeth Sai. "Vulnerable MCP - AI Security Vulnerabilities." 2025. <a href="https://github.com/vineethsai/vulnerablemcp/blob/main/vulnerabilities.md" target="_blank" rel="noopener noreferrer">https://github.com/vineethsai/vulnerablemcp/blob/main/vulnerabilities.md</a></li>
                                        <li id="ref70" :class="{ active: activeReference === 'ref70' }">CIRCL Luxembourg. "GCVE - Global CVE Allocation System." April 16, 2025. <a href="https://gcve.eu/" target="_blank" rel="noopener noreferrer">https://gcve.eu/</a></li>
                                        <li id="ref71" :class="{ active: activeReference === 'ref71' }">Vulnesis. "TEA Server Donation to OWASP Project Koala." May 10, 2025. <a href="https://github.com/0x73746F66/transparency-exchange-api/activity?sort=ASC" target="_blank" rel="noopener noreferrer">GitHub Activity Log</a></li>
                                        <li id="ref72" :class="{ active: activeReference === 'ref72' }">ECMA International. "Technical Committee 54 - Software and System Transparency." 2024. <a href="https://tc54.org/" target="_blank" rel="noopener noreferrer">https://tc54.org/</a></li>
                                        <li id="ref73" :class="{ active: activeReference === 'ref73' }">Shadowserver Foundation. "UK FCDO Partnership and Global Operations." 2021. <a href="https://www.shadowserver.org/" target="_blank" rel="noopener noreferrer">https://www.shadowserver.org/</a></li>
                                        <li id="ref74" :class="{ active: activeReference === 'ref74' }">Cloud Security Research. "Cloud Infrastructure Vulnerabilities Database." 2020-2023. <a href="https://github.com/hashishrajan/cloud-security-vulnerabilities" target="_blank" rel="noopener noreferrer">GitHub Repository</a></li>
                                        <li id="ref75" :class="{ active: activeReference === 'ref75' }">Australian Government. "Cyber Security Act 2024." 2024. <a href="https://www.legislation.gov.au/C2024A00090/latest" target="_blank" rel="noopener noreferrer">legislation.gov.au</a></li>
                                        <li id="ref76" :class="{ active: activeReference === 'ref76' }">EIOPA. "Digital Operational Resilience Act (DORA)." Enforced January 17, 2025. <a href="https://www.eiopa.europa.eu/digital-operational-resilience-act-dora_en" target="_blank" rel="noopener noreferrer">eiopa.europa.eu</a></li>
                                        <li id="ref77" :class="{ active: activeReference === 'ref77' }">CISA. "Supply Chain Compromise: tj-actions/changed-files (CVE-2025-30066)." March 2025. <a href="https://www.cisa.gov/news-events/alerts/2025/03/18/supply-chain-compromise-third-party-github-action-cve-2025-30066" target="_blank" rel="noopener noreferrer">CISA Alert</a></li>
                                        <li id="ref78" :class="{ active: activeReference === 'ref78' }">Socket. "NVD Halts CVE Enrichment: 80,000+ CVEs Marked Deferred." April 2025. <a href="https://socket.dev/blog/nvd-halts-cve-enrichment" target="_blank" rel="noopener noreferrer">socket.dev</a></li>
                                        <li id="ref79" :class="{ active: activeReference === 'ref79' }">Jericho. "What Do 2025 CVE Numbers Mean? An Intro." March 2026. <a href="https://jericho.blog/2026/03/28/what-do-2025-cve-numbers-mean-an-intro/" target="_blank" rel="noopener noreferrer">jericho.blog</a></li>
                                        <li id="ref80" :class="{ active: activeReference === 'ref80' }">Artifex Software. "Ghostscript Security Fix Commit." 2025. <a href="https://github.com/ArtifexSoftware/ghostpdl/commit/4e392a82d1b1780cab85804728317f36a9c4f7f7" target="_blank" rel="noopener noreferrer">GitHub Commit</a></li>
                                        <li id="ref81" :class="{ active: activeReference === 'ref81' }">Wiz. "Cloud Vulnerability Database." 2022-present. <a href="https://www.cloudvulndb.org/" target="_blank" rel="noopener noreferrer">cloudvulndb.org</a></li>
                                        <li id="ref82" :class="{ active: activeReference === 'ref82' }">Open Source Malware Index. "Supply Chain Threat Intelligence Database." 2025. <a href="https://opensourcemalware.com/" target="_blank" rel="noopener noreferrer">opensourcemalware.com</a></li>
                                        <li id="ref83" :class="{ active: activeReference === 'ref83' }">VulnCheck. "State of Exploitation 2026: CVE Exploitation Speed Analysis." 2026. <a href="https://vulncheck.com/blog/state-of-exploitation-2026" target="_blank" rel="noopener noreferrer">vulncheck.com</a></li>
                                        <li id="ref84" :class="{ active: activeReference === 'ref84' }">ENISA. "Stepping Up Our Role in Vulnerability Management: ENISA Becomes CVE Root." November 2025. <a href="https://www.enisa.europa.eu/news/stepping-up-our-role-in-vulnerability-management-enisa-becomes-cve-root" target="_blank" rel="noopener noreferrer">enisa.europa.eu</a></li>
                                        <li id="ref85" :class="{ active: activeReference === 'ref85' }">CVE Foundation. "CVE Foundation Governance." 2025. <a href="https://www.thecvefoundation.org/" target="_blank" rel="noopener noreferrer">thecvefoundation.org</a></li>
                                        <li id="ref86" :class="{ active: activeReference === 'ref86' }">FIRST. "Vulnerability Forecast for 2026." February 2026. <a href="https://www.first.org/blog/20260211-vulnerability-forecast-2026" target="_blank" rel="noopener noreferrer">first.org</a></li>
                                        <li id="ref87" :class="{ active: activeReference === 'ref87' }">CSO Online. "CVE Program Funding Secured as Protected Budget Line Item." March 2026. <a href="https://www.csoonline.com/article/4142600/cve-program-funding-secured" target="_blank" rel="noopener noreferrer">csoonline.com</a></li>
                                        <li id="ref88" :class="{ active: activeReference === 'ref88' }">European Commission. "Cyber Resilience Act: Vulnerability Reporting Requirements." September 2026. <a href="https://digital-strategy.ec.europa.eu/en/policies/cra-reporting" target="_blank" rel="noopener noreferrer">digital-strategy.ec.europa.eu</a></li>
                                        <li id="ref89" :class="{ active: activeReference === 'ref89' }">VulnCheck. "State of Exploitation: 1H-2025 Vulnerability Exploitation & Threat Activity." July 30, 2025. <a href="https://www.vulncheck.com/blog/state-of-exploitation-1h-2025" target="_blank" rel="noopener noreferrer">vulncheck.com</a></li>
                                        <li id="ref90" :class="{ active: activeReference === 'ref90' }">Willis, T. "Policy and Disclosure: 2025 Edition, Reporting Transparency." Google Project Zero, July 29, 2025. <a href="https://projectzero.google/2025/07/reporting-transparency.html" target="_blank" rel="noopener noreferrer">projectzero.google</a></li>
                                        <li id="ref91" :class="{ active: activeReference === 'ref91' }">ReversingLabs. "2026 Software Supply Chain Security Report." 2026. <a href="https://www.reversinglabs.com/sscs-report" target="_blank" rel="noopener noreferrer">reversinglabs.com</a></li>
                                        <li id="ref92" :class="{ active: activeReference === 'ref92' }">Gamblin, J. "2025 CVE Data Review." January 1, 2026. <a href="https://jerrygamblin.com/2026/01/01/2025-cve-data-review/" target="_blank" rel="noopener noreferrer">jerrygamblin.com</a></li>
                                        <li id="ref93" :class="{ active: activeReference === 'ref93' }">Pearl Technology. "2026 Vulnerability Management: Key Pain Points, Risks, Trends." March 11, 2026. <a href="https://pearltechnology.com/2026/03/2026-vulnerability-management/" target="_blank" rel="noopener noreferrer">pearltechnology.com</a></li>
                                        <li id="ref94" :class="{ active: activeReference === 'ref94' }">Recorded Future (Insikt Group). "2025 Cloud Threat Hunting and Defense Landscape." 2025. <a href="https://www.recordedfuture.com/research/2025-cloud-threat-hunting-defense-landscape" target="_blank" rel="noopener noreferrer">recordedfuture.com</a></li>
                                        <li id="ref95" :class="{ active: activeReference === 'ref95' }">Zhou, L. et al. "A Reality Check on SBOM-based Vulnerability Management." November 25, 2025. <a href="https://arxiv.org/abs/2511.20313" target="_blank" rel="noopener noreferrer">arxiv.org/abs/2511.20313</a></li>
                                        <li id="ref96" :class="{ active: activeReference === 'ref96' }">Abu Ishgair, E. et al. "Trustworthy and Confidential SBOM Exchange (Petra)." September 2025 (USENIX Security '26). <a href="https://arxiv.org/abs/2509.13217" target="_blank" rel="noopener noreferrer">arxiv.org/abs/2509.13217</a></li>
                                        <li id="ref97" :class="{ active: activeReference === 'ref97' }">Przymus, P. et al. "Linux Kernel Recency Matters, CVE Severity Doesn't, and History Fades." January 2026 (MSR '26). <a href="https://arxiv.org/abs/2601.22196" target="_blank" rel="noopener noreferrer">arxiv.org/abs/2601.22196</a></li>
                                        <li id="ref98" :class="{ active: activeReference === 'ref98' }">Ullah, S. et al. "CVE-GENIE: Automated Multi-Agent Framework for Reproducing CVEs." September 2025. <a href="https://arxiv.org/abs/2509.01835" target="_blank" rel="noopener noreferrer">arxiv.org/abs/2509.01835</a></li>
                                        <li id="ref99" :class="{ active: activeReference === 'ref99' }">Shaon, M.S.H. & Akter, M.S. "Modern Approaches to Software Vulnerability Detection: A Survey of ML, DL, and LLMs." MDPI Electronics, November 14, 2025. <a href="https://www.mdpi.com/2079-9262/14/22/4449" target="_blank" rel="noopener noreferrer">doi:10.3390/electronics14224449</a></li>
                                        <li id="ref100" :class="{ active: activeReference === 'ref100' }">Malkawi, M. & Alhajj, R. "AI-Powered Vulnerability Detection and Patch Management: A Systematic Review." MDPI MAKE, January 15, 2026. <a href="https://www.mdpi.com/2504-4990/8/1/19" target="_blank" rel="noopener noreferrer">doi:10.3390/make8010019</a></li>
                                        <li id="ref101" :class="{ active: activeReference === 'ref101' }">USENIX. "34th USENIX Security Symposium: Cycle 1 Accepted Papers." 2025. <a href="https://www.usenix.org/conference/usenixsecurity25/cycle1-accepted-papers" target="_blank" rel="noopener noreferrer">usenix.org</a></li>
                                        <li id="ref102" :class="{ active: activeReference === 'ref102' }">NDSS. "Network and Distributed System Security Symposium 2025: Accepted Papers." 2025. <a href="https://www.ndss-symposium.org/ndss2025/accepted-papers/" target="_blank" rel="noopener noreferrer">ndss-symposium.org</a></li>
                                        <li id="ref103" :class="{ active: activeReference === 'ref103' }">Thompson, B. & Lofgren, Z. "Request for GAO Review of CVE and NVD Federal Cybersecurity Programs." June 6, 2025. <a href="https://democrats-homeland.house.gov/news/correspondence/ranking-members-thompson-and-lofgren-request-gao-review-of-cve-and-nvd-federal-cybersecurity-programs" target="_blank" rel="noopener noreferrer">House Homeland Security Committee</a></li>
                                        <li id="ref104" :class="{ active: activeReference === 'ref104' }">CISA. "Requests Public Comment for Updated Guidance on Software Bill of Materials." August 22, 2025. <a href="https://www.cisa.gov/news-events/alerts/2025/08/22/cisa-requests-public-comment-updated-guidance-software-bill-materials" target="_blank" rel="noopener noreferrer">cisa.gov</a></li>
                                        <li id="ref105" :class="{ active: activeReference === 'ref105' }">Lyngaas, S. "Future of CVE Program in limbo as CISA, board members debate path forward." The Record. September 19, 2025. <a href="https://therecord.media/cve-program-future-limbo-cisa" target="_blank" rel="noopener noreferrer">therecord.media</a></li>
                                        <li id="ref106" :class="{ active: activeReference === 'ref106' }">Starks, T. "Behind the struggle for control of the CVE program." CyberScoop. October 20, 2025. <a href="https://cyberscoop.com/cve-program-funding-crisis-nvd-cisa-alternatives/" target="_blank" rel="noopener noreferrer">cyberscoop.com</a></li>
                                        <li id="ref107" :class="{ active: activeReference === 'ref107' }">Infosecurity Magazine. "Major Cyber Threat Detection Vendors Pull Out of MITRE Evaluations Test." September 22, 2025. <a href="https://www.infosecurity-magazine.com/news/cyber-vendors-pull-out-mitre/" target="_blank" rel="noopener noreferrer">infosecurity-magazine.com</a></li>
                                        <li id="ref108" :class="{ active: activeReference === 'ref108' }">Koscinski, V. et al. "Conflicting Scores, Confusing Signals: An Empirical Study of Vulnerability Scoring Systems." ACM CCS 2025. <a href="https://arxiv.org/html/2508.13644v1" target="_blank" rel="noopener noreferrer">arxiv.org</a></li>
                                        <li id="ref109" :class="{ active: activeReference === 'ref109' }">Leitschuh, J. "Google's OSV Fix Just Added 500+ New Advisories." Socket. October 10, 2025. <a href="https://socket.dev/blog/google-osv-fix-adds-500-new-advisories" target="_blank" rel="noopener noreferrer">socket.dev</a></li>
                                        <li id="ref110" :class="{ active: activeReference === 'ref110' }">New York Post. "Cybersecurity agency that clashed with Trump one of the first hit with federal firings." October 10, 2025. <a href="https://nypost.com/2025/10/10/us-news/cybersecurity-agency-that-clashed-with-trump-one-of-the-first-hit-with-federal-firings-due-to-shutdown/" target="_blank" rel="noopener noreferrer">nypost.com</a></li>
                                        <li id="ref111" :class="{ active: activeReference === 'ref111' }">Alrich, T. "RIP CISA?" October 14, 2025. <a href="https://tomalrich.substack.com/p/rip-cisa" target="_blank" rel="noopener noreferrer">tomalrich.substack.com</a></li>
                                        <li id="ref112" :class="{ active: activeReference === 'ref112' }">Federal News Network. "CISA directs agencies to address 'significant cyber threat.'" October 2025. <a href="https://federalnewsnetwork.com/cybersecurity/2025/10/cisa-directs-agencies-to-address-significant-cyber-threat/" target="_blank" rel="noopener noreferrer">federalnewsnetwork.com</a></li>
                                        <li id="ref113" :class="{ active: activeReference === 'ref113' }">MITRE. "2025 CWE Top 25 Most Dangerous Software Weaknesses." December 15, 2025. <a href="https://cwe.mitre.org/top25/archive/2025/2025_cwe_top25.html" target="_blank" rel="noopener noreferrer">cwe.mitre.org</a></li>
                                        <li id="ref114" :class="{ active: activeReference === 'ref114' }">Geller, E. "CISA loses key employee behind early ransomware warnings." Cybersecurity Dive. December 23, 2025. <a href="https://www.cybersecuritydive.com/news/cisa-ransomware-warning-program-key-employee-left/808589/" target="_blank" rel="noopener noreferrer">cybersecuritydive.com</a></li>
                                        <li id="ref115" :class="{ active: activeReference === 'ref115' }">Chauvin, T. "eyeballvul: An LLM Vulnerability Detection Benchmark." July 2024. <a href="https://github.com/timothee-chauvin/eyeballvul" target="_blank" rel="noopener noreferrer">GitHub</a></li>
                                        <li id="ref116" :class="{ active: activeReference === 'ref116' }">FIRST. "CVSS v4.0 Consumer Implementation Guide Version 1.0." January 6, 2026. <a href="https://www.first.org/cvss/v4.0/implementation-guide" target="_blank" rel="noopener noreferrer">first.org</a></li>
                                        <li id="ref117" :class="{ active: activeReference === 'ref117' }">Geller, E. "NIST is rethinking its role in analyzing software vulnerabilities." Cybersecurity Dive. January 23, 2026. <a href="https://www.cybersecuritydive.com/news/nist-cve-vulnerability-analysis-nvd-review/810300/" target="_blank" rel="noopener noreferrer">cybersecuritydive.com</a></li>
                                        <li id="ref118" :class="{ active: activeReference === 'ref118' }">Lord, B. "CVE Quality-by-Design Manifesto." January 24, 2026. <a href="https://medium.com/@boblord/cve-quality-by-design-manifesto-d3386dcff48e" target="_blank" rel="noopener noreferrer">Medium</a></li>
                                        <li id="ref119" :class="{ active: activeReference === 'ref119' }">European Parliament & Council. "Directive (EU) 2022/2555: NIS2 Directive." December 27, 2022. <a href="https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX:32022L2555" target="_blank" rel="noopener noreferrer">eur-lex.europa.eu</a></li>
                                        <li id="ref120" :class="{ active: activeReference === 'ref120' }">ISO. "ISO/IEC 27001:2022: Information security, cybersecurity and privacy protection." October 2022. <a href="https://www.iso.org/standard/82875.html" target="_blank" rel="noopener noreferrer">iso.org</a></li>
                                        <li id="ref121" :class="{ active: activeReference === 'ref121' }">DoD. "Cybersecurity Maturity Model Certification (CMMC) 2.0: 32 CFR Part 170." December 2024. <a href="https://www.acq.osd.mil/cmmc/" target="_blank" rel="noopener noreferrer">acq.osd.mil</a></li>
                                        <li id="ref122" :class="{ active: activeReference === 'ref122' }">FTC. "Drizly, LLC and James Rellas: FTC Order." January 2024. <a href="https://www.ftc.gov/legal-library/browse/cases-proceedings/drizly-llc" target="_blank" rel="noopener noreferrer">ftc.gov</a></li>
                                        <li id="ref123" :class="{ active: activeReference === 'ref123' }">Coalition. "Cyber Claims Report H2 2024." 2025. <a href="https://www.coalitioninc.com/blog/coalition-cyber-claims-report" target="_blank" rel="noopener noreferrer">coalitioninc.com</a></li>
                                        <li id="ref124" :class="{ active: activeReference === 'ref124' }">CISA. "Secure by Design Progress Report." 2025. <a href="https://www.cisa.gov/securebydesign" target="_blank" rel="noopener noreferrer">cisa.gov</a></li>
                                        <li id="ref125" :class="{ active: activeReference === 'ref125' }">ASD. "Australian Government Information Security Manual (ISM)." March 2026. <a href="https://www.cyber.gov.au/resources-business-and-government/essential-cyber-security/ism" target="_blank" rel="noopener noreferrer">cyber.gov.au</a></li>
                                        <li id="ref126" :class="{ active: activeReference === 'ref126' }">ASD. "Essential Eight Maturity Model." November 2023. <a href="https://www.cyber.gov.au/resources-business-and-government/essential-cyber-security/essential-eight" target="_blank" rel="noopener noreferrer">cyber.gov.au</a></li>
                                        <li id="ref127" :class="{ active: activeReference === 'ref127' }">ACSC/ASD. "Advisories and Alerts 2025–2026." Australian Signals Directorate. <a href="https://www.cyber.gov.au/about-us/advisories" target="_blank" rel="noopener noreferrer">cyber.gov.au</a></li>
                                        <li id="ref128" :class="{ active: activeReference === 'ref128' }">NISC Japan. "Active Cyber Defense Legislation." 2025. <a href="https://www.nisc.go.jp" target="_blank" rel="noopener noreferrer">nisc.go.jp</a></li>
                                    </ol>
                                    
                                    <div class="compilation-note mt-8 pa-4" style="background: color-mix(in srgb, var(--vx-cream) 30%, transparent); border-radius: 8px;">
                                        <h4 class="text-h6 mb-2">Compilation Methodology</h4>
                                        <p class="text-body-2 mb-0">
                                            This timeline synthesizes information from official standards documents, government publications, 
                                            industry announcements, academic research, and community archives. Where possible, original source 
                                            documents and publication dates have been verified. Some crisis-period documentation relies on 
                                            archived community communications and may reflect the perspectives of participants during contested events.
                                        </p>
                                    </div>
                                </div>
                            </VCardText>
                        </VCard>
                    </VCol>
                </VRow>
            </VContainer>
        </section>

        <SiteFooter />
    </div>
</template>

<style lang="scss" scoped>
@use "@styles/marketing" as mk;

.vuln-history-page {
    overflow-x: hidden;
}

// Hero Section
.hero-section {
    padding: 120px 0 80px;
    background: linear-gradient(135deg, 
        var(--vx-white) 0%, 
        color-mix(in srgb, var(--vx-cream) 30%, transparent) 100%);
    
    .hero-title {
        font-size: clamp(2.5rem, 5vw, 4rem);
        font-weight: 700;
        line-height: 1.2;
        color: var(--vx-ink);
        margin-bottom: 1.5rem;
    }
    
    .hero-subtitle {
        font-size: clamp(1.1rem, 2.5vw, 1.4rem);
        color: var(--vx-fg-muted);
        line-height: 1.6;
        margin-bottom: 3rem;
        max-width: 60ch;
        margin-left: auto;
        margin-right: auto;
    }
    
    .timeline-stats {
        display: flex;
        justify-content: center;
        align-items: center;
        gap: 2rem;
        flex-wrap: wrap;
        
        .stat-item {
            text-align: center;
            position: relative;
            
            .stat-icon {
                display: block;
                margin: 0 auto 0.5rem;
                font-size: 1.5rem;
                color: mk.$mint-on-light;
                opacity: 0.8;
            }
            
            .stat-number {
                display: block;
                font-size: 2.5rem;
                font-weight: 700;
                color: mk.$mint-on-light;
                line-height: 1;
            }
            
            .stat-label {
                display: block;
                font-size: 0.875rem;
                color: mk.ink(60%);
                text-transform: uppercase;
                letter-spacing: 0.05em;
                margin-top: 0.5rem;
            }
        }
        
        .stat-divider {
            width: 1px;
            height: 4rem;
            background: linear-gradient(180deg, 
                transparent 0%, 
                color-mix(in srgb, var(--vx-mint-strong) 30%, transparent) 50%, 
                transparent 100%);
            
            @media (max-width: 768px) {
                display: none;
            }
        }
    }
    
    .additional-stats {
        display: flex;
        justify-content: center;
        gap: 2rem;
        flex-wrap: wrap;
        
        .stat-card {
            display: flex;
            align-items: center;
            gap: 1rem;
            background: color-mix(in srgb, var(--vx-cream) 30%, transparent);
            border-radius: 12px;
            padding: 1rem 1.5rem;
            border: 1px solid color-mix(in srgb, var(--vx-mint-strong) 10%, transparent);
            transition: all 0.3s ease;
            
            &:hover {
                background: color-mix(in srgb, var(--vx-cream) 50%, transparent);
                border-color: color-mix(in srgb, var(--vx-mint-strong) 30%, transparent);
                transform: translateY(-2px);
            }
            
            .stat-card-icon {
                font-size: 2rem;
            }
            
            .stat-card-content {
                text-align: left;
                
                .stat-card-number {
                    display: block;
                    font-size: 1.5rem;
                    font-weight: 600;
                    color: var(--vx-ink);
                    line-height: 1;
                }
                
                .stat-card-label {
                    display: block;
                    font-size: 0.75rem;
                    color: mk.ink(60%);
                    text-transform: uppercase;
                    letter-spacing: 0.05em;
                    margin-top: 0.25rem;
                }
            }
        }
        
        @media (max-width: 768px) {
            gap: 1rem;
            
            .stat-card {
                padding: 0.75rem 1rem;
            }
        }
    }
    
    .category-breakdown {
        text-align: center;
        
        .category-title {
            font-size: 1rem;
            font-weight: 600;
            color: mk.ink(80%);
            margin-bottom: 1rem;
            text-transform: uppercase;
            letter-spacing: 0.05em;
        }
        
        .category-chips {
            display: flex;
            justify-content: center;
            gap: 0.5rem;
            flex-wrap: wrap;
            
            .category-chip {
                font-size: 0.75rem;
                font-weight: 500;
                
                &:hover {
                    transform: scale(1.05);
                }
            }
        }
        
        @media (max-width: 768px) {
            .category-chips {
                gap: 0.25rem;
                
                .category-chip {
                    font-size: 0.7rem;
                }
            }
        }
    }
}

// Timeline Section
.timeline-section {
    padding: 60px 0;
    position: relative;
    
    .timeline-container-full {
        position: relative;
        max-width: 100%;
        margin: 0 auto;
        padding: 0 2rem;
        
        @media (max-width: 768px) {
            padding: 0 1rem;
        }
    }
    
    .timeline-line {
        position: absolute;
        left: 50%;
        top: 0;
        bottom: 0;
        width: 3px;
        background: linear-gradient(180deg, 
            color-mix(in srgb, var(--vx-mint-strong) 30%, transparent) 0%,
            color-mix(in srgb, var(--vx-mint-strong) 80%, transparent) 50%,
            color-mix(in srgb, var(--vx-mint-strong) 30%, transparent) 100%);
        transform: translateX(-50%);
        border-radius: 1.5px;
        
        @media (max-width: 968px) {
            left: 24px;
        }
    }
    
    .timeline-columns {
        display: flex;
        gap: 60px;
        position: relative;
        
        @media (max-width: 968px) {
            flex-direction: column;
            gap: 0;
        }
    }
    
    .timeline-column {
        flex: 1;
        width: 50%;
        position: relative;
        
        @media (max-width: 968px) {
            width: 100%;
        }
        
        &.timeline-column--left {
            padding-right: 30px;
            
            @media (max-width: 968px) {
                padding-right: 0;
            }
        }
        
        &.timeline-column--right {
            padding-left: 30px;
            
            @media (max-width: 968px) {
                padding-left: 0;
            }
        }
    }
    
    .timeline-event {
        position: relative;
        margin-bottom: 2rem;
        display: flex;
        align-items: flex-start;
        width: 100%;
        
        @media (max-width: 968px) {
            flex-direction: row;
            padding-left: 60px;
        }
        
        &:last-child {
            margin-bottom: 0;
        }
        
        .event-card {
            width: 100%;
            margin-right: 0;
            
            @media (max-width: 968px) {
                width: 100%;
                margin-right: 0;
            }
        }
    }
    
    .timeline-dot {
        position: absolute;
        right: -30px;
        top: 24px;
        z-index: 10;
        transform: translateX(50%);
        
        @media (max-width: 968px) {
            left: 24px;
            right: auto;
            position: relative;
            transform: none;
            margin-right: 1rem;
            flex-shrink: 0;
        }
        
        .dot-inner {
            width: 36px;
            height: 36px;
            border-radius: 50%;
            display: flex;
            align-items: center;
            justify-content: center;
            background: var(--vx-white);
            border: 3px solid;
            box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
            transition: all 0.3s ease;
            
            &:hover {
                transform: scale(1.05);
                box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
            }
        }
    }
    
    .timeline-column--right .timeline-dot {
        left: -30px;
        right: auto;
        transform: translateX(-50%);
        
        @media (max-width: 968px) {
            left: 24px;
            position: relative;
            transform: none;
        }
    }
    
    // Category-specific dot colors
    .timeline-event[data-category="scoring"] .dot-inner {
        border-color: var(--vx-blue); // Blue
    }
    
    .timeline-event[data-category="numbering"] .dot-inner {
        border-color: var(--vx-violet); // Violet
    }
    
    .timeline-event[data-category="standards"] .dot-inner {
        border-color: var(--vx-mint-strong); // Gold
    }
    
    .timeline-event[data-category="governance"] .dot-inner {
        border-color: var(--vx-coral); // Coral
    }
    
    .timeline-event[data-category="database"] .dot-inner {
        border-color: var(--vx-sand-amber); // Amber
    }
    
    .timeline-event[data-category="organization"] .dot-inner {
        border-color: var(--vx-mint-light); // Green
    }
    
    .event-card {
        transition: all 0.2s ease;
        background: var(--vx-white);
        
        &:hover {
            transform: translateY(-2px);
            box-shadow: 0 6px 16px rgba(0, 0, 0, 0.1) !important;
        }
        
        .year-badge {
            display: flex;
            align-items: center;
            margin-bottom: 0.75rem;
            flex-wrap: wrap;
            gap: 0.5rem;
        }
        
        .event-title {
            font-size: 1.25rem;
            font-weight: 600;
            color: var(--vx-ink);
            margin-bottom: 0.75rem;
            line-height: 1.3;
        }
        
        .event-description {
            font-size: 0.95rem;
            color: mk.ink(80%);
            line-height: 1.5;
            margin-bottom: 0;
        }
        
        .event-details {
            .details-text {
                font-size: 0.875rem;
                color: mk.ink(60%);
                line-height: 1.4;
                font-style: italic;
                margin-bottom: 0;
            }
        }
    }
}

// Insights Section
.insights-section {
    .insight-card {
        text-align: center;
        transition: all 0.3s ease;
        
        &:hover {
            transform: translateY(-4px);
        }
        
        .insight-icon {
            display: flex;
            justify-content: center;
        }
        
        .insight-title {
            font-size: 1.25rem;
            font-weight: 600;
            color: var(--vx-ink);
        }
        
        .insight-text {
            color: var(--vx-fg-muted);
            line-height: 1.6;
            margin-bottom: 0;
        }
    }
}

// References Section
.references-section {
    background: color-mix(in srgb, var(--vx-cream) 10%, transparent);
    
    .references-card {
        max-width: 1000px;
        margin: 0 auto;
        
        .reference-list {
            list-style: none;
            padding: 1.5rem;
            counter-reset: reference-counter;
            
            li {
                margin-bottom: 1rem;
                padding: 1rem 1.5rem 1rem 3rem;
                position: relative;
                line-height: 1.6;
                color: mk.ink(80%);
                background: color-mix(in srgb, var(--vx-white) 70%, transparent);
                border-radius: 8px;
                box-shadow: 0 2px 4px rgba(0, 0, 0, 0.05);
                transition: all 0.3s ease;
                counter-increment: reference-counter;
                
                &:before {
                    content: counter(reference-counter);
                    position: absolute;
                    left: 1rem;
                    top: 1rem;
                    color: mk.$mint-on-light;
                    font-weight: bold;
                    font-size: 1.1rem;
                }
                
                &:hover {
                    transform: translateY(-2px);
                    box-shadow: 0 4px 8px rgba(0, 0, 0, 0.1);
                    background: var(--vx-white);
                }
                
                &.active {
                    background: color-mix(in srgb, var(--vx-mint-strong) 10%, transparent);
                    border-left: 3px solid mk.$mint-on-light;
                }
                
                a {
                    color: mk.$mint-on-light;
                    text-decoration: none;
                    position: relative;
                    transition: all 0.3s ease;
                    
                    &:hover {
                        text-decoration: underline;
                        color: mk.$mint-on-light;
                        transform: translateX(4px);
                    }
                    
                    &:focus {
                        outline: 2px solid mk.$mint-on-light;
                        outline-offset: 2px;
                        border-radius: 2px;
                    }
                }
            }
        }
        
        h3 {
            color: var(--vx-ink);
            border-bottom: 2px solid color-mix(in srgb, var(--vx-mint-strong) 20%, transparent);
            padding-bottom: 0.5rem;
        }
    }
}

// Citations styling
sup {
    a {
        color: mk.$mint-on-light;
        text-decoration: none;
        font-weight: 600;
        position: relative;
        transition: all 0.3s ease;
        
        &:hover {
            text-decoration: underline;
            transform: translateY(-2px);
        }
        
        &:focus {
            outline: 2px solid mk.$mint-on-light;
            outline-offset: 2px;
            border-radius: 2px;
        }
    }
}

// Mobile Optimizations
@media (max-width: 968px) {
    .timeline-section {
        padding: 40px 0;
    }
    
    .timeline-event {
        margin-bottom: 1.5rem;
    }
    
    .hero-section {
        padding: 60px 0 40px;
        
        .timeline-stats {
            gap: 1rem;
            
            .stat-item {
                .stat-icon {
                    font-size: 1.25rem;
                }
                
                .stat-number {
                    font-size: 2rem;
                }
            }
        }
        
        .additional-stats {
            flex-direction: column;
            align-items: center;
            
            .stat-card {
                width: 100%;
                max-width: 300px;
                justify-content: center;
            }
        }
        
        .category-breakdown {
            margin-top: 2rem;
        }
    }
    
    .references-section {
        .references-card {
            .references-content {
                padding: 0;
            }
        }
    }
}
</style>
