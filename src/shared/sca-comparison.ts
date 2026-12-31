// /compare/sca: Vulnesis beside six other software composition analysis products.
//
// Rules for this file:
//  - Every statement about another product is on that vendor's own page, linked at
//    the statement. What their pages do not say is left out, never guessed.
//  - "Choose" lines are our judgement and the page says so.
//  - Prices and limits change: read every source again every three months and move
//    SCA_COMPARISON_CHECKED.

/** The day every fact below was last read at its source, YYYY-MM-DD. */
export const SCA_COMPARISON_CHECKED = '2026-12-31'

export interface ScaFact {
    text: string
    sources: { label: string, url: string }[]
}

export interface ScaProduct {
    id: string
    name: string
    facts: ScaFact[]
    chooseThem: string
    chooseUs: string
}

/** The same facts about us. */
export const SCA_OWN_FACTS: { label: string, value: string }[] = [
    { label: 'Free plan', value: 'Yes: scanning with the CLI, and 50 database queries a day on one key' },
    { label: 'Prices', value: 'Public' },
    { label: 'Ecosystems', value: '36, by our own count' },
    { label: 'Reachability', value: 'A search for the affected function in 17 languages, from the Pro plan. The verdict does not follow a call graph' },
    { label: 'SBOM and VEX', value: 'CycloneDX 1.7 and SPDX 2.3; OpenVEX and CSAF VEX' },
    { label: 'Scanner licence', value: 'AGPL-3.0' },
    { label: 'Blocks malicious packages at install', value: 'With the Package Firewall: free for the pkg.go.dev API and AUR, other registries are an add-on' },
    { label: 'Self-hosted', value: 'Yes, with a licence that is part of Enterprise' },
]

const S = {
    snykPlans: { label: 'Plans', url: 'https://snyk.io/plans/' },
    snykLanguages: { label: 'Languages', url: 'https://docs.snyk.io/supported-languages/supported-languages-package-managers-and-frameworks' },
    snykReachability: { label: 'Reachability', url: 'https://docs.snyk.io/scan-fix-and-prevent/fix/prioritize-issues-for-fixing/reachability-analysis' },
    snykCli: { label: 'Repository', url: 'https://github.com/snyk/cli' },
    sonatypePricing: { label: 'Pricing', url: 'https://www.sonatype.com/products/pricing' },
    sonatypeReachability: { label: 'Reachability', url: 'https://help.sonatype.com/en/reachability-analysis.html' },
    mendPricing: { label: 'Pricing', url: 'https://www.mend.io/pricing/' },
    mendSca: { label: 'Mend SCA', url: 'https://www.mend.io/sca/' },
    mendReachability: { label: 'Reachability', url: 'https://www.mend.io/reachability/' },
    blackduckSca: { label: 'Black Duck SCA', url: 'https://www.blackduck.com/software-composition-analysis-tools/black-duck-sca.html' },
    blackduckReachability: { label: 'Article', url: 'https://www.blackduck.com/blog/vulnerability-reachability-in-sca.html' },
    blackduckSnippets: { label: 'Article', url: 'https://www.blackduck.com/blog/analyze-ai-generated-code-black-duck-snippet-api.html' },
    blackduckDetect: { label: 'Repository', url: 'https://github.com/blackducksoftware/detect' },
    endorPricing: { label: 'Pricing', url: 'https://www.endorlabs.com/pricing' },
    endorSca: { label: 'SCA', url: 'https://docs.endorlabs.com/scan/sca' },
    endorReachability: { label: 'Reachability', url: 'https://docs.endorlabs.com/scan/sca/reachability-analysis' },
    socketPricing: { label: 'Pricing', url: 'https://socket.dev/pricing' },
    socketEcosystems: { label: 'Ecosystems', url: 'https://docs.socket.dev/docs/language-support' },
    socketReachability: { label: 'Reachability', url: 'https://docs.socket.dev/docs/reachability-analysis' },
    socketCli: { label: 'Repository', url: 'https://github.com/SocketDev/socket-cli' },
}

