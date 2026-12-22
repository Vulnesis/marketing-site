// Which source files are marketing (always light, `.repo/marketing-design.md`) and
// which are console (the Resolve Platform's light and dark theme, `.repo/app-theme.md`).
// src/pages/marketing-design.test.ts checks the first set and
// src/pages/console-design.test.ts the second, so a file is in exactly one.
import { readdirSync, statSync } from 'node:fs'
import { dirname, join } from 'node:path'

// Folders whose .vue files are all marketing (not recursive).
export const MARKETING_DIRS = [
    `src/pages/features`,
    `src/pages/articles`,
    `src/pages/compare`,
    `src/pages/integrations`,
    `src/components/marketing`,
    `src/components/sast-tools`,
    `src/components/ai-features`,
    `src/components/ai-firewall`,
    `src/components/articles`,
    `src/components/ci-cd-tutorials`,
    `src/components/ci-cd-tutorials/azure`,
    `src/components/ci-cd-tutorials/bitbucket`,
    `src/components/ci-cd-tutorials/docker`,
    `src/components/ci-cd-tutorials/generic`,
    `src/components/ci-cd-tutorials/github`,
    `src/components/ci-cd-tutorials/gitlab`,
    `src/components/ci-cd-tutorials/go-cli`,
    `src/components/ci-cd-tutorials/jenkins`,
    `src/components/ci-cd-tutorials/kubernetes`,
    `src/components/ci-cd-tutorials/podman`,
    `src/components/code-scanner`,
    `src/components/github-scanning`,
    `src/components/container-scanning`,
    `src/components/curator`,
    `src/components/defences`,
    `src/components/firewall`,
    `src/components/jails-marketing`,
    `src/components/malscan`,
    `src/components/mcp-server`,
    `src/components/risk-prioritization`,
    `src/components/safe-patching`,
    `src/components/software-factory`,
    `src/components/keleustes`,
    `src/components/guardian-marketing`,
    `src/pages/agents`,
    `src/components/agents`,
    `src/pages/integrations/stix`,
    `src/components/stix-integrations`,
    `src/components/pricing`,
]

// Stylesheets and stand-alone marketing components outside the folders above.
// _marketing.scss is not here: it is where the one display stack is written out.
export const MARKETING_FILES = [
    `src/styles/_feature-redesign.scss`,
    `src/styles/_scanner-feature.scss`,
    `src/components/code-scanner/_cs-page.scss`,
    `src/components/code-scanner/_cs-svg.scss`,
    `src/components/PackageFirewallSpotlight.vue`,
    `src/components/MalwareSearchSelect.vue`,
    `src/components/MalscanStixDownloads.vue`,

    // Public pages outside the folders above, and the site chrome every one of them
    // carries. Every route outside /resolve and /vuln renders light.
    `src/pages/AboutUs.vue`,
    `src/pages/[...all].vue`,
    `src/pages/branding.vue`,
    `src/pages/HomePage.vue`,
    `src/pages/mission.vue`,
    `src/pages/open-source.vue`,
    `src/pages/platform.vue`,
    `src/pages/pricing.vue`,
    `src/pages/privacy.vue`,
    `src/pages/registry-item.vue`,
    `src/pages/registry.vue`,
    `src/pages/RequestDemo.vue`,
    `src/pages/rules-registry-detection-detail.vue`,
    `src/pages/rules-registry.vue`,
    `src/pages/security.vue`,
    `src/pages/terms.vue`,
    `src/pages/UnsubscribeNewsletter.vue`,
    `src/pages/vdb.vue`,
    `src/pages/vdp.vue`,
    `src/pages/vulnetix-vs-plextrac-nucleus.vue`,
    `src/pages/VulnHistoryPage.vue`,
    `src/pages/why-mttr-is-a-bad-metric.vue`,
    `src/pages/why-sca-tools-fail.vue`,
    `src/components/AnnouncementBanner.vue`,
    `src/components/CveLookup.vue`,
    `src/components/EmbeddedCTAForm.vue`,
    `src/components/HomeFirewallDiagram.vue`,
    `src/components/NavigationHeader.vue`,
    `src/components/SeoPageLayout.vue`,
    `src/components/SiteFooter.vue`,
    `src/components/SiteFooterBasic.vue`,
]