export const SCA_PRODUCTS: ScaProduct[] = [
    {
        id: 'snyk',
        name: 'Snyk',
        facts: [
            { text: 'Free plan with 200 open source tests; Team starts at $25 a month.', sources: [S.snykPlans] },
            { text: 'Open source support for 14 languages, some of them limited or in early access.', sources: [S.snykLanguages] },
            { text: 'Reachability for Java, JavaScript, TypeScript and Python. C#, and use from the CLI, are in early access.', sources: [S.snykReachability] },
            { text: 'The CLI is under Apache-2.0 and has been closed to outside contributions since July 2024.', sources: [S.snykCli] },
        ],
        chooseThem: 'your code is mostly Java, JavaScript or Python and you want reachability built into the pull request flow of one large vendor.',
        chooseUs: 'you have packages from less common ecosystems, or want to read and change the scanner itself.',
    },
    {
        id: 'sonatype',
        name: 'Sonatype',
        facts: [
            { text: 'Nexus Repository has a free Community Edition. Lifecycle, the SCA product, has no public price.', sources: [S.sonatypePricing] },
            { text: '"50+ languages and integrations", counted together.', sources: [S.sonatypePricing] },
            { text: 'Reachability for Java and other JVM languages, JavaScript, and .NET.', sources: [S.sonatypeReachability] },
            { text: 'Firewall Pro blocks malicious packages for npm, Maven, PyPI and NuGet.', sources: [S.sonatypePricing] },
        ],
        chooseThem: 'you already run Nexus Repository, or your company is mostly Java and needs a policy engine for many teams.',
        chooseUs: 'you want public prices and a scanner that works without a repository server.',
    },
    {
        id: 'mend',
        name: 'Mend',
        facts: [
            { text: 'Up to $1,000 for each contributing developer a year for Mend AppSec.', sources: [S.mendPricing] },
            { text: '"More than 200 programming languages and frameworks".', sources: [S.mendSca] },
            { text: 'Reachability for Java, JavaScript, Python, C/C++ (Conan) and .NET; not for Go, Ruby, PHP, Scala and Swift.', sources: [S.mendReachability] },
            { text: 'Pull requests for updates through Renovate; SBOM in SPDX and CycloneDX; VEX.', sources: [S.mendSca] },
        ],
        chooseThem: 'automatic update pull requests are what you need most. Renovate is very good at that, and it works beside Vulnesis too.',
        chooseUs: 'you want to start without a contract, or want malicious packages stopped at install time.',
    },
    {
        id: 'black-duck',
        name: 'Black Duck',
        facts: [
            { text: 'No public price.', sources: [S.blackduckSca] },
            { text: 'Reachability for Java only.', sources: [S.blackduckReachability] },
            { text: 'SBOM in SPDX and CycloneDX; malicious package detection.', sources: [S.blackduckSca] },
            { text: 'Finds open source code fragments that were copied, also by AI coding tools.', sources: [S.blackduckSnippets] },
            { text: 'The scan client, Detect, is under Apache-2.0.', sources: [S.blackduckDetect] },
        ],
        chooseThem: 'licence compliance is the main question, for example before a company is bought, or when you must find copied code fragments. Vulnesis does not match code fragments.',
        chooseUs: 'security is the main question and developers run the scan themselves.',
    },
    {
        id: 'endor-labs',
        name: 'Endor Labs',
        facts: [
            { text: 'Free tier for single developers in AI editors, without a user interface, policies or history. Paid prices are not public.', sources: [S.endorPricing] },
            { text: '14 languages. Reachability at function level for nine of them, on direct and transitive dependencies.', sources: [S.endorSca, S.endorReachability] },
            { text: 'Package Firewall as a separate product; on-premises option.', sources: [S.endorPricing] },
        ],
        chooseThem: 'too many alerts are your main problem and your code is in those nine languages. Its call-graph analysis goes deeper than our pattern search.',
        chooseUs: 'you need ecosystems outside those languages, or want to see the price and the source code first.',
    },
    {
        id: 'socket',
        name: 'Socket',
        facts: [
            { text: 'Free plan with 1,000 scans a month and one seat; Team $25 and Business $50 for each developer a month.', sources: [S.socketPricing] },
            { text: '16 ecosystems, at different levels of support.', sources: [S.socketEcosystems] },
            { text: 'Blocks malicious packages at install on every plan: 4 ecosystems, more than 10 on Enterprise.', sources: [S.socketPricing] },
            { text: 'Reachability for the full application on Enterprise; SBOM from Business; self-hosted on Enterprise.', sources: [S.socketPricing, S.socketReachability] },
            { text: 'The CLI is under the MIT licence.', sources: [S.socketCli] },
        ],
        chooseThem: 'new malicious npm or PyPI packages are your main worry and you want free blocking at install for them. Our free Package Firewall does not cover npm or PyPI.',
        chooseUs: 'you want an SBOM on the free plan, or need Linux packages, containers and infrastructure files in the same scan.',
    },
]