// Console components that share a folder with marketing ones. They follow the
// console's light and dark theme (`.repo/app-theme.md`), not this system.
export const MARKETING_EXCEPT = new Set<string>([
    `src/components/ai-firewall/ConnectTab.vue`,
    `src/components/ai-firewall/GuardrailBlueprints.vue`,
    `src/components/ai-firewall/GuardrailsTab.vue`,
    `src/components/ai-firewall/NextStepCard.vue`,
    `src/components/ai-firewall/OverviewTab.vue`,
    `src/components/ai-firewall/SetupGuideDrawer.vue`,
])

export const marketingFiles = (): string[] => [
    ...MARKETING_DIRS.flatMap(dir => readdirSync(dir).filter(f => f.endsWith(`.vue`)).map(f => join(dir, f))),
    ...MARKETING_FILES,
].filter(f => !MARKETING_EXCEPT.has(f)).sort()

const walk = (dir: string): string[] => readdirSync(dir).flatMap(name => {
    const path = join(dir, name)

    if (statSync(path).isDirectory()) return walk(path)

    return /\.(vue|scss)$/.test(name) ? [path] : []
})

// Token definitions: the one place a colour is written as a literal.
export const TOKEN_FILES = new Set<string>([
    `src/styles/_brand.scss`,
    `src/styles/_kit.scss`,
    `src/styles/_app-shell.scss`,
    `src/components/belai/belai-tokens.scss`,
])

// Every console page and component: /resolve pages, the few public pages that follow
// the app theme or draw their own screen, and every component that is not marketing.
export const consoleFiles = (): string[] => {
    const marketing = new Set(marketingFiles())

    return [
        ...walk(`src/pages/resolve`),
        `src/pages/call.vue`,
        `src/pages/cli-login-code.vue`,
        `src/pages/vdb-console.vue`,
        `src/pages/vuln-org.vue`,
        ...walk(`src/components`),
    ].filter(f => !marketing.has(f) && !MARKETING_DIRS.includes(dirname(f)) && !TOKEN_FILES.has(f) && !f.includes(`.test.`)).sort()
}

// TypeScript modules that hold a colour as data rather than as a theme colour: other
// companies' marks and brand colours, agent and team identity palettes, the printed
// and downloaded reports (always light), the crawler pages (always light), and copy
// that quotes a hex-like string. Every other module hands components token strings.
export const TS_COLOUR_DATA = new Set<string>([
    `src/ssr/pages.ts`,
    `src/shared/brand-marks.generated.ts`,
    `src/shared/integration-catalog.ts`,
    `src/shared/detection-formats.ts`,
    `src/shared/bounty-platforms.ts`,
    `src/shared/brand-swatches.ts`,
    `src/shared/report-branding.ts`,
    `src/lib/investigation/buildInvestigation.ts`,
    `src/lib/team-colors.ts`,
    `src/components/belai/belai-palettes.ts`,
    `src/components/belai/belai-agent-theme.ts`,
    `src/components/belai/belai-celebration.ts`,
    `src/shared/agent-roster.ts`,
    `src/shared/prose-rules.ts`,
])

const walkTs = (dir: string): string[] => readdirSync(dir).flatMap(name => {
    const path = join(dir, name)

    if (statSync(path).isDirectory()) return name === `test` || name === `__tests__` ? [] : walkTs(path)

    return name.endsWith(`.ts`) && !/\.(test|spec|d)\.ts$/.test(name) ? [path] : []
})

// Every TypeScript module under src that is not colour data.
export const tsColourFiles = (): string[] => walkTs(`src`).filter(f => !TS_COLOUR_DATA.has(f)).sort()
